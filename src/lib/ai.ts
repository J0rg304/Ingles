import { GoogleGenerativeAI } from "@google/generative-ai";
import { safeParseAIJson } from "@/lib/json-utils";

const PLACEHOLDER_KEYS = new Set([
  "",
  "tu_api_key_de_gemini_aqui",
  "your_api_key_here",
  "changeme",
  "replace_me",
]);

const DEFAULT_GROQ_ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_GROQ_MODEL = "llama-3.3-70b-versatile";
const DEFAULT_OPENROUTER_ENDPOINT =
  "https://openrouter.ai/api/v1/chat/completions";
const DEFAULT_OPENROUTER_MODEL = "meta-llama/llama-3.3-70b-instruct:free";
const KILO_ENDPOINT = "https://ai-gateway.kilo.ai/api/v1/chat/completions";
const POLLINATIONS_ENDPOINT = "https://text.pollinations.ai/openai";
const AIHORDE_ASYNC_URL = "https://aihorde.net/api/v2/generate/text/async";
const AIHORDE_STATUS_URL = "https://aihorde.net/api/v2/generate/text/status";
const AI_TIMEOUT_MS = 28_000;

const FREE_PROVIDERS: {
  name: string;
  group: "kilo" | "pollinations" | "aihorde";
  endpoint: string;
  model: string;
  sendJsonMode?: boolean;
  disableReasoning?: boolean;
}[] = [
  {
    name: "kilo-nemotron-lightning",
    group: "kilo",
    endpoint: KILO_ENDPOINT,
    model: "nvidia/nemotron-3.5-lightning:free",
    disableReasoning: true,
  },
  {
    name: "pollinations-free",
    group: "pollinations",
    endpoint: POLLINATIONS_ENDPOINT,
    model: "openai",
    sendJsonMode: true,
  },
  {
    name: "aihorde-free",
    group: "aihorde",
    endpoint: AIHORDE_ASYNC_URL,
    model: "aihorde-anonymous",
  },
];

const groupCooldownUntil: Record<"kilo" | "pollinations" | "aihorde", number> = {
  kilo: 0,
  pollinations: 0,
  aihorde: 0,
};

export function isValidSecretKey(key?: string): boolean {
  const clean = (key || "").trim();
  return clean.length > 10 && !PLACEHOLDER_KEYS.has(clean.toLowerCase());
}

function getGeminiKey(): string {
  return process.env.AI_API_KEY?.trim() || "";
}

function getGroqKey(): string {
  return process.env.GROQ_API_KEY?.trim() || "";
}

function getOpenRouterKey(): string {
  return process.env.OPENROUTER_API_KEY?.trim() || "";
}

export function getActiveProviderInfo(): {
  ready: boolean;
  provider: string;
  model: string;
} {
  if (isValidSecretKey(getGeminiKey())) {
    return {
      ready: true,
      provider: "gemini",
      model: process.env.AI_MODEL?.trim() || "gemini-2.5-flash",
    };
  }
  if (isValidSecretKey(getGroqKey())) {
    return {
      ready: true,
      provider: "groq",
      model: process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL,
    };
  }
  if (isValidSecretKey(getOpenRouterKey())) {
    return {
      ready: true,
      provider: "openrouter",
      model: process.env.OPENROUTER_MODEL?.trim() || DEFAULT_OPENROUTER_MODEL,
    };
  }
  return {
    ready: true,
    provider: "kilo-pollinations-horde-free",
    model: "kilo-auto/free",
  };
}

export function stripJsonFences(text: string): string {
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

interface OpenAIMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

class ProviderHttpError extends Error {
  status: number;
  retryAfterSec?: number;

  constructor(status: number, message: string, retryAfterSec?: number) {
    super(message);
    this.status = status;
    this.retryAfterSec = retryAfterSec;
  }
}

function parseRetrySeconds(text: string, retryHeader: string | null): number {
  if (retryHeader) {
    const num = Number(retryHeader);
    if (Number.isFinite(num) && num > 0) return Math.ceil(num);
  }
  const match = text.match(/Retry after (\d+)s/i);
  if (match) return Math.max(1, Number(match[1]));
  return 15;
}

async function callOpenAICompatible(params: {
  endpoint: string;
  apiKey?: string;
  model: string;
  messages: OpenAIMessage[];
  sendJsonMode?: boolean;
  disableReasoning?: boolean;
}): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);

  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    };
    if (params.apiKey) {
      headers.Authorization = `Bearer ${params.apiKey}`;
    }

    const bodyPayload: Record<string, unknown> = {
      model: params.model,
      messages: params.messages,
      temperature: 0.85,
      max_tokens: 3000,
    };

    if (params.sendJsonMode) {
      bodyPayload.jsonMode = true;
      bodyPayload.seed = Math.floor(Math.random() * 10_000_000);
    }

    if (params.disableReasoning) {
      bodyPayload.reasoning = { enabled: false };
    }

    const res = await fetch(params.endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(bodyPayload),
      cache: "no-store",
      signal: controller.signal,
    });

    if (!res.ok) {
      const errTxt = await res.text().catch(() => "");
      const retrySec =
        res.status === 429 || res.status === 402
          ? parseRetrySeconds(errTxt, res.headers.get("retry-after"))
          : undefined;
      throw new ProviderHttpError(
        res.status,
        `HTTP ${res.status}`,
        retrySec
      );
    }

    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };

    const content = data?.choices?.[0]?.message?.content?.trim();
    if (!content) {
      throw new Error("Respuesta vacía del proveedor de IA");
    }
    return content;
  } finally {
    clearTimeout(timer);
  }
}

