const SESSION_PREFIX = "fluentai_session_";

export function makeSessionKey(moduleName: string, level: string): string {
  return `${SESSION_PREFIX}${moduleName}_${level}`;
}

export function loadModuleSession<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function saveModuleSession<T>(key: string, data: T): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(key, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function clearModuleSession(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}
