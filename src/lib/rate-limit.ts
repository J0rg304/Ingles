import { NextRequest, NextResponse } from "next/server";

const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 30;

interface RateBucket {
  timestamps: number[];
}

const buckets = new Map<string, RateBucket>();

function getClientIdentifier(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "local-client";
}

function pruneOldEntries(now: number): void {
  if (buckets.size < 500) return;
  const cutoff = now - WINDOW_MS;
  for (const [key, bucket] of buckets.entries()) {
    const recent = bucket.timestamps.filter((ts) => ts > cutoff);
    if (recent.length === 0) {
      buckets.delete(key);
    } else {
      bucket.timestamps = recent;
    }
  }
}

export function checkRateLimit(req: NextRequest): {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
} {
  const now = Date.now();
  pruneOldEntries(now);

  const clientId = getClientIdentifier(req);
  const cutoff = now - WINDOW_MS;
  const existing = buckets.get(clientId);
  const recent = existing
    ? existing.timestamps.filter((ts) => ts > cutoff)
    : [];

  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    const oldest = recent[0] ?? now;
    const retryAfterSec = Math.max(
      1,
      Math.ceil((oldest + WINDOW_MS - now) / 1000)
    );
    buckets.set(clientId, { timestamps: recent });
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec,
    };
  }

  recent.push(now);
  buckets.set(clientId, { timestamps: recent });

  return {
    allowed: true,
    remaining: Math.max(0, MAX_REQUESTS_PER_WINDOW - recent.length),
    retryAfterSec: 0,
  };
}

export function rateLimitResponse(retryAfterSec: number): NextResponse {
  return NextResponse.json(
    {
      error: `Has alcanzado el límite temporal de peticiones (30/min). Espera ${retryAfterSec} segundos e inténtalo de nuevo.`,
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfterSec),
      },
    }
  );
}
