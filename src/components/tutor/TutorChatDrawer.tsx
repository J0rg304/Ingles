"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Bot,
  GraduationCap,
  Loader2,
  MessageCircleQuestion,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { sendChatClient } from "@/lib/client-api";
import { TutorMessage } from "@/types";

const QUICK_STARTERS = [
  "¿Cuándo uso 'in', 'on' y 'at'?",
  "Diferencia entre Present Perfect y Past Simple",
  "Diferencia entre 'make' y 'do'",
  "Dame 4 phrasal verbs útiles para mi nivel",
];

function renderInlineMarkdown(text: string) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, j) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={j}
          className="rounded bg-indigo-100/80 px-1.5 py-0.5 font-mono text-[12px] font-semibold text-indigo-900 dark:bg-slate-700 dark:text-indigo-200"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong
          key={j}
          className="font-semibold text-slate-900 dark:text-white"
        >
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em
          key={j}
          className="italic text-indigo-800 dark:text-indigo-300"
        >
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={j}>{part}</React.Fragment>;
  });
}

function renderFormattedText(text: string) {
  const lines = text.split("\n");
  return lines.map((rawLine, i) => {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      return <div key={i} className="h-1.5" />;
    }

    const headingMatch = trimmed.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch) {
      return (
        <p
          key={i}
          className={`${i > 0 ? "mt-2.5" : ""} text-sm font-bold text-slate-900 dark:text-white`}
        >
          {renderInlineMarkdown(headingMatch[1])}
        </p>
      );
    }

    const bulletMatch = trimmed.match(/^(?:[-*•]|\d+\.)\s+(.+)$/);
    if (bulletMatch) {
      return (
        <div key={i} className={`${i > 0 ? "mt-1" : ""} flex items-start gap-2 pl-1`}>
          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500 dark:bg-indigo-400" />
          <div className="min-w-0 flex-1">
            {renderInlineMarkdown(bulletMatch[1])}
          </div>
        </div>
      );
    }

    return (
      <p key={i} className={i > 0 ? "mt-1.5" : ""}>
        {renderInlineMarkdown(trimmed)}
      </p>
    );
  });
}

export function TutorChatDrawer() {
  const {
    profile,
    tutorOpen,
    setTutorOpen,
    tutorMessages,
    tutorPrefill,
    clearTutorPrefill,
    activeLessonContext,
    addTutorMessage,
    clearTutorChat,
  } = useApp();

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (tutorPrefill) {
      setInput(tutorPrefill);
      clearTutorPrefill();
    }
  }, [tutorPrefill, clearTutorPrefill]);

  useEffect(() => {
    if (tutorOpen) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [tutorMessages, tutorOpen, sending]);

  useEffect(() => {
    if (!tutorOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTutorOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [tutorOpen, setTutorOpen]);

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;

    const userMsg: TutorMessage = {
      id: `tm-u-${Date.now()}`,
      role: "user",
      content: text,
      timestamp: new Date().toISOString(),
    };
    addTutorMessage(userMsg);
    if (!textOverride) setInput("");
    setSending(true);

    try {
      const data = await sendChatClient({
        mode: "tutor",
        level: profile.level,
        message: text,
        history: tutorMessages,
        pageContext: activeLessonContext || undefined,
      });

      const botMsg: TutorMessage = {
        id: `tm-a-${Date.now()}`,
        role: "assistant",
        content:
          data.reply ||
          data.error ||
          "No pude generar una respuesta en este momento. Inténtalo de nuevo.",
        timestamp: new Date().toISOString(),
      };
      addTutorMessage(botMsg);
    } catch {
      addTutorMessage({
        id: `tm-err-${Date.now()}`,
        role: "assistant",
        content:
          "Hubo un problema de conexión al consultar con el profesor. Revisa tu servidor local e inténtalo de nuevo.",
        timestamp: new Date().toISOString(),
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      {!tutorOpen && (
        <button
          onClick={() => setTutorOpen(true)}
          className="fixed bottom-20 right-4 z-40 flex items-center gap-2 rounded-full bg-indigo-600 px-3.5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-indigo-600/30 transition hover:-translate-y-0.5 hover:bg-indigo-700 sm:px-4 sm:py-3 sm:text-sm md:bottom-6 md:right-6"
          aria-label="Abrir chat Pregúntale al Profe"
        >
          <MessageCircleQuestion className="h-5 w-5" />
          <span className="sm:hidden">Profe</span>
          <span className="hidden sm:inline">Pregúntale al Profe</span>
        </button>
      )}

      {tutorOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]"
          onClick={() => setTutorOpen(false)}
        >
          <div
            className="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-900/90">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      Profe FluentAI
                    </h3>
                    <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                      Nivel {profile.level}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Tutor personal en español e inglés
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={clearTutorChat}
                  title="Limpiar conversación"
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setTutorOpen(false)}
                  aria-label="Cerrar tutor"
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {activeLessonContext && (
              <div className="flex items-center gap-2 border-b border-indigo-100 bg-indigo-50/70 px-4 py-2 text-xs text-indigo-800 dark:border-indigo-900/60 dark:bg-indigo-950/50 dark:text-indigo-200">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                <span className="truncate">
                  Contexto activo: {activeLessonContext}
                </span>
              </div>
            )}

            {/* Messages */}
            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
              {tutorMessages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${
                    m.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      m.role === "user"
                        ? "rounded-br-sm bg-indigo-600 text-white"
                        : "rounded-bl-sm border border-slate-200/80 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-200"
                    }`}
                  >
                    {m.role === "assistant" && (
                      <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
                        <Bot className="h-3.5 w-3.5" />
                        Profe
                      </div>
                    )}
                    <div
                      className={
                        m.role === "user"
                          ? "whitespace-pre-wrap text-white"
                          : "text-slate-700 dark:text-slate-200"
                      }
                    >
                      {m.role === "user"
                        ? m.content
                        : renderFormattedText(m.content)}
                    </div>
                  </div>
                </div>
              ))}

              {sending && (
                <div className="flex justify-start">
                  <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600 dark:text-indigo-400" />
                    El profe está escribiendo...
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Quick starters */}
            <div className="border-t border-slate-100 bg-slate-50/50 px-4 py-2 dark:border-slate-800 dark:bg-slate-900/60">
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Dudas frecuentes
              </p>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_STARTERS.map((q) => (
                  <button
                    key={q}
                    onClick={() => sendMessage(q)}
                    disabled={sending}
                    className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-indigo-500 dark:hover:bg-indigo-950/60"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="border-t border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-end gap-2">
                <textarea
                  rows={2}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      sendMessage();
                    }
                  }}
                  placeholder="Pregunta cualquier duda en español o inglés..."
                  className="flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400"
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Enviar pregunta"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
