import { NextRequest, NextResponse } from "next/server";
import { generateStructuredJSON } from "@/lib/ai";
import { pickSurpriseTopic } from "@/lib/fallback-data";
import {
  buildGrammarPrompt,
  buildListeningPrompt,
  buildReadingPrompt,
  buildRoleplaySetupPrompt,
  buildVocabularyPrompt,
  buildWritingPrompt,
} from "@/lib/prompts";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import {
  CEFRLevel,
  CustomRoleplayConfig,
  GrammarLesson,
  ListeningLesson,
  ReadingLesson,
  VocabularyLesson,
  WritingLesson,
} from "@/types";

export const dynamic = "force-dynamic";

const VALID_LEVELS: CEFRLevel[] = ["A1", "A2", "B1", "B2", "C1"];
const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" };

function aiUnavailableResponse(error?: string, retryAfterSec?: number) {
  const status = retryAfterSec ? 429 : 503;
  return NextResponse.json(
    {
      error:
        error ||
        "El servicio de IA no pudo generar el contenido en este momento. Pulsa Reintentar.",
      retryAfterSec: retryAfterSec || 10,
    },
    { status, headers: NO_STORE_HEADERS }
  );
}

export async function POST(req: NextRequest) {
  const limit = checkRateLimit(req);
  if (!limit.allowed) {
    return rateLimitResponse(limit.retryAfterSec);
  }

  try {
    const body = (await req.json()) as {
      type?:
        | "reading"
        | "listening"
        | "vocabulary"
        | "writing"
        | "grammar"
        | "roleplay-setup";
      level?: CEFRLevel;
      topic?: string;
      grammarPoint?: string;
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

    if (type === "reading") {
      const aiResp = await generateStructuredJSON<ReadingLesson>(
        "You are FluentAI, an expert English teacher generating structured JSON reading exams.",
        buildReadingPrompt(level, resolvedTopic)
      );

      if (
        !aiResp.data ||
        !Array.isArray(aiResp.data.paragraphs) ||
        aiResp.data.paragraphs.length === 0 ||
        !Array.isArray(aiResp.data.questions) ||
        aiResp.data.questions.length === 0
      ) {
        return aiUnavailableResponse(aiResp.error, aiResp.retryAfterSec);
      }

      const openQuestions =
        Array.isArray(aiResp.data.openQuestions) &&
        aiResp.data.openQuestions.length > 0
          ? aiResp.data.openQuestions
          : [
              {
                id: "oq1",
                question: `Explain in your own words the main idea about ${resolvedTopic} from this text.`,
                guidanceEs:
                  "Responde en inglés con tus propias palabras basándote en el texto.",
                minWords: 12,
              },
            ];

      return NextResponse.json(
        {
          lesson: {
            ...aiResp.data,
            level,
            topic: aiResp.data.topic || resolvedTopic,
            estimatedMinutes: aiResp.data.estimatedMinutes || 4,
            keyVocabulary: Array.isArray(aiResp.data.keyVocabulary)
              ? aiResp.data.keyVocabulary
              : [],
            openQuestions,
          },
          provider: aiResp.provider,
        },
        { headers: NO_STORE_HEADERS }
      );
    }

    if (type === "listening") {
      const aiResp = await generateStructuredJSON<ListeningLesson>(
        "You are FluentAI, an expert English listening coach generating structured JSON exams.",
        buildListeningPrompt(level, resolvedTopic, format)
      );

      if (
        !aiResp.data ||
        !Array.isArray(aiResp.data.lines) ||
        aiResp.data.lines.length === 0 ||
        !Array.isArray(aiResp.data.questions) ||
        aiResp.data.questions.length === 0
      ) {
        return aiUnavailableResponse(aiResp.error, aiResp.retryAfterSec);
      }

      const openQuestions =
        Array.isArray(aiResp.data.openQuestions) &&
        aiResp.data.openQuestions.length > 0
          ? aiResp.data.openQuestions
          : [
              {
                id: "loq1",
                question: `Summarize in your own words what was discussed about ${resolvedTopic}.`,
                guidanceEs:
                  "Escribe tu resumen en inglés según el audio escuchado.",
                minWords: 12,
              },
            ];

      return NextResponse.json(
        {
          lesson: {
            ...aiResp.data,
            level,
            format,
            topic: aiResp.data.topic || resolvedTopic,
            openQuestions,
          },
          provider: aiResp.provider,
        },
        { headers: NO_STORE_HEADERS }
      );
    }

    if (type === "grammar") {
      const grammarPoint =
        (body?.grammarPoint || "Past Simple vs Present Perfect").trim();
      const aiResp = await generateStructuredJSON<GrammarLesson>(
        "You are FluentAI, an expert English grammar instructor generating structured JSON lessons.",
        buildGrammarPrompt(level, grammarPoint, resolvedTopic)
      );

      if (
        !aiResp.data ||
        !aiResp.data.explanationEs ||
        !Array.isArray(aiResp.data.mcqQuestions) ||
        aiResp.data.mcqQuestions.length === 0
      ) {
        return aiUnavailableResponse(aiResp.error, aiResp.retryAfterSec);
      }

      return NextResponse.json(
        {
          lesson: {
            ...aiResp.data,
            level,
            grammarPoint: aiResp.data.grammarPoint || grammarPoint,
            topic: aiResp.data.topic || resolvedTopic,
            examples: Array.isArray(aiResp.data.examples)
              ? aiResp.data.examples
              : [],
            transformTasks: Array.isArray(aiResp.data.transformTasks)
              ? aiResp.data.transformTasks
              : [],
          },
          provider: aiResp.provider,
        },
        { headers: NO_STORE_HEADERS }
      );
    }

    if (type === "writing") {
      const aiResp = await generateStructuredJSON<WritingLesson>(
        "You are FluentAI, an expert English writing instructor generating structured JSON tasks.",
        buildWritingPrompt(level, resolvedTopic)
      );

      if (!aiResp.data || !aiResp.data.promptEn || !aiResp.data.title) {
        return aiUnavailableResponse(aiResp.error, aiResp.retryAfterSec);
      }

      return NextResponse.json(
        {
          lesson: {
            ...aiResp.data,
            level,
            topic: aiResp.data.topic || resolvedTopic,
            targetKeywords: Array.isArray(aiResp.data.targetKeywords)
              ? aiResp.data.targetKeywords
              : [],
            tipsEs: Array.isArray(aiResp.data.tipsEs) ? aiResp.data.tipsEs : [],
          },
          provider: aiResp.provider,
        },
        { headers: NO_STORE_HEADERS }
      );
    }

    if (type === "roleplay-setup") {
      const aiResp = await generateStructuredJSON<
        Omit<CustomRoleplayConfig, "id" | "isCustom" | "topic">
      >(
        "You are FluentAI, creating interactive English roleplay setups in valid JSON.",
        buildRoleplaySetupPrompt(level, resolvedTopic)
      );

      if (!aiResp.data || !aiResp.data.openingLine || !aiResp.data.personaName) {
        return aiUnavailableResponse(aiResp.error, aiResp.retryAfterSec);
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

      return NextResponse.json(
        {
          lesson: customConfig,
          provider: aiResp.provider,
        },
        { headers: NO_STORE_HEADERS }
      );
    }

    // vocabulary
    const aiResp = await generateStructuredJSON<VocabularyLesson>(
      "You are FluentAI, an expert English vocabulary coach generating structured JSON lessons.",
      buildVocabularyPrompt(level, resolvedTopic)
    );

    if (
      !aiResp.data ||
      !Array.isArray(aiResp.data.flashcards) ||
      aiResp.data.flashcards.length === 0 ||
      !Array.isArray(aiResp.data.fillBlanks) ||
      aiResp.data.fillBlanks.length === 0
    ) {
      return aiUnavailableResponse(aiResp.error, aiResp.retryAfterSec);
    }

    const sentencePrompts =
      Array.isArray(aiResp.data.sentencePrompts) &&
      aiResp.data.sentencePrompts.length > 0
        ? aiResp.data.sentencePrompts
        : aiResp.data.flashcards.slice(0, 3).map((fc, idx) => ({
            id: `sp-${idx + 1}`,
            targetWord: fc.word,
            meaningEs: fc.definitionEs,
            promptEs: `Escribe una frase original en inglés usando "${fc.word}".`,
          }));

    return NextResponse.json(
      {
        lesson: {
          ...aiResp.data,
          level,
          topic: aiResp.data.topic || resolvedTopic,
          sentencePrompts,
        },
        provider: aiResp.provider,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { error: "No se pudo procesar la solicitud de lección." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }
}
