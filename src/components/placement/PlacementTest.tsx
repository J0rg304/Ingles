"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Award,
  BookCheck,
  BookOpen,
  Brain,
  CheckCircle2,
  Compass,
  Headphones,
  Loader2,
  MessageSquare,
  PenTool,
  Sparkles,
  Target,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { evaluatePlacementClient } from "@/lib/client-api";
import {
  PLACEMENT_QUESTIONS,
  computeDeterministicPlacement,
} from "@/lib/fallback-data";
import { playErrorTone, playLevelComplete, playSuccessChime } from "@/lib/sound";
import { CEFR_INFO, CEFR_ORDER } from "@/lib/storage";
import {
  PlacementAnswerRecord,
  PlacementQuestion,
  PlacementResult,
  PlacementSkill,
} from "@/types";

const TOTAL_QUESTIONS = 12;

const SKILL_CYCLE: PlacementSkill[] = [
  "grammar",
  "vocabulary",
  "comprehension",
];

const SKILL_LABELS: Record<PlacementSkill, string> = {
  grammar: "Gramática",
  vocabulary: "Vocabulario",
  comprehension: "Comprensión",
};

function selectAdaptiveQuestion(
  difficultyIndex: number,
  questionIndex: number,
  usedIds: Set<string>
): PlacementQuestion {
  const desiredSkill = SKILL_CYCLE[questionIndex % SKILL_CYCLE.length];
  const roundedIdx = Math.max(
    0,
    Math.min(CEFR_ORDER.length - 1, Math.round(difficultyIndex))
  );
  const desiredLevel = CEFR_ORDER[roundedIdx];

  const exact = PLACEMENT_QUESTIONS.find(
    (q) =>
      !usedIds.has(q.id) && q.level === desiredLevel && q.skill === desiredSkill
  );
  if (exact) return exact;

  const sameLevel = PLACEMENT_QUESTIONS.find(
    (q) => !usedIds.has(q.id) && q.level === desiredLevel
  );
  if (sameLevel) return sameLevel;

  const remaining = PLACEMENT_QUESTIONS.filter((q) => !usedIds.has(q.id));
  const sortedByDistance = [...remaining].sort((a, b) => {
    const distA = Math.abs(CEFR_ORDER.indexOf(a.level) - roundedIdx);
    const distB = Math.abs(CEFR_ORDER.indexOf(b.level) - roundedIdx);
    if (distA !== distB) return distA - distB;
    return (a.skill === desiredSkill ? 0 : 1) - (b.skill === desiredSkill ? 0 : 1);
  });

  return sortedByDistance[0] || PLACEMENT_QUESTIONS[0];
}

