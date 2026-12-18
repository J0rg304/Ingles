"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  BookCheck,
  CheckCircle2,
  Loader2,
  MessageCircleQuestion,
  PenLine,
  RefreshCw,
  Send,
  Sparkles,
  Volume2,
  XCircle,
} from "lucide-react";
import { AIErrorCard } from "@/components/shared/AIErrorCard";
import { LessonSkeleton } from "@/components/shared/LessonSkeleton";
import { TopicSelector } from "@/components/shared/TopicSelector";
import { useApp } from "@/context/AppContext";
import { evaluateExamClient, generateLessonClient } from "@/lib/client-api";
import {
  loadModuleSession,
  makeSessionKey,
  saveModuleSession,
} from "@/lib/session-cache";
import { playErrorTone, playLevelComplete, playSuccessChime } from "@/lib/sound";
import { speakText } from "@/lib/speech";
import { CEFR_INFO } from "@/lib/storage";
import { GrammarLesson, OpenExamEvaluation } from "@/types";

const GRAMMAR_POINTS = [
  "Past Simple vs Present Perfect",
  "Conditionals (1st & 2nd)",
  "Phrasal Verbs",
  "Modal Verbs (should / must / might)",
  "Prepositions (in / on / at)",
  "Passive Voice",
];

const TOPIC_PRESETS = [
  "La historia de los videojuegos",
  "Cocina japonesa",
  "Coches eléctricos",
  "Viaje a Tokio",
];

