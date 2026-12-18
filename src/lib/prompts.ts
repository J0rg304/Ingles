import {
  CEFRLevel,
  PlacementAnswerRecord,
  PlacementResult,
  RoleplayMessage,
  RoleplayScenarioId,
} from "@/types";

const LEVEL_GUIDELINES: Record<CEFRLevel, string> = {
  A1: "Simple present, basic past/future with going to, high-frequency everyday vocabulary, short and very clear sentences.",
  A2: "Past simple, present continuous, comparatives, everyday situations, clear connected sentences.",
  B1: "Present perfect, conditionals (1st/2nd), modal verbs, moderately complex sentences and idiomatic expressions.",
  B2: "Passive voice, mixed conditionals, nuanced vocabulary, phrasal verbs, natural native-like transitions and argumentation.",
  C1: "Sophisticated register, inversion/cleft sentences, nuanced idioms, academic/professional vocabulary, implicit meaning.",
};

function requestNonce(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function buildPlacementEvaluationPrompt(
  answers: PlacementAnswerRecord[],
  baseline: PlacementResult
): string {
  return `You are FluentAI, an expert CEFR English assessment specialist for Spanish-speaking learners.
Analyze the student's 12-question adaptive placement test performance and refine the diagnostic feedback in warm, motivating Spanish.

Calculated baseline metrics (keep the exact CEFR level "${baseline.level}" and numeric scores unless there is an overwhelming reason, and preserve overall accuracy):
- Level: ${baseline.level}
- Overall Score: ${baseline.overallScore}%
- Grammar Score: ${baseline.skillScores.grammar}%
- Vocabulary Score: ${baseline.skillScores.vocabulary}%
- Comprehension Score: ${baseline.skillScores.comprehension}%

Raw answer trace:
${JSON.stringify(answers, null, 2)}

Return ONLY valid JSON matching this schema:
{
  "level": "${baseline.level}",
  "overallScore": ${baseline.overallScore},
  "skillScores": {
    "grammar": ${baseline.skillScores.grammar},
    "vocabulary": ${baseline.skillScores.vocabulary},
    "comprehension": ${baseline.skillScores.comprehension}
  },
  "strengths": ["2 to 3 specific strengths in Spanish"],
  "weaknesses": ["2 to 3 concrete areas to improve in Spanish"],
  "summary": "2-3 encouraging, insightful sentences in Spanish explaining their current level and readiness.",
  "recommendedFocus": "1 concise actionable study recommendation in Spanish"
}`;
}

export function buildReadingPrompt(level: CEFRLevel, topic: string): string {
  const nonce = requestNonce();
  return `Generation ID: ${nonce}. You are FluentAI, a senior English curriculum designer for Spanish-speaking students.
Create a completely ORIGINAL, concise Reading Comprehension exam strictly about "${topic}" at CEFR level ${level} (${LEVEL_GUIDELINES[level]}).

Requirements:
1. CRITICAL LANGUAGE RULE: Even if "${topic}" is written in Spanish, write "title", ALL "paragraphs", "keyVocabulary.word", "keyVocabulary.example", "questions", "options", and "openQuestions.question" strictly in natural ENGLISH. Only "meaningEs", "explanation", and "guidanceEs" are in Spanish.
2. Write 3 crisp, engaging English paragraphs (45-65 words each) 100% focused on "${topic}". Avoid double quotes inside string values (use single quotes if needed).
3. Include 4 key English vocabulary items from the passage.
4. Part 1 ("questions"): Exactly 4 multiple-choice questions in English based on the passage, with concise 1-sentence Spanish "explanation".
5. Part 2 ("openQuestions"): Exactly 2 open-ended writing questions in English asking the student to explain ideas or express an opinion about the text, with "guidanceEs" in Spanish and "minWords" (${level === "A1" || level === "A2" ? 12 : 18}).

Return ONLY a single compact valid JSON object (no markdown fences, no extra commentary):
{
  "title": "Engaging English title about ${topic}",
  "topic": "${topic}",
  "level": "${level}",
  "estimatedMinutes": 4,
  "paragraphs": ["Paragraph 1 (45-65 words)...", "Paragraph 2...", "Paragraph 3..."],
  "keyVocabulary": [
    { "word": "term", "meaningEs": "significado", "phonetic": "/tɜːrm/", "example": "Short sentence." }
  ],
  "questions": [
    {
      "id": "q1",
      "question": "Question in English?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation": "Explicación breve en español."
    }
  ],
  "openQuestions": [
    {
      "id": "oq1",
      "question": "Explain in your own words...",
      "guidanceEs": "Responde en inglés con tus palabras según el texto.",
      "minWords": 15
    }
  ]
}`;
}

export function buildListeningPrompt(
  level: CEFRLevel,
  topic: string,
  format: "dialogue" | "monologue"
): string {
  const nonce = requestNonce();
  const speakerInstruction =
    format === "dialogue"
      ? "a natural conversation between 2 speakers (Alex and Maya) with 6 alternating lines"
      : "a natural monologue by 1 speaker split into 5 spoken segments";

  return `Generation ID: ${nonce}. You are FluentAI, a senior English listening coach for Spanish-speaking learners.
Create a completely ORIGINAL Listening Comprehension exam strictly about "${topic}" calibrated to CEFR level ${level} (${LEVEL_GUIDELINES[level]}).
Format: ${format} (${speakerInstruction}).

Requirements:
1. CRITICAL LANGUAGE RULE: Even if "${topic}" is written in Spanish, "title", ALL spoken "lines.text", "questions", "options", and "openQuestions.question" MUST be written strictly in natural ENGLISH (sound natural for Text-to-Speech, no emojis or stage directions).
2. Provide "contextEs": a short 1-sentence scene setup in Spanish.
3. Part 1 ("questions"): Exactly 3 to 4 multiple-choice listening questions in English based on the script, with concise Spanish "explanation".
4. Part 2 ("openQuestions"): Exactly 2 open-ended writing questions in English based on what they heard, with "guidanceEs" in Spanish and "minWords".

Return ONLY a single compact valid JSON object (no markdown fences):
{
  "title": "Engaging English title strictly about ${topic}",
  "topic": "${topic}",
  "format": "${format}",
  "level": "${level}",
  "contextEs": "Escucharás...",
  "lines": [
    { "speaker": "Alex", "text": "Natural spoken English sentence." }
  ],
  "questions": [
    {
      "id": "lq1",
      "question": "Comprehension question in English?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 1,
      "explanation": "Explicación en español..."
    }
  ],
  "openQuestions": [
    {
      "id": "loq1",
      "question": "What is the speaker's main opinion about...?",
      "guidanceEs": "Escribe tu respuesta en inglés con tus palabras según lo escuchado.",
      "minWords": 15
    }
  ]
}`;
}

export function buildVocabularyPrompt(level: CEFRLevel, topic: string): string {
  const nonce = requestNonce();
  return `Generation ID: ${nonce}. You are FluentAI, an expert English vocabulary and grammar teacher for Spanish speakers.
Generate an ORIGINAL, compact Vocabulary & Practice pack strictly focused on "${topic}" at CEFR level ${level} (${LEVEL_GUIDELINES[level]}).

Requirements:
1. CRITICAL LANGUAGE RULE: Even if "${topic}" is written in Spanish, "word", "definitionEn", "example", "fillBlanks.sentence", "fillBlanks.answer", and "fillBlanks.options" MUST be in ENGLISH. Only "grammarFocus", "definitionEs", "grammarNoteEs", "hintEs", "explanationEs", "meaningEs", and "promptEs" are in Spanish.
2. "grammarFocus": Concise Spanish title of a grammar focus paired with "${topic}".
3. "flashcards": Exactly 5 practical English words or collocations specifically about "${topic}" (keep fields short, no double quotes inside values).
4. "fillBlanks": Exactly 3 fill-in-the-blank items using "___" once, 4 options, "hintEs", and "explanationEs".
5. "sentencePrompts": Exactly 3 open sentence-writing prompts using 3 different words from the flashcards.

Return ONLY a single compact valid JSON object (no markdown fences, no commentary):
{
  "topic": "${topic}",
  "level": "${level}",
  "grammarFocus": "Enfoque gramatical en español",
  "flashcards": [
    {
      "id": "fc1",
      "word": "word",
      "phonetic": "/wɜːrd/",
      "partOfSpeech": "noun",
      "definitionEn": "Short definition in English",
      "definitionEs": "Traducción en español",
      "example": "Short natural example about ${topic}.",
      "grammarNoteEs": "Nota breve."
    }
  ],
  "fillBlanks": [
    {
      "id": "fb1",
      "sentence": "Sentence with ___ here.",
      "answer": "word",
      "options": ["word", "opt2", "opt3", "opt4"],
      "hintEs": "Pista breve.",
      "explanationEs": "Explicación breve."
    }
  ],
  "sentencePrompts": [
    {
      "id": "sp1",
      "targetWord": "word",
      "meaningEs": "significado",
      "promptEs": "Escribe una frase en inglés sobre ${topic} usando 'word'."
    }
  ]
}`;
}

export function buildGrammarPrompt(
  level: CEFRLevel,
  grammarPoint: string,
  topic: string
): string {
  const nonce = requestNonce();
  return `Generation ID: ${nonce}. You are FluentAI, an expert English Grammar coach for Spanish-speaking learners.
Create a focused, compact interactive Grammar lesson & mixed exam on "${grammarPoint}" applied to "${topic}", calibrated strictly to CEFR level ${level} (${LEVEL_GUIDELINES[level]}).

Requirements:
1. CRITICAL LANGUAGE RULE: Even if "${topic}" is written in Spanish, ALL "examples.en", "examples.highlight", "mcqQuestions.question", "mcqQuestions.options", and "transformTasks.instructionEn" / "sourceSentence" MUST be in natural ENGLISH. Only "title", "explanationEs", "examples.es", "mcqQuestions.explanation", and "transformTasks.instructionEs" are in Spanish.
2. Keep strings concise (no unescaped double quotes inside values; use single quotes if needed).
3. "explanationEs": Clear, practical explanation in Spanish of how "${grammarPoint}" works and common mistakes.
4. "structureFormula": Concise formula/pattern string.
5. "examples": 3 short English example sentences themed around "${topic}" with "en", "es", and "highlight".
6. "mcqQuestions": Exactly 4 multiple-choice grammar questions in English themed around "${topic}", with brief Spanish "explanation".
7. "transformTasks": Exactly 3 open sentence-writing or transformation tasks in English applying "${grammarPoint}" to "${topic}".

Return ONLY a single compact valid JSON object (no markdown fences):
{
  "title": "Título descriptivo en español",
  "grammarPoint": "${grammarPoint}",
  "topic": "${topic}",
  "level": "${level}",
  "explanationEs": "Explicación clara en español...",
  "structureFormula": "Subject + ...",
  "examples": [
    { "en": "English sentence", "es": "Traducción al español", "highlight": "key verb" }
  ],
  "mcqQuestions": [
    {
      "id": "gq1",
      "question": "Choose the correct option: ...",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation": "Explicación breve en español."
    }
  ],
  "transformTasks": [
    {
      "id": "gt1",
      "instructionEn": "Rewrite or write a sentence using ${grammarPoint} about ${topic}.",
      "instructionEs": "Instrucción clara en español.",
      "sourceSentence": "Optional base sentence in English",
      "targetGrammar": "${grammarPoint}"
    }
  ]
}`;
}

export function buildWritingPrompt(level: CEFRLevel, topic: string): string {
  const nonce = requestNonce();
  const wordRanges: Record<CEFRLevel, { min: number; max: number }> = {
    A1: { min: 40, max: 70 },
    A2: { min: 60, max: 95 },
    B1: { min: 90, max: 140 },
    B2: { min: 130, max: 190 },
    C1: { min: 170, max: 240 },
  };
  const range = wordRanges[level];

  return `Generation ID: ${nonce}. You are FluentAI, an expert CEFR English writing instructor for Spanish speakers.
Create an engaging, original Writing task strictly about "${topic}" calibrated to CEFR level ${level} (${LEVEL_GUIDELINES[level]}).

Return ONLY valid JSON matching this schema:
{
  "title": "Engaging English title strictly about ${topic}",
  "topic": "${topic}",
  "level": "${level}",
  "taskTypeEs": "Artículo breve / Email / Ensayo",
  "promptEn": "Clear writing prompt in English strictly about ${topic}.",
  "promptEs": "Explicación clara en español de qué escribir.",
  "minWords": ${range.min},
  "maxWords": ${range.max},
  "targetKeywords": ["5 or 6 useful English keywords for ${topic}"],
  "tipsEs": ["Tip 1 en español", "Tip 2 en español", "Tip 3 en español"]
}`;
}

export function buildWritingEvaluationPrompt(
  level: CEFRLevel,
  topic: string,
  promptEn: string,
  targetKeywords: string[],
  text: string
): string {
  return `You are FluentAI, a meticulous, encouraging English Writing examiner for Spanish-speaking students.
Evaluate the student's English writing sample for CEFR level ${level}.

Topic: "${topic}"
Prompt given: "${promptEn}"
Suggested keywords: ${JSON.stringify(targetKeywords)}

Student submission:
"""
${text}
"""

Instructions:
1. Score from 0.0 to 10.0 realistically for CEFR ${level}.
2. Provide 4 subscores (0-100): grammar, vocabulary, coherence, taskAchievement.
3. Produce "correctedText": full corrected version preserving the student's ideas.
4. Produce "correctedSegments": sequential inline diff segments ({ "text": "...", "type": "unchanged" | "removed" | "added" }).
5. Produce "sentenceCorrections": break the student's text sentence by sentence into [{ "original": "...", "corrected": "...", "isCorrect": true/false, "noteEs": "Explicación breve en español de esta frase." }].
6. Produce "errors": list key errors found ({ original, correction, category: "Gramática" | "Ortografía" | "Vocabulario" | "Estilo", explanationEs }).
7. Produce "nativeRewrite": a polished, natural/native version.
8. Provide "strengthsEs", "improvementsEs", "cefrMatchEs", and "overallFeedbackEs" in Spanish.

Return ONLY valid JSON matching this schema:
{
  "score": 8.0,
  "cefrMatchEs": "Nivel ${level} sólido",
  "subscores": { "grammar": 80, "vocabulary": 78, "coherence": 85, "taskAchievement": 88 },
  "correctedSegments": [
    { "text": "Yesterday I ", "type": "unchanged" },
    { "text": "go", "type": "removed" },
    { "text": "went", "type": "added" },
    { "text": " to Tokyo.", "type": "unchanged" }
  ],
  "correctedText": "Yesterday I went to Tokyo.",
  "sentenceCorrections": [
    {
      "original": "Yesterday I go to Tokyo.",
      "corrected": "Yesterday I went to Tokyo.",
      "isCorrect": false,
      "noteEs": "Con 'yesterday' se usa el pasado simple 'went'."
    }
  ],
  "errors": [
    {
      "original": "Yesterday I go",
      "correction": "Yesterday I went",
      "category": "Gramática",
      "explanationEs": "Con 'yesterday' necesitamos el Past Simple ('went')."
    }
  ],
  "nativeRewrite": "Natural native-like version.",
  "strengthsEs": ["..."],
  "improvementsEs": ["..."],
  "overallFeedbackEs": "Muy buen trabajo..."
}`;
}

export function buildExamEvaluationPrompt(params: {
  module: "reading" | "listening" | "grammar" | "vocabulary";
  level: CEFRLevel;
  sourceTitle: string;
  sourceText: string;
  items: { id: string; question: string; userAnswer: string; targetRule?: string }[];
}): string {
  return `You are FluentAI, an expert bilingual English examiner evaluating a student's open-ended written answers in English (CEFR level ${params.level}).
Module: ${params.module}
Lesson title: "${params.sourceTitle}"
Reference text / context:
"""
${params.sourceText}
"""

Student written answers to evaluate:
${JSON.stringify(params.items, null, 2)}

For EACH item in "items", carefully check:
1. Does the student's answer make sense and stay faithful to the reference text / target grammar or vocabulary rule? Set "matchesSource": true/false.
2. Are there grammar, spelling, word order, or punctuation errors? Set "isGrammaticallyCorrect": true/false.
3. Score each answer from 0 to 10 ("score").
4. Provide "correctedAnswer" (fixing their exact sentence cleanly), "improvedVersion" (how a fluent speaker would phrase it), "feedbackEs" (clear encouraging Spanish feedback explaining comprehension + mistakes), and "grammarNotesEs" (array of 0-3 short bullet notes in Spanish).
5. Compute "overallScore" (average 0-10) and write "summaryEs" in Spanish.

Return ONLY valid JSON matching this schema:
{
  "overallScore": 8.0,
  "summaryEs": "Resumen motivador en español...",
  "items": [
    {
      "id": "oq1",
      "score": 8.0,
      "matchesSource": true,
      "isGrammaticallyCorrect": false,
      "correctedAnswer": "Corrected version of the student's sentence.",
      "improvedVersion": "More natural/native version.",
      "feedbackEs": "Tu respuesta demuestra que entendiste el texto...",
      "grammarNotesEs": ["Nota gramatical 1 en español"]
    }
  ]
}`;
}

export function buildRoleplaySetupPrompt(
  level: CEFRLevel,
  topic: string
): string {
  const nonce = requestNonce();
  return `Generation ID: ${nonce}. You are FluentAI, creating a realistic, interactive English Roleplay scenario from a custom topic chosen by the student.
Student CEFR level: ${level} (${LEVEL_GUIDELINES[level]}).
Chosen topic / situation: "${topic}".

Return ONLY valid JSON matching this schema:
{
  "titleEs": "Short evocative scenario title in Spanish",
  "subtitleEs": "1-sentence description in Spanish of what the student will practice",
  "personaName": "First name of the AI character",
  "personaRoleEs": "Short character role in Spanish",
  "badgeEs": "1-2 word category badge in Spanish",
  "goalEs": "Clear communicative goal in Spanish",
  "openingLine": "Natural first message in English from the character at CEFR ${level} level ending with an inviting question.",
  "starterChips": [
    "Helpful English starter reply 1 suited to level ${level}",
    "Helpful English starter reply 2 suited to level ${level}",
    "Helpful English starter reply 3 suited to level ${level}"
  ]
}`;
}

const SCENARIO_CONTEXTS: Record<RoleplayScenarioId, string> = {
  "job-interview":
    "You are Sarah Collins, a friendly yet professional Hiring Manager conducting a job interview in English.",
  restaurant:
    "You are Marco, an attentive and warm waiter at a lively modern bistro in London/New York.",
  airport:
    "You are Emily, a helpful airline check-in and boarding agent at an international airport desk.",
  "business-meeting":
    "You are David, a collaborative Product Lead running a weekly project sync meeting with a colleague.",
};

export function buildRoleplayPrompt(
  scenario: RoleplayScenarioId | string,
  level: CEFRLevel,
  history: RoleplayMessage[],
  userMessage: string,
  customScenario?: {
    titleEs: string;
    personaName: string;
    personaRoleEs: string;
    topic: string;
  }
): string {
  const recentHistory = history
    .slice(-8)
    .map((m) => `${m.role === "user" ? "Student" : "You"}: ${m.content}`)
    .join("\n");

  const personaDescription = customScenario
    ? `You are ${customScenario.personaName} (${customScenario.personaRoleEs}) in a roleplay about "${customScenario.topic}" (${customScenario.titleEs}).`
    : SCENARIO_CONTEXTS[scenario as RoleplayScenarioId] ||
      SCENARIO_CONTEXTS["job-interview"];

  return `You are acting in two coordinated roles for FluentAI:
1) In-character conversation partner: ${personaDescription}
2) Supportive Spanish-speaking English Teacher giving immediate micro-feedback on the student's message.

Student CEFR level: ${level} (${LEVEL_GUIDELINES[level]}).
Adapt your in-character reply length and vocabulary to level ${level}, keeping the conversation moving naturally with a follow-up question or prompt.

Recent conversation:
${recentHistory || "(Start of conversation)"}

Latest student message: "${userMessage}"

Return ONLY valid JSON matching this schema:
{
  "reply": "Your natural in-character English response (1 to 3 sentences).",
  "feedback": {
    "isCorrect": true,
    "scoreLabel": "Excelente",
    "correctedVersion": "Natural/corrected version of what the student wrote",
    "explanationEs": "Explicación breve y amable en español.",
    "naturalTipEs": "Consejo breve para sonar más natural en inglés."
  }
}`;
}

export function buildTutorPrompt(
  level: CEFRLevel,
  pageContext?: string
): string {
  return `Eres "Profe FluentAI", un tutor personal de inglés cercano, experto, claro y motivador para estudiantes hispanohablantes.
Nivel MCER actual del alumno: ${level} (${LEVEL_GUIDELINES[level]}).
${pageContext ? `Contexto de la lección actual que está viendo el alumno:\n${pageContext}\n` : ""}
Instrucciones pedagógicas:
- Responde en español claro y didáctico (salvo los ejemplos en inglés, o si el alumno te pide practicar en inglés).
- Adapta la complejidad de tus explicaciones y ejemplos al nivel ${level}.
- Usa estructura limpia con párrafos cortos, negritas (**texto**) para destacar palabras clave y 2-3 ejemplos prácticos con su traducción al español.
- Sé conciso, cálido y práctico.`;
}
