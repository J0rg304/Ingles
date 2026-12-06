import { DialogueLine } from "@/types";

export type AccentType = "en-US" | "en-GB";
export type SpeedRate = 0.8 | 1.0 | 1.15;

export function isSpeechSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof SpeechSynthesisUtterance !== "undefined"
  );
}

export function getBestVoice(accent: AccentType): SpeechSynthesisVoice | null {
  if (!isSpeechSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const targetLower = accent.toLowerCase();
  const exactMatches = voices.filter(
    (v) => v.lang.toLowerCase() === targetLower
  );

  const preferredKeywords = ["natural", "google", "aria", "guy", "sonia", "ryan", "samantha", "daniel", "libby"];
  for (const kw of preferredKeywords) {
    const found = exactMatches.find((v) => v.name.toLowerCase().includes(kw));
    if (found) return found;
  }

  if (exactMatches.length > 0) return exactMatches[0];

  const langPrefix = accent.split("-")[0].toLowerCase();
  const englishVoices = voices.filter((v) =>
    v.lang.toLowerCase().startsWith(langPrefix)
  );
  return englishVoices[0] || null;
}

export function stopAllSpeech(): void {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore browser speech cancellation edge cases
  }
}

export interface SpeakOptions {
  accent?: AccentType;
  rate?: number;
  pitch?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}

export function speakText(text: string, options: SpeakOptions = {}): void {
  if (!isSpeechSupported() || !text.trim()) {
    options.onError?.();
    return;
  }

  stopAllSpeech();

  const utterance = new SpeechSynthesisUtterance(text);
  const accent = options.accent || "en-US";
  utterance.lang = accent;
  utterance.rate = options.rate ?? 1.0;
  utterance.pitch = options.pitch ?? 1.0;

  const voice = getBestVoice(accent);
  if (voice) {
    utterance.voice = voice;
  }

  utterance.onstart = () => options.onStart?.();
  utterance.onend = () => options.onEnd?.();
  utterance.onerror = () => options.onError?.();

  window.speechSynthesis.speak(utterance);
}

export interface DialoguePlaybackOptions {
  accent: AccentType;
  rate: number;
  onLineStart: (index: number) => void;
  onComplete: () => void;
  onError?: () => void;
}

export function playDialogueLines(
  lines: DialogueLine[],
  startIndex: number,
  options: DialoguePlaybackOptions
): () => void {
  if (!isSpeechSupported() || lines.length === 0) {
    options.onError?.();
    return () => {};
  }

  let cancelled = false;
  stopAllSpeech();

  const speakerMap = new Map<string, number>();
  lines.forEach((line) => {
    if (!speakerMap.has(line.speaker)) {
      speakerMap.set(line.speaker, speakerMap.size);
    }
  });

  const speakNext = (idx: number) => {
    if (cancelled) return;
    if (idx >= lines.length) {
      options.onComplete();
      return;
    }

    const line = lines[idx];
    options.onLineStart(idx);

    const utterance = new SpeechSynthesisUtterance(line.text);
    utterance.lang = options.accent;
    utterance.rate = options.rate;

    const speakerIdx = speakerMap.get(line.speaker) ?? 0;
    utterance.pitch = speakerIdx % 2 === 0 ? 1.0 : 1.08;

    const voice = getBestVoice(options.accent);
    if (voice) {
      utterance.voice = voice;
    }

    utterance.onend = () => {
      if (!cancelled) {
        setTimeout(() => {
          if (!cancelled) speakNext(idx + 1);
        }, 240);
      }
    };

    utterance.onerror = (ev) => {
      if (cancelled) return;
      if (ev.error === "canceled" || ev.error === "interrupted") return;
      options.onError?.();
    };

    window.speechSynthesis.speak(utterance);
  };

  speakNext(Math.max(0, Math.min(startIndex, lines.length - 1)));

  return () => {
    cancelled = true;
    stopAllSpeech();
  };
}
