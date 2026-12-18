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
  PenLine,
  Play,
  RefreshCw,
  RotateCcw,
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
import {
  AccentType,
  SpeedRate,
  isSpeechSupported,
  playDialogueLines,
  stopAllSpeech,
} from "@/lib/speech";
import { CEFR_INFO } from "@/lib/storage";
import { ListeningLesson, OpenExamEvaluation } from "@/types";

const PRESET_TOPICS = [
  "Viaje a Tokio",
  "Cocina japonesa",
  "Entrevista Tech",
  "Coches eléctricos",
];

export function ListeningModule() {
  const {
    profile,
    soundEnabled,
    recordActivity,
    openTutorWithPrompt,
    setActiveLessonContext,
  } = useApp();

  const [topic, setTopic] = useState("Viaje a Tokio");
  const [format, setFormat] = useState<"dialogue" | "monologue">("dialogue");
  const [lesson, setLesson] = useState<ListeningLesson | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorState, setErrorState] = useState<{
    message: string;
    retryAfterSec?: number;
  } | null>(null);

  const [accent, setAccent] = useState<AccentType>("en-US");
  const [rate, setRate] = useState<SpeedRate>(1.0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentLineIdx, setCurrentLineIdx] = useState(0);
  const [showTranscript, setShowTranscript] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const stopPlaybackRef = useRef<(() => void) | null>(null);
  const requestIdRef = useRef(0);
  const initLevelRef = useRef<string | null>(null);
  const topicRef = useRef(topic);
  topicRef.current = topic;
  const formatRef = useRef(format);
  formatRef.current = format;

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
      setActiveLessonContext(null);
    };
  }, [setActiveLessonContext]);

  const loadLesson = useCallback(
    async (selectedTopic: string, selectedFormat: "dialogue" | "monologue") => {
      const reqId = ++requestIdRef.current;
      stopAudio();
      setLoading(true);
      setErrorState(null);
      setCurrentLineIdx(0);
      setAnswers({});
      setMcqXpSaved(false);
      setOpenAnswers({});
      setOpenEval(null);
      setOpenEvalError(null);
      setShowTranscript(false);

      try {
        const data = await generateLessonClient({
          type: "listening",
          level: profile.level,
          topic: selectedTopic,
          format: selectedFormat,
        });
        if (reqId !== requestIdRef.current) return;

        if (data.error || !data.lesson || !("lines" in data.lesson)) {
          setErrorState({
            message:
              data.error || "No se pudo generar el audio. Pulsa Reintentar.",
            retryAfterSec: data.retryAfterSec,
          });
          return;
        }
        setTopic(data.lesson.topic || selectedTopic);
        setLesson(data.lesson);
        setActiveLessonContext(
          `Listening (${data.lesson.level}): "${data.lesson.title}". Contexto: ${data.lesson.contextEs}`
        );
      } catch {
        if (reqId !== requestIdRef.current) return;
        setErrorState({
          message: "Error de conexión al generar el audio.",
        });
      } finally {
        if (reqId === requestIdRef.current) {
          setLoading(false);
        }
      }
    },
    [profile.level, setActiveLessonContext, stopAudio]
  );

  useEffect(() => {
    if (initLevelRef.current !== profile.level) {
      initLevelRef.current = profile.level;
      const cached = loadModuleSession<{
        topic: string;
        format: "dialogue" | "monologue";
        lesson: ListeningLesson;
        answers: Record<string, number>;
        mcqXpSaved: boolean;
        openAnswers: Record<string, string>;
        openEval: OpenExamEvaluation | null;
      }>(makeSessionKey("listening", profile.level));

      if (cached?.lesson) {
        requestIdRef.current += 1;
        setTopic(cached.topic || cached.lesson.topic);
        setFormat(cached.format || cached.lesson.format || "dialogue");
        setLesson(cached.lesson);
        setAnswers(cached.answers || {});
        setMcqXpSaved(Boolean(cached.mcqXpSaved));
        setOpenAnswers(cached.openAnswers || {});
        setOpenEval(cached.openEval || null);
        setErrorState(null);
        setLoading(false);
        setActiveLessonContext(
          `Listening (${cached.lesson.level}): "${cached.lesson.title}". Contexto: ${cached.lesson.contextEs}`
        );
      } else {
        loadLesson(topicRef.current, formatRef.current);
      }
    }
  }, [profile.level, loadLesson, setActiveLessonContext]);

  useEffect(() => {
    if (!lesson) return;
    saveModuleSession(makeSessionKey("listening", profile.level), {
      topic,
      format,
      lesson,
      answers,
      mcqXpSaved,
      openAnswers,
      openEval,
    });
  }, [profile.level, topic, format, lesson, answers, mcqXpSaved, openAnswers, openEval]);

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
    if (finishedAll && !mcqXpSaved) {
      playLevelComplete(soundEnabled);
      const correctCount = lesson.questions.filter(
        (q) => next[q.id] === q.correctIndex
      ).length;
      const pct = Math.round((correctCount / lesson.questions.length) * 100);
      recordActivity({
        module: "listening",
        title: `Listening (Test): ${lesson.title}`,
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
        module: "listening",
        level: profile.level,
        sourceTitle: lesson.title,
        sourceText: lesson.lines.map((l) => `${l.speaker}: ${l.text}`).join("\n"),
        items,
      });

      if (data.error || !data.evaluation) {
        setOpenEvalError({
          message:
            data.error ||
            "No se pudieron corregir tus respuestas. Pulsa Reintentar.",
          retryAfterSec: data.retryAfterSec,
        });
        return;
      }

      setOpenEval(data.evaluation);
      playLevelComplete(soundEnabled);
      recordActivity({
        module: "listening",
        title: `Listening (Redacción): ${lesson.title}`,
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
                  Listening Interactivo + Examen Completo
                </h1>
                <span
                  className={`rounded-md border px-2 py-0.5 text-xs font-bold ${levelInfo.badgeBg} ${levelInfo.badgeText} ${levelInfo.badgeBorder} dark:border-indigo-800 dark:bg-indigo-950 dark:text-indigo-300`}
                >
                  {profile.level}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Audio generado por IA con voces US/UK, test auditivo y
                preguntas abiertas corregidas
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
                    if (lesson) loadLesson(topic, f.id);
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

            {lesson && (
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
                Nuevo audio
              </button>
            )}
          </div>
        </div>

        <TopicSelector
          currentTopic={topic}
          presets={PRESET_TOPICS}
          loading={loading}
          placeholder="Tema libre para el audio (ej. Viaje a Tokio, Cocina japonesa, Historia del cine...)"
          buttonLabel="Generar audio con IA"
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
          transcripción para leer el guion y responder las preguntas.
        </div>
      )}

      {errorState && !loading && (
        <AIErrorCard
          message={errorState.message}
          retryAfterSec={errorState.retryAfterSec}
          onRetry={() => loadLesson(topic, format)}
        />
      )}

      {loading && (
        <LessonSkeleton
          title={`Creando ${format === "dialogue" ? "diálogo" : "monólogo"} inédito sobre "${topic}"...`}
          subtitle={`Calibrado al nivel ${profile.level} con examen auditivo completo`}
        />
      )}

      {!loading && !lesson && !errorState && (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white/80 p-10 text-center dark:border-slate-700 dark:bg-slate-900/60">
          <Headphones className="mx-auto mb-3 h-10 w-10 text-sky-500" />
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            Elige un tema para generar tu escena de audio
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            La IA escribirá un guion realista sobre ese tema, podrás escucharlo
            con voces US/UK y completar test + preguntas escritas.
          </p>
          <button
            onClick={() => loadLesson(topic, format)}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-sky-700"
          >
            <Sparkles className="h-4 w-4" />
            Generar audio sobre "{topic}"
          </button>
        </div>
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

          {/* Exam Column: Part 1 MCQ + Part 2 Open Questions */}
          <div className="space-y-4 lg:col-span-6">
            <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-soft dark:border-slate-800 dark:bg-slate-900">
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                Parte 1 · Test de comprensión auditiva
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
              <div className="rounded-2xl border border-sky-200 bg-sky-50/80 p-4 text-xs text-sky-950 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-200">
                <strong>Parte 1 completada:</strong> {correctCount} de{" "}
                {totalQuestions} aciertos (+{25 + correctCount * 5} XP).
              </div>
            )}

            {/* Part 2: Open Questions */}
            {lesson.openQuestions?.length > 0 && (
              <div className="space-y-4 pt-2">
                <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-soft dark:border-slate-800 dark:bg-slate-900">
                  <span className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                    <PenLine className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                    Parte 2 · Preguntas Abiertas (IA)
                  </span>
                  <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-bold text-sky-700 dark:bg-sky-950/70 dark:text-sky-300">
                    {lesson.openQuestions.length} redacciones
                  </span>
                </div>

                <form onSubmit={handleEvaluateOpen} className="space-y-4">
                  {lesson.openQuestions.map((oq, idx) => {
                    const val = openAnswers[oq.id] || "";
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
                          {oq.guidanceEs}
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
                          placeholder="Write your answer in English based on the audio..."
                          className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 outline-none focus:border-sky-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        />

                        {itemEval && (
                          <div className="mt-3 space-y-2 rounded-xl border border-sky-200 bg-sky-50/50 p-3.5 text-xs dark:border-sky-900/70 dark:bg-sky-950/30">
                            <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                              <span className="text-sky-900 dark:text-sky-200">
                                {itemEval.matchesSource
                                  ? "Coherente con el audio"
                                  : "Revisa la idea según lo escuchado"}
                              </span>
                              <span className="rounded-full bg-sky-600 px-2.5 py-0.5 text-white">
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
                              <p className="italic text-sky-800 dark:text-sky-300">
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
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-sky-600 px-5 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-sky-700 disabled:opacity-50"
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
                  <div className="rounded-2xl border border-sky-200 bg-gradient-to-br from-sky-600 to-indigo-600 p-5 text-white shadow-card">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-sky-100">
                        Nota de Redacción (Parte 2)
                      </span>
                      <span className="text-xl font-black">
                        {openEval.overallScore.toFixed(1)} / 10
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-sky-50">
                      {openEval.summaryEs}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
