import { NextRequest, NextResponse } from "next/server";
import { generateStructuredJSON } from "@/lib/ai";
import { computeDeterministicPlacement } from "@/lib/fallback-data";
import { buildPlacementEvaluationPrompt } from "@/lib/prompts";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import { CEFRLevel, PlacementAnswerRecord, PlacementResult } from "@/types";

const VALID_LEVELS: CEFRLevel[] = ["A1", "A2", "B1", "B2", "C1"];

export async function POST(req: NextRequest) {
  const limit = checkRateLimit(req);
  if (!limit.allowed) {
    return rateLimitResponse(limit.retryAfterSec);
  }

  try {
    const body = (await req.json()) as {
      answers?: PlacementAnswerRecord[];
    };

    const answers = Array.isArray(body?.answers) ? body.answers : [];
    const baseline = computeDeterministicPlacement(answers);

    const prompt = buildPlacementEvaluationPrompt(answers, baseline);
    const aiResp = await generateStructuredJSON<Partial<PlacementResult>>(
      "You are an expert CEFR English assessment AI. Output valid JSON only.",
      prompt
    );

    if (!aiResp.data) {
      return NextResponse.json({
        result: baseline,
        provider: "local-fallback",
        fallbackUsed: true,
      });
    }

    const d = aiResp.data;
    const result: PlacementResult = {
      level: VALID_LEVELS.includes(d.level as CEFRLevel)
        ? (d.level as CEFRLevel)
        : baseline.level,
      overallScore:
        typeof d.overallScore === "number"
          ? Math.max(0, Math.min(100, Math.round(d.overallScore)))
          : baseline.overallScore,
      skillScores: {
        grammar:
          typeof d.skillScores?.grammar === "number"
            ? Math.max(0, Math.min(100, Math.round(d.skillScores.grammar)))
            : baseline.skillScores.grammar,
        vocabulary:
          typeof d.skillScores?.vocabulary === "number"
            ? Math.max(0, Math.min(100, Math.round(d.skillScores.vocabulary)))
            : baseline.skillScores.vocabulary,
        comprehension:
          typeof d.skillScores?.comprehension === "number"
            ? Math.max(0, Math.min(100, Math.round(d.skillScores.comprehension)))
            : baseline.skillScores.comprehension,
      },
      strengths:
        Array.isArray(d.strengths) && d.strengths.length > 0
          ? d.strengths.slice(0, 4)
          : baseline.strengths,
      weaknesses:
        Array.isArray(d.weaknesses) && d.weaknesses.length > 0
          ? d.weaknesses.slice(0, 4)
          : baseline.weaknesses,
      summary:
        typeof d.summary === "string" && d.summary.trim().length > 10
          ? d.summary.trim()
          : baseline.summary,
      recommendedFocus:
        typeof d.recommendedFocus === "string" &&
        d.recommendedFocus.trim().length > 5
          ? d.recommendedFocus.trim()
          : baseline.recommendedFocus,
      completedAt: new Date().toISOString(),
    };

    return NextResponse.json({
      result,
      provider: aiResp.provider,
      fallbackUsed: false,
    });
  } catch {
    return NextResponse.json(
      { error: "No se pudo procesar el test de nivel." },
      { status: 400 }
    );
  }
}
