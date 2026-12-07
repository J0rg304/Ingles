"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { fetchAIStatusClient } from "@/lib/client-api";
import {
  CEFR_INFO,
  CEFR_ORDER,
  clearTutorHistory,
  clearUserApiKey,
  createDefaultProfile,
  loadProfile,
  loadTheme,
  loadTutorHistory,
  loadUserApiKey,
  resetProfile,
  saveProfile,
  saveTheme,
  saveTutorHistory,
  saveUserApiKey,
  updateStreakOnStudy,
} from "@/lib/storage";
import {
  ActivityLog,
  CEFRLevel,
  PlacementResult,
  SavedWord,
  ThemeMode,
  TutorMessage,
  UserProfile,
} from "@/types";

export interface ToastItem {
  id: number;
  message: string;
  tone: "xp" | "info" | "success";
}

interface AppContextValue {
  profile: UserProfile;
  isHydrated: boolean;
  theme: ThemeMode;
  toggleTheme: () => void;
  soundEnabled: boolean;
  toggleSound: () => void;
  aiConfigured: boolean;
  aiModel: string;
  staticMode: boolean;
  userApiKey: string;
  savePersonalApiKey: (key: string) => void;
  clearPersonalApiKey: () => void;
  runtimeDemoNotice: string | null;
  setRuntimeDemoNotice: (notice: string | null) => void;
  toast: ToastItem | null;
  showToast: (message: string, tone?: ToastItem["tone"]) => void;
  tutorOpen: boolean;
  setTutorOpen: (open: boolean) => void;
  tutorMessages: TutorMessage[];
  tutorPrefill: string | null;
  clearTutorPrefill: () => void;
  activeLessonContext: string | null;
  setActiveLessonContext: (ctx: string | null) => void;
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
  completePlacement: (result: PlacementResult) => void;
  setManualLevel: (level: CEFRLevel) => void;
  retakePlacementTest: () => void;
  resetAllProgress: () => void;
  recordActivity: (params: {
    module: ActivityLog["module"];
    title: string;
    score?: number;
    xpEarned: number;
  }) => void;
  toggleSaveWord: (
    word: Omit<SavedWord, "id" | "savedAt" | "mastered">
  ) => boolean;
  isWordSaved: (wordText: string) => boolean;
  toggleMasteredWord: (id: string) => void;
  removeSavedWord: (id: string) => void;
  openTutorWithPrompt: (prompt: string, context?: string) => void;
  addTutorMessage: (msg: TutorMessage) => void;
  clearTutorChat: () => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

const INITIAL_TUTOR_MESSAGE: TutorMessage = {
  id: "tutor-welcome",
  role: "assistant",
  content:
    "¡Hola! Soy tu **Profe FluentAI**. Puedes preguntarme cualquier duda de gramática, vocabulario, pronunciación o frases de tus lecciones en español o inglés.",
  timestamp: "2026-01-01T00:00:00.000Z",
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile>(createDefaultProfile);
  const [isHydrated, setIsHydrated] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [aiConfigured, setAiConfigured] = useState(false);
  const [aiModel, setAiModel] = useState("gemini-2.5-flash");
  const [staticMode, setStaticMode] = useState(false);
  const [userApiKey, setUserApiKey] = useState("");
  const [runtimeDemoNotice, setRuntimeDemoNotice] = useState<string | null>(
    null
  );
  const [toast, setToast] = useState<ToastItem | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [tutorOpen, setTutorOpen] = useState(false);
  const [tutorMessages, setTutorMessages] = useState<TutorMessage[]>([
    INITIAL_TUTOR_MESSAGE,
  ]);
  const [tutorPrefill, setTutorPrefill] = useState<string | null>(null);
  const [activeLessonContext, setActiveLessonContext] = useState<string | null>(
    null
  );
  const [settingsOpen, setSettingsOpen] = useState(false);

  const showToast = useCallback(
    (message: string, tone: ToastItem["tone"] = "info") => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      setToast({ id: Date.now(), message, tone });
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
      }, 3200);
    },
    []
  );

  useEffect(() => {
    try {
      const loaded = loadProfile();
      setProfile(loaded);

      const savedChat = loadTutorHistory();
      if (savedChat.length > 0) {
        setTutorMessages(savedChat);
      }

      const savedKey = loadUserApiKey();
      if (savedKey) setUserApiKey(savedKey);

      const savedTheme = loadTheme();
      const prefersDark =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-color-scheme: dark)").matches;
      const resolvedTheme: ThemeMode =
        savedTheme || (prefersDark ? "dark" : "light");
      setTheme(resolvedTheme);
      document.documentElement.classList.toggle(
        "dark",
        resolvedTheme === "dark"
      );
    } catch {
      // Fallback cleanly to default state if storage/matchMedia is restricted
    } finally {
      setIsHydrated(true);
    }

    fetchAIStatusClient()
      .then((status) => {
        setAiConfigured(status.configured);
        setAiModel(status.model);
        setStaticMode(status.staticMode);
      })
      .catch(() => {
        setAiConfigured(false);
      });
  }, []);

  const persistProfile = useCallback(
    (updater: (prev: UserProfile) => UserProfile) => {
      setProfile((prev) => {
        const next = updater(prev);
        saveProfile(next);
        return next;
      });
    },
    []
  );

  const savePersonalApiKey = useCallback(
    (key: string) => {
      const trimmed = key.trim();
      saveUserApiKey(trimmed);
      setUserApiKey(trimmed);
      setRuntimeDemoNotice(null);
      fetchAIStatusClient().then((s) => {
        setAiConfigured(s.configured);
        setAiModel(s.model);
      });
      showToast("API Key guardada en este navegador", "success");
    },
    [showToast]
  );

  const clearPersonalApiKey = useCallback(() => {
    clearUserApiKey();
    setUserApiKey("");
    fetchAIStatusClient().then((s) => {
      setAiConfigured(s.configured);
    });
    showToast("API Key personal eliminada", "info");
  }, [showToast]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ThemeMode = prev === "dark" ? "light" : "dark";
      saveTheme(next);
      if (typeof document !== "undefined") {
        document.documentElement.classList.toggle("dark", next === "dark");
      }
      return next;
    });
  }, []);

  const toggleSound = useCallback(() => {
    persistProfile((prev) => ({
      ...prev,
      soundEnabled: !(prev.soundEnabled ?? true),
    }));
  }, [persistProfile]);

  const completePlacement = useCallback(
    (result: PlacementResult) => {
      persistProfile((prev) => {
        const streakData = updateStreakOnStudy(prev);
        const baseXp = Math.max(prev.xp, CEFR_INFO[result.level].minXp + 50);
        const activity: ActivityLog = {
          id: `act-${Date.now()}`,
          module: "placement",
          title: `Test de Nivel completado (${result.level})`,
          score: result.overallScore,
          xpEarned: 50,
          level: result.level,
          timestamp: new Date().toISOString(),
        };
        return {
          ...prev,
          level: result.level,
          xp: baseXp,
          streak: streakData.streak,
          lastStudyDate: streakData.lastStudyDate,
          studyDates: streakData.studyDates,
          dailyCompleted: streakData.dailyCompleted,
          hasCompletedPlacement: true,
          placementResult: result,
          recentActivities: [activity, ...prev.recentActivities].slice(0, 30),
        };
      });
      showToast(`+50 XP · Nivel ${result.level} desbloqueado`, "xp");
    },
    [persistProfile, showToast]
  );

  const setManualLevel = useCallback(
    (level: CEFRLevel) => {
      persistProfile((prev) => ({
        ...prev,
        level,
        hasCompletedPlacement: true,
        xp: Math.max(prev.xp, CEFR_INFO[level].minXp),
      }));
      showToast(`Nivel cambiado a ${level}`, "info");
    },
    [persistProfile, showToast]
  );

  const retakePlacementTest = useCallback(() => {
    persistProfile((prev) => ({
      ...prev,
      hasCompletedPlacement: false,
    }));
    setSettingsOpen(false);
    router.push("/");
  }, [persistProfile, router]);

  const resetAllProgress = useCallback(() => {
    const fresh = resetProfile();
    setProfile(fresh);
    clearTutorHistory();
    setTutorMessages([INITIAL_TUTOR_MESSAGE]);
    setSettingsOpen(false);
    showToast("Progreso reiniciado", "info");
    router.push("/");
  }, [router, showToast]);

  const recordActivity = useCallback(
    (params: {
      module: ActivityLog["module"];
      title: string;
      score?: number;
      xpEarned: number;
    }) => {
      persistProfile((prev) => {
        const streakData = updateStreakOnStudy(prev);
        const newXp = prev.xp + params.xpEarned;

        let nextLevel = prev.level;
        const currentIdx = CEFR_ORDER.indexOf(prev.level);
        if (currentIdx !== -1 && currentIdx < CEFR_ORDER.length - 1) {
          const candidate = CEFR_ORDER[currentIdx + 1];
          if (newXp >= CEFR_INFO[candidate].minXp) {
            nextLevel = candidate;
          }
        }

        const activity: ActivityLog = {
          id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          module: params.module,
          title: params.title,
          score: params.score,
          xpEarned: params.xpEarned,
          level: prev.level,
          timestamp: new Date().toISOString(),
        };

        return {
          ...prev,
          level: nextLevel,
          xp: newXp,
          streak: streakData.streak,
          lastStudyDate: streakData.lastStudyDate,
          studyDates: streakData.studyDates,
          dailyCompleted: streakData.dailyCompleted,
          recentActivities: [activity, ...prev.recentActivities].slice(0, 30),
        };
      });
      showToast(`+${params.xpEarned} XP · ¡Buen trabajo!`, "xp");
    },
    [persistProfile, showToast]
  );

  const isWordSaved = useCallback(
    (wordText: string) => {
      const normalized = wordText.trim().toLowerCase();
      return profile.savedVocabulary.some(
        (w) => w.word.trim().toLowerCase() === normalized
      );
    },
    [profile.savedVocabulary]
  );

  const toggleSaveWord = useCallback(
    (word: Omit<SavedWord, "id" | "savedAt" | "mastered">): boolean => {
      let nowSaved = false;
      persistProfile((prev) => {
        const normalized = word.word.trim().toLowerCase();
        const exists = prev.savedVocabulary.find(
          (w) => w.word.trim().toLowerCase() === normalized
        );
        if (exists) {
          nowSaved = false;
          return {
            ...prev,
            savedVocabulary: prev.savedVocabulary.filter(
              (w) => w.id !== exists.id
            ),
          };
        }

        nowSaved = true;
        const entry: SavedWord = {
          ...word,
          id: `word-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          mastered: false,
          savedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          savedVocabulary: [entry, ...prev.savedVocabulary],
        };
      });
      showToast(
        nowSaved
          ? `"${word.word}" guardada en tu Banco`
          : `"${word.word}" retirada del Banco`,
        nowSaved ? "success" : "info"
      );
      return nowSaved;
    },
    [persistProfile, showToast]
  );

  const toggleMasteredWord = useCallback(
    (id: string) => {
      persistProfile((prev) => ({
        ...prev,
        savedVocabulary: prev.savedVocabulary.map((w) =>
          w.id === id ? { ...w, mastered: !w.mastered } : w
        ),
      }));
    },
    [persistProfile]
  );

  const removeSavedWord = useCallback(
    (id: string) => {
      persistProfile((prev) => ({
        ...prev,
        savedVocabulary: prev.savedVocabulary.filter((w) => w.id !== id),
      }));
    },
    [persistProfile]
  );

  const openTutorWithPrompt = useCallback(
    (prompt: string, context?: string) => {
      if (context !== undefined) {
        setActiveLessonContext(context);
      }
      setTutorPrefill(prompt);
      setTutorOpen(true);
    },
    []
  );

  const clearTutorPrefill = useCallback(() => {
    setTutorPrefill(null);
  }, []);

  const addTutorMessage = useCallback((msg: TutorMessage) => {
    setTutorMessages((prev) => {
      const next = [...prev, msg];
      saveTutorHistory(next);
      return next;
    });
  }, []);

  const clearTutorChat = useCallback(() => {
    clearTutorHistory();
    setTutorMessages([INITIAL_TUTOR_MESSAGE]);
  }, []);

  return (
    <AppContext.Provider
      value={{
        profile,
        isHydrated,
        theme,
        toggleTheme,
        soundEnabled: profile.soundEnabled ?? true,
        toggleSound,
        aiConfigured,
        aiModel,
        staticMode,
        userApiKey,
        savePersonalApiKey,
        clearPersonalApiKey,
        runtimeDemoNotice,
        setRuntimeDemoNotice,
        toast,
        showToast,
        tutorOpen,
        setTutorOpen,
        tutorMessages,
        tutorPrefill,
        clearTutorPrefill,
        activeLessonContext,
        setActiveLessonContext,
        settingsOpen,
        setSettingsOpen,
        completePlacement,
        setManualLevel,
        retakePlacementTest,
        resetAllProgress,
        recordActivity,
        toggleSaveWord,
        isWordSaved,
        toggleMasteredWord,
        removeSavedWord,
        openTutorWithPrompt,
        addTutorMessage,
        clearTutorChat,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used within AppProvider");
  }
  return ctx;
}
