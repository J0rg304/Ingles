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
const OVH_ENDPOINT =
  "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions";
const POLLINATIONS_ENDPOINT = "https://text.pollinations.ai/openai";
const CLIENT_TIMEOUT_MS = 28_000;
const CLIENT_RATE_WINDOW_MS = 60_000;
const CLIENT_RATE_MAX = 30;
const clientCallTimestamps: number[] = [];

const FREE_BROWSER_PROVIDERS: {
  group: "ovh" | "pollinations";
  endpoint: string;
  model: string;
  sendJsonMode?: boolean;
}[] = [
  { group: "ovh", endpoint: OVH_ENDPOINT, model: "Meta-Llama-3_3-70B-Instruct" },
  {
    group: "pollinations",
    endpoint: POLLINATIONS_ENDPOINT,
    model: "openai",
    sendJsonMode: true,
  },
  { group: "ovh", endpoint: OVH_ENDPOINT, model: "gpt-oss-20b" },
];

const browserGroupCooldown: Record<"ovh" | "pollinations", number> = {
  ovh: 0,
  pollinations: 0,
};

function checkClientRateLimit(): string | null {
  const now = Date.now();
  while (
    clientCallTimestamps.length > 0 &&
    clientCallTimestamps[0] <= now - CLIENT_RATE_WINDOW_MS
  ) {
    clientCallTimestamps.shift();
  }
  if (clientCallTimestamps.length >= CLIENT_RATE_MAX) {
    const retrySec = Math.max(
      1,
      Math.ceil((clientCallTimestamps[0] + CLIENT_RATE_WINDOW_MS - now) / 1000)
    );
    return `Has alcanzado el límite temporal de peticiones (30/min). Espera ${retrySec} segundos e inténtalo de nuevo.`;
  }
  clientCallTimestamps.push(now);
  return null;
}

function stripJsonFences(text: string): string {
  const trimmed = text.trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenceMatch) return fenceMatch[1].trim();
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

