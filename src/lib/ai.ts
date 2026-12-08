import { GoogleGenerativeAI } from "@google/generative-ai";

const PLACEHOLDER_KEYS = new Set([
  "",
  "tu_api_key_de_gemini_aqui",
  "your_api_key_here",
  "changeme",
  "replace_me",
]);

const DEFAULT_GROQ_ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_GROQ_MODEL = "llama-3.3-70b-versatile";
const OVH_ENDPOINT =
  "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions";
const POLLINATIONS_ENDPOINT = "https://text.pollinations.ai/openai";
const AI_TIMEOUT_MS = 28_000;

const FREE_PROVIDERS: {
  name: string;
  group: "ovh" | "pollinations";
  endpoint: string;
  model: string;
  sendJsonMode?: boolean;
}[] = [
  {
    name: "ovh-llama-3.3-70b",
    group: "ovh",
    endpoint: OVH_ENDPOINT,
    model: "Meta-Llama-3_3-70B-Instruct",
  },
  {
    name: "pollinations-free",
    group: "pollinations",
    endpoint: POLLINATIONS_ENDPOINT,
    model: "openai",
    sendJsonMode: true,
  },
  {
    name: "ovh-gpt-oss-20b",
    group: "ovh",
    endpoint: OVH_ENDPOINT,
    model: "gpt-oss-20b",
  },
];

const groupCooldownUntil: Record<"ovh" | "pollinations", number> = {
  ovh: 0,
  pollinations: 0,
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
  return {
    ready: true,
    provider: "ovh-free-pool",
    model: "Meta-Llama-3_3-70B-Instruct",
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

async function callOpenAICompatible(params: {
  endpoint: string;
  apiKey?: string;
  model: string;
  messages: OpenAIMessage[];
  sendJsonMode?: boolean;
}): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);

  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (params.apiKey) {
      headers.Authorization = `Bearer ${params.apiKey}`;
    }

    const bodyPayload: Record<string, unknown> = {
      model: params.model,
      messages: params.messages,
      temperature: 0.7,
      max_tokens: 1800,
    };

    if (params.sendJsonMode) {
      bodyPayload.jsonMode = true;
      bodyPayload.seed = Math.floor(Math.random() * 1_000_000);
    }

    const res = await fetch(params.endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(bodyPayload),
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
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

export async function generateStructuredJSON<T>(
  systemPrompt: string,
  userPrompt: string
): Promise<{
  data: T | null;
  provider: string;
  fallbackUsed: boolean;
  error?: string;
}> {
  // 1. Admin Gemini Key (if configured on server)
  if (isValidSecretKey(getGeminiKey())) {
    try {
      const genAI = new GoogleGenerativeAI(getGeminiKey());
      const model = genAI.getGenerativeModel({
        model: process.env.AI_MODEL?.trim() || "gemini-2.5-flash",
        systemInstruction: systemPrompt,
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.7,
        },
      });
      const result = await model.generateContent(userPrompt);
      const parsed = JSON.parse(stripJsonFences(result.response.text())) as T;
      return { data: parsed, provider: "gemini", fallbackUsed: false };
    } catch {
      // Fall through to free pool
    }
  }

  // 2. Admin Groq Key (if configured on server)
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
      const parsed = JSON.parse(stripJsonFences(content)) as T;
      return { data: parsed, provider: "groq", fallbackUsed: false };
    } catch {
      // Fall through to free pool
    }
  }

  // 3. Built-in Free Keyless Provider Pool (OVHcloud AI + Pollinations)
  const jsonSystem = `${systemPrompt}\nCRITICAL: Return ONLY a single valid JSON object. Do not include any explanatory text outside the JSON.`;
  const now = Date.now();
  const attemptedGroups = new Set<string>();
  let lastErr = "No se pudo conectar con los proveedores gratuitos.";

  for (const provider of FREE_PROVIDERS) {
    if (now < groupCooldownUntil[provider.group]) continue;
    if (attemptedGroups.has(provider.group)) continue;

    try {
      const content = await callOpenAICompatible({
        endpoint: provider.endpoint,
        model: provider.model,
        messages: [
          { role: "system", content: jsonSystem },
          { role: "user", content: userPrompt },
        ],
        sendJsonMode: provider.sendJsonMode,
      });
      const parsed = JSON.parse(stripJsonFences(content)) as T;
      return { data: parsed, provider: provider.name, fallbackUsed: false };
    } catch (err) {
      lastErr = err instanceof Error ? err.message : "Error de proveedor";
      if (lastErr.includes("429") || lastErr.includes("402")) {
        groupCooldownUntil[provider.group] = Date.now() + 25_000;
        attemptedGroups.add(provider.group);
      }
    }
  }

  return {
    data: null,
    provider: "local-fallback",
    fallbackUsed: true,
    error: lastErr,
  };
}

export async function generateTextResponse(
  systemPrompt: string,
  history: { role: "user" | "model"; text: string }[],
  message: string
): Promise<{
  text: string | null;
  provider: string;
  fallbackUsed: boolean;
  error?: string;
}> {
  // 1. Admin Gemini Key (if configured on server)
  if (isValidSecretKey(getGeminiKey())) {
    try {
      const genAI = new GoogleGenerativeAI(getGeminiKey());
      const model = genAI.getGenerativeModel({
        model: process.env.AI_MODEL?.trim() || "gemini-2.5-flash",
        systemInstruction: systemPrompt,
        generationConfig: { temperature: 0.7 },
      });
      const chat = model.startChat({
        history: history.map((item) => ({
          role: item.role,
          parts: [{ text: item.text }],
        })),
      });
      const result = await chat.sendMessage(message);
      const text = result.response.text().trim();
      if (text) {
        return { text, provider: "gemini", fallbackUsed: false };
      }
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

  // 2. Admin Groq Key (if configured on server)
  if (isValidSecretKey(getGroqKey())) {
    try {
      const text = await callOpenAICompatible({
        endpoint: DEFAULT_GROQ_ENDPOINT,
        apiKey: getGroqKey(),
        model: process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL,
        messages: openAiHistory,
      });
      return { text, provider: "groq", fallbackUsed: false };
    } catch {
      // Fall through
    }
  }

  // 3. Built-in Free Keyless Provider Pool
  const now = Date.now();
  const attemptedGroups = new Set<string>();
  let lastErr = "No se pudo conectar con los proveedores gratuitos.";

  for (const provider of FREE_PROVIDERS) {
    if (now < groupCooldownUntil[provider.group]) continue;
    if (attemptedGroups.has(provider.group)) continue;

    try {
      const text = await callOpenAICompatible({
        endpoint: provider.endpoint,
        model: provider.model,
        messages: openAiHistory,
      });
      return { text, provider: provider.name, fallbackUsed: false };
    } catch (err) {
      lastErr = err instanceof Error ? err.message : "Error de proveedor";
      if (lastErr.includes("429") || lastErr.includes("402")) {
        groupCooldownUntil[provider.group] = Date.now() + 25_000;
        attemptedGroups.add(provider.group);
      }
    }
  }

  return {
    text: null,
    provider: "local-fallback",
    fallbackUsed: true,
    error: lastErr,
  };
}
