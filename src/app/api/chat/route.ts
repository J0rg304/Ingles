import { NextRequest, NextResponse } from "next/server";
import {
  generateStructuredJSON,
  generateTextResponse,
  resolveApiKey,
} from "@/lib/ai";
import {
  generateDemoRoleplayTurn,
  generateDemoTutorResponse,
} from "@/lib/fallback-data";
import { buildRoleplayPrompt, buildTutorPrompt } from "@/lib/prompts";
import {
  CEFRLevel,
  RoleplayMessage,
  RoleplayScenarioId,
  TeacherFeedback,
  TutorMessage,
} from "@/types";

const VALID_LEVELS: CEFRLevel[] = ["A1", "A2", "B1", "B2", "C1"];

export async function POST(req: NextRequest) {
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
        { status: 400 }
      );
    }

    const userKey = req.headers.get("x-user-api-key")?.trim() || undefined;
    const hasKey = Boolean(resolveApiKey(userKey));

    if (mode === "roleplay") {
      const scenario = body?.scenario || "job-interview";
      const customScenario = body?.customScenario;
      const history = Array.isArray(body?.history)
        ? (body.history as RoleplayMessage[])
        : [];

      if (!hasKey) {
        const demo = generateDemoRoleplayTurn(
          scenario,
          level,
          history,
          message,
          customScenario?.topic
        );
        return NextResponse.json({
          reply: demo.reply,
          feedback: demo.feedback,
          demoMode: true,
        });
      }

      const aiResp = await generateStructuredJSON<{
        reply: string;
        feedback: TeacherFeedback;
      }>(
        "You are FluentAI's bilingual Roleplay Partner & English Teacher. Output valid JSON only.",
        buildRoleplayPrompt(scenario, level, history, message, customScenario),
        userKey
      );

      if (!aiResp.data || !aiResp.data.reply || !aiResp.data.feedback) {
        const demo = generateDemoRoleplayTurn(
          scenario,
          level,
          history,
          message,
          customScenario?.topic
        );
        return NextResponse.json({
          reply: demo.reply,
          feedback: demo.feedback,
          demoMode: true,
          notice: aiResp.error,
        });
      }

      return NextResponse.json({
        reply: aiResp.data.reply,
        feedback: aiResp.data.feedback,
        demoMode: false,
      });
    }

    // Tutor mode ("Pregúntale al Profe")
    if (!hasKey) {
      return NextResponse.json({
        reply: generateDemoTutorResponse(message, level, body?.pageContext),
        demoMode: true,
      });
    }

    const tutorHistory = Array.isArray(body?.history)
      ? (body.history as TutorMessage[]).slice(-10).map((m) => ({
          role: (m.role === "assistant" ? "model" : "user") as "user" | "model",
          text: m.content,
        }))
      : [];

    const aiResp = await generateTextResponse(
      buildTutorPrompt(level, body?.pageContext),
      tutorHistory,
      message,
      userKey
    );

    if (!aiResp.text) {
      return NextResponse.json({
        reply: generateDemoTutorResponse(message, level, body?.pageContext),
        demoMode: true,
        notice: aiResp.error,
      });
    }

    return NextResponse.json({
      reply: aiResp.text,
      demoMode: false,
    });
  } catch {
    return NextResponse.json(
      { error: "Ocurrió un error al procesar tu mensaje." },
      { status: 400 }
    );
  }
}
