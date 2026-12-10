// AC-034, AC-035, AC-036, NFR-005, NFR-006: the last-used countdown entry
// (label, hours, minutes, seconds) lives only in this browser's own
// storage. Nothing here is ever sent to a server, there is no account and
// no cross-device sync, so a different browser or device never sees it and
// clearing this browser's storage clears it for good. Every entry point
// tolerates a browser (or test environment) with no `localStorage` at all
// by acting as if nothing had ever been saved, rather than throwing.

const STORAGE_KEY = "timer_last_used_settings";

export interface LastUsedSettings {
  label: string;
  h: string;
  m: string;
  s: string;
}

function hasStorage(): boolean {
  return typeof window !== "undefined" && !!window.localStorage;
}

function isLastUsedSettings(value: unknown): value is LastUsedSettings {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.label === "string" &&
    typeof v.h === "string" &&
    typeof v.m === "string" &&
    typeof v.s === "string"
  );
}

/** AC-034: the last-used countdown entry settings saved in this browser, or
 * `null` when nothing has been saved yet, storage cannot be read (AC-035,
 * a different browser or device), or it was cleared (AC-036). */
export function loadLastUsedSettings(): LastUsedSettings | null {
  if (!hasStorage()) return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isLastUsedSettings(parsed) ? parsed : null;
  } catch {
    // Corrupt or unreadable storage: treat it as if nothing were saved yet.
    return null;
  }
}

/** AC-034, NFR-005: stores the last-used countdown entry settings in this
 * browser only. */
export function saveLastUsedSettings(settings: LastUsedSettings): void {
  if (!hasStorage()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Storage unavailable (private mode, quota): the change just won't persist.
  }
}
