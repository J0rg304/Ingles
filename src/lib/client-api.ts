import {
  computeDeterministicPlacement,
  pickSurpriseTopic,
} from "@/lib/fallback-data";
import {
  buildExamEvaluationPrompt,
  buildGrammarPrompt,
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
  GrammarLesson,
  ListeningLesson,
  OpenExamEvaluation,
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
const POLLINATIONS_ENDPOINT = "https://text.pollinations.ai/openai";
const AIHORDE_ASYNC_URL = "https://aihorde.net/api/v2/generate/text/async";
const AIHORDE_STATUS_URL = "https://aihorde.net/api/v2/generate/text/status";
const CLIENT_TIMEOUT_MS = 22_000;
const CLIENT_RATE_WINDOW_MS = 60_000;
const CLIENT_RATE_MAX = 30;
const clientCallTimestamps: number[] = [];

const FREE_BROWSER_PROVIDERS: {
  group: "pollinations" | "aihorde";
  endpoint: string;
  model: string;
  sendJsonMode?: boolean;
}[] = [
  {
    group: "pollinations",
    endpoint: POLLINATIONS_ENDPOINT,
    model: "openai",
    sendJsonMode: true,
  },
  {
    group: "aihorde",
    endpoint: AIHORDE_ASYNC_URL,
    model: "aihorde-anonymous",
  },
];

const browserGroupCooldown: Record<"pollinations" | "aihorde", number> = {
  pollinations: 0,
  aihorde: 0,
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

function parseRetrySeconds(text: string, header: string | null): number {
  if (header) {
    const num = Number(header);
    if (Number.isFinite(num) && num > 0) return Math.ceil(num);
  }
  const m = text.match(/Retry after (\d+)s/i);
  return m ? Math.max(1, Number(m[1])) : 15;
}

async function callAiHordeBrowser(
  messages: { role: "system" | "user" | "assistant"; content: string }[]
): Promise<{ text: string | null; waitSec?: number }> {
  const prompt =
    messages.map((m) => `<|im_start|>${m.role}\n${m.content}<|im_end|>`).join("\n") +
    "\n<|im_start|>assistant\n";
  try {
    const submitRes = await fetch(AIHORDE_ASYNC_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: "0000000000",
        "Client-Agent": "FluentAI:1.0:https://github.com/J0rg304/Ingles",
      },
      body: JSON.stringify({
        prompt,
        params: {
          max_length: 1400,
          max_context_length: 4096,
          temperature: 0.85,
        },
      }),
      cache: "no-store",
    });
    if (!submitRes.ok) {
      if (submitRes.status === 429) {
        const errTxt = await submitRes.text().catch(() => "");
        return {
          text: null,
          waitSec: Math.min(45, parseRetrySeconds(errTxt, submitRes.headers.get("retry-after"))),
        };
      }
      return { text: null };
    }
    const submitted = (await submitRes.json()) as { id?: string };
    if (!submitted.id) return { text: null };

    for (let i = 0; i < 10; i++) {
      await new Promise((r) => setTimeout(r, 1500));
      const statusRes = await fetch(`${AIHORDE_STATUS_URL}/${submitted.id}`, {
        cache: "no-store",
      });
      if (!statusRes.ok) continue;
      const statusData = (await statusRes.json()) as {
        done?: boolean;
        faulted?: boolean;
        generations?: { text?: string }[];
      };
      if (statusData.faulted) return { text: null };
      if (statusData.done) {
        const raw = statusData.generations?.[0]?.text || "";
        const cleaned = raw
          .replace(/<think>[\s\S]*?<\/think>/gi, "")
          .replace(/<\|im_end\|>/g, "")
          .trim();
        return { text: cleaned || null };
      }
    }
  } catch {
    return { text: null };
  }
  return { text: null };
}

