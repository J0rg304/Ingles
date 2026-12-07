"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  Clock,
  Loader2,
  MessageCircleQuestion,
  RefreshCw,
  Sparkles,
  Square,
  Volume2,
  XCircle,
} from "lucide-react";
import { LessonSkeleton } from "@/components/shared/LessonSkeleton";
import { TopicSelector } from "@/components/shared/TopicSelector";
import { useApp } from "@/context/AppContext";
import { generateLessonClient } from "@/lib/client-api";
import { playErrorTone, playLevelComplete, playSuccessChime } from "@/lib/sound";
import { speakText, stopAllSpeech } from "@/lib/speech";
import { CEFR_INFO } from "@/lib/storage";
import { ReadingLesson } from "@/types";

const PRESET_TOPICS = ["Tecnología", "Viajes", "Negocios", "Cultura"];

export function ReadingModule() {
  const {
    profile,
    isHydrated,
    soundEnabled,
    recordActivity,
    toggleSaveWord,
    isWordSaved,
    openTutorWithPrompt,
    setActiveLessonContext,
    setRuntimeDemoNotice,
  } = useApp();

  const [topic, setTopic] = useState("Tecnología");
  const [lesson, setLesson] = useState<ReadingLesson | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [speakingFull, setSpeakingFull] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [completedSaved, setCompletedSaved] = useState(false);

  const loadLesson = useCallback(
    async (selectedTopic: string) => {
      stopAllSpeech();
      setSpeakingFull(false);
      setLoading(true);
      setErrorMsg(null);
      setAnswers({});
      setCompletedSaved(false);
      try {
        const data = await generateLessonClient({
          type: "reading",
          level: profile.level,
          topic: selectedTopic,
        });
        if (data.notice) setRuntimeDemoNotice(data.notice);
        if (data.lesson && "paragraphs" in data.lesson) {
          setTopic(data.lesson.topic || selectedTopic);
          setLesson(data.lesson);
          setActiveLessonContext(
            `Reading (${data.lesson.level}): "${data.lesson.title}". Texto: ${data.lesson.paragraphs[0]?.slice(0, 140)}...`
          );
        } else {
          setErrorMsg("No se pudo cargar la lectura. Inténtalo de nuevo.");
        }
      } catch {
        setErrorMsg("Error de conexión al generar la lectura.");
      } finally {
        setLoading(false);
      }
    },
    [profile.level, setActiveLessonContext, setRuntimeDemoNotice]
  );

  useEffect(() => {
    if (isHydrated && !lesson) {
      loadLesson(topic);
    }
    return () => {
      stopAllSpeech();
      setActiveLessonContext(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHydrated, profile.level]);

  const handleSelectAnswer = (questionId: string, optionIdx: number) => {
    if (answers[questionId] !== undefined || !lesson) return;
    const question = lesson.questions.find((q) => q.id === questionId);
    const isCorrect = question ? optionIdx === question.correctIndex : false;

    const next = { ...answers, [questionId]: optionIdx };
    setAnswers(next);

    const finishedAll = Object.keys(next).length === lesson.questions.length;
    if (finishedAll && !completedSaved) {
      playLevelComplete(soundEnabled);
      const correctCount = lesson.questions.filter(
        (q) => next[q.id] === q.correctIndex
      ).length;
      const pct = Math.round((correctCount / lesson.questions.length) * 100);
      const xp = 25 + correctCount * 5;
      recordActivity({
        module: "reading",
        title: `Reading: ${lesson.title}`,
        score: pct,
        xpEarned: xp,
      });
      setCompletedSaved(true);
    } else if (isCorrect) {
      playSuccessChime(soundEnabled);
    } else {
      playErrorTone(soundEnabled);
    }
  };

  const levelInfo = CEFR_INFO[profile.level];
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
                  Reading Adaptativo
                </h1>
                <span
                  className={`rounded-md border px-2 py-0.5 text-xs font-bold ${levelInfo.badgeBg} ${levelInfo.badgeText} ${levelInfo.badgeBorder} dark:border-indigo-800 dark:bg-indigo-950 dark:text-indigo-300`}
                >
                  {profile.level}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Elige o escribe cualquier tema para generar una lectura calibrada
                a tu nivel
              </p>
            </div>
          </div>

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
            Regenerar texto
          </button>
        </div>

        <TopicSelector
          currentTopic={topic}
          presets={PRESET_TOPICS}
          loading={loading}
          placeholder="Tema libre para tu lectura (ej. Inteligencia Artificial, Viaje a Tokio, Fútbol...)"
          buttonLabel="Generar lectura"
          onSelectTopic={(t) => {
            setTopic(t);
            loadLesson(t);
          }}
        />
      </div>

      {errorMsg && !loading && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
          <span className="flex items-center gap-2 font-semibold">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {errorMsg}
          </span>
          <button
            onClick={() => loadLesson(topic)}
            className="rounded-lg bg-rose-600 px-3 py-1.5 font-bold text-white hover:bg-rose-700"
          >
            Reintentar
          </button>
        </div>
      )}

      {loading && (
        <LessonSkeleton
          title={`Redactando texto adaptado a nivel ${profile.level}...`}
          subtitle={`Tema: ${topic}`}
        />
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

            {/* Key Vocabulary */}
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

          {/* Comprehension Questions Column */}
          <section className="space-y-4 lg:col-span-5">
            <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-soft dark:border-slate-800 dark:bg-slate-900">
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                Comprensión lectora
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {answeredCount}/{totalQuestions} respondidas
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
              <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-600 to-violet-600 p-5 text-white shadow-card">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-100">
                  <Sparkles className="h-4 w-4" />
                  Lectura completada
                </div>
                <p className="mt-1 text-lg font-extrabold">
                  Resultado: {correctCount} de {totalQuestions} aciertos (+
                  {25 + correctCount * 5} XP)
                </p>
                <button
                  onClick={() => loadLesson(topic)}
                  className="mt-3 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Generar otro texto
                </button>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
