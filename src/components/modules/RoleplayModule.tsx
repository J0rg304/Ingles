"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  Lightbulb,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  Plane,
  RefreshCw,
  Send,
  Sparkles,
  Users,
  Utensils,
  Volume2,
} from "lucide-react";
import { AIErrorCard } from "@/components/shared/AIErrorCard";
import { LessonSkeleton } from "@/components/shared/LessonSkeleton";
import { TopicSelector } from "@/components/shared/TopicSelector";
import { useApp } from "@/context/AppContext";
import { generateLessonClient, sendChatClient } from "@/lib/client-api";
import {
  ROLEPLAY_SCENARIOS,
  RoleplayScenarioConfig,
  getRoleplayScenario,
} from "@/lib/fallback-data";
import { playSuccessChime } from "@/lib/sound";
import { speakText } from "@/lib/speech";
import { isSpeechRecognitionSupported, startListening } from "@/lib/speech-recognition";
import { CEFR_INFO } from "@/lib/storage";
import {
  CustomRoleplayConfig,
  RoleplayMessage,
  RoleplayScenarioId,
} from "@/types";

const SCENARIO_ICONS: Record<RoleplayScenarioId, React.ElementType> = {
  "job-interview": Briefcase,
  restaurant: Utensils,
  airport: Plane,
  "business-meeting": Users,
};

const CUSTOM_PRESETS = [
  "Entrevista Tech",
  "Viaje a Tokio",
  "Consulta médica",
  "Alquilar un apartamento",
];

function getOpeningLine(scenario: RoleplayScenarioConfig, level: string) {
  if (level === "A1" || level === "A2") return scenario.openingByTier.basic;
  if (level === "B1") return scenario.openingByTier.intermediate;
  return scenario.openingByTier.advanced;
}

