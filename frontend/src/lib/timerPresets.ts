// AC-031, AC-033, NFR-005: saved countdown presets live only in this
// browser's own storage. Nothing here is ever sent to a server, and there
// is no account or cross-device sync: clearing site data clears presets.
// Every entry point tolerates a browser (or test environment) with no
// `localStorage` at all (private mode, quota, disabled storage) by acting
// as if there were simply no presets saved, rather than throwing.

const STORAGE_KEY = "timer_presets";

export interface TimerPreset {
  id: string;
  name: string;
  /** Configured duration, in whole seconds. */
  seconds: number;
}

function hasStorage(): boolean {
  return typeof window !== "undefined" && !!window.localStorage;
}

function makeId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `p-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function isTimerPreset(value: unknown): value is TimerPreset {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return typeof v.id === "string" && typeof v.name === "string" && typeof v.seconds === "number";
}

function readAll(): TimerPreset[] {
  if (!hasStorage()) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isTimerPreset);
  } catch {
    // Corrupt or unreadable storage: treat it as if nothing were saved yet.
    return [];
  }
}

function writeAll(presets: TimerPreset[]): void {
  if (!hasStorage()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(presets));
  } catch {
    // Storage unavailable (private mode, quota): the change just won't persist.
  }
}

/** AC-031: the saved presets, most recently saved first. */
export function listPresets(): TimerPreset[] {
  return readAll();
}

/** AC-031: stores a configured duration as a new preset in the browser and
 * returns it, placed first in the list. */
export function savePreset(name: string, seconds: number): TimerPreset {
  const preset: TimerPreset = { id: makeId(), name, seconds };
  writeAll([preset, ...readAll()]);
  return preset;
}

/** AC-033: removes one saved preset from the browser's list, if present. */
export function deletePreset(id: string): void {
  writeAll(readAll().filter((p) => p.id !== id));
}
