import { GoogleGenerativeAI } from "@google/generative-ai";
import {
  computeDeterministicPlacement,
  evaluateDemoWriting,
  generateDemoRoleplayTurn,
  generateDemoTutorResponse,
  getFallbackCustomRoleplay,
  getFallbackListening,
  getFallbackReading,
  getFallbackVocabulary,
  getFallbackWriting,
  pickSurpriseTopic,
} from "@/lib/fallback-data";
import {
  buildListeningPrompt,
  buildPlacementEvaluationPrompt,
  buildReadingPrompt,
  buildRoleplayPrompt,
  buildRoleplaySetupPrompt,
  buildTutorPrompt,
  buildVocabularyPrompt,
  buildWritingEvaluationPrompt,
  buildWritingPrompt,
} from "@/lib/prompts";
import { loadUserApiKey } from "@/lib/storage";
import {
  CEFRLevel,
  CustomRoleplayConfig,
  ListeningLesson,
  PlacementAnswerRecord,
  PlacementResult,
  ReadingLesson,
  RoleplayMessage,
  RoleplayScenarioId,
  TeacherFeedback,
  TutorMessage,
  VocabularyLesson,
  WritingEvaluation,
  WritingLesson,
} from "@/types";

const IS_STATIC_EXPORT = process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";

const PLACEHOLDER_KEYS = new Set([
  "",
  "tu_api_key_de_gemini_aqui",
  "your_api_key_here",
  "changeme",
  "replace_me",
]);

function isKeyValid(key?: string): boolean {
  const clean = (key || "").trim();
  return clean.length > 10 && !PLACEHOLDER_KEYS.has(clean.toLowerCase());
}

function stripJsonFences(text: string): string {
  const trimmed = text.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenceMatch) return fenceMatch[1].trim();
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

async function callBrowserGeminiJSON<T>(
  apiKey: string,
  systemPrompt: string,
  userPrompt: string
): Promise<{ data: T | null; error?: string }> {
  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      systemInstruction: systemPrompt,
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.7,
      },
    });
    const res = await model.generateContent(userPrompt);
    const parsed = JSON.parse(stripJsonFences(res.response.text())) as T;
    return { data: parsed };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Error de conexión";
    return { data: null, error: `No se pudo conectar con Gemini (${msg}).` };
  }
}

async function callBrowserGeminiText(
  apiKey: string,
  systemPrompt: string,
  history: { role: "user" | "model"; text: string }[],
  message: string
): Promise<{ text: string | null; error?: string }> {
  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      systemInstruction: systemPrompt,
      generationConfig: { temperature: 0.7 },
    });
    const chat = model.startChat({
      history: history.map((h) => ({ role: h.role, parts: [{ text: h.text }] })),
    });
    const res = await chat.sendMessage(message);
    return { text: res.response.text().trim() || null };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Error de conexión";
    return { text: null, error: `No se pudo conectar con Gemini (${msg}).` };
  }
}

function getHeadersWithUserKey(): HeadersInit {
  const userKey = loadUserApiKey();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (isKeyValid(userKey)) {
    headers["x-user-api-key"] = userKey;
  }
  return headers;
}

export async function fetchAIStatusClient(): Promise<{
  configured: boolean;
  model: string;
  staticMode: boolean;
}> {
  const userKey = loadUserApiKey();
  if (IS_STATIC_EXPORT) {
    return {
      configured: isKeyValid(userKey),
      model: "gemini-2.5-flash",
      staticMode: true,
    };
  }

  try {
    const res = await fetch("/api/status");
    const data = (await res.json()) as { configured?: boolean; model?: string };
    return {
      configured: Boolean(data.configured) || isKeyValid(userKey),
      model: data.model || "gemini-2.5-flash",
      staticMode: false,
    };
  } catch {
    return {
      configured: isKeyValid(userKey),
      model: "gemini-2.5-flash",
      staticMode: false,
    };
  }
}

function resolveTopicName(rawTopic: string): string {
  const trimmed = rawTopic.trim() || "Tecnología";
  const lower = trimmed.toLowerCase();
  if (
    lower === "aleatorio" ||
    lower === "sorpréndeme" ||
    lower === "sorprendeme"
  ) {
    return pickSurpriseTopic();
  }
  return trimmed;
}

