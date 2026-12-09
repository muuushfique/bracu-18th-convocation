const STORAGE_KEY = "convocation_archive_passcode";

export function getSavedPasscode(): string {
  if (typeof window === "undefined") return "";
  try {
    return (
      localStorage.getItem(STORAGE_KEY) ||
      sessionStorage.getItem("convocation_passcode") ||
      ""
    );
  } catch {
    return "";
  }
}

export function savePasscode(code: string): void {
  if (typeof window === "undefined") return;
  const trimmed = code.trim();
  if (!trimmed) return;
  try {
    localStorage.setItem(STORAGE_KEY, trimmed);
    sessionStorage.setItem("convocation_passcode", trimmed);
  } catch {
    // ignore storage quota errors
  }
}

export function clearSavedPasscode(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem("convocation_passcode");
  } catch {
    // ignore
  }
}
