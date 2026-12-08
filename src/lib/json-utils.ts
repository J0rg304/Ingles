import {
  CEFRLevel,
  ComprehensionQuestion,
  FillBlankItem,
  FlashcardItem,
  OpenQuestion,
  ReadingLesson,
  VocabularyLesson,
} from "@/types";

function extractBalancedJsonObject(input: string): string {
  const start = input.indexOf("{");
  if (start === -1) return input.trim();

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < input.length; i++) {
    const ch = input[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === "\\" && inString) {
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (!inString) {
      if (ch === "{") depth++;
      else if (ch === "}") {
        depth--;
        if (depth === 0) {
          return input.slice(start, i + 1);
        }
      }
    }
  }

  const lastBrace = input.lastIndexOf("}");
  if (lastBrace > start) {
    return input.slice(start, lastBrace + 1);
  }
  return input.slice(start);
}

function sanitizeJsonText(text: string): string {
  // Replace raw newlines/control characters inside JSON strings and strip trailing commas
  let out = "";
  let inString = false;
  let escaped = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (escaped) {
      out += ch;
      escaped = false;
      continue;
    }
    if (ch === "\\" && inString) {
      out += ch;
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      out += ch;
      continue;
    }
    if (inString) {
      if (ch === "\n") out += "\\n";
      else if (ch === "\r") out += "";
      else if (ch === "\t") out += "\\t";
      else if (ch.charCodeAt(0) < 0x20) out += " ";
      else out += ch;
    } else {
      out += ch;
    }
  }

  return out
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/,\s*([}\]])/g, "$1");
}

/**
 * Extracts and parses a JSON object from LLM text, stripping thinking blocks,
 * markdown fences, trailing commas, and unescaped newlines. Returns null on failure.
 */
export function safeParseAIJson<T>(raw: string): T | null {
  if (!raw || typeof raw !== "string") return null;

  const withoutThink = raw
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/<\|im_end\|>/g, "")
    .trim();

  const fenceMatch = withoutThink.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : withoutThink;
  const extracted = extractBalancedJsonObject(candidate);

  try {
    return JSON.parse(extracted) as T;
  } catch {
    try {
      return JSON.parse(sanitizeJsonText(extracted)) as T;
    } catch {
      return null;
    }
  }
}