export async function generateLessonClient(payload: {
  type: "reading" | "listening" | "vocabulary" | "writing" | "roleplay-setup";
  level: CEFRLevel;
  topic: string;
  format?: "dialogue" | "monologue";
}): Promise<{
  lesson?:
    | ReadingLesson
    | ListeningLesson
    | VocabularyLesson
    | WritingLesson
    | CustomRoleplayConfig;
  demoMode: boolean;
  notice?: string;
}> {
  if (!IS_STATIC_EXPORT) {
    const res = await fetch("/api/generate-lesson", {
      method: "POST",
      headers: getHeadersWithUserKey(),
      body: JSON.stringify(payload),
    });
    return (await res.json()) as {
      lesson?:
        | ReadingLesson
        | ListeningLesson
        | VocabularyLesson
        | WritingLesson
        | CustomRoleplayConfig;
      demoMode: boolean;
      notice?: string;
    };
  }

  // Static export (GitHub Pages): use personal browser API key or calibrated fallback
  const userKey = loadUserApiKey();
  const resolvedTopic = resolveTopicName(payload.topic);
  const format = payload.format === "monologue" ? "monologue" : "dialogue";

  if (!isKeyValid(userKey)) {
    if (payload.type === "reading") {
      return {
        lesson: getFallbackReading(payload.level, resolvedTopic),
        demoMode: true,
      };
    }
    if (payload.type === "listening") {
      return {
        lesson: getFallbackListening(payload.level, resolvedTopic, format),
        demoMode: true,
      };
    }
    if (payload.type === "writing") {
      return {
        lesson: getFallbackWriting(payload.level, resolvedTopic),
        demoMode: true,
      };
    }
    if (payload.type === "roleplay-setup") {
      return {
        lesson: getFallbackCustomRoleplay(payload.level, resolvedTopic),
        demoMode: true,
      };
    }
    return {
      lesson: getFallbackVocabulary(payload.level, resolvedTopic),
      demoMode: true,
    };
  }

  if (payload.type === "reading") {
    const ai = await callBrowserGeminiJSON<ReadingLesson>(
      userKey,
      "You are FluentAI, an expert English teacher generating structured JSON lessons.",
      buildReadingPrompt(payload.level, resolvedTopic)
    );
    if (ai.data?.paragraphs?.length && ai.data?.questions?.length) {
      return { lesson: { ...ai.data, level: payload.level }, demoMode: false };
    }
    return {
      lesson: getFallbackReading(payload.level, resolvedTopic),
      demoMode: true,
      notice: ai.error,
    };
  }

  if (payload.type === "listening") {
    const ai = await callBrowserGeminiJSON<ListeningLesson>(
      userKey,
      "You are FluentAI, an expert English listening coach generating structured JSON lessons.",
      buildListeningPrompt(payload.level, resolvedTopic, format)
    );
    if (ai.data?.lines?.length && ai.data?.questions?.length) {
      return {
        lesson: { ...ai.data, level: payload.level, format },
        demoMode: false,
      };
    }
    return {
      lesson: getFallbackListening(payload.level, resolvedTopic, format),
      demoMode: true,
      notice: ai.error,
    };
  }

  if (payload.type === "writing") {
    const ai = await callBrowserGeminiJSON<WritingLesson>(
      userKey,
      "You are FluentAI, an expert English writing instructor generating structured JSON tasks.",
      buildWritingPrompt(payload.level, resolvedTopic)
    );
    if (ai.data?.promptEn && ai.data?.title) {
      return { lesson: { ...ai.data, level: payload.level }, demoMode: false };
    }
    return {
      lesson: getFallbackWriting(payload.level, resolvedTopic),
      demoMode: true,
      notice: ai.error,
    };
  }

  if (payload.type === "roleplay-setup") {
    const ai = await callBrowserGeminiJSON<
      Omit<CustomRoleplayConfig, "id" | "isCustom" | "topic">
    >(
      userKey,
      "You are FluentAI, creating interactive English roleplay setups in valid JSON.",
      buildRoleplaySetupPrompt(payload.level, resolvedTopic)
    );
    if (ai.data?.openingLine && ai.data?.personaName) {
      return {
        lesson: {
          id: `custom-${Date.now()}`,
          isCustom: true,
          topic: resolvedTopic,
          titleEs: ai.data.titleEs || `Roleplay: ${resolvedTopic}`,
          subtitleEs:
            ai.data.subtitleEs || `Escenario sobre ${resolvedTopic}.`,
          personaName: ai.data.personaName,
          personaRoleEs: ai.data.personaRoleEs || "Interlocutor",
          badgeEs: ai.data.badgeEs || "Tema libre",
          goalEs:
            ai.data.goalEs || `Conversar sobre ${resolvedTopic}.`,
          openingLine: ai.data.openingLine,
          starterChips: Array.isArray(ai.data.starterChips)
            ? ai.data.starterChips
            : [],
        },
        demoMode: false,
      };
    }
    return {
      lesson: getFallbackCustomRoleplay(payload.level, resolvedTopic),
      demoMode: true,
      notice: ai.error,
    };
  }

  const ai = await callBrowserGeminiJSON<VocabularyLesson>(
    userKey,
    "You are FluentAI, an expert English vocabulary & grammar coach generating structured JSON lessons.",
    buildVocabularyPrompt(payload.level, resolvedTopic)
  );
  if (ai.data?.flashcards?.length && ai.data?.fillBlanks?.length) {
    return { lesson: { ...ai.data, level: payload.level }, demoMode: false };
  }
  return {
    lesson: getFallbackVocabulary(payload.level, resolvedTopic),
    demoMode: true,
    notice: ai.error,
  };
}

