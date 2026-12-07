import { NextRequest, NextResponse } from "next/server";
import { generateStructuredJSON, resolveApiKey } from "@/lib/ai";
import {
  getFallbackCustomRoleplay,
  getFallbackListening,
  getFallbackReading,
  getFallbackVocabulary,
  getFallbackWriting,
  pickSurpriseTopic,
} from "@/lib/fallback-data";
import {
  buildListeningPrompt,
  buildReadingPrompt,
  buildRoleplaySetupPrompt,
  buildVocabularyPrompt,
  buildWritingPrompt,
} from "@/lib/prompts";
import {
  CEFRLevel,
  CustomRoleplayConfig,
  ListeningLesson,
  ReadingLesson,
  VocabularyLesson,
  WritingLesson,
} from "@/types";

const VALID_LEVELS: CEFRLevel[] = ["A1", "A2", "B1", "B2", "C1"];

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      type?: "reading" | "listening" | "vocabulary" | "writing" | "roleplay-setup";
      level?: CEFRLevel;
      topic?: string;
      format?: "dialogue" | "monologue";
    };

    const type = body?.type || "reading";
    const level: CEFRLevel = VALID_LEVELS.includes(body?.level as CEFRLevel)
      ? (body.level as CEFRLevel)
      : "B1";

    const rawTopic = (body?.topic || "Tecnología").trim();
    const isSurprise =
      rawTopic.toLowerCase() === "aleatorio" ||
      rawTopic.toLowerCase() === "sorpréndeme" ||
      rawTopic.toLowerCase() === "sorprendeme";
    const resolvedTopic = isSurprise ? pickSurpriseTopic() : rawTopic;

    const format: "dialogue" | "monologue" =
      body?.format === "monologue" ? "monologue" : "dialogue";

    const userKey = req.headers.get("x-user-api-key")?.trim() || undefined;
    const hasKey = Boolean(resolveApiKey(userKey));

    if (type === "reading") {
      if (!hasKey) {
        return NextResponse.json({
          lesson: getFallbackReading(level, resolvedTopic),
          demoMode: true,
        });
      }

      const aiResp = await generateStructuredJSON<ReadingLesson>(
        "You are FluentAI, an expert English teacher generating structured JSON lessons.",
        buildReadingPrompt(level, resolvedTopic),
        userKey
      );

      if (
        !aiResp.data ||
        !Array.isArray(aiResp.data.paragraphs) ||
        aiResp.data.paragraphs.length === 0 ||
        !Array.isArray(aiResp.data.questions) ||
        aiResp.data.questions.length === 0
      ) {
        return NextResponse.json({
          lesson: getFallbackReading(level, resolvedTopic),
          demoMode: true,
          notice:
            aiResp.error ||
            "Respuesta incompleta de la IA; se cargó lección de respaldo.",
        });
      }

      return NextResponse.json({
        lesson: {
          ...aiResp.data,
          level,
          topic: aiResp.data.topic || resolvedTopic,
          estimatedMinutes: aiResp.data.estimatedMinutes || 4,
          keyVocabulary: Array.isArray(aiResp.data.keyVocabulary)
            ? aiResp.data.keyVocabulary
            : [],
        },
        demoMode: false,
      });
    }

    if (type === "listening") {
      if (!hasKey) {
        return NextResponse.json({
          lesson: getFallbackListening(level, resolvedTopic, format),
          demoMode: true,
        });
      }

      const aiResp = await generateStructuredJSON<ListeningLesson>(
        "You are FluentAI, an expert English listening coach generating structured JSON lessons.",
        buildListeningPrompt(level, resolvedTopic, format),
        userKey
      );

      if (
        !aiResp.data ||
        !Array.isArray(aiResp.data.lines) ||
        aiResp.data.lines.length === 0 ||
        !Array.isArray(aiResp.data.questions) ||
        aiResp.data.questions.length === 0
      ) {
        return NextResponse.json({
          lesson: getFallbackListening(level, resolvedTopic, format),
          demoMode: true,
          notice:
            aiResp.error ||
            "Respuesta incompleta de la IA; se cargó audio de respaldo.",
        });
      }

      return NextResponse.json({
        lesson: {
          ...aiResp.data,
          level,
          format,
          topic: aiResp.data.topic || resolvedTopic,
        },
        demoMode: false,
      });
    }

    if (type === "writing") {
      if (!hasKey) {
        return NextResponse.json({
          lesson: getFallbackWriting(level, resolvedTopic),
          demoMode: true,
        });
      }

      const aiResp = await generateStructuredJSON<WritingLesson>(
        "You are FluentAI, an expert English writing instructor generating structured JSON tasks.",
        buildWritingPrompt(level, resolvedTopic),
        userKey
      );

      if (!aiResp.data || !aiResp.data.promptEn || !aiResp.data.title) {
        return NextResponse.json({
          lesson: getFallbackWriting(level, resolvedTopic),
          demoMode: true,
          notice:
            aiResp.error ||
            "Respuesta incompleta de la IA; se cargó propuesta de escritura de respaldo.",
        });
      }

      return NextResponse.json({
        lesson: {
          ...aiResp.data,
          level,
          topic: aiResp.data.topic || resolvedTopic,
          targetKeywords: Array.isArray(aiResp.data.targetKeywords)
            ? aiResp.data.targetKeywords
            : [],
          tipsEs: Array.isArray(aiResp.data.tipsEs) ? aiResp.data.tipsEs : [],
        },
        demoMode: false,
      });
    }

    if (type === "roleplay-setup") {
      if (!hasKey) {
        return NextResponse.json({
          lesson: getFallbackCustomRoleplay(level, resolvedTopic),
          demoMode: true,
        });
      }

      const aiResp = await generateStructuredJSON<
        Omit<CustomRoleplayConfig, "id" | "isCustom" | "topic">
      >(
        "You are FluentAI, creating interactive English roleplay setups in valid JSON.",
        buildRoleplaySetupPrompt(level, resolvedTopic),
        userKey
      );

      if (!aiResp.data || !aiResp.data.openingLine || !aiResp.data.personaName) {
        return NextResponse.json({
          lesson: getFallbackCustomRoleplay(level, resolvedTopic),
          demoMode: true,
          notice:
            aiResp.error ||
            "Respuesta incompleta de la IA; se creó escenario de respaldo.",
        });
      }

      const customConfig: CustomRoleplayConfig = {
        id: `custom-${Date.now()}`,
        isCustom: true,
        topic: resolvedTopic,
        titleEs: aiResp.data.titleEs || `Roleplay: ${resolvedTopic}`,
        subtitleEs:
          aiResp.data.subtitleEs ||
          `Escenario personalizado sobre ${resolvedTopic}.`,
        personaName: aiResp.data.personaName,
        personaRoleEs: aiResp.data.personaRoleEs || "Interlocutor",
        badgeEs: aiResp.data.badgeEs || "Tema libre",
        goalEs:
          aiResp.data.goalEs || `Conversar con naturalidad sobre ${resolvedTopic}.`,
        openingLine: aiResp.data.openingLine,
        starterChips: Array.isArray(aiResp.data.starterChips)
          ? aiResp.data.starterChips
          : [],
      };

      return NextResponse.json({
        lesson: customConfig,
        demoMode: false,
      });
    }

    // vocabulary
    if (!hasKey) {
      return NextResponse.json({
        lesson: getFallbackVocabulary(level, resolvedTopic),
        demoMode: true,
      });
    }

    const aiResp = await generateStructuredJSON<VocabularyLesson>(
      "You are FluentAI, an expert English vocabulary & grammar coach generating structured JSON lessons.",
      buildVocabularyPrompt(level, resolvedTopic),
      userKey
    );

    if (
      !aiResp.data ||
      !Array.isArray(aiResp.data.flashcards) ||
      aiResp.data.flashcards.length === 0 ||
      !Array.isArray(aiResp.data.fillBlanks) ||
      aiResp.data.fillBlanks.length === 0
    ) {
      return NextResponse.json({
        lesson: getFallbackVocabulary(level, resolvedTopic),
        demoMode: true,
        notice:
          aiResp.error ||
          "Respuesta incompleta de la IA; se cargó set de respaldo.",
      });
    }

    return NextResponse.json({
      lesson: {
        ...aiResp.data,
        level,
        topic: aiResp.data.topic || resolvedTopic,
      },
      demoMode: false,
    });
  } catch {
    return NextResponse.json(
      { error: "No se pudo generar la lección solicitada." },
      { status: 400 }
    );
  }
}