async function callFreeBrowserPool(params: {
  messages: { role: "system" | "user" | "assistant"; content: string }[];
  jsonMode: boolean;
}): Promise<{ text: string | null; error?: string; retryAfterSec?: number }> {
  const attempt = async () => {
    const now = Date.now();
    const attemptedGroups = new Set<string>();
    let minWaitSec = 15;
    let lastErr =
      "Los proveedores de IA están ocupados en este momento. Pulsa Reintentar.";

    for (const prov of FREE_BROWSER_PROVIDERS) {
      if (now < browserGroupCooldown[prov.group]) {
        const rem = Math.ceil((browserGroupCooldown[prov.group] - now) / 1000);
        minWaitSec = Math.min(minWaitSec, Math.max(1, rem));
        continue;
      }
      if (attemptedGroups.has(prov.group)) continue;

      if (prov.group === "aihorde") {
        const horde = await callAiHordeBrowser(params.messages);
        if (horde.text) return { text: horde.text };
        if (horde.waitSec) {
          browserGroupCooldown.aihorde = Date.now() + horde.waitSec * 1000;
          minWaitSec = Math.min(minWaitSec, horde.waitSec);
        }
        attemptedGroups.add("aihorde");
        continue;
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);
      try {
        const bodyPayload: Record<string, unknown> = {
          model: prov.model,
          messages: params.messages,
          temperature: 0.85,
          max_tokens: 3000,
        };
        if (params.jsonMode && prov.sendJsonMode) {
          bodyPayload.jsonMode = true;
          bodyPayload.seed = Math.floor(Math.random() * 10_000_000);
        }

        const res = await fetch(prov.endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          cache: "no-store",
          body: JSON.stringify(bodyPayload),
          signal: controller.signal,
        });
        if (!res.ok) {
          if (res.status === 429 || res.status === 402) {
            const errTxt = await res.text().catch(() => "");
            const waitSec = Math.min(
              45,
              parseRetrySeconds(errTxt, res.headers.get("retry-after"))
            );
            browserGroupCooldown[prov.group] = Date.now() + waitSec * 1000;
            minWaitSec = Math.min(minWaitSec, waitSec);
            attemptedGroups.add(prov.group);
            lastErr = `Límite temporal en el motor gratuito (espera ~${waitSec}s).`;
          }
          continue;
        }

        const data = (await res.json()) as {
          choices?: { message?: { content?: string } }[];
        };
        const content = data?.choices?.[0]?.message?.content?.trim();
        if (content) return { text: content };
      } catch {
        // Try next provider
      } finally {
        clearTimeout(timer);
      }
    }
    return { text: null, error: lastErr, retryAfterSec: minWaitSec };
  };

  const first = await attempt();
  if (first.text) return first;
  if (first.retryAfterSec && first.retryAfterSec <= 6) {
    await new Promise((r) => setTimeout(r, (first.retryAfterSec! + 1) * 1000));
    return attempt();
  }
  return first;
}