export async function evaluateWritingClient(payload: {
  level: CEFRLevel;
  topic: string;
  promptEn: string;
  targetKeywords: string[];
  text: string;
}): Promise<{
  evaluation?: WritingEvaluation;
  demoMode: boolean;
  notice?: string;
  error?: string;
}> {
  if (!IS_STATIC_EXPORT) {
    const res = await fetch("/api/evaluate-writing", {
      method: "POST",
      headers: getHeadersWithUserKey(),
      body: JSON.stringify(payload),
    });
    return (await res.json()) as {
      evaluation?: WritingEvaluation;
      demoMode: boolean;
      notice?: string;
      error?: string;
    };
  }

  const userKey = loadUserApiKey();
  if (!isKeyValid(userKey)) {
    return {
      evaluation: evaluateDemoWriting(
        payload.level,
        payload.topic,
        payload.targetKeywords,
        payload.text
      ),
      demoMode: true,
    };
  }

  const ai = await callBrowserGeminiJSON<WritingEvaluation>(
    userKey,
    "You are FluentAI's expert CEFR English Writing Examiner. Output valid JSON only.",
    buildWritingEvaluationPrompt(
      payload.level,
      payload.topic,
      payload.promptEn,
      payload.targetKeywords,
      payload.text
    )
  );

  if (ai.data && typeof ai.data.score === "number" && ai.data.correctedText) {
    return { evaluation: ai.data, demoMode: false };
  }

  return {
    evaluation: evaluateDemoWriting(
      payload.level,
      payload.topic,
      payload.targetKeywords,
      payload.text
    ),
    demoMode: true,
    notice: ai.error,
  };
}

