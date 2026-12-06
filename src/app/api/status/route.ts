import { NextResponse } from "next/server";
import { getAIModelName, isAIConfigured } from "@/lib/ai";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    configured: isAIConfigured(),
    model: getAIModelName(),
  });
}