async function callFreeBrowserJSON<T>(
  systemPrompt: string,
  userPrompt: string
): Promise<{ data: T | null; error?: string; retryAfterSec?: number }> {
  const res = await callFreeBrowserPool({
    messages: [
      {
        role: "system",
        content: `${systemPrompt}\nCRITICAL: Return ONLY a single valid JSON object. Do not include commentary outside JSON.`,
      },
      { role: "user", content: userPrompt },
    ],
    jsonMode: true,
  });
  if (!res.text) {
    return { data: null, error: res.error, retryAfterSec: res.retryAfterSec };
  }
  try {
    return { data: JSON.parse(stripJsonFences(res.text)) as T };
  } catch {
    return {
      data: null,
      error: "La IA devolvió un formato incompleto. Pulsa Reintentar.",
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
  type:
    | "reading"
    | "listening"
    | "vocabulary"
    | "writing"
    | "grammar"
    | "roleplay-setup";
  level: CEFRLevel;
  topic: string;
  grammarPoint?: string;
  format?: "dialogue" | "monologue";
}): Promise<{
  lesson?:
    | ReadingLesson
    | ListeningLesson
    | VocabularyLesson
    | WritingLesson
    | GrammarLesson
    | CustomRoleplayConfig;
  error?: string;
  retryAfterSec?: number;
}> {
  if (!IS_STATIC_EXPORT) {
    const res = await fetch("/api/generate-lesson", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      },
      cache: "no-store",
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as {
      lesson?:
        | ReadingLesson
        | ListeningLesson
        | VocabularyLesson
        | WritingLesson
        | GrammarLesson
        | CustomRoleplayConfig;
      error?: string;
      retryAfterSec?: number;
    };
    if (!res.ok || !data.lesson) {
      return {
        error:
          data.error ||
          "No se pudo generar contenido nuevo con IA. Pulsa Reintentar.",
        retryAfterSec: data.retryAfterSec,
      };
    }
    return { lesson: data.lesson };
  }

  const limitErr = checkClientRateLimit();
  if (limitErr) return { error: limitErr, retryAfterSec: 15 };

  const resolvedTopic = resolveTopicName(payload.topic);
  const format = payload.format === "monologue" ? "monologue" : "dialogue";

  if (payload.type === "reading") {
    const ai = await callFreeBrowserJSON<ReadingLesson>(
      "You are FluentAI, an expert English teacher generating structured JSON reading exams.",
      buildReadingPrompt(payload.level, resolvedTopic)
    );
    if (ai.data?.paragraphs?.length && ai.data?.questions?.length) {
      return {
        lesson: {
          ...ai.data,
          level: payload.level,
          topic: ai.data.topic || resolvedTopic,
          estimatedMinutes: ai.data.estimatedMinutes || 4,
          keyVocabulary: Array.isArray(ai.data.keyVocabulary)
            ? ai.data.keyVocabulary
            : [],
          openQuestions: Array.isArray(ai.data.openQuestions)
            ? ai.data.openQuestions
            : [
                {
                  id: "oq1",
                  question: `Explain in your own words the main idea about ${resolvedTopic} from this text.`,
                  guidanceEs:
                    "Responde en inglés con tus propias palabras según la lectura.",
                  minWords: 12,
                },
              ],
        },
      };
    }
    return {
      error: ai.error || "No se pudo generar la lectura. Pulsa Reintentar.",
      retryAfterSec: ai.retryAfterSec,
    };
  }

  if (payload.type === "listening") {
    const ai = await callFreeBrowserJSON<ListeningLesson>(
      "You are FluentAI, an expert English listening coach generating structured JSON exams.",
      buildListeningPrompt(payload.level, resolvedTopic, format)
    );
    if (ai.data?.lines?.length && ai.data?.questions?.length) {
      return {
        lesson: {
          ...ai.data,
          level: payload.level,
          format,
          topic: ai.data.topic || resolvedTopic,
          openQuestions: Array.isArray(ai.data.openQuestions)
            ? ai.data.openQuestions
            : [
                {
                  id: "loq1",
                  question: `Summarize in your own words what you heard about ${resolvedTopic}.`,
                  guidanceEs: "Escribe tu resumen en inglés según el audio.",
                  minWords: 12,
                },
              ],
        },
      };
    }
    return {
      error: ai.error || "No se pudo generar el audio. Pulsa Reintentar.",
      retryAfterSec: ai.retryAfterSec,
    };
  }

  if (payload.type === "grammar") {
    const grammarPoint =
      (payload.grammarPoint || "Past Simple vs Present Perfect").trim();
    const ai = await callFreeBrowserJSON<GrammarLesson>(
      "You are FluentAI, an expert English grammar instructor generating structured JSON lessons.",
      buildGrammarPrompt(payload.level, grammarPoint, resolvedTopic)
    );
    if (ai.data?.explanationEs && ai.data?.mcqQuestions?.length) {
      return {
        lesson: {
          ...ai.data,
          level: payload.level,
          grammarPoint: ai.data.grammarPoint || grammarPoint,
          topic: ai.data.topic || resolvedTopic,
          examples: Array.isArray(ai.data.examples) ? ai.data.examples : [],
          transformTasks: Array.isArray(ai.data.transformTasks)
            ? ai.data.transformTasks
            : [],
        },
      };
    }
    return {
      error:
        ai.error || "No se pudo generar la lección de gramática. Reintenta.",
      retryAfterSec: ai.retryAfterSec,
    };
  }

  if (payload.type === "writing") {
    const ai = await callFreeBrowserJSON<WritingLesson>(
      "You are FluentAI, an expert English writing instructor generating structured JSON tasks.",
      buildWritingPrompt(payload.level, resolvedTopic)
    );
    if (ai.data?.promptEn && ai.data?.title) {
      return {
        lesson: {
          ...ai.data,
          level: payload.level,
          topic: ai.data.topic || resolvedTopic,
          targetKeywords: Array.isArray(ai.data.targetKeywords)
            ? ai.data.targetKeywords
            : [],
          tipsEs: Array.isArray(ai.data.tipsEs) ? ai.data.tipsEs : [],
        },
      };
    }
    return {
      error: ai.error || "No se pudo generar la propuesta de Writing.",
      retryAfterSec: ai.retryAfterSec,
    };
  }

  if (payload.type === "roleplay-setup") {
    const ai = await callFreeBrowserJSON<
      Omit<CustomRoleplayConfig, "id" | "isCustom" | "topic">
    >(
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
          goalEs: ai.data.goalEs || `Conversar sobre ${resolvedTopic}.`,
          openingLine: ai.data.openingLine,
          starterChips: Array.isArray(ai.data.starterChips)
            ? ai.data.starterChips
            : [],
        },
      };
    }
    return {
      error: ai.error || "No se pudo crear el escenario de Roleplay.",
      retryAfterSec: ai.retryAfterSec,
    };
  }

  const ai = await callFreeBrowserJSON<VocabularyLesson>(
    "You are FluentAI, an expert English vocabulary coach generating structured JSON lessons.",
    buildVocabularyPrompt(payload.level, resolvedTopic)
  );
  if (ai.data?.flashcards?.length && ai.data?.fillBlanks?.length) {
    return {
      lesson: {
        ...ai.data,
        level: payload.level,
        topic: ai.data.topic || resolvedTopic,
        sentencePrompts: Array.isArray(ai.data.sentencePrompts)
          ? ai.data.sentencePrompts
          : ai.data.flashcards.slice(0, 3).map((fc, idx) => ({
              id: `sp-${idx + 1}`,
              targetWord: fc.word,
              meaningEs: fc.definitionEs,
              promptEs: `Escribe una frase original en inglés usando "${fc.word}".`,
            })),
      },
    };
  }
  return {
    error: ai.error || "No se pudo generar el vocabulario. Pulsa Reintentar.",
    retryAfterSec: ai.retryAfterSec,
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
  error?: string;
  retryAfterSec?: number;
}> {
  if (!IS_STATIC_EXPORT) {
    const res = await fetch("/api/evaluate-writing", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      },
      cache: "no-store",
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as {
      evaluation?: WritingEvaluation;
      error?: string;
      retryAfterSec?: number;
    };
    if (!res.ok || !data.evaluation) {
      return {
        error:
          data.error ||
          "No se pudo evaluar la redacción con IA. Pulsa Reintentar.",
        retryAfterSec: data.retryAfterSec,
      };
    }
    return { evaluation: data.evaluation };
  }

  const limitErr = checkClientRateLimit();
  if (limitErr) return { error: limitErr, retryAfterSec: 15 };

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

  if (
    ai.data &&
    typeof ai.data.score === "number" &&
    ai.data.correctedText &&
    ai.data.nativeRewrite
  ) {
    return {
      evaluation: {
        ...ai.data,
        score: Math.max(0, Math.min(10, Math.round(ai.data.score * 10) / 10)),
        correctedSegments:
          Array.isArray(ai.data.correctedSegments) &&
          ai.data.correctedSegments.length > 0
            ? ai.data.correctedSegments
            : [{ text: ai.data.correctedText, type: "unchanged" }],
        sentenceCorrections: Array.isArray(ai.data.sentenceCorrections)
          ? ai.data.sentenceCorrections
          : [],
        errors: Array.isArray(ai.data.errors) ? ai.data.errors : [],
        strengthsEs: Array.isArray(ai.data.strengthsEs)
          ? ai.data.strengthsEs
          : [],
        improvementsEs: Array.isArray(ai.data.improvementsEs)
          ? ai.data.improvementsEs
          : [],
      },
    };
  }

  return {
    error: ai.error || "No se pudo evaluar la redacción. Pulsa Reintentar.",
    retryAfterSec: ai.retryAfterSec,
  };
}