async function callAiHorde(messages: OpenAIMessage[]): Promise<string> {
  const prompt =
    messages.map((m) => `<|im_start|>${m.role}\n${m.content}<|im_end|>`).join("\n") +
    "\n<|im_start|>assistant\n";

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
    const errTxt = await submitRes.text().catch(() => "");
    const retrySec =
      submitRes.status === 429
        ? parseRetrySeconds(errTxt, submitRes.headers.get("retry-after"))
        : undefined;
    throw new ProviderHttpError(submitRes.status, `AI Horde HTTP ${submitRes.status}`, retrySec);
  }

  const submitted = (await submitRes.json()) as { id?: string };
  if (!submitted.id) {
    throw new Error("AI Horde no devolvió ID de tarea");
  }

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
    if (statusData.faulted) {
      throw new Error("AI Horde generation faulted");
    }
    if (statusData.done) {
      const raw = statusData.generations?.[0]?.text || "";
      const cleaned = raw
        .replace(/<think>[\s\S]*?<\/think>/gi, "")
        .replace(/<\|im_end\|>/g, "")
        .trim();
      if (cleaned) return cleaned;
      throw new Error("Respuesta vacía de AI Horde");
    }
  }
  throw new Error("Tiempo de espera agotado en AI Horde");
}

async function runFreePool<T>(
  runner: (provider: (typeof FREE_PROVIDERS)[number]) => Promise<T>
): Promise<{
  value: T | null;
  provider: string;
  error?: string;
  retryAfterSec?: number;
}> {
  const attemptPass = async () => {
    const now = Date.now();
    const attemptedGroups = new Set<string>();
    let lastErr = "Los proveedores gratuitos de IA están ocupados.";
    let minWaitSec = 15;

    for (const provider of FREE_PROVIDERS) {
      if (now < groupCooldownUntil[provider.group]) {
        const rem = Math.ceil((groupCooldownUntil[provider.group] - now) / 1000);
        minWaitSec = Math.min(minWaitSec, Math.max(1, rem));
        continue;
      }
      if (attemptedGroups.has(provider.group)) continue;

      try {
        const value = await runner(provider);
        return { value, provider: provider.name };
      } catch (err) {
        console.warn("[FluentAI AI]", provider.name, err instanceof Error ? err.message : err);
        if (err instanceof ProviderHttpError && (err.status === 429 || err.status === 402)) {
          const waitSec = Math.min(45, err.retryAfterSec || 15);
          groupCooldownUntil[provider.group] = Date.now() + waitSec * 1000;
          minWaitSec = Math.min(minWaitSec, waitSec);
          attemptedGroups.add(provider.group);
          lastErr = `Límite temporal alcanzado en el proveedor gratuito (espera ~${waitSec}s).`;
        } else {
          lastErr = err instanceof Error ? err.message : "Error de proveedor";
        }
      }
    }

    return { value: null, provider: "none", error: lastErr, retryAfterSec: minWaitSec };
  };

  const first = await attemptPass();
  if (first.value !== null) return first;

  // If cooldown is very short (<= 6s), wait briefly once and retry automatically
  if (first.retryAfterSec && first.retryAfterSec <= 6) {
    await new Promise((r) => setTimeout(r, (first.retryAfterSec! + 1) * 1000));
    return attemptPass();
  }

  return first;
}

