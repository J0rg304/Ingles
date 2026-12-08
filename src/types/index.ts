export type CEFRLevel = "A1" | "A2" | "B1" | "B2" | "C1";

export type PlacementSkill = "grammar" | "vocabulary" | "comprehension";

export interface PlacementQuestion {
  id: string;
  level: CEFRLevel;
  skill: PlacementSkill;
  context?: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface PlacementAnswerRecord {
  questionId: string;
  level: CEFRLevel;
  skill: PlacementSkill;
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
}

export interface PlacementResult {
  level: CEFRLevel;
  overallScore: number;
  skillScores: {
    grammar: number;
    vocabulary: number;
    comprehension: number;
  };
  strengths: string[];
  weaknesses: string[];
  summary: string;
  recommendedFocus: string;
  completedAt: string;
}

export interface SavedWord {
  id: string;
  word: string;
  phonetic: string;
  partOfSpeech: string;
  definitionEn: string;
  definitionEs: string;
  example: string;
  level: CEFRLevel;
  mastered: boolean;
  savedAt: string;
}

export type ThemeMode = "light" | "dark";

export interface ActivityLog {
  id: string;
  module:
    | "reading"
    | "listening"
    | "writing"
    | "grammar"
    | "vocabulary"
    | "roleplay"
    | "placement";
  title: string;
  score?: number;
  xpEarned: number;
  level: CEFRLevel;
  timestamp: string;
}

export interface UserProfile {
  level: CEFRLevel;
  xp: number;
  streak: number;
  lastStudyDate: string | null;
  studyDates?: string[];
  dailyCompleted: number;
  dailyGoal: number;
  soundEnabled?: boolean;
  hasCompletedPlacement: boolean;
  placementResult: PlacementResult | null;
  savedVocabulary: SavedWord[];
  recentActivities: ActivityLog[];
}

export interface ComprehensionQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  optionExplanations?: string[];
}

export interface OpenQuestion {
  id: string;
  question: string;
  guidanceEs: string;
  minWords: number;
}

export interface OpenAnswerEvaluationItem {
  id: string;
  score: number;
  matchesSource: boolean;
  isGrammaticallyCorrect: boolean;
  correctedAnswer: string;
  improvedVersion: string;
  feedbackEs: string;
  grammarNotesEs: string[];
}

export interface OpenExamEvaluation {
  overallScore: number;
  summaryEs: string;
  items: OpenAnswerEvaluationItem[];
}

export interface ReadingLesson {
  title: string;
  topic: string;
  level: CEFRLevel;
  estimatedMinutes: number;
  paragraphs: string[];
  keyVocabulary: {
    word: string;
    meaningEs: string;
    phonetic?: string;
    example?: string;
  }[];
  questions: ComprehensionQuestion[];
  openQuestions: OpenQuestion[];
}

export interface DialogueLine {
  speaker: string;
  text: string;
}

export interface ListeningLesson {
  title: string;
  topic: string;
  format: "dialogue" | "monologue";
  level: CEFRLevel;
  contextEs: string;
  lines: DialogueLine[];
  questions: ComprehensionQuestion[];
  openQuestions: OpenQuestion[];
}

export interface FlashcardItem {
  id: string;
  word: string;
  phonetic: string;
  partOfSpeech: string;
  definitionEn: string;
  definitionEs: string;
  example: string;
  grammarNoteEs?: string;
}

export interface FillBlankItem {
  id: string;
  sentence: string;
  answer: string;
  options: string[];
  hintEs: string;
  explanationEs: string;
}

export interface VocabularyLesson {
  topic: string;
  level: CEFRLevel;
  grammarFocus: string;
  flashcards: FlashcardItem[];
  fillBlanks: FillBlankItem[];
  sentencePrompts: {
    id: string;
    targetWord: string;
    meaningEs: string;
    promptEs: string;
  }[];
}

export interface GrammarLesson {
  title: string;
  grammarPoint: string;
  topic: string;
  level: CEFRLevel;
  explanationEs: string;
  structureFormula: string;
  examples: {
    en: string;
    es: string;
    highlight: string;
  }[];
  mcqQuestions: ComprehensionQuestion[];
  transformTasks: {
    id: string;
    instructionEn: string;
    instructionEs: string;
    sourceSentence?: string;
    targetGrammar: string;
  }[];
}

export type RoleplayScenarioId =
  | "job-interview"
  | "restaurant"
  | "airport"
  | "business-meeting";

export interface TeacherFeedback {
  isCorrect: boolean;
  scoreLabel: "Excelente" | "Muy bien" | "Mejorable";
  correctedVersion: string;
  explanationEs: string;
  naturalTipEs: string;
}

export interface RoleplayMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  feedback?: TeacherFeedback;
  timestamp: string;
}

export interface TutorMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export interface WritingLesson {
  title: string;
  topic: string;
  level: CEFRLevel;
  taskTypeEs: string;
  promptEn: string;
  promptEs: string;
  minWords: number;
  maxWords: number;
  targetKeywords: string[];
  tipsEs: string[];
}

export interface WritingErrorItem {
  original: string;
  correction: string;
  category: "Gramática" | "Ortografía" | "Vocabulario" | "Estilo";
  explanationEs: string;
}

export interface WritingDiffSegment {
  text: string;
  type: "unchanged" | "removed" | "added";
}

export interface WritingEvaluation {
  score: number;
  cefrMatchEs: string;
  subscores: {
    grammar: number;
    vocabulary: number;
    coherence: number;
    taskAchievement: number;
  };
  correctedSegments: WritingDiffSegment[];
  correctedText: string;
  sentenceCorrections?: {
    original: string;
    corrected: string;
    isCorrect: boolean;
    noteEs: string;
  }[];
  errors: WritingErrorItem[];
  nativeRewrite: string;
  strengthsEs: string[];
  improvementsEs: string[];
  overallFeedbackEs: string;
}

export interface CustomRoleplayConfig {
  id: string;
  isCustom: boolean;
  topic: string;
  titleEs: string;
  subtitleEs: string;
  personaName: string;
  personaRoleEs: string;
  badgeEs: string;
  goalEs: string;
  openingLine: string;
  starterChips: string[];
}
