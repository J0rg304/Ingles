import { NextRequest, NextResponse } from "next/server";
import { generateStructuredJSON } from "@/lib/ai";
import { buildExamEvaluationPrompt } from "@/lib/prompts";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import { CEFRLevel, OpenExamEvaluation } from "@/types";

export const dynamic = "force-dynamic";

const VALID_LEVELS: CEFRLevel[] = ["A1", "A2", "B1", "B2", "C1"];
const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" };

export async function POST(req: NextRequest) {
  const limit = checkRateLimit(req);
  if (!limit.allowed) {
    return rateLimitResponse(limit.retryAfterSec);
  }

  try {
    const body = (await req.json()) as {
      module?: "reading" | "listening" | "grammar" | "vocabulary";
      level?: CEFRLevel;
      sourceTitle?: string;
      sourceText?: string;
      items?: {
        id: string;
        question: string;
        userAnswer: string;
        targetRule?: string;
      }[];
    };

    const mod = body?.module || "reading";
    const level: CEFRLevel = VALID_LEVELS.includes(body?.level as CEFRLevel)
      ? (body.level as CEFRLevel)
      : "B1";
    const sourceTitle = (body?.sourceTitle || "Lesson").trim();
    const sourceText = (body?.sourceText || "").trim();
    const items = Array.isArray(body?.items)
      ? body.items.filter((i) => i.userAnswer?.trim().length > 0)
      : [];

    if (items.length === 0) {
      return NextResponse.json(
        { error: "Escribe al menos una respuesta en inglés antes de corregir." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const aiResp = await generateStructuredJSON<OpenExamEvaluation>(
      "You are FluentAI's expert bilingual English examiner. Output valid JSON only.",
      buildExamEvaluationPrompt({
        module: mod,
        level,
        sourceTitle,
        sourceText,
        items,
      })
    );

    if (!aiResp.data || !Array.isArray(aiResp.data.items) || aiResp.data.items.length === 0) {
      const status = aiResp.retryAfterSec ? 429 : 503;
      return NextResponse.json(
        {
          error:
            aiResp.error ||
            "No se pudo conectar con el corrector de IA. Pulsa Reintentar.",
          retryAfterSec: aiResp.retryAfterSec || 10,
        },
        { status, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(
      {
        evaluation: {
          overallScore: Math.max(
            0,
            Math.min(10, Math.round((aiResp.data.overallScore ?? 7) * 10) / 10)
          ),
          summaryEs:
            aiResp.data.summaryEs || "Evaluación completada con éxito.",
          items: aiResp.data.items,
        },
        provider: aiResp.provider,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { error: "No se pudieron evaluar tus respuestas." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }
}