export async function generateStructuredJSON<T>(
  systemPrompt: string,
  userPrompt: string
): Promise<{
  data: T | null;
  provider: string;
  error?: string;
  retryAfterSec?: number;
}> {
  // 1. Admin Gemini Key
  if (isValidSecretKey(getGeminiKey())) {
    try {
      const genAI = new GoogleGenerativeAI(getGeminiKey());
      const model = genAI.getGenerativeModel({
        model: process.env.AI_MODEL?.trim() || "gemini-2.5-flash",
        systemInstruction: systemPrompt,
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.85,
        },
      });
      const result = await model.generateContent(userPrompt);
      const parsed = safeParseAIJson<T>(result.response.text());
      if (parsed) return { data: parsed, provider: "gemini" };
    } catch {
      // Fall through
    }
  }

  // 2. Admin Groq Key
  if (isValidSecretKey(getGroqKey())) {
    try {
      const content = await callOpenAICompatible({
        endpoint: DEFAULT_GROQ_ENDPOINT,
        apiKey: getGroqKey(),
        model: process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      });
      const parsed = safeParseAIJson<T>(content);
      if (parsed) return { data: parsed, provider: "groq" };
    } catch {
      // Fall through
    }
  }

  // 3. Admin OpenRouter Key
  if (isValidSecretKey(getOpenRouterKey())) {
    try {
      const content = await callOpenAICompatible({
        endpoint: DEFAULT_OPENROUTER_ENDPOINT,
        apiKey: getOpenRouterKey(),
        model: process.env.OPENROUTER_MODEL?.trim() || DEFAULT_OPENROUTER_MODEL,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      });
      const parsed = safeParseAIJson<T>(content);
      if (parsed) return { data: parsed, provider: "openrouter" };
    } catch {
      // Fall through
    }
  }

  // 4. Built-in Free Keyless Provider Pool
  const jsonSystem = `${systemPrompt}\nCRITICAL: Return ONLY a single valid JSON object. Do not include any explanatory text outside the JSON.`;
  const res = await runFreePool<T>(async (provider) => {
    const msgs: OpenAIMessage[] = [
      { role: "system", content: jsonSystem },
      { role: "user", content: userPrompt },
    ];
    const content =
      provider.group === "aihorde"
        ? await callAiHorde(msgs)
        : await callOpenAICompatible({
            endpoint: provider.endpoint,
            model: provider.model,
            messages: msgs,
            sendJsonMode: provider.sendJsonMode,
            disableReasoning: provider.disableReasoning,
          });
    const parsed = safeParseAIJson<T>(content);
    if (!parsed) {
      throw new Error("Formato JSON inválido del proveedor de IA");
    }
    return parsed;
  });

  return {
    data: res.value,
    provider: res.provider,
    error: res.error,
    retryAfterSec: res.retryAfterSec,
  };
}

export async function generateTextResponse(
  systemPrompt: string,
  history: { role: "user" | "model"; text: string }[],
  message: string
): Promise<{
  text: string | null;
  provider: string;
  error?: string;
  retryAfterSec?: number;
}> {
  if (isValidSecretKey(getGeminiKey())) {
    try {
      const genAI = new GoogleGenerativeAI(getGeminiKey());
      const model = genAI.getGenerativeModel({
        model: process.env.AI_MODEL?.trim() || "gemini-2.5-flash",
        systemInstruction: systemPrompt,
        generationConfig: { temperature: 0.8 },
      });
      const chat = model.startChat({
        history: history.map((item) => ({
          role: item.role,
          parts: [{ text: item.text }],
        })),
      });
      const result = await chat.sendMessage(message);
      const text = result.response.text().trim();
      if (text) return { text, provider: "gemini" };
    } catch {
      // Fall through
    }
  }

  const openAiHistory: OpenAIMessage[] = [
    { role: "system", content: systemPrompt },
    ...history.map((h) => ({
      role: (h.role === "model" ? "assistant" : "user") as "assistant" | "user",
      content: h.text,
    })),
    { role: "user", content: message },
  ];

  if (isValidSecretKey(getGroqKey())) {
    try {
      const text = await callOpenAICompatible({
        endpoint: DEFAULT_GROQ_ENDPOINT,
        apiKey: getGroqKey(),
        model: process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL,
        messages: openAiHistory,
      });
      return { text, provider: "groq" };
    } catch {
      // Fall through
    }
  }

  if (isValidSecretKey(getOpenRouterKey())) {
    try {
      const text = await callOpenAICompatible({
        endpoint: DEFAULT_OPENROUTER_ENDPOINT,
        apiKey: getOpenRouterKey(),
        model: process.env.OPENROUTER_MODEL?.trim() || DEFAULT_OPENROUTER_MODEL,
        messages: openAiHistory,
      });
      return { text, provider: "openrouter" };
    } catch {
      // Fall through
    }
  }

  const res = await runFreePool<string>(async (provider) => {
    if (provider.group === "aihorde") {
      return callAiHorde(openAiHistory);
    }
    return callOpenAICompatible({
      endpoint: provider.endpoint,
      model: provider.model,
      messages: openAiHistory,
      disableReasoning: provider.disableReasoning,
    });
  });

  return {
    text: res.value,
    provider: res.provider,
    error: res.error,
    retryAfterSec: res.retryAfterSec,
  };
}
