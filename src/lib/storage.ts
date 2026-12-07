import { CEFRLevel, SavedWord, ThemeMode, TutorMessage, UserProfile } from "@/types";

const PROFILE_STORAGE_KEY = "fluentai_profile_v1";
const TUTOR_STORAGE_KEY = "fluentai_tutor_chat_v1";
export const THEME_STORAGE_KEY = "fluentai_theme_v1";
export const USER_API_KEY_STORAGE = "fluentai_user_api_key_v1";

export const CEFR_ORDER: CEFRLevel[] = ["A1", "A2", "B1", "B2", "C1"];

export interface CEFRMeta {
  level: CEFRLevel;
  nameEs: string;
  tagline: string;
  descriptionEs: string;
  minXp: number;
  nextXp: number;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  accentGradient: string;
}

export const CEFR_INFO: Record<CEFRLevel, CEFRMeta> = {
  A1: {
    level: "A1",
    nameEs: "Principiante",
    tagline: "Breakthrough",
    descriptionEs:
      "Comprendes y utilizas expresiones cotidianas muy frecuentes y frases sencillas para presentarte y comunicarte de forma básica.",
    minXp: 0,
    nextXp: 300,
    badgeBg: "bg-emerald-50",
    badgeText: "text-emerald-700",
    badgeBorder: "border-emerald-200",
    accentGradient: "from-emerald-500 to-teal-500",
  },
  A2: {
    level: "A2",
    nameEs: "Elemental",
    tagline: "Waystage",
    descriptionEs:
      "Puedes comunicarte en tareas simples y cotidianas, describir experiencias pasadas breves y expresar necesidades inmediatas.",
    minXp: 300,
    nextXp: 700,
    badgeBg: "bg-sky-50",
    badgeText: "text-sky-700",
    badgeBorder: "border-sky-200",
    accentGradient: "from-sky-500 to-blue-500",
  },
  B1: {
    level: "B1",
    nameEs: "Intermedio",
    tagline: "Threshold",
    descriptionEs:
      "Comprendes las ideas principales de textos claros, te desenvuelves al viajar y puedes explicar opiniones, planes y experiencias.",
    minXp: 700,
    nextXp: 1200,
    badgeBg: "bg-indigo-50",
    badgeText: "text-indigo-700",
    badgeBorder: "border-indigo-200",
    accentGradient: "from-indigo-500 to-violet-500",
  },
  B2: {
    level: "B2",
    nameEs: "Intermedio Alto",
    tagline: "Vantage",
    descriptionEs:
      "Interactúas con fluidez y naturalidad con hablantes nativos, entiendes textos complejos y argumentas puntos de vista con detalle.",
    minXp: 1200,
    nextXp: 1800,
    badgeBg: "bg-violet-50",
    badgeText: "text-violet-700",
    badgeBorder: "border-violet-200",
    accentGradient: "from-violet-500 to-purple-600",
  },
  C1: {
    level: "C1",
    nameEs: "Avanzado",
    tagline: "Effective Operational Proficiency",
    descriptionEs:
      "Te expresas con soltura y precisión en contextos académicos y profesionales, captando matices, modismos y significados implícitos.",
    minXp: 1800,
    nextXp: 2500,
    badgeBg: "bg-amber-50",
    badgeText: "text-amber-700",
    badgeBorder: "border-amber-200",
    accentGradient: "from-amber-500 to-orange-500",
  },
};

export function createDefaultProfile(): UserProfile {
  return {
    level: "A1",
    xp: 0,
    streak: 0,
    lastStudyDate: null,
    studyDates: [],
    dailyCompleted: 0,
    dailyGoal: 3,
    soundEnabled: true,
    hasCompletedPlacement: false,
    placementResult: null,
    savedVocabulary: [],
    recentActivities: [],
  };
}

export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getNextLevel(level: CEFRLevel): CEFRLevel | null {
  const idx = CEFR_ORDER.indexOf(level);
  if (idx === -1 || idx === CEFR_ORDER.length - 1) return null;
  return CEFR_ORDER[idx + 1];
}

export function getLevelProgress(level: CEFRLevel, xp: number): {
  percent: number;
  currentInBand: number;
  bandTotal: number;
  xpToNext: number;
  nextLevel: CEFRLevel | null;
} {
  const meta = CEFR_INFO[level];
  const nextLevel = getNextLevel(level);
  const bandTotal = Math.max(1, meta.nextXp - meta.minXp);
  const clampedXp = Math.max(meta.minXp, xp);
  const currentInBand = Math.min(bandTotal, clampedXp - meta.minXp);
  const percent = Math.min(100, Math.round((currentInBand / bandTotal) * 100));
  const xpToNext = Math.max(0, meta.nextXp - clampedXp);

  return {
    percent,
    currentInBand,
    bandTotal,
    xpToNext,
    nextLevel,
  };
}