export function PlacementTest() {
  const {
    completePlacement,
    setSettingsOpen,
    soundEnabled,
  } = useApp();

  const [stage, setStage] = useState<
    "welcome" | "testing" | "analyzing" | "results"
  >("welcome");
  const [difficultyIndex, setDifficultyIndex] = useState(0.35);
  const [answers, setAnswers] = useState<PlacementAnswerRecord[]>([]);
  const [usedIds, setUsedIds] = useState<Set<string>>(new Set());
  const [currentQuestion, setCurrentQuestion] = useState<PlacementQuestion>(
    () => selectAdaptiveQuestion(0.35, 0, new Set())
  );
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [showInstantFeedback, setShowInstantFeedback] = useState(false);
  const [result, setResult] = useState<PlacementResult | null>(null);

  const startTest = () => {
    const initialSet = new Set<string>();
    const firstQ = selectAdaptiveQuestion(0.35, 0, initialSet);
    setDifficultyIndex(0.35);
    setAnswers([]);
    setUsedIds(initialSet);
    setCurrentQuestion(firstQ);
    setSelectedOption(null);
    setShowInstantFeedback(false);
    setResult(null);
    setStage("testing");
  };

  const handleSelectOption = (idx: number) => {
    if (showInstantFeedback) return;
    setSelectedOption(idx);
    setShowInstantFeedback(true);
    if (idx === currentQuestion.correctIndex) {
      playSuccessChime(soundEnabled);
    } else {
      playErrorTone(soundEnabled);
    }
  };

  const handleNext = useCallback(async () => {
    if (selectedOption === null) return;

    const isCorrect = selectedOption === currentQuestion.correctIndex;
    const nextAnswers: PlacementAnswerRecord[] = [
      ...answers,
      {
        questionId: currentQuestion.id,
        level: currentQuestion.level,
        skill: currentQuestion.skill,
        selectedIndex: selectedOption,
        correctIndex: currentQuestion.correctIndex,
        isCorrect,
      },
    ];

    const nextUsed = new Set(usedIds);
    nextUsed.add(currentQuestion.id);

    const nextDiff = Math.max(
      0,
      Math.min(4, difficultyIndex + (isCorrect ? 0.58 : -0.42))
    );

    setAnswers(nextAnswers);
    setUsedIds(nextUsed);
    setDifficultyIndex(nextDiff);

    if (nextAnswers.length >= TOTAL_QUESTIONS) {
      setStage("analyzing");
      try {
        const data = await evaluatePlacementClient(nextAnswers);
        setResult(data.result || computeDeterministicPlacement(nextAnswers));
      } catch {
        setResult(computeDeterministicPlacement(nextAnswers));
      }
      playLevelComplete(soundEnabled);
      setStage("results");
      return;
    }

    const nextQ = selectAdaptiveQuestion(
      nextDiff,
      nextAnswers.length,
      nextUsed
    );
    setCurrentQuestion(nextQ);
    setSelectedOption(null);
    setShowInstantFeedback(false);
  }, [
    answers,
    currentQuestion,
    difficultyIndex,
    selectedOption,
    soundEnabled,
    usedIds,
  ]);

  useEffect(() => {
    if (stage !== "testing" || !showInstantFeedback) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [stage, showInstantFeedback, handleNext]);

  const currentNumber = answers.length + 1;
  const progressPercent = useMemo(
    () =>
      Math.round(
        ((answers.length + (showInstantFeedback ? 1 : 0)) / TOTAL_QUESTIONS) *
          100
      ),
    [answers.length, showInstantFeedback]
  );

  if (stage === "welcome") {
    return (
      <div className="mx-auto max-w-4xl space-y-8 py-4">
        <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-8 shadow-card dark:border-slate-800 dark:bg-slate-900 sm:p-12">
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-indigo-50 blur-3xl dark:bg-indigo-950/50" />
          <div className="relative">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-bold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" />
              Tutor Personal de Inglés con IA Adaptativa
            </div>

            <h1 className="max-w-2xl text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl sm:leading-[1.12]">
              Domina el inglés a tu ritmo con{" "}
              <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent dark:from-indigo-400 dark:to-violet-400">
                FluentAI
              </span>
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
              Empecemos con un test adaptativo de <strong>12 preguntas</strong>{" "}
              (de nivel A1 a C1). Nuestro agente evaluará tu gramática,
              vocabulario y comprensión para diseñar tus lecciones personalizadas
              sobre cualquier tema.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                onClick={startTest}
                className="inline-flex items-center gap-2.5 rounded-2xl bg-indigo-600 px-6 py-3.5 text-base font-bold text-white shadow-lg shadow-indigo-600/25 transition hover:-translate-y-0.5 hover:bg-indigo-700"
              >
                Comenzar Test de Nivel
                <ArrowRight className="h-5 w-5" />
              </button>

              <button
                onClick={() => setSettingsOpen(true)}
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Compass className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                Elegir nivel manualmente
              </button>
            </div>
          </div>
        </div>

        {/* Feature Preview Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: BookOpen,
              color:
                "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/70 dark:text-emerald-400",
              title: "Reading",
              desc: "Textos por tema libre con test y respuesta escrita IA.",
            },
            {
              icon: Headphones,
              color: "text-sky-600 bg-sky-50 dark:bg-sky-950/70 dark:text-sky-400",
              title: "Listening",
              desc: "Voces US/UK, test y preguntas abiertas corregidas.",
            },
            {
              icon: PenTool,
              color:
                "text-rose-600 bg-rose-50 dark:bg-rose-950/70 dark:text-rose-400",
              title: "Writing IA",
              desc: "Nota /10, corrección frase a frase y versión nativa.",
            },
            {
              icon: BookCheck,
              color:
                "text-teal-600 bg-teal-50 dark:bg-teal-950/70 dark:text-teal-400",
              title: "Gramática",
              desc: "Reglas claras, test y frases corregidas por la IA.",
            },
            {
              icon: Brain,
              color:
                "text-violet-600 bg-violet-50 dark:bg-violet-950/70 dark:text-violet-400",
              title: "Vocabulario",
              desc: "Flashcards con micrófono STT, frases IA y CSV.",
            },
            {
              icon: MessageSquare,
              color:
                "text-amber-600 bg-amber-50 dark:bg-amber-950/70 dark:text-amber-400",
              title: "Roleplay",
              desc: "Escenarios libres con feedback del profe.",
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900"
              >
                <div
                  className={`mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl ${feat.color}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {feat.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {feat.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (stage === "testing") {
    const levelMeta = CEFR_INFO[currentQuestion.level];
    return (
      <div className="mx-auto max-w-2xl py-4">
        {/* Progress Header */}
        <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-soft dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>
              Pregunta {currentNumber} de {TOTAL_QUESTIONS}
            </span>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {SKILL_LABELS[currentQuestion.skill]}
              </span>
              <span
                className={`rounded-md border px-2 py-0.5 font-bold ${levelMeta.badgeBg} ${levelMeta.badgeText} ${levelMeta.badgeBorder} dark:border-indigo-800 dark:bg-indigo-950 dark:text-indigo-300`}
              >
                Nivel {currentQuestion.level}
              </span>
            </div>
          </div>

          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-300"
              style={{ width: `${Math.max(8, progressPercent)}%` }}
            />
          </div>
        </div>

        {/* Question Card */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          {currentQuestion.context && (
            <div className="mb-5 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4 text-sm leading-relaxed text-slate-700 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-slate-200">
              {currentQuestion.context}
            </div>
          )}

          <h2 className="text-xl font-bold leading-snug text-slate-900 dark:text-white sm:text-2xl">
            {currentQuestion.prompt}
          </h2>

          <div className="mt-6 space-y-3">
            {currentQuestion.options.map((opt, idx) => {
              const isSelected = selectedOption === idx;
              const isRight = idx === currentQuestion.correctIndex;

              let btnStyle =
                "border-slate-200 bg-white text-slate-800 hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:border-indigo-500";
              if (showInstantFeedback) {
                if (isRight) {
                  btnStyle =
                    "border-emerald-500 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-500/30 dark:border-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-200";
                } else if (isSelected && !isRight) {
                  btnStyle =
                    "border-rose-400 bg-rose-50 text-rose-900 ring-1 ring-rose-400/30 dark:border-rose-700 dark:bg-rose-950/60 dark:text-rose-200";
                } else {
                  btnStyle =
                    "border-slate-200 bg-slate-50/60 text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500";
                }
              }

              return (
                <button
                  key={idx}
                  onClick={() => handleSelectOption(idx)}
                  disabled={showInstantFeedback}
                  className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left text-sm font-semibold transition sm:text-base ${btnStyle}`}
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-current/20 text-xs font-bold">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span>{opt}</span>
                  </div>

                  {showInstantFeedback && isRight && (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  )}
                  {showInstantFeedback && isSelected && !isRight && (
                    <XCircle className="h-5 w-5 shrink-0 text-rose-500 dark:text-rose-400" />
                  )}
                </button>
              );
            })}
          </div>

          {showInstantFeedback && (
            <div className="mt-6 space-y-4">
              <div
                className={`rounded-2xl border p-4 text-sm ${
                  selectedOption === currentQuestion.correctIndex
                    ? "border-emerald-200 bg-emerald-50/70 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
                    : "border-amber-200 bg-amber-50/70 text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
                }`}
              >
                <p className="font-bold">
                  {selectedOption === currentQuestion.correctIndex
                    ? "¡Correcto!"
                    : "Buen intento — revisemos por qué:"}
                </p>
                <p className="mt-1 leading-relaxed">
                  {currentQuestion.explanation}
                </p>
              </div>

              <button
                onClick={handleNext}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-700"
              >
                {currentNumber < TOTAL_QUESTIONS
                  ? "Siguiente pregunta"
                  : "Calcular mi nivel MCER"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (stage === "analyzing") {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-card dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          El Agente FluentAI está analizando tus resultados...
        </h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Calculando tu nivel MCER exacto, fortalezas y plan de estudio ideal.
        </p>
      </div>
    );
  }

  const finalResult = result || computeDeterministicPlacement(answers);
  const levelInfo = CEFR_INFO[finalResult.level];

  return (
    <div className="mx-auto max-w-3xl space-y-6 py-2">
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-card dark:border-slate-800 dark:bg-slate-900">
        <div
          className={`bg-gradient-to-r ${levelInfo.accentGradient} px-6 py-8 text-white sm:px-10`}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur-xs">
                <Award className="h-3.5 w-3.5" />
                Diagnóstico Completado
              </div>
              <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
                Tu nivel es {finalResult.level} — {levelInfo.nameEs}
              </h1>
              <p className="mt-2 max-w-xl text-sm text-white/90 sm:text-base">
                {finalResult.summary}
              </p>
            </div>

            <div className="flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-2xl bg-white/20 backdrop-blur-xs">
              <span className="text-3xl font-black">{finalResult.level}</span>
              <span className="text-xs font-semibold">
                {finalResult.overallScore}% aciertos
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-6 p-6 sm:p-8">
          <div>
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Desglose por habilidades
            </h3>
            <div className="grid gap-4 sm:grid-cols-3">
              {(
                [
                  { key: "grammar", label: "Gramática" },
                  { key: "vocabulary", label: "Vocabulario" },
                  { key: "comprehension", label: "Comprensión" },
                ] as const
              ).map((item) => {
                const score = finalResult.skillScores[item.key];
                return (
                  <div
                    key={item.key}
                    className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/50"
                  >
                    <div className="flex items-center justify-between text-sm font-bold text-slate-800 dark:text-slate-100">
                      <span>{item.label}</span>
                      <span className="text-indigo-600 dark:text-indigo-400">
                        {score}%
                      </span>
                    </div>
                    <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                      <div
                        className="h-full rounded-full bg-indigo-600 transition-all duration-500 dark:bg-indigo-400"
                        style={{ width: `${Math.max(8, score)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-5 dark:border-emerald-900 dark:bg-emerald-950/30">
              <div className="mb-2.5 flex items-center gap-2 text-sm font-bold text-emerald-900 dark:text-emerald-300">
                <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Tus fortalezas
              </div>
              <ul className="space-y-2 text-sm text-emerald-900/90 dark:text-emerald-200/90">
                {finalResult.strengths.map((s, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-amber-200/80 bg-amber-50/50 p-5 dark:border-amber-900 dark:bg-amber-950/30">
              <div className="mb-2.5 flex items-center gap-2 text-sm font-bold text-amber-950 dark:text-amber-300">
                <Target className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                Áreas a reforzar
              </div>
              <ul className="space-y-2 text-sm text-amber-950/90 dark:text-amber-200/90">
                {finalResult.weaknesses.map((w, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                    <span>{w}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 dark:border-indigo-900 dark:bg-indigo-950/40 sm:flex-row sm:items-center">
            <div className="text-sm text-indigo-950 dark:text-indigo-200">
              <span className="font-bold">Siguiente paso recomendado: </span>
              {finalResult.recommendedFocus}
            </div>
            <button
              onClick={() => completePlacement(finalResult)}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-700"
            >
              Desbloquear mi Dashboard
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