export function GrammarModule() {
  const {
    profile,
    soundEnabled,
    recordActivity,
    openTutorWithPrompt,
    setActiveLessonContext,
  } = useApp();

  const [grammarPoint, setGrammarPoint] = useState(
    "Past Simple vs Present Perfect"
  );
  const [topic, setTopic] = useState("Viaje a Tokio");
  const [lesson, setLesson] = useState<GrammarLesson | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorState, setErrorState] = useState<{
    message: string;
    retryAfterSec?: number;
  } | null>(null);

  // Part 1: MCQ
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});
  const [mcqXpSaved, setMcqXpSaved] = useState(false);

  // Part 2: Written transformation/production
  const [writtenAnswers, setWrittenAnswers] = useState<Record<string, string>>(
    {}
  );
  const [evaluatingWritten, setEvaluatingWritten] = useState(false);
  const [writtenEval, setWrittenEval] = useState<OpenExamEvaluation | null>(
    null
  );
  const [evalError, setEvalError] = useState<{
    message: string;
    retryAfterSec?: number;
  } | null>(null);

  const requestIdRef = useRef(0);
  const initLevelRef = useRef<string | null>(null);
  const grammarPointRef = useRef(grammarPoint);
  grammarPointRef.current = grammarPoint;
  const topicRef = useRef(topic);
  topicRef.current = topic;

  useEffect(() => {
    return () => setActiveLessonContext(null);
  }, [setActiveLessonContext]);

  const loadLesson = useCallback(
    async (selectedPoint: string, selectedTopic: string) => {
      const reqId = ++requestIdRef.current;
      setLoading(true);
      setErrorState(null);
      setMcqAnswers({});
      setMcqXpSaved(false);
      setWrittenAnswers({});
      setWrittenEval(null);
      setEvalError(null);

      try {
        const data = await generateLessonClient({
          type: "grammar",
          level: profile.level,
          grammarPoint: selectedPoint,
          topic: selectedTopic,
        });
        if (reqId !== requestIdRef.current) return;

        if (data.error || !data.lesson || !("mcqQuestions" in data.lesson)) {
          setErrorState({
            message:
              data.error ||
              "No se pudo generar la lección de gramática. Pulsa Reintentar.",
            retryAfterSec: data.retryAfterSec,
          });
          return;
        }

        setGrammarPoint(data.lesson.grammarPoint || selectedPoint);
        setTopic(data.lesson.topic || selectedTopic);
        setLesson(data.lesson);
        setActiveLessonContext(
          `Gramática (${data.lesson.level}): ${data.lesson.grammarPoint} aplicado a "${data.lesson.topic}".`
        );
      } catch {
        if (reqId !== requestIdRef.current) return;
        setErrorState({
          message: "Error de conexión al generar la lección de gramática.",
        });
      } finally {
        if (reqId === requestIdRef.current) {
          setLoading(false);
        }
      }
    },
    [profile.level, setActiveLessonContext]
  );

  useEffect(() => {
    if (initLevelRef.current !== profile.level) {
      initLevelRef.current = profile.level;
      const cached = loadModuleSession<{
        grammarPoint: string;
        topic: string;
        lesson: GrammarLesson;
        mcqAnswers: Record<string, number>;
        mcqXpSaved: boolean;
        writtenAnswers: Record<string, string>;
        writtenEval: OpenExamEvaluation | null;
      }>(makeSessionKey("grammar", profile.level));

      if (cached?.lesson) {
        requestIdRef.current += 1;
        setGrammarPoint(cached.grammarPoint || cached.lesson.grammarPoint);
        setTopic(cached.topic || cached.lesson.topic);
        setLesson(cached.lesson);
        setMcqAnswers(cached.mcqAnswers || {});
        setMcqXpSaved(Boolean(cached.mcqXpSaved));
        setWrittenAnswers(cached.writtenAnswers || {});
        setWrittenEval(cached.writtenEval || null);
        setErrorState(null);
        setLoading(false);
        setActiveLessonContext(
          `Gramática (${cached.lesson.level}): ${cached.lesson.grammarPoint} aplicado a "${cached.lesson.topic}".`
        );
      } else {
        loadLesson(grammarPointRef.current, topicRef.current);
      }
    }
  }, [profile.level, loadLesson, setActiveLessonContext]);

  useEffect(() => {
    if (!lesson) return;
    saveModuleSession(makeSessionKey("grammar", profile.level), {
      grammarPoint,
      topic,
      lesson,
      mcqAnswers,
      mcqXpSaved,
      writtenAnswers,
      writtenEval,
    });
  }, [
    profile.level,
    grammarPoint,
    topic,
    lesson,
    mcqAnswers,
    mcqXpSaved,
    writtenAnswers,
    writtenEval,
  ]);

  const handleSelectMcq = (questionId: string, optIdx: number) => {
    if (mcqAnswers[questionId] !== undefined || !lesson) return;
    const q = lesson.mcqQuestions.find((item) => item.id === questionId);
    const isRight = q ? optIdx === q.correctIndex : false;
    const next = { ...mcqAnswers, [questionId]: optIdx };
    setMcqAnswers(next);

    if (
      !mcqXpSaved &&
      Object.keys(next).length === lesson.mcqQuestions.length
    ) {
      playLevelComplete(soundEnabled);
      const correctCount = lesson.mcqQuestions.filter(
        (item) => next[item.id] === item.correctIndex
      ).length;
      recordActivity({
        module: "grammar",
        title: `Gramática (Test): ${lesson.grammarPoint}`,
        score: Math.round((correctCount / lesson.mcqQuestions.length) * 100),
        xpEarned: 20 + correctCount * 5,
      });
      setMcqXpSaved(true);
    } else if (isRight) {
      playSuccessChime(soundEnabled);
    } else {
      playErrorTone(soundEnabled);
    }
  };

  const handleEvaluateWritten = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!lesson || evaluatingWritten) return;

    const items = lesson.transformTasks
      .map((t) => ({
        id: t.id,
        question: t.instructionEn,
        userAnswer: (writtenAnswers[t.id] || "").trim(),
        targetRule: `${lesson.grammarPoint} (${t.targetGrammar})`,
      }))
      .filter((i) => i.userAnswer.length > 0);

    if (items.length === 0) {
      setEvalError({
        message: "Escribe al menos una frase en inglés antes de corregir.",
      });
      return;
    }

    setEvaluatingWritten(true);
    setEvalError(null);

    try {
      const data = await evaluateExamClient({
        module: "grammar",
        level: profile.level,
        sourceTitle: `${lesson.grammarPoint} — ${lesson.topic}`,
        sourceText: `${lesson.explanationEs}\nFormula: ${lesson.structureFormula}`,
        items,
      });

      if (data.error || !data.evaluation) {
        setEvalError({
          message:
            data.error ||
            "No se pudieron corregir tus frases. Pulsa Reintentar.",
          retryAfterSec: data.retryAfterSec,
        });
        return;
      }

      setWrittenEval(data.evaluation);
      playLevelComplete(soundEnabled);
      recordActivity({
        module: "grammar",
        title: `Gramática (Práctica escrita): ${lesson.grammarPoint}`,
        score: Math.round(data.evaluation.overallScore * 10),
        xpEarned: 25 + Math.round(data.evaluation.overallScore * 2),
      });
    } catch {
      setEvalError({
        message: "Error de conexión al evaluar tus frases.",
      });
    } finally {
      setEvaluatingWritten(false);
    }
  };

  const levelInfo = CEFR_INFO[profile.level] || CEFR_INFO.A1;

  return (
    <div className="space-y-6">
      {/* Header & Grammar/Topic Controls */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-600 dark:bg-cyan-950/70 dark:text-cyan-400">
              <BookCheck className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Gramática Inteligente + Examen Mixto
                </h1>
                <span
                  className={`rounded-md border px-2 py-0.5 text-xs font-bold ${levelInfo.badgeBg} ${levelInfo.badgeText} ${levelInfo.badgeBorder} dark:border-indigo-800 dark:bg-indigo-950 dark:text-indigo-300`}
                >
                  {profile.level}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Elige un punto gramatical + tema libre: explicación clara, test
                y corrección escrita por IA
              </p>
            </div>
          </div>

          {lesson && (
            <button
              onClick={() => loadLesson(grammarPoint, topic)}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              Generar otro ejercicio
            </button>
          )}
        </div>

        {/* Grammar Point Selector */}
        <div className="mt-4 space-y-2">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            1. Punto gramatical (elige o escribe uno):
          </label>
          <input
            type="text"
            value={grammarPoint}
            onChange={(e) => setGrammarPoint(e.target.value)}
            placeholder="Ej. Third Conditional, Used to, Relative Clauses..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-cyan-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 sm:text-sm"
          />
          <div className="flex flex-wrap gap-1.5">
            {GRAMMAR_POINTS.map((gp) => (
              <button
                key={gp}
                type="button"
                onClick={() => setGrammarPoint(gp)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  grammarPoint.toLowerCase() === gp.toLowerCase()
                    ? "border-cyan-600 bg-cyan-50 text-cyan-800 dark:border-cyan-500 dark:bg-cyan-950/70 dark:text-cyan-300"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {gp}
              </button>
            ))}
          </div>
        </div>

        {/* Topic Selector */}
        <div className="mt-4">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            2. Tema de contexto para los ejemplos y frases:
          </span>
          <TopicSelector
            currentTopic={topic}
            presets={TOPIC_PRESETS}
            loading={loading}
            placeholder="Tema de contexto (ej. Cocina japonesa, Historia de los videojuegos...)"
            buttonLabel="Generar clase con IA"
            onSelectTopic={(t) => {
              setTopic(t);
              loadLesson(grammarPoint, t);
            }}
          />
        </div>
      </div>

      {errorState && !loading && (
        <AIErrorCard
          message={errorState.message}
          retryAfterSec={errorState.retryAfterSec}
          onRetry={() => loadLesson(grammarPoint, topic)}
        />
      )}

      {loading && (
        <LessonSkeleton
          title={`Creando lección de "${grammarPoint}" sobre "${topic}"...`}
          subtitle={`Calibrado al nivel ${profile.level}`}
        />
      )}

      {!loading && !lesson && !errorState && (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white/80 p-10 text-center dark:border-slate-700 dark:bg-slate-900/60">
          <BookCheck className="mx-auto mb-3 h-10 w-10 text-cyan-500" />
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            Elige un punto gramatical y un tema para empezar
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            La IA creará una mini-guía práctica, un test de 4 preguntas y 3
            ejercicios de producción escrita corregidos en vivo.
          </p>
          <button
            onClick={() => loadLesson(grammarPoint, topic)}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-cyan-700"
          >
            <Sparkles className="h-4 w-4" />
            Generar lección de "{grammarPoint}"
          </button>
        </div>
      )}

      {!loading && lesson && (
        <div className="space-y-6">
          {/* Mini Explanation + Formula + Examples */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
                  {lesson.grammarPoint} · Tema: {lesson.topic}
                </span>
                <h2 className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
                  {lesson.title}
                </h2>
              </div>
              <button
                onClick={() =>
                  openTutorWithPrompt(
                    `Explícame con otro ejemplo cómo usar "${lesson.grammarPoint}".`,
                    `Gramática (${lesson.level}): ${lesson.grammarPoint} — ${lesson.structureFormula}`
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
              >
                <MessageCircleQuestion className="h-4 w-4" />
                Preguntar al Profe
              </button>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {lesson.explanationEs}
            </p>

            {lesson.structureFormula && (
              <div className="mt-4 rounded-2xl border border-cyan-200 bg-cyan-50/70 px-4 py-3 font-mono text-xs font-bold text-cyan-950 dark:border-cyan-900 dark:bg-cyan-950/40 dark:text-cyan-200 sm:text-sm">
                Fórmula: {lesson.structureFormula}
              </div>
            )}

            {lesson.examples.length > 0 && (
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {lesson.examples.map((ex, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/50"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {ex.en}
                      </p>
                      <button
                        onClick={() => speakText(ex.en)}
                        className="shrink-0 rounded-lg p-1 text-slate-400 hover:bg-slate-200/70 hover:text-cyan-600 dark:hover:bg-slate-700"
                        title="Escuchar ejemplo"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {ex.es}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Part 1: MCQ */}
            <section className="space-y-4 lg:col-span-6">
              <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-soft dark:border-slate-800 dark:bg-slate-900">
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  Parte 1 · Test de Gramática
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {Object.keys(mcqAnswers).length}/{lesson.mcqQuestions.length}
                </span>
              </div>

              {lesson.mcqQuestions.map((q, qIdx) => {
                const chosen = mcqAnswers[q.id];
                const answered = chosen !== undefined;
                const isRight = chosen === q.correctIndex;
                return (
                  <div
                    key={q.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900"
                  >
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {qIdx + 1}. {q.question}
                    </p>
                    <div className="mt-3 space-y-2">
                      {q.options.map((opt, optIdx) => {
                        const selected = chosen === optIdx;
                        const right = optIdx === q.correctIndex;
                        let cls =
                          "border-slate-200 bg-white text-slate-700 hover:border-cyan-300 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200";
                        if (answered) {
                          if (right) {
                            cls =
                              "border-emerald-500 bg-emerald-50 text-emerald-900 font-semibold dark:border-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-200";
                          } else if (selected && !right) {
                            cls =
                              "border-rose-400 bg-rose-50 text-rose-900 font-semibold dark:border-rose-700 dark:bg-rose-950/60 dark:text-rose-200";
                          } else {
                            cls =
                              "border-slate-100 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500";
                          }
                        }
                        return (
                          <button
                            key={optIdx}
                            onClick={() => handleSelectMcq(q.id, optIdx)}
                            disabled={answered}
                            className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs transition sm:text-sm ${cls}`}
                          >
                            <span>{opt}</span>
                            {answered && right && (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                            )}
                            {answered && selected && !right && (
                              <XCircle className="h-4 w-4 shrink-0 text-rose-500" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {answered && (
                      <div
                        className={`mt-3 rounded-xl border p-3 text-xs leading-relaxed ${
                          isRight
                            ? "border-emerald-200 bg-emerald-50/70 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
                            : "border-amber-200 bg-amber-50/70 text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
                        }`}
                      >
                        {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </section>

            {/* Part 2: Written Production / Transformation evaluated by AI */}
            <section className="space-y-4 lg:col-span-6">
              <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-soft dark:border-slate-800 dark:bg-slate-900">
                <span className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                  <PenLine className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
                  Parte 2 · Escribe y transforma frases (IA)
                </span>
                <span className="rounded-full bg-cyan-50 px-2.5 py-0.5 text-xs font-bold text-cyan-700 dark:bg-cyan-950/70 dark:text-cyan-300">
                  {lesson.transformTasks.length} ejercicios
                </span>
              </div>

              <form onSubmit={handleEvaluateWritten} className="space-y-4">
                {lesson.transformTasks.map((task, idx) => {
                  const evalItem = writtenEval?.items.find(
                    (it) => it.id === task.id
                  );
                  return (
                    <div
                      key={task.id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900"
                    >
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {idx + 1}. {task.instructionEn}
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {task.instructionEs}
                      </p>
                      {task.sourceSentence && (
                        <div className="mt-2 rounded-xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          Base: "{task.sourceSentence}"
                        </div>
                      )}

                      <textarea
                        rows={2}
                        value={writtenAnswers[task.id] || ""}
                        onChange={(e) =>
                          setWrittenAnswers((prev) => ({
                            ...prev,
                            [task.id]: e.target.value,
                          }))
                        }
                        placeholder="Escribe tu frase en inglés aquí..."
                        className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 outline-none focus:border-cyan-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />

                      {evalItem && (
                        <div className="mt-3 space-y-2 rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 text-xs dark:border-indigo-900/70 dark:bg-indigo-950/30">
                          <div className="flex items-center justify-between font-bold">
                            <span className="text-indigo-900 dark:text-indigo-200">
                              Corrección IA
                            </span>
                            <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-white">
                              {evalItem.score.toFixed(1)} / 10
                            </span>
                          </div>
                          <p className="font-semibold text-emerald-800 dark:text-emerald-300">
                            Correcta: "{evalItem.correctedAnswer}"
                          </p>
                          <p className="text-slate-700 dark:text-slate-300">
                            {evalItem.feedbackEs}
                          </p>
                          {evalItem.improvedVersion && (
                            <p className="italic text-indigo-800 dark:text-indigo-300">
                              Más natural: "{evalItem.improvedVersion}"
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}

                {evalError && (
                  <AIErrorCard
                    message={evalError.message}
                    retryAfterSec={evalError.retryAfterSec}
                    onRetry={() => handleEvaluateWritten()}
                  />
                )}

                <button
                  type="submit"
                  disabled={evaluatingWritten}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-cyan-600 px-5 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-cyan-700 disabled:opacity-50"
                >
                  {evaluatingWritten ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Corrigiendo tus frases con IA...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Corregir mis frases con IA
                    </>
                  )}
                </button>
              </form>

              {writtenEval && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 text-xs text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100">
                  <p className="font-extrabold">
                    Nota media de tu práctica escrita:{" "}
                    {writtenEval.overallScore.toFixed(1)} / 10
                  </p>
                  <p className="mt-1 leading-relaxed">{writtenEval.summaryEs}</p>
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
