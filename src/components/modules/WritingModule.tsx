"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Award,
  Check,
  CheckCircle2,
  Copy,
  Lightbulb,
  Loader2,
  MessageCircleQuestion,
  PenTool,
  RefreshCw,
  Send,
  Sparkles,
  Target,
  TrendingUp,
  Volume2,
} from "lucide-react";
import { AIErrorCard } from "@/components/shared/AIErrorCard";
import { LessonSkeleton } from "@/components/shared/LessonSkeleton";
import { TopicSelector } from "@/components/shared/TopicSelector";
import { useApp } from "@/context/AppContext";
import { evaluateWritingClient, generateLessonClient } from "@/lib/client-api";
import {
  loadModuleSession,
  makeSessionKey,
  saveModuleSession,
} from "@/lib/session-cache";
import { playLevelComplete } from "@/lib/sound";
import { speakText } from "@/lib/speech";
import { CEFR_INFO } from "@/lib/storage";
import { WritingEvaluation, WritingLesson } from "@/types";

const PRESET_TOPICS = [
  "Inteligencia Artificial",
  "Viaje a Tokio",
  "Coches eléctricos",
  "Cocina japonesa",
  "Fútbol",
];

export function WritingModule() {
  const {
    profile,
    soundEnabled,
    recordActivity,
    openTutorWithPrompt,
    setActiveLessonContext,
  } = useApp();

  const [topic, setTopic] = useState("Inteligencia Artificial");
  const [lesson, setLesson] = useState<WritingLesson | null>(null);
  const [loadingLesson, setLoadingLesson] = useState(false);
  const [lessonError, setLessonError] = useState<{
    message: string;
    retryAfterSec?: number;
  } | null>(null);

  const [draft, setDraft] = useState("");
  const [evaluating, setEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState<WritingEvaluation | null>(null);
  const [evalError, setEvalError] = useState<{
    message: string;
    retryAfterSec?: number;
  } | null>(null);
  const [copiedNative, setCopiedNative] = useState(false);

  const requestIdRef = useRef(0);
  const initLevelRef = useRef<string | null>(null);
  const topicRef = useRef(topic);
  topicRef.current = topic;

  useEffect(() => {
    return () => setActiveLessonContext(null);
  }, [setActiveLessonContext]);

  const loadPrompt = useCallback(
    async (selectedTopic: string) => {
      const reqId = ++requestIdRef.current;
      setLoadingLesson(true);
      setLessonError(null);
      setEvaluation(null);
      setEvalError(null);
      setDraft("");
      try {
        const data = await generateLessonClient({
          type: "writing",
          level: profile.level,
          topic: selectedTopic,
        });
        if (reqId !== requestIdRef.current) return;

        if (data.error || !data.lesson || !("promptEn" in data.lesson)) {
          setLessonError({
            message:
              data.error ||
              "No se pudo generar el prompt de Writing. Pulsa Reintentar.",
            retryAfterSec: data.retryAfterSec,
          });
          return;
        }
        setTopic(data.lesson.topic || selectedTopic);
        setLesson(data.lesson);
        setActiveLessonContext(
          `Writing (${data.lesson.level}): "${data.lesson.title}". Prompt: ${data.lesson.promptEn}`
        );
      } catch {
        if (reqId !== requestIdRef.current) return;
        setLessonError({
          message: "Error de conexión al generar la propuesta de Writing.",
        });
      } finally {
        if (reqId === requestIdRef.current) {
          setLoadingLesson(false);
        }
      }
    },
    [profile.level, setActiveLessonContext]
  );

  useEffect(() => {
    if (initLevelRef.current !== profile.level) {
      initLevelRef.current = profile.level;
      const cached = loadModuleSession<{
        topic: string;
        lesson: WritingLesson;
        draft: string;
        evaluation: WritingEvaluation | null;
      }>(makeSessionKey("writing", profile.level));

      if (cached?.lesson) {
        requestIdRef.current += 1;
        setTopic(cached.topic || cached.lesson.topic);
        setLesson(cached.lesson);
        setDraft(cached.draft || "");
        setEvaluation(cached.evaluation || null);
        setLessonError(null);
        setLoadingLesson(false);
        setActiveLessonContext(
          `Writing (${cached.lesson.level}): "${cached.lesson.title}". Prompt: ${cached.lesson.promptEn}`
        );
      } else {
        loadPrompt(topicRef.current);
      }
    }
  }, [profile.level, loadPrompt, setActiveLessonContext]);

  useEffect(() => {
    if (!lesson) return;
    saveModuleSession(makeSessionKey("writing", profile.level), {
      topic,
      lesson,
      draft,
      evaluation,
    });
  }, [profile.level, topic, lesson, draft, evaluation]);

  const wordCount = useMemo(
    () => draft.trim().split(/\s+/).filter(Boolean).length,
    [draft]
  );

  const handleEvaluate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!lesson || evaluating) return;
    if (draft.trim().length < 10) {
      setEvalError({
        message: "Escribe al menos un par de frases antes de corregir.",
      });
      return;
    }
    setEvalError(null);
    setEvaluating(true);

    try {
      const data = await evaluateWritingClient({
        level: profile.level,
        topic: lesson.topic,
        promptEn: lesson.promptEn,
        targetKeywords: lesson.targetKeywords,
        text: draft,
      });
      if (data.error || !data.evaluation) {
        setEvalError({
          message:
            data.error || "No se pudo evaluar el texto. Pulsa Reintentar.",
          retryAfterSec: data.retryAfterSec,
        });
        return;
      }
      setEvaluation(data.evaluation);
      playLevelComplete(soundEnabled);
      recordActivity({
        module: "writing",
        title: `Writing: ${lesson.topic}`,
        score: Math.round(data.evaluation.score * 10),
        xpEarned: 35 + Math.round(data.evaluation.score * 2),
      });
    } catch {
      setEvalError({
        message: "Error de conexión al enviar tu redacción.",
      });
    } finally {
      setEvaluating(false);
    }
  };

  const handleCopyNative = async () => {
    if (!evaluation?.nativeRewrite) return;
    try {
      await navigator.clipboard.writeText(evaluation.nativeRewrite);
      setCopiedNative(true);
      setTimeout(() => setCopiedNative(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const levelInfo = CEFR_INFO[profile.level] || CEFR_INFO.A1;

  return (
    <div className="space-y-6">
      {/* Header + Free Topic Input */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/70 dark:text-rose-400">
              <PenTool className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Writing con Corrección Frase por Frase
                </h1>
                <span
                  className={`rounded-md border px-2 py-0.5 text-xs font-bold ${levelInfo.badgeBg} ${levelInfo.badgeText} ${levelInfo.badgeBorder} dark:border-indigo-800 dark:bg-indigo-950 dark:text-indigo-300`}
                >
                  {profile.level}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Propuesta personalizada sobre tu tema + evaluación frase por
                frase, nota /10 y versión nativa
              </p>
            </div>
          </div>

          {lesson && (
            <button
              onClick={() => loadPrompt(topic)}
              disabled={loadingLesson}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {loadingLesson ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              Nuevo prompt
            </button>
          )}
        </div>

        <TopicSelector
          currentTopic={topic}
          presets={PRESET_TOPICS}
          loading={loadingLesson}
          placeholder="Escribe cualquier tema para redactar (ej. Viaje a Tokio, Mi serie favorita, IA...)"
          buttonLabel="Generar prompt con IA"
          onSelectTopic={(t) => {
            setTopic(t);
            loadPrompt(t);
          }}
        />
      </div>

      {lessonError && !loadingLesson && (
        <AIErrorCard
          message={lessonError.message}
          retryAfterSec={lessonError.retryAfterSec}
          onRetry={() => loadPrompt(topic)}
        />
      )}

      {loadingLesson && (
        <LessonSkeleton
          title={`Preparando propuesta de Writing (${profile.level}) sobre "${topic}"...`}
          subtitle="Definiendo palabras clave y guía de redacción"
        />
      )}

      {!loadingLesson && !lesson && !lessonError && (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white/80 p-10 text-center dark:border-slate-700 dark:bg-slate-900/60">
          <PenTool className="mx-auto mb-3 h-10 w-10 text-rose-500" />
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            Elige un tema para recibir tu reto de redacción
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            La IA propondrá un ejercicio a tu nivel con palabras clave y
            corregirá tu texto frase por frase con una versión mejorada.
          </p>
          <button
            onClick={() => loadPrompt(topic)}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-rose-700"
          >
            <Sparkles className="h-4 w-4" />
            Crear reto sobre "{topic}"
          </button>
        </div>
      )}

      {!loadingLesson && lesson && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Prompt + Editor Column */}
          <div className="space-y-5 lg:col-span-6">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700 dark:bg-rose-950/70 dark:text-rose-300">
                  {lesson.taskTypeEs}
                </span>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Extensión sugerida: {lesson.minWords}–{lesson.maxWords}{" "}
                  palabras
                </span>
              </div>

              <h2 className="mt-3 text-xl font-extrabold text-slate-900 dark:text-white">
                {lesson.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                {lesson.promptEn}
              </p>
              <p className="mt-2 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                <strong>En español:</strong> {lesson.promptEs}
              </p>

              {lesson.targetKeywords.length > 0 && (
                <div className="mt-4">
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Palabras clave sugeridas (se marcan al usarlas)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {lesson.targetKeywords.map((kw) => {
                      const used = draft
                        .toLowerCase()
                        .includes(kw.toLowerCase());
                      return (
                        <button
                          key={kw}
                          type="button"
                          onClick={() =>
                            setDraft((prev) =>
                              prev ? `${prev.trimEnd()} ${kw}` : kw
                            )
                          }
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                            used
                              ? "border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300"
                              : "border-slate-200 bg-white text-slate-600 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                          title="Clic para insertar en tu texto"
                        >
                          {used && <CheckCircle2 className="h-3 w-3" />}
                          {kw}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {lesson.tipsEs.length > 0 && (
                <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 dark:border-slate-800">
                  {lesson.tipsEs.map((tip, i) => (
                    <p
                      key={i}
                      className="flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400"
                    >
                      <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                      <span>{tip}</span>
                    </p>
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={handleEvaluate}
              className="rounded-3xl border border-slate-200 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="writing-editor"
                  className="text-sm font-bold text-slate-900 dark:text-white"
                >
                  Tu redacción en inglés
                </label>
                <span
                  className={`text-xs font-bold ${
                    wordCount >= lesson.minWords
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {wordCount} palabras (meta: {lesson.minWords}+)
                </span>
              </div>

              <textarea
                id="writing-editor"
                rows={8}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Write your response in English here..."
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400"
              />

              {evalError && (
                <div className="mt-3">
                  <AIErrorCard
                    message={evalError.message}
                    retryAfterSec={evalError.retryAfterSec}
                    onRetry={() => handleEvaluate()}
                  />
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() =>
                    openTutorWithPrompt(
                      `Ayúdame a empezar o estructurar mi redacción sobre "${lesson.topic}" (nivel ${lesson.level}).`,
                      `Writing (${lesson.level}): ${lesson.promptEn}`
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
                >
                  <MessageCircleQuestion className="h-4 w-4" />
                  Pedir ayuda al Profe
                </button>

                <button
                  type="submit"
                  disabled={evaluating || draft.trim().length < 5}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {evaluating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Evaluando...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Evaluar con IA
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Evaluation Panel Column */}
          <div className="space-y-5 lg:col-span-6">
            {evaluating && (
              <LessonSkeleton
                title="El Agente FluentAI está corrigiendo tu redacción frase por frase..."
                subtitle="Analizando gramática, vocabulario, coherencia y estilo natural"
              />
            )}

            {!evaluating && !evaluation && (
              <div className="flex h-full min-h-[340px] flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white/70 p-8 text-center dark:border-slate-700 dark:bg-slate-900/50">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
                  <Sparkles className="h-6 w-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Corrección frase por frase con IA
                </h3>
                <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Cuando envíes tu texto verás tu nota sobre 10, cada frase
                  revisada una a una, los cambios resaltados y una versión
                  reescrita más natural.
                </p>
              </div>
            )}

            {!evaluating && evaluation && (
              <div className="space-y-5">
                {/* Score Card */}
                <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-card dark:border-slate-800 dark:bg-slate-900">
                  <div className="bg-gradient-to-r from-indigo-600 to-violet-600 p-6 text-white">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-0.5 text-xs font-bold">
                          <Award className="h-3.5 w-3.5" />
                          {evaluation.cefrMatchEs}
                        </div>
                        <p className="mt-2 text-sm leading-relaxed text-indigo-50">
                          {evaluation.overallFeedbackEs}
                        </p>
                      </div>

                      <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-2xl bg-white/20 backdrop-blur-xs">
                        <span className="text-2xl font-black">
                          {evaluation.score.toFixed(1)}
                        </span>
                        <span className="text-[11px] font-semibold text-indigo-100">
                          de 10
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-4">
                    {(
                      [
                        { key: "grammar", label: "Gramática" },
                        { key: "vocabulary", label: "Vocabulario" },
                        { key: "coherence", label: "Coherencia" },
                        { key: "taskAchievement", label: "Objetivo" },
                      ] as const
                    ).map((s) => (
                      <div
                        key={s.key}
                        className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50"
                      >
                        <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-300">
                          <span>{s.label}</span>
                          <span className="text-indigo-600 dark:text-indigo-400">
                            {evaluation.subscores[s.key]}%
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                          <div
                            className="h-full rounded-full bg-indigo-600 dark:bg-indigo-400"
                            style={{ width: `${evaluation.subscores[s.key]}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Sentence-by-sentence review */}
                {evaluation.sentenceCorrections &&
                  evaluation.sentenceCorrections.length > 0 && (
                    <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900">
                      <h3 className="mb-3 text-sm font-extrabold text-slate-900 dark:text-white">
                        Corrección frase por frase
                      </h3>
                      <div className="space-y-3">
                        {evaluation.sentenceCorrections.map((sc, idx) => (
                          <div
                            key={idx}
                            className={`rounded-2xl border p-3.5 text-xs leading-relaxed ${
                              sc.isCorrect
                                ? "border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/60 dark:bg-emerald-950/20"
                                : "border-amber-200 bg-amber-50/40 dark:border-amber-900/60 dark:bg-amber-950/20"
                            }`}
                          >
                            <p className="text-slate-500 dark:text-slate-400">
                              <strong>Original:</strong> {sc.original}
                            </p>
                            <p className="mt-1 font-semibold text-emerald-800 dark:text-emerald-300">
                              <strong>Corregida:</strong> {sc.corrected}
                            </p>
                            <p className="mt-1 text-slate-700 dark:text-slate-300">
                              {sc.noteEs}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                {/* Highlighted Diff Corrected Text */}
                <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                      Texto corregido completo
                    </h3>
                    <button
                      onClick={() => speakText(evaluation.correctedText)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      Escuchar
                    </button>
                  </div>

                  <p className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 text-sm leading-7 text-slate-800 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-200">
                    {evaluation.correctedSegments.map((seg, idx) => {
                      if (seg.type === "removed") {
                        return (
                          <span
                            key={idx}
                            className="mx-0.5 rounded bg-rose-100 px-1 text-rose-700 line-through dark:bg-rose-950/80 dark:text-rose-300"
                          >
                            {seg.text}
                          </span>
                        );
                      }
                      if (seg.type === "added") {
                        return (
                          <span
                            key={idx}
                            className="mx-0.5 rounded bg-emerald-100 px-1 font-semibold text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                          >
                            {seg.text}
                          </span>
                        );
                      }
                      return (
                        <React.Fragment key={idx}>{seg.text}</React.Fragment>
                      );
                    })}
                  </p>
                </div>

                {/* Detailed Errors */}
                {evaluation.errors.length > 0 && (
                  <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900">
                    <h3 className="mb-3 text-sm font-extrabold text-slate-900 dark:text-white">
                      Errores clave detectados ({evaluation.errors.length})
                    </h3>
                    <div className="space-y-2.5">
                      {evaluation.errors.map((err, i) => (
                        <div
                          key={i}
                          className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-800/50"
                        >
                          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded bg-rose-100 px-1.5 py-0.5 font-semibold text-rose-700 line-through dark:bg-rose-950 dark:text-rose-300">
                                {err.original}
                              </span>
                              <span className="text-slate-400">→</span>
                              <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                                {err.correction}
                              </span>
                            </div>
                            <span className="rounded-md bg-slate-200/70 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                              {err.category}
                            </span>
                          </div>
                          <p className="leading-relaxed text-slate-600 dark:text-slate-300">
                            {err.explanationEs}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Native Rewrite */}
                <div className="rounded-3xl border border-indigo-200 bg-indigo-50/50 p-5 shadow-soft dark:border-indigo-900/60 dark:bg-indigo-950/30">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-sm font-extrabold text-indigo-950 dark:text-indigo-200">
                      <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                      Versión más natural / nativa
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => speakText(evaluation.nativeRewrite)}
                        className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-indigo-700 shadow-xs hover:bg-indigo-50 dark:bg-slate-800 dark:text-indigo-300"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        Escuchar
                      </button>
                      <button
                        onClick={handleCopyNative}
                        className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-200"
                      >
                        {copiedNative ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-500" />
                            Copiado
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copiar
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                  <p className="text-sm leading-7 text-slate-800 dark:text-slate-200">
                    {evaluation.nativeRewrite}
                  </p>
                </div>

                {/* Strengths & Improvements */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                    <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-emerald-900 dark:text-emerald-300">
                      <TrendingUp className="h-3.5 w-3.5" />
                      Puntos fuertes
                    </div>
                    <ul className="space-y-1 text-xs text-emerald-900/90 dark:text-emerald-200/90">
                      {evaluation.strengthsEs.map((s, idx) => (
                        <li key={idx}>• {s}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-2xl border border-amber-200/80 bg-amber-50/50 p-4 dark:border-amber-900/60 dark:bg-amber-950/30">
                    <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-amber-950 dark:text-amber-300">
                      <Target className="h-3.5 w-3.5" />
                      Próximo salto
                    </div>
                    <ul className="space-y-1 text-xs text-amber-950/90 dark:text-amber-200/90">
                      {evaluation.improvementsEs.map((imp, idx) => (
                        <li key={idx}>• {imp}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
