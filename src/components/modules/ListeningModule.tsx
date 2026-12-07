"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Headphones,
  Loader2,
  MessageCircleQuestion,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from "lucide-react";
import { LessonSkeleton } from "@/components/shared/LessonSkeleton";
import { TopicSelector } from "@/components/shared/TopicSelector";
import { useApp } from "@/context/AppContext";
import { generateLessonClient } from "@/lib/client-api";
import { playErrorTone, playLevelComplete, playSuccessChime } from "@/lib/sound";
import {
  AccentType,
  SpeedRate,
  isSpeechSupported,
  playDialogueLines,
  stopAllSpeech,
} from "@/lib/speech";
import { CEFR_INFO } from "@/lib/storage";
import { ListeningLesson } from "@/types";

const PRESET_TOPICS = ["Viajes", "Trabajo", "Vida diaria", "Tecnología"];

export function ListeningModule() {
  const {
    profile,
    isHydrated,
    soundEnabled,
    recordActivity,
    openTutorWithPrompt,
    setActiveLessonContext,
    setRuntimeDemoNotice,
  } = useApp();

  const [topic, setTopic] = useState("Viajes");
  const [format, setFormat] = useState<"dialogue" | "monologue">("dialogue");
  const [lesson, setLesson] = useState<ListeningLesson | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [accent, setAccent] = useState<AccentType>("en-US");
  const [rate, setRate] = useState<SpeedRate>(1.0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentLineIdx, setCurrentLineIdx] = useState(0);
  const [showTranscript, setShowTranscript] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const stopPlaybackRef = useRef<(() => void) | null>(null);

  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [completedSaved, setCompletedSaved] = useState(false);

  const stopAudio = useCallback(() => {
    if (stopPlaybackRef.current) {
      stopPlaybackRef.current();
      stopPlaybackRef.current = null;
    } else {
      stopAllSpeech();
    }
    setIsPlaying(false);
  }, []);

  useEffect(() => {
    setSpeechSupported(isSpeechSupported());
    return () => {
      stopAllSpeech();
    };
  }, []);

  const loadLesson = useCallback(
    async (selectedTopic: string, selectedFormat: "dialogue" | "monologue") => {
      stopAudio();
      setLoading(true);
      setErrorMsg(null);
      setCurrentLineIdx(0);
      setAnswers({});
      setCompletedSaved(false);
      setShowTranscript(false);
      try {
        const data = await generateLessonClient({
          type: "listening",
          level: profile.level,
          topic: selectedTopic,
          format: selectedFormat,
        });
        if (data.notice) setRuntimeDemoNotice(data.notice);
        if (data.lesson && "lines" in data.lesson) {
          setTopic(data.lesson.topic || selectedTopic);
          setLesson(data.lesson);
          setActiveLessonContext(
            `Listening (${data.lesson.level}): "${data.lesson.title}". Contexto: ${data.lesson.contextEs}`
          );
        } else {
          setErrorMsg("No se pudo generar el audio.");
        }
      } catch {
        setErrorMsg("Error de conexión al generar el audio.");
      } finally {
        setLoading(false);
      }
    },
    [profile.level, setActiveLessonContext, setRuntimeDemoNotice, stopAudio]
  );

  useEffect(() => {
    if (isHydrated && !lesson) {
      loadLesson(topic, format);
    }
    return () => {
      stopAudio();
      setActiveLessonContext(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHydrated, profile.level]);

  const startFromLine = (
    startIndex: number,
    customAccent?: AccentType,
    customRate?: SpeedRate
  ) => {
    if (!lesson || !speechSupported) return;
    stopAudio();
    setIsPlaying(true);
    const activeAccent = customAccent || accent;
    const activeRate = customRate || rate;

    stopPlaybackRef.current = playDialogueLines(lesson.lines, startIndex, {
      accent: activeAccent,
      rate: activeRate,
      onLineStart: (idx) => setCurrentLineIdx(idx),
      onComplete: () => {
        setIsPlaying(false);
        setCurrentLineIdx(0);
      },
      onError: () => {
        setIsPlaying(false);
      },
    });
  };

  const togglePlayPause = () => {
    if (isPlaying) {
      stopAudio();
    } else {
      startFromLine(currentLineIdx);
    }
  };

  const handleRestart = () => {
    setCurrentLineIdx(0);
    startFromLine(0);
  };

  const handleChangeAccent = (newAccent: AccentType) => {
    setAccent(newAccent);
    if (isPlaying) {
      startFromLine(currentLineIdx, newAccent, rate);
    }
  };

  const handleChangeRate = (newRate: SpeedRate) => {
    setRate(newRate);
    if (isPlaying) {
      startFromLine(currentLineIdx, accent, newRate);
    }
  };

  const handleSelectAnswer = (questionId: string, optIdx: number) => {
    if (answers[questionId] !== undefined || !lesson) return;
    const question = lesson.questions.find((q) => q.id === questionId);
    const isCorrect = question ? optIdx === question.correctIndex : false;

    const next = { ...answers, [questionId]: optIdx };
    setAnswers(next);

    const finishedAll = Object.keys(next).length === lesson.questions.length;
    if (finishedAll && !completedSaved) {
      playLevelComplete(soundEnabled);
      const correctCount = lesson.questions.filter(
        (q) => next[q.id] === q.correctIndex
      ).length;
      const pct = Math.round((correctCount / lesson.questions.length) * 100);
      recordActivity({
        module: "listening",
        title: `Listening: ${lesson.title}`,
        score: pct,
        xpEarned: 25 + correctCount * 5,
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
  const audioProgress =
    lesson && lesson.lines.length > 0
      ? Math.round(
          ((currentLineIdx + (isPlaying ? 1 : 0)) / lesson.lines.length) * 100
        )
      : 0;

  return (
    <div className="space-y-6">
      {/* Header & Free Topic Controls */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-50 text-sky-600 dark:bg-sky-950/70 dark:text-sky-400">
              <Headphones className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Listening Interactivo
                </h1>
                <span
                  className={`rounded-md border px-2 py-0.5 text-xs font-bold ${levelInfo.badgeBg} ${levelInfo.badgeText} ${levelInfo.badgeBorder} dark:border-indigo-800 dark:bg-indigo-950 dark:text-indigo-300`}
                >
                  {profile.level}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Audio nativo (Web Speech API) sobre cualquier tema, acento US/UK
                y velocidad 0.8x / 1.0x
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800">
              {(
                [
                  { id: "dialogue", label: "Diálogo" },
                  { id: "monologue", label: "Monólogo" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  onClick={() => {
                    setFormat(f.id);
                    loadLesson(topic, f.id);
                  }}
                  className={`rounded-lg px-3 py-1 transition ${
                    format === f.id
                      ? "bg-white text-indigo-700 shadow-xs dark:bg-slate-700 dark:text-indigo-300"
                      : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <button
              onClick={() => loadLesson(topic, format)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              Regenerar
            </button>
          </div>
        </div>

        <TopicSelector
          currentTopic={topic}
          presets={PRESET_TOPICS}
          loading={loading}
          placeholder="Tema libre para el audio (ej. Entrevista Tech, Viaje a Tokio, Deportes...)"
          buttonLabel="Generar audio"
          onSelectTopic={(t) => {
            setTopic(t);
            loadLesson(t, format);
          }}
        />
      </div>

      {!speechSupported && (
        <div className="flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
          <AlertCircle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
          Tu navegador actual no soporta Web Speech API. Puedes activar la
          transcripción para leer el diálogo y responder las preguntas.
        </div>
      )}

      {errorMsg && !loading && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
          <span className="flex items-center gap-2 font-semibold">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {errorMsg}
          </span>
          <button
            onClick={() => loadLesson(topic, format)}
            className="rounded-lg bg-rose-600 px-3 py-1.5 font-bold text-white hover:bg-rose-700"
          >
            Reintentar
          </button>
        </div>
      )}

      {loading && (
        <LessonSkeleton
          title={`Preparando escena de audio para nivel ${profile.level}...`}
          subtitle={`Tema: ${topic} (${format === "dialogue" ? "Diálogo" : "Monólogo"})`}
        />
      )}

      {!loading && lesson && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Audio Player + Transcript */}
          <div className="space-y-5 lg:col-span-6">
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-card dark:border-slate-800 dark:bg-slate-900">
              <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-6 text-white">
                <div className="flex items-center justify-between text-xs text-indigo-200">
                  <span className="font-bold uppercase tracking-wider">
                    {lesson.format === "dialogue" ? "Diálogo" : "Monólogo"} ·{" "}
                    {lesson.topic}
                  </span>
                  <span>
                    Línea {Math.min(currentLineIdx + 1, lesson.lines.length)} de{" "}
                    {lesson.lines.length}
                  </span>
                </div>

                <h2 className="mt-2 text-xl font-extrabold">{lesson.title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  {lesson.contextEs}
                </p>

                <div className="mt-5 flex items-center gap-3">
                  <div className="flex h-7 items-end gap-1">
                    {[0, 1, 2, 3].map((bar) => (
                      <span
                        key={bar}
                        className={`w-1 rounded-full bg-sky-400 transition-all ${
                          isPlaying
                            ? "h-6 animate-equalizer"
                            : "h-2 opacity-40"
                        }`}
                        style={{ animationDelay: `${bar * 0.15}s` }}
                      />
                    ))}
                  </div>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full rounded-full bg-sky-400 transition-all duration-300"
                      style={{ width: `${audioProgress}%` }}
                    />
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <button
                      onClick={togglePlayPause}
                      disabled={!speechSupported}
                      className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-2.5 text-sm font-bold text-slate-900 shadow-md transition hover:bg-sky-50 disabled:opacity-40"
                    >
                      {isPlaying ? (
                        <>
                          <Pause className="h-4 w-4 fill-slate-900" />
                          Pausar
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4 fill-slate-900" />
                          {currentLineIdx > 0 ? "Continuar" : "Escuchar"}
                        </>
                      )}
                    </button>

                    <button
                      onClick={handleRestart}
                      disabled={!speechSupported}
                      title="Reiniciar desde el principio"
                      className="rounded-2xl border border-white/20 bg-white/10 p-2.5 text-white transition hover:bg-white/20"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-xl bg-white/10 p-1 text-xs font-bold">
                      {(
                        [
                          { id: "en-US", label: "US" },
                          { id: "en-GB", label: "UK" },
                        ] as const
                      ).map((ac) => (
                        <button
                          key={ac.id}
                          onClick={() => handleChangeAccent(ac.id)}
                          className={`rounded-lg px-2.5 py-1 transition ${
                            accent === ac.id
                              ? "bg-white text-slate-900"
                              : "text-slate-300 hover:text-white"
                          }`}
                        >
                          {ac.label}
                        </button>
                      ))}
                    </div>

                    <div className="inline-flex rounded-xl bg-white/10 p-1 text-xs font-bold">
                      {([0.8, 1.0, 1.15] as SpeedRate[]).map((spd) => (
                        <button
                          key={spd}
                          onClick={() => handleChangeRate(spd)}
                          className={`rounded-lg px-2 py-1 transition ${
                            rate === spd
                              ? "bg-sky-400 text-slate-950"
                              : "text-slate-300 hover:text-white"
                          }`}
                        >
                          {spd === 1.0 ? "1.0x" : `${spd}x`}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-3 p-5">
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setShowTranscript((v) => !v)}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    {showTranscript ? (
                      <>
                        <EyeOff className="h-4 w-4" />
                        Ocultar transcripción
                      </>
                    ) : (
                      <>
                        <Eye className="h-4 w-4" />
                        Mostrar transcripción
                      </>
                    )}
                  </button>

                  <button
                    onClick={() =>
                      openTutorWithPrompt(
                        `Explícame las expresiones clave del audio "${lesson.title}".`,
                        `Listening (${lesson.level}): "${lesson.title}" — ${lesson.lines.map((l) => l.text).join(" ").slice(0, 350)}`
                      )
                    }
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
                  >
                    <MessageCircleQuestion className="h-4 w-4" />
                    Dudas al Profe
                  </button>
                </div>

                {showTranscript && (
                  <div className="mt-4 space-y-2.5">
                    {lesson.lines.map((line, idx) => {
                      const active = isPlaying && currentLineIdx === idx;
                      return (
                        <button
                          key={idx}
                          onClick={() => startFromLine(idx)}
                          className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left text-sm transition ${
                            active
                              ? "border-sky-300 bg-sky-50/80 text-slate-900 dark:border-sky-700 dark:bg-sky-950/60 dark:text-white"
                              : "border-slate-100 bg-slate-50/50 text-slate-700 hover:border-slate-200 hover:bg-slate-100/60 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-300 dark:hover:bg-slate-800"
                          }`}
                        >
                          <Volume2
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              active
                                ? "text-sky-600 dark:text-sky-400"
                                : "text-slate-400"
                            }`}
                          />
                          <div>
                            <span className="mr-1.5 text-xs font-extrabold uppercase text-indigo-600 dark:text-indigo-400">
                              {line.speaker}:
                            </span>
                            <span className="leading-relaxed">{line.text}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Questions */}
          <div className="space-y-4 lg:col-span-6">
            <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-soft dark:border-slate-800 dark:bg-slate-900">
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                Preguntas de comprensión auditiva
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
                        "border-slate-200 bg-white text-slate-700 hover:border-sky-300 hover:bg-sky-50/40 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-sky-500";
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
                        {isCorrect ? "¡Bien escuchado!" : "Explicación:"}
                      </p>
                      <p className="mt-1">{q.explanation}</p>
                    </div>
                  )}
                </div>
              );
            })}

            {answeredCount === totalQuestions && totalQuestions > 0 && (
              <div className="rounded-2xl border border-sky-200 bg-gradient-to-br from-sky-600 to-indigo-600 p-5 text-white shadow-card">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-100">
                  <Sparkles className="h-4 w-4" />
                  Listening completado
                </div>
                <p className="mt-1 text-lg font-extrabold">
                  Resultado: {correctCount} de {totalQuestions} aciertos (+
                  {25 + correctCount * 5} XP)
                </p>
                <button
                  onClick={() => loadLesson(topic, format)}
                  className="mt-3 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-bold text-sky-700 transition hover:bg-sky-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Practicar otro audio
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