async function callFreeBrowserPool(params: {
  messages: { role: "system" | "user" | "assistant"; content: string }[];
  jsonMode: boolean;
}): Promise<string | null> {
  const now = Date.now();
  const attemptedGroups = new Set<string>();

  for (const prov of FREE_BROWSER_PROVIDERS) {
    if (now < browserGroupCooldown[prov.group]) continue;
    if (attemptedGroups.has(prov.group)) continue;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);
    try {
      const bodyPayload: Record<string, unknown> = {
        model: prov.model,
        messages: params.messages,
        temperature: 0.7,
        max_tokens: 1800,
      };
      if (params.jsonMode && prov.sendJsonMode) {
        bodyPayload.jsonMode = true;
        bodyPayload.seed = Math.floor(Math.random() * 1_000_000);
      }

      const res = await fetch(prov.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyPayload),
        signal: controller.signal,
      });
      if (!res.ok) {
        if (res.status === 429 || res.status === 402) {
          browserGroupCooldown[prov.group] = Date.now() + 25_000;
          attemptedGroups.add(prov.group);
        }
        continue;
      }

      const data = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const content = data?.choices?.[0]?.message?.content?.trim();
      if (content) return content;
    } catch {
      // Try next provider in pool
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

async function callFreeBrowserJSON<T>(
  systemPrompt: string,
  userPrompt: string
): Promise<T | null> {
  const raw = await callFreeBrowserPool({
    messages: [
      {
        role: "system",
        content: `${systemPrompt}\nCRITICAL: Return ONLY a single valid JSON object. Do not include commentary outside JSON.`,
      },
      { role: "user", content: userPrompt },
    ],
    jsonMode: true,
  });
  if (!raw) return null;
  try {
    return JSON.parse(stripJsonFences(raw)) as T;
  } catch {
    return null;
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
  error?: string;
}> {
  if (!IS_STATIC_EXPORT) {
    const res = await fetch("/api/generate-lesson", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as {
      lesson?:
        | ReadingLesson
        | ListeningLesson
        | VocabularyLesson
        | WritingLesson
        | CustomRoleplayConfig;
      error?: string;
    };
    if (!res.ok && data.error) {
      return { error: data.error };
    }
    return { lesson: data.lesson };
  }

  const limitErr = checkClientRateLimit();
  if (limitErr) return { error: limitErr };

  const resolvedTopic = resolveTopicName(payload.topic);
  const format = payload.format === "monologue" ? "monologue" : "dialogue";

  if (payload.type === "reading") {
    const ai = await callFreeBrowserJSON<ReadingLesson>(
      "You are FluentAI, an expert English teacher generating structured JSON lessons.",
      buildReadingPrompt(payload.level, resolvedTopic)
    );
    if (ai?.paragraphs?.length && ai?.questions?.length) {
      return {
        lesson: {
          ...ai,
          level: payload.level,
          topic: ai.topic || resolvedTopic,
          estimatedMinutes: ai.estimatedMinutes || 4,
          keyVocabulary: Array.isArray(ai.keyVocabulary) ? ai.keyVocabulary : [],
        },
      };
    }
    return { lesson: getFallbackReading(payload.level, resolvedTopic) };
  }

  if (payload.type === "listening") {
    const ai = await callFreeBrowserJSON<ListeningLesson>(
      "You are FluentAI, an expert English listening coach generating structured JSON lessons.",
      buildListeningPrompt(payload.level, resolvedTopic, format)
    );
    if (ai?.lines?.length && ai?.questions?.length) {
      return {
        lesson: {
          ...ai,
          level: payload.level,
          format,
          topic: ai.topic || resolvedTopic,
        },
      };
    }
    return {
      lesson: getFallbackListening(payload.level, resolvedTopic, format),
    };
  }

  if (payload.type === "writing") {
    const ai = await callFreeBrowserJSON<WritingLesson>(
      "You are FluentAI, an expert English writing instructor generating structured JSON tasks.",
      buildWritingPrompt(payload.level, resolvedTopic)
    );
    if (ai?.promptEn && ai?.title) {
      return {
        lesson: {
          ...ai,
          level: payload.level,
          topic: ai.topic || resolvedTopic,
          targetKeywords: Array.isArray(ai.targetKeywords)
            ? ai.targetKeywords
            : [],
          tipsEs: Array.isArray(ai.tipsEs) ? ai.tipsEs : [],
        },
      };
    }
    return { lesson: getFallbackWriting(payload.level, resolvedTopic) };
  }

  if (payload.type === "roleplay-setup") {
    const ai = await callFreeBrowserJSON<
      Omit<CustomRoleplayConfig, "id" | "isCustom" | "topic">
    >(
      "You are FluentAI, creating interactive English roleplay setups in valid JSON.",
      buildRoleplaySetupPrompt(payload.level, resolvedTopic)
    );
    if (ai?.openingLine && ai?.personaName) {
      return {
        lesson: {
          id: `custom-${Date.now()}`,
          isCustom: true,
          topic: resolvedTopic,
          titleEs: ai.titleEs || `Roleplay: ${resolvedTopic}`,
          subtitleEs: ai.subtitleEs || `Escenario sobre ${resolvedTopic}.`,
          personaName: ai.personaName,
          personaRoleEs: ai.personaRoleEs || "Interlocutor",
          badgeEs: ai.badgeEs || "Tema libre",
          goalEs: ai.goalEs || `Conversar sobre ${resolvedTopic}.`,
          openingLine: ai.openingLine,
          starterChips: Array.isArray(ai.starterChips) ? ai.starterChips : [],
        },
      };
    }
    return { lesson: getFallbackCustomRoleplay(payload.level, resolvedTopic) };
  }

  const ai = await callFreeBrowserJSON<VocabularyLesson>(
    "You are FluentAI, an expert English vocabulary & grammar coach generating structured JSON lessons.",
    buildVocabularyPrompt(payload.level, resolvedTopic)
  );
  if (ai?.flashcards?.length && ai?.fillBlanks?.length) {
    return {
      lesson: {
        ...ai,
        level: payload.level,
        topic: ai.topic || resolvedTopic,
      },
    };
  }
  return { lesson: getFallbackVocabulary(payload.level, resolvedTopic) };
}

export async function evaluateWritingClient(payload: {
  level: CEFRLevel;
  topic: string;
  promptEn: string;
  targetKeywords: string[];
  text: string;
}): Promise<{
  evaluation?: WritingEvaluation;
  error?: string;
}> {
  if (!IS_STATIC_EXPORT) {
    const res = await fetch("/api/evaluate-writing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as {
      evaluation?: WritingEvaluation;
      error?: string;
    };
    if (!res.ok && data.error) {
      return { error: data.error };
    }
    return { evaluation: data.evaluation };
  }

  const limitErr = checkClientRateLimit();
  if (limitErr) return { error: limitErr };

  const ai = await callFreeBrowserJSON<WritingEvaluation>(
    "You are FluentAI's expert CEFR English Writing Examiner. Output valid JSON only.",
    buildWritingEvaluationPrompt(
      payload.level,
      payload.topic,
      payload.promptEn,
      payload.targetKeywords,
      payload.text
    )
  );

  if (ai && typeof ai.score === "number" && ai.correctedText && ai.nativeRewrite) {
    return {
      evaluation: {
        ...ai,
        score: Math.max(0, Math.min(10, Math.round(ai.score * 10) / 10)),
        correctedSegments:
          Array.isArray(ai.correctedSegments) && ai.correctedSegments.length > 0
            ? ai.correctedSegments
            : [{ text: ai.correctedText, type: "unchanged" }],
        errors: Array.isArray(ai.errors) ? ai.errors : [],
        strengthsEs: Array.isArray(ai.strengthsEs) ? ai.strengthsEs : [],
        improvementsEs: Array.isArray(ai.improvementsEs)
          ? ai.improvementsEs
          : [],
      },
    };
  }

  return {
    evaluation: evaluateDemoWriting(
      payload.level,
      payload.topic,
      payload.targetKeywords,
      payload.text
    ),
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
  error?: string;
}> {
  if (!IS_STATIC_EXPORT) {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as {
      reply?: string;
      feedback?: TeacherFeedback;
      error?: string;
    };
    if (!res.ok && data.error) {
      return { error: data.error };
    }
    return { reply: data.reply, feedback: data.feedback };
  }

  const limitErr = checkClientRateLimit();
  if (limitErr) return { error: limitErr };

  if (payload.mode === "roleplay") {
    const scenario = payload.scenario || "job-interview";
    const history = payload.history as RoleplayMessage[];
    const ai = await callFreeBrowserJSON<{
      reply: string;
      feedback: TeacherFeedback;
    }>(
      "You are FluentAI's bilingual Roleplay Partner & English Teacher. Output valid JSON only.",
      buildRoleplayPrompt(
        scenario,
        payload.level,
        history,
        payload.message,
        payload.customScenario
      )
    );

    if (ai?.reply && ai?.feedback) {
      return ai;
    }
    return generateDemoRoleplayTurn(
      scenario,
      payload.level,
      history,
      payload.message,
      payload.customScenario?.topic
    );
  }

  const tutorHistory = (payload.history as TutorMessage[]).slice(-10).map((m) => ({
    role: (m.role === "assistant" ? "assistant" : "user") as "assistant" | "user",
    content: m.content,
  }));

  const text = await callFreeBrowserPool({
    messages: [
      {
        role: "system",
        content: buildTutorPrompt(payload.level, payload.pageContext),
      },
      ...tutorHistory,
      { role: "user", content: payload.message },
    ],
    jsonMode: false,
  });

  if (text) {
    return { reply: text };
  }

  return {
    reply: generateDemoTutorResponse(
      payload.message,
      payload.level,
      payload.pageContext
    ),
  };
}

export async function evaluatePlacementClient(
  answers: PlacementAnswerRecord[]
): Promise<{
  result: PlacementResult;
}> {
  const baseline = computeDeterministicPlacement(answers);

  if (!IS_STATIC_EXPORT) {
    try {
      const res = await fetch("/api/placement-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const data = (await res.json()) as {
        result?: PlacementResult;
      };
      return {
        result: data.result || baseline,
      };
    } catch {
      return { result: baseline };
    }
  }

  const ai = await callFreeBrowserJSON<Partial<PlacementResult>>(
    "You are an expert CEFR English assessment AI. Output valid JSON only.",
    buildPlacementEvaluationPrompt(answers, baseline)
  );

  if (!ai) {
    return { result: baseline };
  }

  return {
    result: {
      ...baseline,
      strengths:
        Array.isArray(ai.strengths) && ai.strengths.length > 0
          ? ai.strengths.slice(0, 4)
          : baseline.strengths,
      weaknesses:
        Array.isArray(ai.weaknesses) && ai.weaknesses.length > 0
          ? ai.weaknesses.slice(0, 4)
          : baseline.weaknesses,
      summary:
        typeof ai.summary === "string" && ai.summary.trim().length > 10
          ? ai.summary.trim()
          : baseline.summary,
      recommendedFocus:
        typeof ai.recommendedFocus === "string" &&
        ai.recommendedFocus.trim().length > 5
          ? ai.recommendedFocus.trim()
          : baseline.recommendedFocus,
    },
  };
}
