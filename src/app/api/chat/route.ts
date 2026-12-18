import { NextRequest, NextResponse } from "next/server";
import { generateStructuredJSON, generateTextResponse } from "@/lib/ai";
import { normalizeTeacherFeedback } from "@/lib/json-utils";
import { buildRoleplayPrompt, buildTutorPrompt } from "@/lib/prompts";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import {
  CEFRLevel,
  RoleplayMessage,
  RoleplayScenarioId,
  TutorMessage,
} from "@/types";

export const dynamic = "force-dynamic";

const VALID_LEVELS: CEFRLevel[] = ["A1", "A2", "B1", "B2", "C1"];
const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" };

export async function POST(req: NextRequest) {
  const limit = checkRateLimit(req);
  if (!limit.allowed) {
    return rateLimitResponse(limit.retryAfterSec);
  }

  try {
    const body = (await req.json()) as {
      mode?: "tutor" | "roleplay";
      level?: CEFRLevel;
      message?: string;
      history?: (TutorMessage | RoleplayMessage)[];
      scenario?: RoleplayScenarioId | string;
      customScenario?: {
        titleEs: string;
        personaName: string;
        personaRoleEs: string;
        topic: string;
      };
      pageContext?: string;
    };

    const mode = body?.mode === "roleplay" ? "roleplay" : "tutor";
    const level: CEFRLevel = VALID_LEVELS.includes(body?.level as CEFRLevel)
      ? (body.level as CEFRLevel)
      : "B1";
    const message = (body?.message || "").trim();

    if (!message) {
      return NextResponse.json(
        { error: "El mensaje no puede estar vacío." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    if (mode === "roleplay") {
      const scenario = body?.scenario || "job-interview";
      const customScenario = body?.customScenario;
      const history = Array.isArray(body?.history)
        ? (body.history as RoleplayMessage[])
        : [];

      const aiResp = await generateStructuredJSON<{
        reply?: string;
        feedback?: unknown;
      }>(
        "You are FluentAI's bilingual Roleplay Partner & English Teacher. Output valid JSON only.",
        buildRoleplayPrompt(scenario, level, history, message, customScenario)
      );

      if (!aiResp.data || typeof aiResp.data.reply !== "string" || !aiResp.data.reply.trim()) {
        const status = aiResp.retryAfterSec ? 429 : 503;
        return NextResponse.json(
          {
            error:
              aiResp.error ||
              "La IA está ocupada en este momento. Intenta reenviar tu mensaje.",
            retryAfterSec: aiResp.retryAfterSec || 10,
          },
          { status, headers: NO_STORE_HEADERS }
        );
      }

      return NextResponse.json(
        {
          reply: aiResp.data.reply.trim(),
          feedback: normalizeTeacherFeedback(aiResp.data.feedback, message),
          provider: aiResp.provider,
        },
        { headers: NO_STORE_HEADERS }
      );
    }

    // Tutor mode ("Pregúntale al Profe")
    const tutorHistory = Array.isArray(body?.history)
      ? (body.history as TutorMessage[]).slice(-10).map((m) => ({
          role: (m.role === "assistant" ? "model" : "user") as "user" | "model",
          text: m.content,
        }))
      : [];

    const aiResp = await generateTextResponse(
      buildTutorPrompt(level, body?.pageContext),
      tutorHistory,
      message
    );

    if (!aiResp.text) {
      const status = aiResp.retryAfterSec ? 429 : 503;
      return NextResponse.json(
        {
          error:
            aiResp.error ||
            "El Profe IA está ocupado un momento. Inténtalo de nuevo en unos segundos.",
          retryAfterSec: aiResp.retryAfterSec || 10,
        },
        { status, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(
      {
        reply: aiResp.text,
        provider: aiResp.provider,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { error: "Ocurrió un error al procesar tu mensaje." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }
}