export function normalizeReadingLesson(
  raw: unknown,
  level: CEFRLevel,
  resolvedTopic: string
): ReadingLesson | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;

  let paragraphs: string[] = [];
  if (Array.isArray(obj.paragraphs)) {
    paragraphs = obj.paragraphs
      .map((p) => (typeof p === "string" ? p.trim() : ""))
      .filter((p) => p.length > 0);
  } else if (typeof obj.paragraphs === "string") {
    paragraphs = obj.paragraphs
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
  } else if (typeof obj.text === "string") {
    paragraphs = obj.text
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
  }

  const rawQuestions = Array.isArray(obj.questions) ? obj.questions : [];
  const questions: ComprehensionQuestion[] = rawQuestions
    .map((q, idx): ComprehensionQuestion | null => {
      if (!q || typeof q !== "object") return null;
      const qObj = q as Record<string, unknown>;
      const qText = typeof qObj.question === "string" ? qObj.question.trim() : "";
      const opts = Array.isArray(qObj.options)
        ? qObj.options.map((o) => String(o ?? "").trim()).filter(Boolean)
        : [];
      if (!qText || opts.length < 2) return null;

      const rawIdx = Number(qObj.correctIndex);
      const correctIndex =
        Number.isFinite(rawIdx) && rawIdx >= 0 && rawIdx < opts.length
          ? rawIdx
          : 0;

      const optionExplanations = Array.isArray(qObj.optionExplanations)
        ? qObj.optionExplanations.map((e) => String(e ?? "").trim())
        : undefined;

      return {
        id:
          typeof qObj.id === "string" && qObj.id.trim()
            ? qObj.id.trim()
            : `q${idx + 1}`,
        question: qText,
        options: opts.slice(0, 4),
        correctIndex,
        explanation:
          typeof qObj.explanation === "string" && qObj.explanation.trim()
            ? qObj.explanation.trim()
            : "Revisa la idea principal en el texto generado.",
        ...(optionExplanations && optionExplanations.length === opts.length
          ? { optionExplanations }
          : {}),
      };
    })
    .filter((q): q is ComprehensionQuestion => q !== null);

  if (paragraphs.length === 0 || questions.length === 0) {
    return null;
  }

  const rawVocab = Array.isArray(obj.keyVocabulary)
    ? obj.keyVocabulary
    : Array.isArray(obj.vocabulary)
      ? obj.vocabulary
      : [];

  const keyVocabulary = rawVocab
    .map((v) => {
      if (!v || typeof v !== "object") return null;
      const vObj = v as Record<string, unknown>;
      const word = typeof vObj.word === "string" ? vObj.word.trim() : "";
      const meaningEs =
        typeof vObj.meaningEs === "string" ? vObj.meaningEs.trim() : "";
      if (!word || !meaningEs) return null;
      return {
        word,
        meaningEs,
        phonetic:
          typeof vObj.phonetic === "string" ? vObj.phonetic.trim() : undefined,
        example:
          typeof vObj.example === "string" ? vObj.example.trim() : undefined,
      };
    })
    .filter((v): v is NonNullable<typeof v> => v !== null);

  const rawOpen = Array.isArray(obj.openQuestions) ? obj.openQuestions : [];
  let openQuestions: OpenQuestion[] = rawOpen
    .map((oq, idx): OpenQuestion | null => {
      if (!oq || typeof oq !== "object") return null;
      const oObj = oq as Record<string, unknown>;
      const question =
        typeof oObj.question === "string" ? oObj.question.trim() : "";
      if (!question) return null;
      const minW = Number(oObj.minWords);
      return {
        id:
          typeof oObj.id === "string" && oObj.id.trim()
            ? oObj.id.trim()
            : `oq${idx + 1}`,
        question,
        guidanceEs:
          typeof oObj.guidanceEs === "string" && oObj.guidanceEs.trim()
            ? oObj.guidanceEs.trim()
            : "Responde en inglés con tus propias palabras basándote en el texto.",
        minWords:
          Number.isFinite(minW) && minW >= 5
            ? minW
            : level === "A1" || level === "A2"
              ? 12
              : 18,
      };
    })
    .filter((oq): oq is OpenQuestion => oq !== null);

  if (openQuestions.length === 0) {
    const minWords = level === "A1" || level === "A2" ? 12 : 18;
    openQuestions = [
      {
        id: "oq1",
        question: `Explain in your own words the main idea about ${resolvedTopic} from the passage.`,
        guidanceEs:
          "Responde en inglés con tus propias palabras basándote en el texto.",
        minWords,
      },
      {
        id: "oq2",
        question: `Based on the reading, what detail about ${resolvedTopic} do you find most interesting and why?`,
        guidanceEs: "Explica tu opinión en inglés usando ejemplos del texto.",
        minWords,
      },
    ];
  }

  return {
    title:
      typeof obj.title === "string" && obj.title.trim()
        ? obj.title.trim()
        : `Reading: ${resolvedTopic}`,
    topic:
      typeof obj.topic === "string" && obj.topic.trim()
        ? obj.topic.trim()
        : resolvedTopic,
    level,
    estimatedMinutes: Number(obj.estimatedMinutes) || 4,
    paragraphs,
    keyVocabulary,
    questions,
    openQuestions,
  };
}