export function updateStreakOnStudy(profile: UserProfile): {
  streak: number;
  lastStudyDate: string;
  dailyCompleted: number;
  studyDates: string[];
} {
  const today = getLocalDateString();
  const prevDates = Array.isArray(profile.studyDates) ? profile.studyDates : [];
  const nextStudyDates = prevDates.includes(today)
    ? prevDates.slice(-60)
    : [...prevDates, today].slice(-60);

  if (!profile.lastStudyDate) {
    return {
      streak: 1,
      lastStudyDate: today,
      dailyCompleted: 1,
      studyDates: nextStudyDates,
    };
  }

  if (profile.lastStudyDate === today) {
    return {
      streak: Math.max(1, profile.streak),
      lastStudyDate: today,
      dailyCompleted: profile.dailyCompleted + 1,
      studyDates: nextStudyDates,
    };
  }

  const last = new Date(`${profile.lastStudyDate}T00:00:00`);
  const now = new Date(`${today}T00:00:00`);
  const diffDays = Math.round(
    (now.getTime() - last.getTime()) / (1000 * 60 * 60 * 24)
  );

  return {
    streak: diffDays === 1 ? profile.streak + 1 : 1,
    lastStudyDate: today,
    dailyCompleted: 1,
    studyDates: nextStudyDates,
  };
}

export function normalizeDailyProfile(profile: UserProfile): UserProfile {
  const today = getLocalDateString();
  if (profile.lastStudyDate && profile.lastStudyDate !== today) {
    const last = new Date(`${profile.lastStudyDate}T00:00:00`);
    const now = new Date(`${today}T00:00:00`);
    const diffDays = Math.round(
      (now.getTime() - last.getTime()) / (1000 * 60 * 60 * 24)
    );
    return {
      ...profile,
      dailyCompleted: 0,
      streak: diffDays > 1 ? 0 : profile.streak,
    };
  }
  return profile;
}

export function loadProfile(): UserProfile {
  if (typeof window === "undefined") return createDefaultProfile();
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return createDefaultProfile();
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    const defaults = createDefaultProfile();
    const validLevel = CEFR_ORDER.includes(parsed.level as CEFRLevel)
      ? (parsed.level as CEFRLevel)
      : defaults.level;
    const merged: UserProfile = {
      ...defaults,
      ...parsed,
      level: validLevel,
      xp: typeof parsed.xp === "number" && Number.isFinite(parsed.xp) ? parsed.xp : defaults.xp,
      streak:
        typeof parsed.streak === "number" && Number.isFinite(parsed.streak)
          ? parsed.streak
          : defaults.streak,
      dailyCompleted:
        typeof parsed.dailyCompleted === "number" &&
        Number.isFinite(parsed.dailyCompleted)
          ? parsed.dailyCompleted
          : defaults.dailyCompleted,
      dailyGoal:
        typeof parsed.dailyGoal === "number" &&
        Number.isFinite(parsed.dailyGoal) &&
        parsed.dailyGoal > 0
          ? parsed.dailyGoal
          : defaults.dailyGoal,
      savedVocabulary: Array.isArray(parsed.savedVocabulary)
        ? parsed.savedVocabulary
        : [],
      recentActivities: Array.isArray(parsed.recentActivities)
        ? parsed.recentActivities
        : [],
      studyDates: Array.isArray(parsed.studyDates) ? parsed.studyDates : [],
    };
    return normalizeDailyProfile(merged);
  } catch {
    return createDefaultProfile();
  }
}

export function saveProfile(profile: UserProfile): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetProfile(): UserProfile {
  const fresh = createDefaultProfile();
  saveProfile(fresh);
  return fresh;
}

export function loadTutorHistory(): TutorMessage[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(TUTOR_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveTutorHistory(messages: TutorMessage[]): void {
  if (typeof window === "undefined") return;
  try {
    const trimmed = messages.slice(-40);
    window.localStorage.setItem(TUTOR_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearTutorHistory(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(TUTOR_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function loadTheme(): ThemeMode | null {
  if (typeof window === "undefined") return null;
  try {
    const val = window.localStorage.getItem(THEME_STORAGE_KEY);
    return val === "dark" || val === "light" ? val : null;
  } catch {
    return null;
  }
}

export function saveTheme(theme: ThemeMode): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore
  }
}

export function loadUserApiKey(): string {
  if (typeof window === "undefined") return "";
  try {
    return (window.localStorage.getItem(USER_API_KEY_STORAGE) || "").trim();
  } catch {
    return "";
  }
}

export function saveUserApiKey(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(USER_API_KEY_STORAGE, key.trim());
  } catch {
    // Ignore
  }
}

export function clearUserApiKey(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(USER_API_KEY_STORAGE);
  } catch {
    // Ignore
  }
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

export function exportVocabularyToCSV(words: SavedWord[]): string {
  const header = [
    "Word",
    "Phonetic",
    "PartOfSpeech",
    "MeaningES",
    "DefinitionEN",
    "Example",
    "Level",
    "Mastered",
  ].join(",");

  const rows = words.map((w) =>
    [
      escapeCsvCell(w.word),
      escapeCsvCell(w.phonetic || ""),
      escapeCsvCell(w.partOfSpeech || ""),
      escapeCsvCell(w.definitionEs || ""),
      escapeCsvCell(w.definitionEn || ""),
      escapeCsvCell(w.example || ""),
      escapeCsvCell(w.level),
      escapeCsvCell(w.mastered ? "Yes" : "No"),
    ].join(",")
  );

  return "\uFEFF" + [header, ...rows].join("\n");
}