export async function evaluateExamClient(payload: {
  module: "reading" | "listening" | "grammar" | "vocabulary";
  level: CEFRLevel;
  sourceTitle: string;
  sourceText: string;
  items: {
    id: string;
    question: string;
    userAnswer: string;
    targetRule?: string;
  }[];
}): Promise<{
  evaluation?: OpenExamEvaluation;
  error?: string;
  retryAfterSec?: number;
}> {
  if (!IS_STATIC_EXPORT) {
    const res = await fetch("/api/evaluate-exam", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      },
      cache: "no-store",
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as {
      evaluation?: OpenExamEvaluation;
      error?: string;
      retryAfterSec?: number;
    };
    if (!res.ok || !data.evaluation) {
      return {
        error:
          data.error ||
          "No se pudieron corregir tus respuestas escritas. Pulsa Reintentar.",
        retryAfterSec: data.retryAfterSec,
      };
    }
    return { evaluation: data.evaluation };
  }

  const limitErr = checkClientRateLimit();
  if (limitErr) return { error: limitErr, retryAfterSec: 15 };

  const ai = await callFreeBrowserJSON<OpenExamEvaluation>(
    "You are FluentAI's expert bilingual English examiner. Output valid JSON only.",
    buildExamEvaluationPrompt(payload)
  );

  if (ai.data && Array.isArray(ai.data.items) && ai.data.items.length > 0) {
    return { evaluation: ai.data };
  }

  return {
    error:
      ai.error || "No se pudieron corregir tus respuestas. Pulsa Reintentar.",
    retryAfterSec: ai.retryAfterSec,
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
  retryAfterSec?: number;
}> {
  if (!IS_STATIC_EXPORT) {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      },
      cache: "no-store",
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as {
      reply?: string;
      feedback?: TeacherFeedback;
      error?: string;
      retryAfterSec?: number;
    };
    if (!res.ok) {
      return {
        error: data.error || "La IA está ocupada. Reintenta.",
        retryAfterSec: data.retryAfterSec,
      };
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

    if (ai.data?.reply && ai.data?.feedback) {
      return ai.data;
    }
    return {
      error:
        ai.error ||
        "La IA no pudo responder tu turno ahora. Intenta enviar de nuevo.",
      retryAfterSec: ai.retryAfterSec,
    };
  }

  const tutorHistory = (payload.history as TutorMessage[])
    .slice(-10)
    .map((m) => ({
      role: (m.role === "assistant" ? "assistant" : "user") as
        | "assistant"
        | "user",
      content: m.content,
    }));

  const res = await callFreeBrowserPool({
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

  if (res.text) {
    return { reply: res.text };
  }

  return {
    error:
      res.error ||
      "El Profe IA está ocupado un momento. Inténtalo de nuevo en unos segundos.",
    retryAfterSec: res.retryAfterSec,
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
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
        },
        cache: "no-store",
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

  if (!ai.data) {
    return { result: baseline };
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
        typeof ai.data.summary === "string" &&
        ai.data.summary.trim().length > 10
          ? ai.data.summary.trim()
          : baseline.summary,
      recommendedFocus:
        typeof ai.data.recommendedFocus === "string" &&
        ai.data.recommendedFocus.trim().length > 5
          ? ai.data.recommendedFocus.trim()
          : baseline.recommendedFocus,
    },
  };
}