export function RoleplayModule() {
  const {
    profile,
    soundEnabled,
    recordActivity,
    setActiveLessonContext,
  } = useApp();

  const [selectedScenarioId, setSelectedScenarioId] =
    useState<RoleplayScenarioId | null>(null);
  const [customScenario, setCustomScenario] =
    useState<CustomRoleplayConfig | null>(null);
  const [customTopicInput, setCustomTopicInput] = useState("");
  const [settingUpCustom, setSettingUpCustom] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [retryAfterSec, setRetryAfterSec] = useState<number | undefined>();
  const [failedMessage, setFailedMessage] = useState<string | null>(null);

  const [messages, setMessages] = useState<RoleplayMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [showHelpers, setShowHelpers] = useState(true);

  const [sttSupported, setSttSupported] = useState(false);
  const [dictating, setDictating] = useState(false);
  const stopMicRef = useRef<(() => void) | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSttSupported(isSpeechRecognitionSupported());
    return () => {
      stopMicRef.current?.();
      setActiveLessonContext(null);
    };
  }, [setActiveLessonContext]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const startPresetScenario = (id: RoleplayScenarioId) => {
    const sc = getRoleplayScenario(id);
    const opening = getOpeningLine(sc, profile.level);
    setErrorMsg(null);
    setRetryAfterSec(undefined);
    setFailedMessage(null);
    setCustomScenario(null);
    setSelectedScenarioId(id);
    setMessages([
      {
        id: `rp-init-${Date.now()}`,
        role: "assistant",
        content: opening,
        timestamp: new Date().toISOString(),
      },
    ]);
    setInput("");
    setActiveLessonContext(
      `Roleplay (${profile.level}): ${sc.titleEs} con ${sc.personaName} (${sc.personaRoleEs}).`
    );
  };

  const startCustomScenario = async (topic: string) => {
    setCustomTopicInput(topic);
    setSettingUpCustom(true);
    setErrorMsg(null);
    setRetryAfterSec(undefined);
    setFailedMessage(null);
    try {
      const data = await generateLessonClient({
        type: "roleplay-setup",
        level: profile.level,
        topic,
      });
      if (data.error || !data.lesson || !("openingLine" in data.lesson)) {
        setErrorMsg(
          data.error ||
            "No pudimos crear este escenario personalizado en tiempo real. Pulsa Reintentar."
        );
        setRetryAfterSec(data.retryAfterSec);
        return;
      }
      setSelectedScenarioId(null);
      setCustomScenario(data.lesson);
      setMessages([
        {
          id: `rp-init-${Date.now()}`,
          role: "assistant",
          content: data.lesson.openingLine,
          timestamp: new Date().toISOString(),
        },
      ]);
      setInput("");
      setActiveLessonContext(
        `Roleplay personalizado (${profile.level}): ${data.lesson.titleEs} con ${data.lesson.personaName}.`
      );
    } finally {
      setSettingUpCustom(false);
    }
  };

  const toggleDictation = () => {
    if (dictating) {
      stopMicRef.current?.();
      setDictating(false);
      return;
    }
    setDictating(true);
    stopMicRef.current = startListening({
      lang: "en-US",
      onResult: (transcript) => {
        setInput((prev) =>
          prev ? `${prev.trimEnd()} ${transcript}` : transcript
        );
      },
      onEnd: () => setDictating(false),
      onError: () => setDictating(false),
    });
  };

  const activeTitle = customScenario
    ? customScenario.titleEs
    : selectedScenarioId
      ? getRoleplayScenario(selectedScenarioId).titleEs
      : "";
  const activePersonaName = customScenario
    ? customScenario.personaName
    : selectedScenarioId
      ? getRoleplayScenario(selectedScenarioId).personaName
      : "";
  const activePersonaRole = customScenario
    ? customScenario.personaRoleEs
    : selectedScenarioId
      ? getRoleplayScenario(selectedScenarioId).personaRoleEs
      : "";
  const activeGoal = customScenario
    ? customScenario.goalEs
    : selectedScenarioId
      ? getRoleplayScenario(selectedScenarioId).goalEs
      : "";
  const activeStarters = customScenario
    ? customScenario.starterChips
    : selectedScenarioId
      ? getRoleplayScenario(selectedScenarioId).starterChips
      : [];

  const handleSend = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || sending || (!selectedScenarioId && !customScenario)) return;

    const userMsgId = `rp-u-${Date.now()}`;
    const userMsg: RoleplayMessage = {
      id: userMsgId,
      role: "user",
      content: text,
      timestamp: new Date().toISOString(),
    };

    const currentHistory = [...messages, userMsg];
    setMessages(currentHistory);
    if (!textOverride) setInput("");
    setSending(true);
    setErrorMsg(null);
    setRetryAfterSec(undefined);
    setFailedMessage(null);

    try {
      const data = await sendChatClient({
        mode: "roleplay",
        level: profile.level,
        scenario: selectedScenarioId || "custom",
        customScenario: customScenario
          ? {
              titleEs: customScenario.titleEs,
              personaName: customScenario.personaName,
              personaRoleEs: customScenario.personaRoleEs,
              topic: customScenario.topic,
            }
          : undefined,
        message: text,
        history: messages,
      });

      if (data.error || !data.reply) {
        setMessages((prev) => prev.filter((m) => m.id !== userMsgId));
        setFailedMessage(text);
        setInput(text);
        setErrorMsg(
          data.error ||
            "La IA no pudo responder a tu mensaje en este momento. Pulsa Reintentar."
        );
        setRetryAfterSec(data.retryAfterSec);
        return;
      }

      if (data.feedback?.isCorrect) {
        playSuccessChime(soundEnabled);
      }

      setMessages((prev) => {
        const updated = prev.map((m) =>
          m.id === userMsgId && data.feedback
            ? { ...m, feedback: data.feedback }
            : m
        );
        const assistantMsg: RoleplayMessage = {
          id: `rp-a-${Date.now()}`,
          role: "assistant",
          content: data.reply!,
          timestamp: new Date().toISOString(),
        };
        return [...updated, assistantMsg];
      });

      const userTurns = currentHistory.filter((m) => m.role === "user").length;
      if (userTurns === 1 || userTurns % 3 === 0) {
        recordActivity({
          module: "roleplay",
          title: `Roleplay: ${activeTitle}`,
          xpEarned: 25,
        });
      }
    } finally {
      setSending(false);
    }
  };

  const levelInfo = CEFR_INFO[profile.level];

  if (!selectedScenarioId && !customScenario) {
    return (
      <div className="space-y-6">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-950/70 dark:text-amber-400">
              <MessageSquare className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Roleplay — Conversación Real
                </h1>
                <span
                  className={`rounded-md border px-2 py-0.5 text-xs font-bold ${levelInfo.badgeBg} ${levelInfo.badgeText} ${levelInfo.badgeBorder} dark:border-indigo-800 dark:bg-indigo-950 dark:text-indigo-300`}
                >
                  {profile.level}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Crea cualquier escenario libre con IA o elige una situación
                clásica con Feedback del Profesor
              </p>
            </div>
          </div>

          <TopicSelector
            currentTopic={customTopicInput}
            presets={CUSTOM_PRESETS}
            loading={settingUpCustom}
            placeholder="Inventa un escenario libre (ej. Negociar sueldo, Viaje a Tokio, Comprar entradas...)"
            buttonLabel="Crear escenario"
            onSelectTopic={startCustomScenario}
          />
        </div>

        {errorMsg && (
          <AIErrorCard
            message={errorMsg}
            retryAfterSec={retryAfterSec}
            onRetry={() => startCustomScenario(customTopicInput || "Viaje a Tokio")}
          />
        )}

        {settingUpCustom ? (
          <LessonSkeleton
            title={`Creando personaje y escena sobre "${customTopicInput}"...`}
            subtitle={`Calibrando conversación a nivel ${profile.level}`}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {ROLEPLAY_SCENARIOS.map((sc) => {
              const Icon = SCENARIO_ICONS[sc.id];
              return (
                <button
                  key={sc.id}
                  onClick={() => startPresetScenario(sc.id)}
                  className="group flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 text-left shadow-soft transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-card dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-600"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 transition group-hover:bg-indigo-600 group-hover:text-white dark:bg-indigo-950/70 dark:text-indigo-400">
                        <Icon className="h-6 w-6" />
                      </div>
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {sc.badgeEs}
                      </span>
                    </div>

                    <h2 className="mt-4 text-lg font-extrabold text-slate-900 dark:text-white">
                      {sc.titleEs}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {sc.subtitleEs}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                      Hablas con: <strong>{sc.personaName}</strong>
                    </span>
                    <span className="font-bold text-indigo-600 group-hover:underline dark:text-indigo-400">
                      Empezar →
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-11.5rem)] min-h-[540px] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-card dark:border-slate-800 dark:bg-slate-900">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-5 py-3.5 dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              setSelectedScenarioId(null);
              setCustomScenario(null);
            }}
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            title="Cambiar escenario"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white sm:text-base">
                {activeTitle}
              </h2>
              <span
                className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${levelInfo.badgeBg} ${levelInfo.badgeText} ${levelInfo.badgeBorder} dark:border-indigo-800 dark:bg-indigo-950 dark:text-indigo-300`}
              >
                {profile.level}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {activePersonaName} ({activePersonaRole}) · {activeGoal}
            </p>
          </div>
        </div>

        <button
          onClick={() =>
            selectedScenarioId
              ? startPresetScenario(selectedScenarioId)
              : customScenario
                ? startCustomScenario(customScenario.topic)
                : undefined
          }
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Reiniciar
        </button>
      </div>

      {/* Chat Timeline */}
      <div className="flex-1 space-y-5 overflow-y-auto p-5">
        {messages.map((m) => (
          <div key={m.id} className="space-y-2">
            <div
              className={`flex ${
                m.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[75%] ${
                  m.role === "user"
                    ? "rounded-br-sm bg-indigo-600 text-white shadow-sm"
                    : "rounded-bl-sm border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-100"
                }`}
              >
                <div className="mb-1 flex items-center justify-between gap-3">
                  <span
                    className={`text-[11px] font-bold uppercase tracking-wider ${
                      m.role === "user"
                        ? "text-indigo-200"
                        : "text-indigo-600 dark:text-indigo-400"
                    }`}
                  >
                    {m.role === "user" ? "Tú" : activePersonaName}
                  </span>
                  {m.role === "assistant" && (
                    <button
                      onClick={() => speakText(m.content)}
                      className="rounded-md p-1 text-slate-400 transition hover:bg-slate-200/70 hover:text-indigo-600 dark:hover:bg-slate-700 dark:hover:text-indigo-400"
                      title="Escuchar pronunciación"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <p>{m.content}</p>
              </div>
            </div>

            {/* Teacher Feedback Panel directly underneath User Message */}
            {m.role === "user" && m.feedback && (
              <div className="flex justify-end">
                <div
                  className={`w-full max-w-[85%] rounded-2xl border p-3.5 text-xs leading-relaxed sm:max-w-[75%] ${
                    m.feedback.scoreLabel === "Excelente"
                      ? "border-emerald-200 bg-emerald-50/70 text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
                      : m.feedback.scoreLabel === "Muy bien"
                        ? "border-sky-200 bg-sky-50/70 text-sky-950 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-200"
                        : "border-amber-200 bg-amber-50/80 text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
                  }`}
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 font-extrabold">
                      <Sparkles className="h-3.5 w-3.5" />
                      Feedback del Profesor
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        m.feedback.scoreLabel === "Excelente"
                          ? "bg-emerald-200/70 text-emerald-900 dark:bg-emerald-900 dark:text-emerald-200"
                          : m.feedback.scoreLabel === "Muy bien"
                            ? "bg-sky-200/70 text-sky-900 dark:bg-sky-900 dark:text-sky-200"
                            : "bg-amber-200/80 text-amber-950 dark:bg-amber-900 dark:text-amber-200"
                      }`}
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      {m.feedback.scoreLabel}
                    </span>
                  </div>

                  {m.feedback.correctedVersion &&
                    m.feedback.correctedVersion.trim().toLowerCase() !==
                      m.content.trim().toLowerCase() && (
                      <div className="mb-2 flex items-center justify-between gap-2 rounded-xl bg-white/85 px-3 py-2 font-semibold text-slate-900 dark:bg-slate-900/80 dark:text-slate-100">
                        <span>
                          <span className="text-[11px] font-bold uppercase text-slate-400">
                            Sugerencia natural:{" "}
                          </span>
                          "{m.feedback.correctedVersion}"
                        </span>
                        <button
                          onClick={() =>
                            speakText(m.feedback!.correctedVersion)
                          }
                          className="shrink-0 rounded p-1 text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-slate-800"
                          title="Escuchar versión natural"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}

                  <p>{m.feedback.explanationEs}</p>
                  {m.feedback.naturalTipEs && (
                    <p className="mt-1.5 flex items-start gap-1.5 opacity-90">
                      <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{m.feedback.naturalTipEs}</span>
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}

        {sending && (
          <div className="flex justify-start">
            <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600 dark:text-indigo-400" />
              {activePersonaName} está respondiendo y el profe revisa tu frase...
            </div>
          </div>
        )}

        {errorMsg && (
          <AIErrorCard
            message={errorMsg}
            retryAfterSec={retryAfterSec}
            onRetry={() => handleSend(failedMessage || undefined)}
          />
        )}
        <div ref={bottomRef} />
      </div>

      {/* Starter Chips */}
      {activeStarters.length > 0 && (
        <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-2 dark:border-slate-800 dark:bg-slate-900/70">
          <button
            onClick={() => setShowHelpers((v) => !v)}
            className="text-[11px] font-bold uppercase tracking-wider text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300"
          >
            {showHelpers
              ? "Ocultar frases de apoyo"
              : "Mostrar frases de apoyo"}
          </button>
          {showHelpers && (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {activeStarters.map((chip) => (
                <button
                  key={chip}
                  onClick={() => setInput(chip)}
                  className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-indigo-500"
                >
                  {chip}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="border-t border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Escribe o dicta tu respuesta en inglés..."
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
          />

          {sttSupported && (
            <button
              type="button"
              onClick={toggleDictation}
              title={dictating ? "Detener dictado" : "Hablar en inglés (STT)"}
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition ${
                dictating
                  ? "border-rose-400 bg-rose-50 text-rose-600 animate-pulse dark:border-rose-700 dark:bg-rose-950 dark:text-rose-300"
                  : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              {dictating ? (
                <MicOff className="h-4 w-4" />
              ) : (
                <Mic className="h-4 w-4" />
              )}
            </button>
          )}

          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Enviar</span>
          </button>
        </div>
      </form>
    </div>
  );
}
