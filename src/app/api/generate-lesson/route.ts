import { NextRequest, NextResponse } from "next/server";
import { generateStructuredJSON } from "@/lib/ai";
import { pickSurpriseTopic } from "@/lib/fallback-data";
import {
  normalizeGrammarLesson,
  normalizeListeningLesson,
  normalizeReadingLesson,
  normalizeVocabularyLesson,
  normalizeWritingLesson,
} from "@/lib/json-utils";
import {
  buildGrammarPrompt,
  buildListeningPrompt,
  buildReadingPrompt,
  buildRoleplaySetupPrompt,
  buildVocabularyPrompt,
  buildWritingPrompt,
} from "@/lib/prompts";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import { CEFRLevel, CustomRoleplayConfig } from "@/types";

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
      const aiResp = await generateStructuredJSON<unknown>(
        "You are FluentAI, an expert English teacher generating structured JSON reading exams.",
        buildReadingPrompt(level, resolvedTopic)
      );

      const lesson = normalizeReadingLesson(aiResp.data, level, resolvedTopic);
      if (!lesson) {
        return aiUnavailableResponse(aiResp.error, aiResp.retryAfterSec);
      }

      return NextResponse.json(
        {
          lesson,
          provider: aiResp.provider,
        },
        { headers: NO_STORE_HEADERS }
      );
    }

    if (type === "listening") {
      const aiResp = await generateStructuredJSON<unknown>(
        "You are FluentAI, an expert English listening coach generating structured JSON exams.",
        buildListeningPrompt(level, resolvedTopic, format)
      );

      const lesson = normalizeListeningLesson(
        aiResp.data,
        level,
        resolvedTopic,
        format
      );
      if (!lesson) {
        return aiUnavailableResponse(aiResp.error, aiResp.retryAfterSec);
      }

      return NextResponse.json(
        {
          lesson,
          provider: aiResp.provider,
        },
        { headers: NO_STORE_HEADERS }
      );
    }

    if (type === "grammar") {
      const grammarPoint =
        (body?.grammarPoint || "Past Simple vs Present Perfect").trim();
      const aiResp = await generateStructuredJSON<unknown>(
        "You are FluentAI, an expert English grammar instructor generating structured JSON lessons.",
        buildGrammarPrompt(level, grammarPoint, resolvedTopic)
      );

      const lesson = normalizeGrammarLesson(
        aiResp.data,
        level,
        grammarPoint,
        resolvedTopic
      );
      if (!lesson) {
        return aiUnavailableResponse(aiResp.error, aiResp.retryAfterSec);
      }

      return NextResponse.json(
        {
          lesson,
          provider: aiResp.provider,
        },
        { headers: NO_STORE_HEADERS }
      );
    }

    if (type === "writing") {
      const aiResp = await generateStructuredJSON<unknown>(
        "You are FluentAI, an expert English writing instructor generating structured JSON tasks.",
        buildWritingPrompt(level, resolvedTopic)
      );

      const lesson = normalizeWritingLesson(aiResp.data, level, resolvedTopic);
      if (!lesson) {
        return aiUnavailableResponse(aiResp.error, aiResp.retryAfterSec);
      }

      return NextResponse.json(
        {
          lesson,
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
    const aiResp = await generateStructuredJSON<unknown>(
      "You are FluentAI, an expert English vocabulary coach generating structured JSON lessons.",
      buildVocabularyPrompt(level, resolvedTopic)
    );

    const lesson = normalizeVocabularyLesson(aiResp.data, level, resolvedTopic);
    if (!lesson) {
      return aiUnavailableResponse(aiResp.error, aiResp.retryAfterSec);
    }

    return NextResponse.json(
      {
        lesson,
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
