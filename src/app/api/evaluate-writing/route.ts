import { NextRequest, NextResponse } from "next/server";
import { generateStructuredJSON, resolveApiKey } from "@/lib/ai";
import { evaluateDemoWriting } from "@/lib/fallback-data";
import { buildWritingEvaluationPrompt } from "@/lib/prompts";
import { CEFRLevel, WritingEvaluation } from "@/types";

const VALID_LEVELS: CEFRLevel[] = ["A1", "A2", "B1", "B2", "C1"];

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      level?: CEFRLevel;
      topic?: string;
      promptEn?: string;
      targetKeywords?: string[];
      text?: string;
    };

    const level: CEFRLevel = VALID_LEVELS.includes(body?.level as CEFRLevel)
      ? (body.level as CEFRLevel)
      : "B1";
    const topic = (body?.topic || "General").trim();
    const promptEn = (body?.promptEn || "").trim();
    const targetKeywords = Array.isArray(body?.targetKeywords)
      ? body.targetKeywords
      : [];
    const text = (body?.text || "").trim();

    if (text.length < 5) {
      return NextResponse.json(
        { error: "Escribe al menos unas palabras antes de enviar." },
        { status: 400 }
      );
    }

    const userKey = req.headers.get("x-user-api-key")?.trim() || undefined;
    if (!resolveApiKey(userKey)) {
      return NextResponse.json({
        evaluation: evaluateDemoWriting(level, topic, targetKeywords, text),
        demoMode: true,
      });
    }

    const aiResp = await generateStructuredJSON<WritingEvaluation>(
      "You are FluentAI's expert CEFR English Writing Examiner. Output valid JSON only.",
      buildWritingEvaluationPrompt(level, topic, promptEn, targetKeywords, text),
      userKey
    );

    if (
      !aiResp.data ||
      typeof aiResp.data.score !== "number" ||
      !aiResp.data.correctedText ||
      !aiResp.data.nativeRewrite
    ) {
      return NextResponse.json({
        evaluation: evaluateDemoWriting(level, topic, targetKeywords, text),
        demoMode: true,
        notice:
          aiResp.error ||
          "Respuesta incompleta al evaluar tu texto; se aplicó evaluación demo.",
      });
    }

    const d = aiResp.data;
    const evaluation: WritingEvaluation = {
      score: Math.max(0, Math.min(10, Math.round(d.score * 10) / 10)),
      cefrMatchEs: d.cefrMatchEs || `Nivel ${level}`,
      subscores: {
        grammar: Math.max(0, Math.min(100, Math.round(d.subscores?.grammar ?? 75))),
        vocabulary: Math.max(0, Math.min(100, Math.round(d.subscores?.vocabulary ?? 75))),
        coherence: Math.max(0, Math.min(100, Math.round(d.subscores?.coherence ?? 75))),
        taskAchievement: Math.max(
          0,
          Math.min(100, Math.round(d.subscores?.taskAchievement ?? 80))
        ),
      },
      correctedSegments:
        Array.isArray(d.correctedSegments) && d.correctedSegments.length > 0
          ? d.correctedSegments
          : [{ text: d.correctedText, type: "unchanged" }],
      correctedText: d.correctedText,
      errors: Array.isArray(d.errors) ? d.errors : [],
      nativeRewrite: d.nativeRewrite,
      strengthsEs: Array.isArray(d.strengthsEs) ? d.strengthsEs : [],
      improvementsEs: Array.isArray(d.improvementsEs) ? d.improvementsEs : [],
      overallFeedbackEs:
        d.overallFeedbackEs || "Buen trabajo en tu redacción.",
    };

    return NextResponse.json({
      evaluation,
      demoMode: false,
    });
  } catch {
    return NextResponse.json(
      { error: "No se pudo evaluar la redacción." },
      { status: 400 }
    );
  }
}
