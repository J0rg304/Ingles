import { GoogleGenerativeAI } from "@google/generative-ai";

const PLACEHOLDER_KEYS = new Set([
  "",
  "tu_api_key_de_gemini_aqui",
  "your_api_key_here",
  "changeme",
  "replace_me",
]);

export function getAIModelName(): string {
  return process.env.AI_MODEL?.trim() || "gemini-2.5-flash";
}

export function getRawApiKey(): string {
  return process.env.AI_API_KEY?.trim() || "";
}

export function isValidApiKey(key?: string): boolean {
  const clean = (key || "").trim();
  return clean.length > 10 && !PLACEHOLDER_KEYS.has(clean.toLowerCase());
}

export function isAIConfigured(): boolean {
  return isValidApiKey(getRawApiKey());
}

export function resolveApiKey(overrideKey?: string): string {
  if (isAIConfigured()) return getRawApiKey();
  if (isValidApiKey(overrideKey)) return (overrideKey || "").trim();
  return "";
}

export function stripJsonFences(text: string): string {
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

export async function generateStructuredJSON<T>(
  systemPrompt: string,
  userPrompt: string,
  overrideApiKey?: string
): Promise<{ data: T | null; demoMode: boolean; error?: string }> {
  const apiKey = resolveApiKey(overrideApiKey);
  if (!apiKey) {
    return {
      data: null,
      demoMode: true,
      error: "AI_API_KEY no configurada en .env.local",
    };
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: getAIModelName(),
      systemInstruction: systemPrompt,
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.7,
      },
    });

    const result = await model.generateContent(userPrompt);
    const rawText = result.response.text();
    const cleaned = stripJsonFences(rawText);
    const parsed = JSON.parse(cleaned) as T;

    return {
      data: parsed,
      demoMode: false,
    };
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Error desconocido al consultar la IA";
    return {
      data: null,
      demoMode: true,
      error: `No se pudo conectar con Gemini (${msg}). Se activó el modo demo.`,
    };
  }
}

export async function generateTextResponse(
  systemPrompt: string,
  history: { role: "user" | "model"; text: string }[],
  message: string,
  overrideApiKey?: string
): Promise<{ text: string | null; demoMode: boolean; error?: string }> {
  const apiKey = resolveApiKey(overrideApiKey);
  if (!apiKey) {
    return {
      text: null,
      demoMode: true,
      error: "AI_API_KEY no configurada en .env.local",
    };
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: getAIModelName(),
      systemInstruction: systemPrompt,
      generationConfig: {
        temperature: 0.7,
      },
    });

    const chat = model.startChat({
      history: history.map((item) => ({
        role: item.role,
        parts: [{ text: item.text }],
      })),
    });

    const result = await chat.sendMessage(message);
    const text = result.response.text().trim();

    if (!text) {
      return {
        text: null,
        demoMode: true,
        error: "La respuesta de Gemini llegó vacía. Se activó el modo demo.",
      };
    }

    return {
      text,
      demoMode: false,
    };
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Error desconocido al consultar la IA";
    return {
      text: null,
      demoMode: true,
      error: `No se pudo conectar con Gemini (${msg}). Se activó el modo demo.`,
    };
  }
}
