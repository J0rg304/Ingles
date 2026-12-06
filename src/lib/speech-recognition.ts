interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getRecognitionCtor() !== null;
}

export interface StartListeningOptions {
  lang?: string;
  onResult: (transcript: string) => void;
  onInterim?: (transcript: string) => void;
  onEnd?: () => void;
  onError?: (errorCode: string) => void;
}

export function startListening(options: StartListeningOptions): () => void {
  const Ctor = getRecognitionCtor();
  if (!Ctor) {
    options.onError?.("unsupported");
    options.onEnd?.();
    return () => {};
  }

  let stopped = false;
  const recognition = new Ctor();
  recognition.lang = options.lang || "en-US";
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;
  recognition.continuous = false;

  let finalText = "";

  recognition.onresult = (event: SpeechRecognitionEventLike) => {
    let interim = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      const text = result[0]?.transcript || "";
      if (result.isFinal) {
        finalText += (finalText ? " " : "") + text.trim();
      } else {
        interim += text;
      }
    }

    if (interim.trim()) {
      options.onInterim?.(interim.trim());
    }
    if (finalText.trim()) {
      options.onResult(finalText.trim());
    }
  };

  recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
    if (!stopped) {
      options.onError?.(event.error || "unknown");
    }
  };

  recognition.onend = () => {
    if (!stopped) {
      options.onEnd?.();
    }
  };

  try {
    recognition.start();
  } catch {
    options.onError?.("start_failed");
    options.onEnd?.();
  }

  return () => {
    stopped = true;
    try {
      recognition.abort();
    } catch {
      // Ignore abort errors
    }
  };
}

function normalizeForCompare(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s']/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array(n + 1).fill(0)
  );
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

export function calculatePronunciationScore(
  target: string,
  spoken: string
): number {
  const normTarget = normalizeForCompare(target);
  const normSpoken = normalizeForCompare(spoken);
  if (!normTarget || !normSpoken) return 0;
  if (normTarget === normSpoken) return 100;

  const targetWords = normTarget.split(" ");
  const spokenWords = normSpoken.split(" ");
  const matchedWords = targetWords.filter((tw) =>
    spokenWords.some((sw) => sw === tw || levenshtein(tw, sw) <= 1)
  ).length;

  const wordRatio = matchedWords / targetWords.length;
  const maxLen = Math.max(normTarget.length, normSpoken.length);
  const charRatio = 1 - levenshtein(normTarget, normSpoken) / maxLen;

  const combined = Math.round((wordRatio * 0.65 + Math.max(0, charRatio) * 0.35) * 100);
  return Math.max(0, Math.min(100, combined));
}
