"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Brain,
  CheckCircle2,
  Download,
  Loader2,
  Mic,
  MicOff,
  RefreshCw,
  RotateCw,
  Search,
  Sparkles,
  Trash2,
  Volume2,
  XCircle,
} from "lucide-react";
import { LessonSkeleton } from "@/components/shared/LessonSkeleton";
import { TopicSelector } from "@/components/shared/TopicSelector";
import { useApp } from "@/context/AppContext";
import { playErrorTone, playLevelComplete, playSuccessChime } from "@/lib/sound";
import { speakText } from "@/lib/speech";
import {
  calculatePronunciationScore,
  isSpeechRecognitionSupported,
  startListening,
} from "@/lib/speech-recognition";
import { CEFR_INFO, exportVocabularyToCSV } from "@/lib/storage";
import { VocabularyLesson } from "@/types";

const PRESET_TOPICS = ["Trabajo", "Viajes", "Tecnología", "Vida diaria"];

export function VocabularyModule() {
  const {
    profile,
    isHydrated,
    soundEnabled,
    recordActivity,
    toggleSaveWord,
    isWordSaved,
    toggleMasteredWord,
    removeSavedWord,
    setActiveLessonContext,
    setRuntimeDemoNotice,
  } = useApp();

  const [tab, setTab] = useState<"flashcards" | "fillblanks" | "bank">(
    "flashcards"
  );
  const [topic, setTopic] = useState("Trabajo");
  const [lesson, setLesson] = useState<VocabularyLesson | null>(null);
  const [loading, setLoading] = useState(false);

  // Flashcards state
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Pronunciation practice (STT)
  const [sttSupported, setSttSupported] = useState(false);
  const [listeningPronunciation, setListeningPronunciation] = useState(false);
  const [spokenResult, setSpokenResult] = useState<{
    word: string;
    heard: string;
    score: number;
  } | null>(null);
  const stopMicRef = useRef<(() => void) | null>(null);

  // Fill in the blanks state
  const [blankInputs, setBlankInputs] = useState<Record<string, string>>({});
  const [checkedBlanks, setCheckedBlanks] = useState<Record<string, boolean>>(
    {}
  );
  const [fillXpAwarded, setFillXpAwarded] = useState(false);

  // Bank filter state
  const [bankSearch, setBankSearch] = useState("");
  const [bankFilter, setBankFilter] = useState<"all" | "pending" | "mastered">(
    "all"
  );

  useEffect(() => {
    setSttSupported(isSpeechRecognitionSupported());
    return () => {
      stopMicRef.current?.();
    };
  }, []);

  const loadLesson = useCallback(
    async (selectedTopic: string) => {
      setLoading(true);
      setCardIndex(0);
      setFlipped(false);
      setSpokenResult(null);
      setBlankInputs({});
      setCheckedBlanks({});
      setFillXpAwarded(false);

      try {
        const res = await fetch("/api/generate-lesson", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "vocabulary",
            level: profile.level,
            topic: selectedTopic,
          }),
        });
        const data = (await res.json()) as {
          lesson?: VocabularyLesson;
          notice?: string;
        };
        if (data.notice) setRuntimeDemoNotice(data.notice);
        if (data.lesson) {
          setTopic(data.lesson.topic || selectedTopic);
          setLesson(data.lesson);
          setActiveLessonContext(
            `Vocabulario (${data.lesson.level}): ${data.lesson.topic} — ${data.lesson.grammarFocus}`
          );
        }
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
    return () => setActiveLessonContext(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHydrated, profile.level]);

  const currentCard = lesson?.flashcards[cardIndex];

  const handlePracticePronunciation = (targetWord: string) => {
    if (listeningPronunciation) {
      stopMicRef.current?.();
      setListeningPronunciation(false);
      return;
    }
    setSpokenResult(null);
    setListeningPronunciation(true);

    stopMicRef.current = startListening({
      lang: "en-US",
      onResult: (transcript) => {
        const score = calculatePronunciationScore(targetWord, transcript);
        setSpokenResult({ word: targetWord, heard: transcript, score });
        if (score >= 75) {
          playSuccessChime(soundEnabled);
        } else {
          playErrorTone(soundEnabled);
        }
      },
      onEnd: () => {
        setListeningPronunciation(false);
      },
      onError: () => {
        setListeningPronunciation(false);
      },
    });
  };

  const handleCheckBlank = (itemId: string, chosenValue?: string) => {
    const item = lesson?.fillBlanks.find((b) => b.id === itemId);
    if (!item || checkedBlanks[itemId]) return;

    const val = (chosenValue ?? blankInputs[itemId] ?? "").trim();
    if (!val) return;

    const isRight = val.toLowerCase() === item.answer.trim().toLowerCase();
    const updatedInputs = { ...blankInputs, [itemId]: val };
    const updatedChecked = { ...checkedBlanks, [itemId]: true };
    setBlankInputs(updatedInputs);
    setCheckedBlanks(updatedChecked);

    if (
      lesson &&
      !fillXpAwarded &&
      Object.keys(updatedChecked).length === lesson.fillBlanks.length
    ) {
      playLevelComplete(soundEnabled);
      const correctCount = lesson.fillBlanks.filter(
        (b) =>
          (updatedInputs[b.id] || "").trim().toLowerCase() ===
          b.answer.trim().toLowerCase()
      ).length;
      const pct = Math.round((correctCount / lesson.fillBlanks.length) * 100);
      recordActivity({
        module: "vocabulary",
        title: `Vocabulario & Gramática: ${lesson.topic}`,
        score: pct,
        xpEarned: 20 + correctCount * 5,
      });
      setFillXpAwarded(true);
    } else if (isRight) {
      playSuccessChime(soundEnabled);
    } else {
      playErrorTone(soundEnabled);
    }
  };

  const handleExportCSV = () => {
    if (profile.savedVocabulary.length === 0) return;
    const csv = exportVocabularyToCSV(profile.savedVocabulary);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `fluentai-vocabulario-${profile.level.toLowerCase()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const filteredBank = useMemo(() => {
    const q = bankSearch.trim().toLowerCase();
    return profile.savedVocabulary.filter((w) => {
      if (bankFilter === "pending" && w.mastered) return false;
      if (bankFilter === "mastered" && !w.mastered) return false;
      if (!q) return true;
      return (
        w.word.toLowerCase().includes(q) ||
        w.definitionEs.toLowerCase().includes(q)
      );
    });
  }, [profile.savedVocabulary, bankSearch, bankFilter]);

  const levelInfo = CEFR_INFO[profile.level];
  const fillCorrectCount =
    lesson?.fillBlanks.filter(
      (b) =>
        checkedBlanks[b.id] &&
        (blankInputs[b.id] || "").trim().toLowerCase() ===
          b.answer.trim().toLowerCase()
    ).length || 0;

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-50 text-violet-600 dark:bg-violet-950/70 dark:text-violet-400">
              <Brain className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Vocabulario & Gramática
                </h1>
                <span
                  className={`rounded-md border px-2 py-0.5 text-xs font-bold ${levelInfo.badgeBg} ${levelInfo.badgeText} ${levelInfo.badgeBorder} dark:border-indigo-800 dark:bg-indigo-950 dark:text-indigo-300`}
                >
                  {profile.level}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lesson?.grammarFocus ||
                  "Flashcards con audio y pronunciación, ejercicios y banco exportable"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-bold dark:border-slate-700 dark:bg-slate-800">
              {(
                [
                  { id: "flashcards", label: "Flashcards" },
                  { id: "fillblanks", label: "Rellenar huecos" },
                  {
                    id: "bank",
                    label: `Banco (${profile.savedVocabulary.length})`,
                  },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`rounded-lg px-3 py-1.5 transition ${
                    tab === item.id
                      ? "bg-white text-violet-700 shadow-xs dark:bg-slate-700 dark:text-violet-300"
                      : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              onClick={() => loadLesson(topic)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              Nuevo set
            </button>
          </div>
        </div>

        {tab !== "bank" && (
          <TopicSelector
            currentTopic={topic}
            presets={PRESET_TOPICS}
            loading={loading}
            placeholder="Tema libre para vocabulario (ej. Entrevista Tech, Cocina, Startups...)"
            buttonLabel="Generar vocabulario"
            onSelectTopic={(t) => {
              setTopic(t);
              loadLesson(t);
            }}
          />
        )}
      </div>

      {loading && tab !== "bank" && (
        <LessonSkeleton
          title={`Creando tarjetas y ejercicios para nivel ${profile.level}...`}
          subtitle={`Tema: ${topic}`}
        />
      )}

      {/* TAB 1: FLASHCARDS */}
      {!loading && tab === "flashcards" && lesson && currentCard && (
        <div className="mx-auto max-w-2xl space-y-5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
            <span>
              Tarjeta {cardIndex + 1} de {lesson.flashcards.length}
            </span>
            <button
              onClick={() =>
                toggleSaveWord({
                  word: currentCard.word,
                  phonetic: currentCard.phonetic,
                  partOfSpeech: currentCard.partOfSpeech,
                  definitionEn: currentCard.definitionEn,
                  definitionEs: currentCard.definitionEs,
                  example: currentCard.example,
                  level: lesson.level,
                })
              }
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                isWordSaved(currentCard.word)
                  ? "border-violet-300 bg-violet-50 text-violet-700 dark:border-violet-700 dark:bg-violet-950/70 dark:text-violet-300"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              }`}
            >
              {isWordSaved(currentCard.word) ? (
                <>
                  <BookmarkCheck className="h-4 w-4" />
                  Guardada en Banco
                </>
              ) : (
                <>
                  <Bookmark className="h-4 w-4" />
                  Guardar palabra
                </>
              )}
            </button>
          </div>

          {/* 3D Flip Card */}
          <div
            className="perspective cursor-pointer"
            onClick={() => setFlipped((f) => !f)}
          >
            <div
              className={`preserve-3d relative min-h-[320px] w-full transition-transform duration-500 ${
                flipped ? "rotate-y-180" : ""
              }`}
            >
              {/* Front */}
              <div className="backface-hidden absolute inset-0 flex flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-card dark:border-slate-800 dark:bg-slate-900">
                <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-violet-700 dark:bg-violet-950/80 dark:text-violet-300">
                  {currentCard.partOfSpeech}
                </span>
                <h2 className="mt-4 text-4xl font-black tracking-tight text-slate-900 dark:text-white">
                  {currentCard.word}
                </h2>
                <p className="mt-2 font-mono text-sm text-slate-500 dark:text-slate-400">
                  {currentCard.phonetic}
                </p>

                <div
                  className="mt-5 flex flex-wrap items-center justify-center gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    onClick={() =>
                      speakText(currentCard.word, { accent: "en-US" })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <Volume2 className="h-4 w-4" />
                    US
                  </button>
                  <button
                    onClick={() =>
                      speakText(currentCard.word, { accent: "en-GB" })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <Volume2 className="h-4 w-4" />
                    UK
                  </button>

                  {sttSupported && (
                    <button
                      onClick={() =>
                        handlePracticePronunciation(currentCard.word)
                      }
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                        listeningPronunciation
                          ? "border-rose-400 bg-rose-50 text-rose-700 animate-pulse dark:border-rose-700 dark:bg-rose-950 dark:text-rose-300"
                          : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                      }`}
                    >
                      {listeningPronunciation ? (
                        <>
                          <MicOff className="h-4 w-4" />
                          Escuchando...
                        </>
                      ) : (
                        <>
                          <Mic className="h-4 w-4" />
                          Pronunciar
                        </>
                      )}
                    </button>
                  )}
                </div>

                {spokenResult && spokenResult.word === currentCard.word && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className={`mt-3 rounded-xl px-3 py-1.5 text-xs font-bold ${
                      spokenResult.score >= 75
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300"
                        : "bg-amber-50 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
                    }`}
                  >
                    Escuché: "{spokenResult.heard}" · Precisión:{" "}
                    {spokenResult.score}%
                  </div>
                )}

                <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 dark:text-slate-500">
                  <RotateCw className="h-3.5 w-3.5" />
                  Toca la tarjeta para ver significado y ejemplo
                </span>
              </div>

              {/* Back */}
              <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between rounded-3xl border border-violet-200 bg-gradient-to-br from-violet-50 via-white to-indigo-50/50 p-7 shadow-card dark:border-violet-800/70 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/50">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                      Significado
                    </span>
                    <span className="text-xs font-semibold text-slate-400">
                      {currentCard.word}
                    </span>
                  </div>

                  <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
                    {currentCard.definitionEs}
                  </p>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                    {currentCard.definitionEn}
                  </p>

                  <div className="mt-4 rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-800/80">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Ejemplo en contexto
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          speakText(currentCard.example);
                        }}
                        className="rounded-lg p-1 text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-slate-700"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-100">
                      "{currentCard.example}"
                    </p>
                  </div>

                  {currentCard.grammarNoteEs && (
                    <p className="mt-3 text-xs leading-relaxed text-violet-900 dark:text-violet-300">
                      <strong>Nota: </strong>
                      {currentCard.grammarNoteEs}
                    </p>
                  )}
                </div>

                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 dark:text-slate-500">
                  <RotateCw className="h-3.5 w-3.5" />
                  Toca para volver al frente
                </span>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <div className="flex items-center justify-between gap-3">
            <button
              onClick={() => {
                setFlipped(false);
                setSpokenResult(null);
                setCardIndex((i) => Math.max(0, i - 1));
              }}
              disabled={cardIndex === 0}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <ArrowLeft className="h-4 w-4" />
              Anterior
            </button>

            <div className="flex gap-1.5">
              {lesson.flashcards.map((fc, idx) => (
                <button
                  key={fc.id}
                  onClick={() => {
                    setFlipped(false);
                    setSpokenResult(null);
                    setCardIndex(idx);
                  }}
                  aria-label={`Ir a tarjeta ${idx + 1}`}
                  className={`h-2.5 rounded-full transition-all ${
                    idx === cardIndex
                      ? "w-6 bg-violet-600 dark:bg-violet-400"
                      : "w-2.5 bg-slate-200 hover:bg-slate-300 dark:bg-slate-700"
                  }`}
                />
              ))}
            </div>

            {cardIndex < lesson.flashcards.length - 1 ? (
              <button
                onClick={() => {
                  setFlipped(false);
                  setSpokenResult(null);
                  setCardIndex((i) =>
                    Math.min(lesson.flashcards.length - 1, i + 1)
                  );
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-violet-700"
              >
                Siguiente
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                onClick={() => setTab("fillblanks")}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-700"
              >
                Ir a ejercicios
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: FILL IN THE BLANKS */}
      {!loading && tab === "fillblanks" && lesson && (
        <div className="mx-auto max-w-3xl space-y-4">
          <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-soft dark:border-slate-800 dark:bg-slate-900">
            <span className="text-sm font-bold text-slate-900 dark:text-white">
              Completa los huecos (Fill-in-the-Blanks)
            </span>
            <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-bold text-violet-700 dark:bg-violet-950/70 dark:text-violet-300">
              {Object.keys(checkedBlanks).length}/{lesson.fillBlanks.length}{" "}
              comprobados
            </span>
          </div>

          {lesson.fillBlanks.map((item, idx) => {
            const isChecked = Boolean(checkedBlanks[item.id]);
            const currentVal = blankInputs[item.id] || "";
            const isRight =
              currentVal.trim().toLowerCase() ===
              item.answer.trim().toLowerCase();
            const parts = item.sentence.split("___");

            return (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-baseline gap-1.5 text-base font-semibold text-slate-900 dark:text-white">
                  <span className="text-xs font-bold text-slate-400">
                    #{idx + 1}
                  </span>
                  <span>{parts[0]}</span>
                  <span
                    className={`inline-block min-w-[96px] rounded-lg border-b-2 px-2.5 py-0.5 text-center text-sm font-bold ${
                      isChecked
                        ? isRight
                          ? "border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300"
                          : "border-rose-400 bg-rose-50 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300"
                        : "border-indigo-400 bg-indigo-50/70 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
                    }`}
                  >
                    {currentVal || "______"}
                  </span>
                  <span>{parts[1] || ""}</span>
                </div>

                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  <strong>Pista:</strong> {item.hintEs}
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  {item.options.map((opt) => {
                    const selected =
                      currentVal.toLowerCase() === opt.toLowerCase();
                    const isAnswer =
                      opt.toLowerCase() === item.answer.toLowerCase();

                    let chipCls =
                      "border-slate-200 bg-white text-slate-700 hover:border-violet-400 hover:bg-violet-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-violet-500";
                    if (isChecked) {
                      if (isAnswer) {
                        chipCls =
                          "border-emerald-500 bg-emerald-50 text-emerald-900 font-bold dark:border-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-200";
                      } else if (selected && !isAnswer) {
                        chipCls =
                          "border-rose-400 bg-rose-50 text-rose-900 line-through dark:border-rose-700 dark:bg-rose-950/60 dark:text-rose-200";
                      } else {
                        chipCls =
                          "border-slate-100 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500";
                      }
                    }

                    return (
                      <button
                        key={opt}
                        onClick={() => handleCheckBlank(item.id, opt)}
                        disabled={isChecked}
                        className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${chipCls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {isChecked && (
                  <div
                    className={`mt-4 flex items-start gap-2 rounded-xl border p-3 text-xs leading-relaxed ${
                      isRight
                        ? "border-emerald-200 bg-emerald-50/70 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
                        : "border-amber-200 bg-amber-50/70 text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
                    }`}
                  >
                    {isRight ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500 dark:text-rose-400" />
                    )}
                    <div>
                      <p className="font-bold">
                        {isRight
                          ? "¡Correcto!"
                          : `Respuesta correcta: "${item.answer}"`}
                      </p>
                      <p className="mt-0.5">{item.explanationEs}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {Object.keys(checkedBlanks).length === lesson.fillBlanks.length &&
            lesson.fillBlanks.length > 0 && (
              <div className="rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-600 to-indigo-600 p-5 text-white shadow-card">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-violet-100">
                  <Sparkles className="h-4 w-4" />
                  Práctica completada
                </div>
                <p className="mt-1 text-lg font-extrabold">
                  Has acertado {fillCorrectCount} de {lesson.fillBlanks.length}{" "}
                  (+{20 + fillCorrectCount * 5} XP)
                </p>
              </div>
            )}
        </div>
      )}

      {/* TAB 3: VOCABULARY BANK */}
      {tab === "bank" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-soft dark:border-slate-800 dark:bg-slate-900">
            <div className="relative min-w-[200px] flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={bankSearch}
                onChange={(e) => setBankSearch(e.target.value)}
                placeholder="Buscar palabra o traducción..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-800 outline-none focus:border-violet-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800">
                {(
                  [
                    { id: "all", label: "Todas" },
                    { id: "pending", label: "Por repasar" },
                    { id: "mastered", label: "Dominadas" },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setBankFilter(f.id)}
                    className={`rounded-lg px-3 py-1 transition ${
                      bankFilter === f.id
                        ? "bg-white text-violet-700 shadow-xs dark:bg-slate-700 dark:text-violet-300"
                        : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <button
                onClick={handleExportCSV}
                disabled={profile.savedVocabulary.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50 px-3 py-2 text-xs font-bold text-violet-700 transition hover:bg-violet-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-300"
              >
                <Download className="h-3.5 w-3.5" />
                Exportar CSV (Anki)
              </button>
            </div>
          </div>

          {filteredBank.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900">
              <Bookmark className="mx-auto mb-3 h-8 w-8 text-slate-300 dark:text-slate-600" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                {profile.savedVocabulary.length === 0
                  ? "Tu Banco de Vocabulario está vacío"
                  : "No hay palabras que coincidan con tu búsqueda"}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Pulsa "Guardar palabra" en las Flashcards o en Reading para
                añadir términos difíciles aquí.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredBank.map((w) => (
                <div
                  key={w.id}
                  className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-soft transition dark:bg-slate-900 ${
                    w.mastered
                      ? "border-emerald-200 bg-emerald-50/20 dark:border-emerald-900/70"
                      : "border-slate-200 dark:border-slate-800"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                            {w.word}
                          </h3>
                          <button
                            onClick={() => speakText(w.word)}
                            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800 dark:hover:text-indigo-400"
                            title="Escuchar pronunciación"
                          >
                            <Volume2 className="h-4 w-4" />
                          </button>
                        </div>
                        {w.phonetic && (
                          <p className="font-mono text-xs text-slate-400">
                            {w.phonetic}
                          </p>
                        )}
                      </div>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {w.level}
                      </span>
                    </div>

                    <p className="mt-2 text-sm font-bold text-violet-700 dark:text-violet-400">
                      {w.definitionEs}
                    </p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                      "{w.example}"
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                    <button
                      onClick={() => toggleMasteredWord(w.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                        w.mastered
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300"
                          : "bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {w.mastered ? "Dominada" : "Marcar dominada"}
                    </button>

                    <button
                      onClick={() => removeSavedWord(w.id)}
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60"
                      title="Eliminar del banco"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
