"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Bookmark,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  Clock,
  Loader2,
  MessageCircleQuestion,
  PenLine,
  RefreshCw,
  Send,
  Sparkles,
  Square,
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
import { speakText, stopAllSpeech } from "@/lib/speech";
import { CEFR_INFO } from "@/lib/storage";
import { OpenExamEvaluation, ReadingLesson } from "@/types";

const PRESET_TOPICS = [
  "La historia de los videojuegos",
  "Cocina japonesa",
  "Coches eléctricos",
  "Viaje a Tokio",
];

export function ReadingModule() {
  const {
    profile,
    soundEnabled,
    recordActivity,
    toggleSaveWord,
    isWordSaved,
    openTutorWithPrompt,
    setActiveLessonContext,
  } = useApp();

  const [topic, setTopic] = useState("La historia de los videojuegos");
  const [lesson, setLesson] = useState<ReadingLesson | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorState, setErrorState] = useState<{
    message: string;
    retryAfterSec?: number;
  } | null>(null);
  const [speakingFull, setSpeakingFull] = useState(false);

  // Part 1: MCQ
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [mcqXpSaved, setMcqXpSaved] = useState(false);

  // Part 2: Open written questions
  const [openAnswers, setOpenAnswers] = useState<Record<string, string>>({});
  const [evaluatingOpen, setEvaluatingOpen] = useState(false);
  const [openEval, setOpenEval] = useState<OpenExamEvaluation | null>(null);
  const [openEvalError, setOpenEvalError] = useState<{
    message: string;
    retryAfterSec?: number;
  } | null>(null);

  const requestIdRef = useRef(0);
  const initLevelRef = useRef<string | null>(null);
  const topicRef = useRef(topic);
  topicRef.current = topic;

  useEffect(() => {
    return () => {
      stopAllSpeech();
      setActiveLessonContext(null);
    };
  }, [setActiveLessonContext]);

  const loadLesson = useCallback(
    async (selectedTopic: string) => {
      const reqId = ++requestIdRef.current;
      stopAllSpeech();
      setSpeakingFull(false);
      setLoading(true);
      setErrorState(null);
      setAnswers({});
      setMcqXpSaved(false);
      setOpenAnswers({});
      setOpenEval(null);
      setOpenEvalError(null);

      try {
        const data = await generateLessonClient({
          type: "reading",
          level: profile.level,
          topic: selectedTopic,
        });
        if (reqId !== requestIdRef.current) return;

        if (data.error || !data.lesson || !("paragraphs" in data.lesson)) {
          setErrorState({
            message:
              data.error || "No se pudo generar la lectura. Pulsa Reintentar.",
            retryAfterSec: data.retryAfterSec,
          });
          return;
        }
        setTopic(data.lesson.topic || selectedTopic);
        setLesson(data.lesson);
        setActiveLessonContext(
          `Reading (${data.lesson.level}): "${data.lesson.title}". Texto: ${data.lesson.paragraphs[0]?.slice(0, 140)}...`
        );
      } catch {
        if (reqId !== requestIdRef.current) return;
        setErrorState({
          message: "Error de conexión al generar la lectura.",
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
        topic: string;
        lesson: ReadingLesson;
        answers: Record<string, number>;
        mcqXpSaved: boolean;
        openAnswers: Record<string, string>;
        openEval: OpenExamEvaluation | null;
      }>(makeSessionKey("reading", profile.level));

      if (cached?.lesson) {
        requestIdRef.current += 1;
        setTopic(cached.topic || cached.lesson.topic);
        setLesson(cached.lesson);
        setAnswers(cached.answers || {});
        setMcqXpSaved(Boolean(cached.mcqXpSaved));
        setOpenAnswers(cached.openAnswers || {});
        setOpenEval(cached.openEval || null);
        setErrorState(null);
        setLoading(false);
        setActiveLessonContext(
          `Reading (${cached.lesson.level}): "${cached.lesson.title}". Texto: ${cached.lesson.paragraphs[0]?.slice(0, 140)}...`
        );
      } else {
        loadLesson(topicRef.current);
      }
    }
  }, [profile.level, loadLesson, setActiveLessonContext]);

  useEffect(() => {
    if (!lesson) return;
    saveModuleSession(makeSessionKey("reading", profile.level), {
      topic,
      lesson,
      answers,
      mcqXpSaved,
      openAnswers,
      openEval,
    });
  }, [profile.level, topic, lesson, answers, mcqXpSaved, openAnswers, openEval]);

  const handleSelectAnswer = (questionId: string, optionIdx: number) => {
    if (answers[questionId] !== undefined || !lesson) return;
    const question = lesson.questions.find((q) => q.id === questionId);
    const isCorrect = question ? optionIdx === question.correctIndex : false;

    const next = { ...answers, [questionId]: optionIdx };
    setAnswers(next);

    const finishedAll = Object.keys(next).length === lesson.questions.length;
    if (finishedAll && !mcqXpSaved) {
      playLevelComplete(soundEnabled);
      const correctCount = lesson.questions.filter(
        (q) => next[q.id] === q.correctIndex
      ).length;
      const pct = Math.round((correctCount / lesson.questions.length) * 100);
      recordActivity({
        module: "reading",
        title: `Reading (Test): ${lesson.title}`,
        score: pct,
        xpEarned: 25 + correctCount * 5,
      });
      setMcqXpSaved(true);
    } else if (isCorrect) {
      playSuccessChime(soundEnabled);
    } else {
      playErrorTone(soundEnabled);
    }
  };

  const handleEvaluateOpen = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!lesson || evaluatingOpen) return;

    const items = (lesson.openQuestions || [])
      .map((oq) => ({
        id: oq.id,
        question: oq.question,
        userAnswer: (openAnswers[oq.id] || "").trim(),
      }))
      .filter((i) => i.userAnswer.length > 0);

    if (items.length === 0) {
      setOpenEvalError({
        message: "Escribe tu respuesta en inglés en al menos una pregunta.",
      });
      return;
    }

    setEvaluatingOpen(true);
    setOpenEvalError(null);

    try {
      const data = await evaluateExamClient({
        module: "reading",
        level: profile.level,
        sourceTitle: lesson.title,
        sourceText: lesson.paragraphs.join("\n\n"),
        items,
      });

      if (data.error || !data.evaluation) {
        setOpenEvalError({
          message:
            data.error ||
            "No se pudieron corregir tus respuestas escritas. Pulsa Reintentar.",
          retryAfterSec: data.retryAfterSec,
        });
        return;
      }

      setOpenEval(data.evaluation);
      playLevelComplete(soundEnabled);
      recordActivity({
        module: "reading",
        title: `Reading (Redacción): ${lesson.title}`,
        score: Math.round(data.evaluation.overallScore * 10),
        xpEarned: 25 + Math.round(data.evaluation.overallScore * 2),
      });
    } catch {
      setOpenEvalError({
        message: "Error de conexión al evaluar tus respuestas.",
      });
    } finally {
      setEvaluatingOpen(false);
    }
  };

  const levelInfo = CEFR_INFO[profile.level] || CEFR_INFO.A1;
  const answeredCount = Object.keys(answers).length;
  const totalQuestions = lesson?.questions.length || 0;
  const correctCount =
    lesson?.questions.filter((q) => answers[q.id] === q.correctIndex).length ||
    0;

  return (
    <div className="space-y-6">
      {/* Header & Free Topic Controls */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400">
              <BookOpen className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Reading Adaptativo + Examen Completo
                </h1>
                <span
                  className={`rounded-md border px-2 py-0.5 text-xs font-bold ${levelInfo.badgeBg} ${levelInfo.badgeText} ${levelInfo.badgeBorder} dark:border-indigo-800 dark:bg-indigo-950 dark:text-indigo-300`}
                >
                  {profile.level}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Texto inédito generado por IA sobre tu tema + test + preguntas
                abiertas corregidas por IA
              </p>
            </div>
          </div>

          {lesson && (
            <button
              onClick={() => loadLesson(topic)}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              Generar texto nuevo
            </button>
          )}
        </div>

        <TopicSelector
          currentTopic={topic}
          presets={PRESET_TOPICS}
          loading={loading}
          placeholder="Escribe cualquier tema (ej. La historia de los videojuegos, Cocina japonesa, Coches eléctricos...)"
          buttonLabel="Generar lectura con IA"
          onSelectTopic={(t) => {
            setTopic(t);
            loadLesson(t);
          }}
        />
      </div>

      {errorState && !loading && (
        <AIErrorCard
          message={errorState.message}
          retryAfterSec={errorState.retryAfterSec}
          onRetry={() => loadLesson(topic)}
        />
      )}

      {loading && (
        <LessonSkeleton
          title={`La IA está escribiendo una lectura nueva sobre "${topic}"...`}
          subtitle={`Calibrando nivel ${profile.level}, vocabulario clave y examen completo`}
        />
      )}

      {!loading && !lesson && !errorState && (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white/80 p-10 text-center dark:border-slate-700 dark:bg-slate-900/60">
          <BookOpen className="mx-auto mb-3 h-10 w-10 text-emerald-500" />
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            Escribe un tema o elige una sugerencia arriba
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Cada lectura es generada desde cero por la IA con 4 preguntas tipo
            test y 2 preguntas abiertas donde evaluará tu redacción en inglés.
          </p>
          <button
            onClick={() => loadLesson(topic)}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
          >
            <Sparkles className="h-4 w-4" />
            Generar sobre "{topic}"
          </button>
        </div>
      )}

      {!loading && lesson && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Passage Column */}
          <article className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900 sm:p-8 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  {lesson.topic}
                </span>
                <h2 className="mt-1 text-2xl font-extrabold leading-tight text-slate-900 dark:text-white">
                  {lesson.title}
                </h2>
              </div>

              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <Clock className="h-4 w-4" />
                {lesson.estimatedMinutes} min
              </div>
            </div>

            <div className="space-y-4 text-[15px] leading-7 text-slate-700 dark:text-slate-300 sm:text-base sm:leading-8">
              {lesson.paragraphs.map((p, idx) => (
                <p
                  key={idx}
                  onClick={() => speakText(p, { rate: 0.95 })}
                  title="Haz clic para escuchar este párrafo"
                  className="cursor-pointer rounded-xl px-2 py-1 transition hover:bg-slate-50 dark:hover:bg-slate-800/60"
                >
                  {p}
                </p>
              ))}
            </div>

            {lesson.keyVocabulary.length > 0 && (
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/50">
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Vocabulario clave del texto
                </h3>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {lesson.keyVocabulary.map((v, i) => {
                    const saved = isWordSaved(v.word);
                    return (
                      <div
                        key={i}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-bold text-slate-900 dark:text-white">
                              {v.word}
                            </span>
                            <button
                              onClick={() => speakText(v.word)}
                              className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800 dark:hover:text-indigo-400"
                              title="Escuchar pronunciación"
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                            {v.meaningEs}
                          </p>
                        </div>

                        <button
                          onClick={() =>
                            toggleSaveWord({
                              word: v.word,
                              phonetic: v.phonetic || "",
                              partOfSpeech: "vocab",
                              definitionEn: v.word,
                              definitionEs: v.meaningEs,
                              example:
                                v.example || `Taken from "${lesson.title}".`,
                              level: lesson.level,
                            })
                          }
                          title={
                            saved
                              ? "Quitar del Banco"
                              : "Guardar en Banco de Vocabulario"
                          }
                          className={`rounded-lg p-1.5 transition ${
                            saved
                              ? "bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300"
                              : "text-slate-400 hover:bg-slate-100 hover:text-violet-600 dark:hover:bg-slate-800"
                          }`}
                        >
                          {saved ? (
                            <BookmarkCheck className="h-4 w-4" />
                          ) : (
                            <Bookmark className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <button
                onClick={() =>
                  openTutorWithPrompt(
                    `Explícame las expresiones o frases más importantes de la lectura "${lesson.title}".`,
                    `Reading: "${lesson.title}" — ${lesson.paragraphs.join(" ").slice(0, 350)}`
                  )
                }
                className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
              >
                <MessageCircleQuestion className="h-4 w-4" />
                Preguntar al Profe sobre este texto
              </button>

              <button
                onClick={() => {
                  if (speakingFull) {
                    stopAllSpeech();
                    setSpeakingFull(false);
                  } else {
                    setSpeakingFull(true);
                    speakText(lesson.paragraphs.join(" "), {
                      rate: 0.95,
                      onEnd: () => setSpeakingFull(false),
                      onError: () => setSpeakingFull(false),
                    });
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {speakingFull ? (
                  <>
                    <Square className="h-3.5 w-3.5 fill-current text-rose-500" />
                    Detener audio
                  </>
                ) : (
                  <>
                    <Volume2 className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                    Escuchar texto completo
                  </>
                )}
              </button>
            </div>
          </article>

          {/* Exam Column: Part 1 MCQ + Part 2 Open Questions */}
          <section className="space-y-4 lg:col-span-5">
            <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-soft dark:border-slate-800 dark:bg-slate-900">
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                Parte 1 · Preguntas Tipo Test
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {answeredCount}/{totalQuestions}
              </span>
            </div>

            {lesson.questions.map((q, qIdx) => {
              const chosen = answers[q.id];
              const answered = chosen !== undefined;
              const isCorrect = chosen === q.correctIndex;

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
                        "border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-indigo-500";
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
                          onClick={() => handleSelectAnswer(q.id, optIdx)}
                          disabled={answered}
                          className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs transition sm:text-sm ${cls}`}
                        >
                          <span>{opt}</span>
                          {answered && right && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          )}
                          {answered && selected && !right && (
                            <XCircle className="h-4 w-4 shrink-0 text-rose-500 dark:text-rose-400" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {answered && (
                    <div
                      className={`mt-3 rounded-xl border p-3 text-xs leading-relaxed ${
                        isCorrect
                          ? "border-emerald-200 bg-emerald-50/70 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
                          : "border-amber-200 bg-amber-50/70 text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
                      }`}
                    >
                      <p className="font-bold">
                        {isCorrect ? "¡Correcto!" : "Respuesta explicada:"}
                      </p>
                      <p className="mt-1">
                        {q.optionExplanations && q.optionExplanations[chosen]
                          ? `${q.optionExplanations[chosen]} `
                          : ""}
                        {q.explanation}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}

            {answeredCount === totalQuestions && totalQuestions > 0 && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 text-xs text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                <strong>Parte 1 completada:</strong> {correctCount} de{" "}
                {totalQuestions} aciertos (+{25 + correctCount * 5} XP). ¡Ahora
                practica expresándote en la Parte 2!
              </div>
            )}

            {/* Part 2: Open Questions */}
            {lesson.openQuestions?.length > 0 && (
              <div className="space-y-4 pt-2">
                <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-soft dark:border-slate-800 dark:bg-slate-900">
                  <span className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                    <PenLine className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                    Parte 2 · Preguntas Abiertas (IA)
                  </span>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                    {lesson.openQuestions.length} redacciones
                  </span>
                </div>

                <form onSubmit={handleEvaluateOpen} className="space-y-4">
                  {lesson.openQuestions.map((oq, idx) => {
                    const val = openAnswers[oq.id] || "";
                    const words = val.trim().split(/\s+/).filter(Boolean).length;
                    const itemEval = openEval?.items.find(
                      (it) => it.id === oq.id
                    );

                    return (
                      <div
                        key={oq.id}
                        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900"
                      >
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          {idx + 1}. {oq.question}
                        </p>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          {oq.guidanceEs} (mín. {oq.minWords} palabras · llevas{" "}
                          {words})
                        </p>

                        <textarea
                          rows={3}
                          value={val}
                          onChange={(e) =>
                            setOpenAnswers((prev) => ({
                              ...prev,
                              [oq.id]: e.target.value,
                            }))
                          }
                          placeholder="Write your answer in English in your own words..."
                          className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        />

                        {itemEval && (
                          <div className="mt-3 space-y-2 rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 text-xs dark:border-indigo-900/70 dark:bg-indigo-950/30">
                            <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                              <span className="text-indigo-900 dark:text-indigo-200">
                                {itemEval.matchesSource
                                  ? "Coherente con la lectura"
                                  : "Revisa la idea respecto al texto"}
                              </span>
                              <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-white">
                                {itemEval.score.toFixed(1)} / 10
                              </span>
                            </div>

                            <p className="font-semibold text-emerald-800 dark:text-emerald-300">
                              Corregida: "{itemEval.correctedAnswer}"
                            </p>
                            <p className="text-slate-700 dark:text-slate-300">
                              {itemEval.feedbackEs}
                            </p>
                            {itemEval.improvedVersion && (
                              <p className="italic text-indigo-800 dark:text-indigo-300">
                                Versión más natural: "{itemEval.improvedVersion}"
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {openEvalError && (
                    <AIErrorCard
                      message={openEvalError.message}
                      retryAfterSec={openEvalError.retryAfterSec}
                      onRetry={() => handleEvaluateOpen()}
                    />
                  )}

                  <button
                    type="submit"
                    disabled={evaluatingOpen}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {evaluatingOpen ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Corrigiendo tus respuestas con IA...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        Corregir respuestas escritas con IA
                      </>
                    )}
                  </button>
                </form>

                {openEval && (
                  <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-600 to-violet-600 p-5 text-white shadow-card">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-indigo-100">
                        Nota de Redacción (Parte 2)
                      </span>
                      <span className="text-xl font-black">
                        {openEval.overallScore.toFixed(1)} / 10
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-indigo-50">
                      {openEval.summaryEs}
                    </p>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
