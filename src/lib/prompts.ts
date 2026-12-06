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
  return `You are FluentAI, a senior English curriculum designer for Spanish-speaking students.
Create an engaging, original Reading Comprehension lesson strictly calibrated to CEFR level ${level} (${LEVEL_GUIDELINES[level]}).
Topic: "${topic}".

Requirements:
1. Write 3 to 4 cohesive paragraphs in natural English at CEFR ${level} level.
2. Include 4 to 5 useful key vocabulary items extracted from the text, with Spanish meanings, phonetic guide, and example sentence.
3. Create exactly 4 multiple-choice comprehension questions in English (testing main idea, detail, vocabulary in context, and inference).
4. For each question, provide "explanation" in clear Spanish explaining why the correct answer is right AND why the other options are incorrect, plus an "optionExplanations" array (length 4) in Spanish giving specific feedback for each option.

Return ONLY valid JSON matching this exact structure:
{
  "title": "Engaging English title",
  "topic": "${topic}",
  "level": "${level}",
  "estimatedMinutes": 4,
  "paragraphs": ["Paragraph 1...", "Paragraph 2...", "Paragraph 3..."],
  "keyVocabulary": [
    {
      "word": "word or phrase",
      "meaningEs": "significado en español",
      "phonetic": "/fəˈnetɪk/",
      "example": "Short example sentence in English."
    }
  ],
  "questions": [
    {
      "id": "q1",
      "question": "Question in English?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation": "Explicación clara en español de la respuesta correcta y por qué las demás no encajan.",
      "optionExplanations": [
        "Correcto porque...",
        "Incorrecto porque...",
        "Incorrecto porque...",
        "Incorrecto porque..."
      ]
    }
  ]
}`;
}

export function buildListeningPrompt(
  level: CEFRLevel,
  topic: string,
  format: "dialogue" | "monologue"
): string {
  const speakerInstruction =
    format === "dialogue"
      ? "a natural conversation between 2 distinct speakers (e.g., Alex and Maya) with 6 to 8 alternating lines"
      : "a natural, engaging monologue (podcast clip, announcement, or voice note) by 1 speaker split into 5 to 6 logical spoken segments";

  return `You are FluentAI, a senior English listening coach for Spanish-speaking learners.
Create an interactive Listening Comprehension lesson calibrated strictly to CEFR level ${level} (${LEVEL_GUIDELINES[level]}).
Topic: "${topic}".
Format: ${format} (${speakerInstruction}).

Requirements:
1. Spoken English must sound authentic for speech synthesis (avoid awkward symbols, bullet points, or stage directions inside the spoken text).
2. Provide "contextEs": a short 1-sentence scene setup in Spanish.
3. Create exactly 4 listening comprehension questions in English with 4 options each and clear Spanish explanations ("explanation" + "optionExplanations").

Return ONLY valid JSON matching this exact structure:
{
  "title": "Engaging English title",
  "topic": "${topic}",
  "format": "${format}",
  "level": "${level}",
  "contextEs": "Escucharás una conversación sobre...",
  "lines": [
    { "speaker": "Alex", "text": "Natural spoken English sentence." }
  ],
  "questions": [
    {
      "id": "lq1",
      "question": "Comprehension question in English?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 1,
      "explanation": "Explicación en español...",
      "optionExplanations": ["...", "...", "...", "..."]
    }
  ]
}`;
}

export function buildVocabularyPrompt(level: CEFRLevel, topic: string): string {
  return `You are FluentAI, an expert English vocabulary and grammar teacher for Spanish speakers.
Generate an interactive Vocabulary & Grammar study pack calibrated strictly to CEFR level ${level} (${LEVEL_GUIDELINES[level]}).
Topic: "${topic}".

Requirements:
1. "grammarFocus": A concise Spanish title for a high-value grammar point suited to level ${level}.
2. "flashcards": Exactly 6 practical words or phrasal expressions related to "${topic}" at CEFR ${level}. Include IPA-like phonetic spelling, partOfSpeech, definitionEn, definitionEs, a natural example sentence, and an optional short grammarNoteEs.
3. "fillBlanks": Exactly 5 fill-in-the-blank exercises testing grammar and vocabulary in context. Each sentence MUST contain "___" (three underscores) exactly once where the target word/phrase goes, 4 plausible options (one matching "answer" verbatim), a helpful "hintEs" in Spanish, and a clear "explanationEs" in Spanish.

Return ONLY valid JSON matching this exact structure:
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
      "definitionEn": "Clear definition in English",
      "definitionEs": "Traducción o definición en español",
      "example": "Natural example sentence using the word.",
      "grammarNoteEs": "Nota útil de uso o colocación."
    }
  ],
  "fillBlanks": [
    {
      "id": "fb1",
      "sentence": "She ___ to the office before the meeting started.",
      "answer": "walked",
      "options": ["walked", "walking", "walk", "walks"],
      "hintEs": "Acción terminada en el pasado.",
      "explanationEs": "Usamos 'walked' (Past Simple) porque..."
    }
  ]
}`;
}