export async function sendChatClient(payload: {
  mode: "tutor" | "roleplay";
  level: CEFRLevel;
  message: string;
  history: (TutorMessage | RoleplayMessage)[];
  scenario?: RoleplayScenarioId | string;
  customScenario?: {
    titleEs: string;
    personaName: string;
    personaRoleEs: string;
    topic: string;
  };
  pageContext?: string;
}): Promise<{
  reply?: string;
  feedback?: TeacherFeedback;
  demoMode: boolean;
  notice?: string;
  error?: string;
}> {
  if (!IS_STATIC_EXPORT) {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: getHeadersWithUserKey(),
      body: JSON.stringify(payload),
    });
    return (await res.json()) as {
      reply?: string;
      feedback?: TeacherFeedback;
      demoMode: boolean;
      notice?: string;
      error?: string;
    };
  }

  const userKey = loadUserApiKey();

  if (payload.mode === "roleplay") {
    const scenario = payload.scenario || "job-interview";
    const history = payload.history as RoleplayMessage[];
    if (!isKeyValid(userKey)) {
      const demo = generateDemoRoleplayTurn(
        scenario,
        payload.level,
        history,
        payload.message,
        payload.customScenario?.topic
      );
      return { ...demo, demoMode: true };
    }

    const ai = await callBrowserGeminiJSON<{
      reply: string;
      feedback: TeacherFeedback;
    }>(
      userKey,
      "You are FluentAI's bilingual Roleplay Partner & English Teacher. Output valid JSON only.",
      buildRoleplayPrompt(
        scenario,
        payload.level,
        history,
        payload.message,
        payload.customScenario
      )
    );

    if (ai.data?.reply && ai.data?.feedback) {
      return { ...ai.data, demoMode: false };
    }
    const demo = generateDemoRoleplayTurn(
      scenario,
      payload.level,
      history,
      payload.message,
      payload.customScenario?.topic
    );
    return { ...demo, demoMode: true, notice: ai.error };
  }

  // Tutor mode
  if (!isKeyValid(userKey)) {
    return {
      reply: generateDemoTutorResponse(
        payload.message,
        payload.level,
        payload.pageContext
      ),
      demoMode: true,
    };
  }

  const tutorHistory = (payload.history as TutorMessage[])
    .slice(-10)
    .map((m) => ({
      role: (m.role === "assistant" ? "model" : "user") as "user" | "model",
      text: m.content,
    }));

  const ai = await callBrowserGeminiText(
    userKey,
    buildTutorPrompt(payload.level, payload.pageContext),
    tutorHistory,
    payload.message
  );

  if (ai.text) {
    return { reply: ai.text, demoMode: false };
  }

  return {
    reply: generateDemoTutorResponse(
      payload.message,
      payload.level,
      payload.pageContext
    ),
    demoMode: true,
    notice: ai.error,
  };
}

export async function evaluatePlacementClient(
  answers: PlacementAnswerRecord[]
): Promise<{
  result: PlacementResult;
  demoMode: boolean;
  notice?: string;
}> {
  const baseline = computeDeterministicPlacement(answers);

  if (!IS_STATIC_EXPORT) {
    try {
      const res = await fetch("/api/placement-test", {
        method: "POST",
        headers: getHeadersWithUserKey(),
        body: JSON.stringify({ answers }),
      });
      const data = (await res.json()) as {
        result?: PlacementResult;
        demoMode?: boolean;
        notice?: string;
      };
      return {
        result: data.result || baseline,
        demoMode: Boolean(data.demoMode),
        notice: data.notice,
      };
    } catch {
      return { result: baseline, demoMode: true };
    }
  }

  const userKey = loadUserApiKey();
  if (!isKeyValid(userKey)) {
    return { result: baseline, demoMode: true };
  }

  const ai = await callBrowserGeminiJSON<Partial<PlacementResult>>(
    userKey,
    "You are an expert CEFR English assessment AI. Output valid JSON only.",
    buildPlacementEvaluationPrompt(answers, baseline)
  );

  if (!ai.data) {
    return { result: baseline, demoMode: true, notice: ai.error };
  }

  return {
    result: {
      ...baseline,
      strengths:
        Array.isArray(ai.data.strengths) && ai.data.strengths.length > 0
          ? ai.data.strengths.slice(0, 4)
          : baseline.strengths,
      weaknesses:
        Array.isArray(ai.data.weaknesses) && ai.data.weaknesses.length > 0
          ? ai.data.weaknesses.slice(0, 4)
          : baseline.weaknesses,
      summary:
        typeof ai.data.summary === "string" && ai.data.summary.trim().length > 10
          ? ai.data.summary.trim()
          : baseline.summary,
      recommendedFocus:
        typeof ai.data.recommendedFocus === "string" &&
        ai.data.recommendedFocus.trim().length > 5
          ? ai.data.recommendedFocus.trim()
          : baseline.recommendedFocus,
    },
    demoMode: false,
  };
}