export function normalizeVocabularyLesson(
  raw: unknown,
  level: CEFRLevel,
  resolvedTopic: string
): VocabularyLesson | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;

  const rawCards = Array.isArray(obj.flashcards)
    ? obj.flashcards
    : Array.isArray(obj.words)
      ? obj.words
      : Array.isArray(obj.cards)
        ? obj.cards
        : [];

  const flashcards: FlashcardItem[] = rawCards
    .map((c, idx): FlashcardItem | null => {
      if (!c || typeof c !== "object") return null;
      const cObj = c as Record<string, unknown>;
      const word = typeof cObj.word === "string" ? cObj.word.trim() : "";
      const definitionEs =
        typeof cObj.definitionEs === "string"
          ? cObj.definitionEs.trim()
          : typeof cObj.meaningEs === "string"
            ? cObj.meaningEs.trim()
            : "";
      if (!word || !definitionEs) return null;
      return {
        id:
          typeof cObj.id === "string" && cObj.id.trim()
            ? cObj.id.trim()
            : `fc${idx + 1}`,
        word,
        phonetic:
          typeof cObj.phonetic === "string" && cObj.phonetic.trim()
            ? cObj.phonetic.trim()
            : `/${word.toLowerCase()}/`,
        partOfSpeech:
          typeof cObj.partOfSpeech === "string" && cObj.partOfSpeech.trim()
            ? cObj.partOfSpeech.trim()
            : "noun",
        definitionEn:
          typeof cObj.definitionEn === "string" && cObj.definitionEn.trim()
            ? cObj.definitionEn.trim()
            : `Key English term related to ${resolvedTopic}.`,
        definitionEs,
        example:
          typeof cObj.example === "string" && cObj.example.trim()
            ? cObj.example.trim()
            : `We discussed ${word} while studying ${resolvedTopic}.`,
        grammarNoteEs:
          typeof cObj.grammarNoteEs === "string" && cObj.grammarNoteEs.trim()
            ? cObj.grammarNoteEs.trim()
            : undefined,
      };
    })
    .filter((c): c is FlashcardItem => c !== null);

  if (flashcards.length === 0) {
    return null;
  }

  const rawBlanks = Array.isArray(obj.fillBlanks) ? obj.fillBlanks : [];
  let fillBlanks: FillBlankItem[] = rawBlanks
    .map((b, idx): FillBlankItem | null => {
      if (!b || typeof b !== "object") return null;
      const bObj = b as Record<string, unknown>;
      const sentence =
        typeof bObj.sentence === "string" ? bObj.sentence.trim() : "";
      const answer = typeof bObj.answer === "string" ? bObj.answer.trim() : "";
      if (!sentence || !answer) return null;
      const rawOpts = Array.isArray(bObj.options)
        ? bObj.options.map((o) => String(o ?? "").trim()).filter(Boolean)
        : [];
      const options = rawOpts.includes(answer)
        ? rawOpts
        : [answer, ...flashcards.map((f) => f.word).filter((w) => w !== answer)].slice(0, 4);
      return {
        id:
          typeof bObj.id === "string" && bObj.id.trim()
            ? bObj.id.trim()
            : `fb${idx + 1}`,
        sentence: sentence.includes("___") ? sentence : `${sentence} ___`,
        answer,
        options,
        hintEs:
          typeof bObj.hintEs === "string" && bObj.hintEs.trim()
            ? bObj.hintEs.trim()
            : "Elige el término que mejor encaja en el contexto.",
        explanationEs:
          typeof bObj.explanationEs === "string" && bObj.explanationEs.trim()
            ? bObj.explanationEs.trim()
            : `La opción correcta es "${answer}".`,
      };
    })
    .filter((b): b is FillBlankItem => b !== null);

  if (fillBlanks.length === 0) {
    fillBlanks = flashcards.slice(0, 3).map((fc, idx) => {
      const escaped = fc.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const replaced = fc.example.replace(new RegExp(escaped, "i"), "___");
      const sentence = replaced.includes("___")
        ? replaced
        : `In ${resolvedTopic}, it is useful to understand the word ___.`;
      const distractors = flashcards
        .map((other) => other.word)
        .filter((w) => w.toLowerCase() !== fc.word.toLowerCase())
        .slice(0, 3);
      return {
        id: `fb${idx + 1}`,
        sentence,
        answer: fc.word,
        options: [fc.word, ...distractors],
        hintEs: `Significa: ${fc.definitionEs}.`,
        explanationEs: `"${fc.word}" significa "${fc.definitionEs}".`,
      };
    });
  }

  const rawPrompts = Array.isArray(obj.sentencePrompts)
    ? obj.sentencePrompts
    : [];
  let sentencePrompts = rawPrompts
    .map((sp, idx) => {
      if (!sp || typeof sp !== "object") return null;
      const sObj = sp as Record<string, unknown>;
      const targetWord =
        typeof sObj.targetWord === "string" ? sObj.targetWord.trim() : "";
      const promptEs =
        typeof sObj.promptEs === "string" ? sObj.promptEs.trim() : "";
      if (!targetWord || !promptEs) return null;
      return {
        id:
          typeof sObj.id === "string" && sObj.id.trim()
            ? sObj.id.trim()
            : `sp${idx + 1}`,
        targetWord,
        meaningEs:
          typeof sObj.meaningEs === "string" && sObj.meaningEs.trim()
            ? sObj.meaningEs.trim()
            : flashcards.find((f) => f.word === targetWord)?.definitionEs || "",
        promptEs,
      };
    })
    .filter((sp): sp is NonNullable<typeof sp> => sp !== null);

  if (sentencePrompts.length === 0) {
    sentencePrompts = flashcards.slice(0, 3).map((fc, idx) => ({
      id: `sp${idx + 1}`,
      targetWord: fc.word,
      meaningEs: fc.definitionEs,
      promptEs: `Escribe una frase original en inglés sobre ${resolvedTopic} usando "${fc.word}".`,
    }));
  }

  return {
    topic:
      typeof obj.topic === "string" && obj.topic.trim()
        ? obj.topic.trim()
        : resolvedTopic,
    level,
    grammarFocus:
      typeof obj.grammarFocus === "string" && obj.grammarFocus.trim()
        ? obj.grammarFocus.trim()
        : `Vocabulario clave sobre ${resolvedTopic} (${level})`,
    flashcards,
    fillBlanks,
    sentencePrompts,
  };
}