export function buildWritingPrompt(level: CEFRLevel, topic: string): string {
  const wordRanges: Record<CEFRLevel, { min: number; max: number }> = {
    A1: { min: 40, max: 70 },
    A2: { min: 60, max: 95 },
    B1: { min: 90, max: 140 },
    B2: { min: 130, max: 190 },
    C1: { min: 170, max: 240 },
  };
  const range = wordRanges[level];

  return `You are FluentAI, an expert CEFR English writing instructor for Spanish speakers.
Create an engaging Writing task strictly calibrated to CEFR level ${level} (${LEVEL_GUIDELINES[level]}).
User-chosen topic: "${topic}".

Requirements:
1. "taskTypeEs": Short task type label in Spanish (e.g., "Email breve", "Artículo de opinión", "Reseña", "Ensayo corto").
2. "promptEn": Clear, inspiring writing prompt in English tailored to "${topic}" and level ${level}.
3. "promptEs": Concise Spanish translation/clarification of what the student needs to write.
4. "minWords": ${range.min}, "maxWords": ${range.max}.
5. "targetKeywords": 5 or 6 useful English words/expressions related to "${topic}" at level ${level} that the student should try to include.
6. "tipsEs": 3 concise practical writing tips in Spanish suited for level ${level}.

Return ONLY valid JSON matching this schema:
{
  "title": "Engaging English title for the writing task",
  "topic": "${topic}",
  "level": "${level}",
  "taskTypeEs": "Artículo breve",
  "promptEn": "Write about...",
  "promptEs": "Escribe sobre...",
  "minWords": ${range.min},
  "maxWords": ${range.max},
  "targetKeywords": ["keyword1", "keyword2", "keyword3", "keyword4", "keyword5"],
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
  return `You are FluentAI, a meticulous, encouraging English Writing examiner and tutor for Spanish-speaking students.
Evaluate the student's English writing sample for CEFR level ${level}.

Topic: "${topic}"
Prompt given: "${promptEn}"
Suggested keywords: ${JSON.stringify(targetKeywords)}

Student submission:
"""
${text}
"""

Instructions:
1. Score the writing from 0.0 to 10.0 (e.g. 7.8) realistically for CEFR level ${level}.
2. Provide 4 subscores (0-100): grammar, vocabulary, coherence, taskAchievement.
3. Produce "correctedText": the full corrected version of the student's text fixing grammar, spelling, punctuation, and awkward phrasing while preserving their ideas.
4. Produce "correctedSegments": break the comparison between the student's submission and "correctedText" into sequential inline diff segments so the UI can highlight removed mistakes in red and added/fixed words in green! Each segment has { "text": "...", "type": "unchanged" | "removed" | "added" }. Make sure concatenating "unchanged" + "added" reconstructs "correctedText" naturally with spaces.
5. Produce "errors": list up to 6 key errors found (each with original, correction, category: "Gramática" | "Ortografía" | "Vocabulario" | "Estilo", and clear explanationEs in Spanish). If there are no errors, return [].
6. Produce "nativeRewrite": a polished, natural/native version expressing the same ideas cleanly at or slightly above level ${level}.
7. Provide "strengthsEs" (2-3 bullets in Spanish), "improvementsEs" (2-3 bullets in Spanish), "cefrMatchEs" (e.g. "Sólido nivel B1"), and "overallFeedbackEs" (2-3 motivating sentences in Spanish).

Return ONLY valid JSON matching this schema:
{
  "score": 8.0,
  "cefrMatchEs": "Nivel ${level} sólido",
  "subscores": {
    "grammar": 80,
    "vocabulary": 78,
    "coherence": 85,
    "taskAchievement": 88
  },
  "correctedSegments": [
    { "text": "Yesterday I ", "type": "unchanged" },
    { "text": "go", "type": "removed" },
    { "text": "went", "type": "added" },
    { "text": " to Tokyo.", "type": "unchanged" }
  ],
  "correctedText": "Yesterday I went to Tokyo.",
  "errors": [
    {
      "original": "Yesterday I go",
      "correction": "Yesterday I went",
      "category": "Gramática",
      "explanationEs": "Con 'yesterday' necesitamos el Past Simple ('went')."
    }
  ],
  "nativeRewrite": "Natural native-like version of the paragraph.",
  "strengthsEs": ["Buena estructura general", "Uso adecuado de conectores"],
  "improvementsEs": ["Revisar verbos irregulares en pasado"],
  "overallFeedbackEs": "Muy buen trabajo..."
}`;
}

export function buildRoleplaySetupPrompt(
  level: CEFRLevel,
  topic: string
): string {
  return `You are FluentAI, creating a realistic, interactive English Roleplay scenario from a custom topic chosen by the student.
Student CEFR level: ${level} (${LEVEL_GUIDELINES[level]}).
Chosen topic / situation: "${topic}".

Design an engaging character and scene where the AI plays a realistic interlocutor and the student practices English naturally.
Return ONLY valid JSON matching this schema:
{
  "titleEs": "Short evocative scenario title in Spanish",
  "subtitleEs": "1-sentence description in Spanish of what the student will practice",
  "personaName": "First name of the AI character",
  "personaRoleEs": "Short character role in Spanish (e.g., 'Entrenador técnico', 'Guía local en Tokio')",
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

Evaluate the student's latest message carefully:
- If it is grammatically accurate and natural, set "isCorrect": true, "scoreLabel": "Excelente" (or "Muy bien" if minor polish helps), explain why it worked well in Spanish, and share one optional natural expression tip.
- If there are grammar, spelling, word-order, or unnatural phrasing issues, set "isCorrect": false (or true with "Muy bien" if understandable with minor slip), provide "correctedVersion" in natural English, explain the correction clearly and kindly in Spanish in "explanationEs", and give a practical phrase tip in "naturalTipEs".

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
- Si el alumno pregunta por una frase de su lección actual, analízala paso a paso.
- Sé conciso, cálido y práctico.`;
}
