import * as React from "react";

// AC-008, AC-009, AC-010, AC-011, NFR-003: a small state machine for one or
// many independent countdowns. Each countdown decreases toward zero once it
// is running, holds its value while paused, resumes from where it was held,
// and can be reset back to its configured starting duration. Several
// countdowns tracked by one call of this hook each keep their own remaining
// time: pausing, resetting or finishing one never touches another, because
// every tick advances only the countdowns whose status is "running" by the
// real elapsed time since the previous tick (not a fixed step), which keeps
// them accurate even if the interval itself is delayed.

export type CountdownStatus = "ready" | "running" | "paused" | "done";

export interface CountdownTimer {
  id: string;
  label: string;
  /** Configured starting duration, in milliseconds. */
  total: number;
  /** Time left, in milliseconds. */
  remaining: number;
  status: CountdownStatus;
  notify?: boolean;
  /** AC-017: true once this countdown's remaining time has reached zero. */
  completed?: boolean;
  /** AC-022: true once a finished countdown's completion alert has been
   * dismissed or acknowledged; its sound is silenced but it still shows
   * completed. Cleared again once the countdown is reset. */
  acknowledged?: boolean;
}

export interface UseCountdownOptions {
  /** Called once, the tick a running countdown reaches zero. */
  onFinish?: (timer: CountdownTimer) => void;
  /** How often to re-check the running countdowns, in milliseconds. */
  tickMs?: number;
}

export interface UseCountdownResult {
  timers: CountdownTimer[];
  setTimers: React.Dispatch<React.SetStateAction<CountdownTimer[]>>;
  /** AC-008: starts a ready (or finished) countdown running. */
  start: (id: string) => void;
  /** AC-009: pauses a running countdown; its remaining time holds. */
  pause: (id: string) => void;
  /** AC-010: resumes a paused countdown from where it was held. */
  resume: (id: string) => void;
  /** Flips between running and paused, whatever the countdown's state. */
  toggle: (id: string) => void;
  /** AC-011: returns the countdown to its configured duration, stopped. */
  reset: (id: string) => void;
  /** AC-022: dismisses/acknowledges a finished countdown's completion alert,
   * silencing its sound while it remains shown as completed. */
  acknowledge: (id: string) => void;
  add: (timer: CountdownTimer) => void;
  remove: (id: string) => void;
}

export function useCountdown(
  initial: CountdownTimer[],
  options: UseCountdownOptions = {},
): UseCountdownResult {
  const { onFinish, tickMs = 100 } = options;

  const [timers, setTimers] = React.useState<CountdownTimer[]>(initial);

  const onFinishRef = React.useRef(onFinish);
  onFinishRef.current = onFinish;
  const lastTickRef = React.useRef(Date.now());

  React.useEffect(() => {
    const id = setInterval(() => {
      const now = Date.now();
      const elapsed = now - lastTickRef.current;
      lastTickRef.current = now;

      // A functional updater, not a ref captured at the last render:
      // several ticks of this interval can fire before React re-renders
      // (notably under fake timers in tests), and computing from a stale
      // snapshot would silently drop all but the last tick's delta.
      setTimers((prev) => {
        let changed = false;
        const next = prev.map((t) => {
          if (t.status !== "running") return t;
          changed = true;
          const remaining = Math.max(0, t.remaining - elapsed);
          return remaining === 0
            ? { ...t, remaining: 0, status: "done" as const, completed: true }
            : { ...t, remaining };
        });
        return changed ? next : prev;
      });
    }, tickMs);
    return () => clearInterval(id);
  }, [tickMs]);

  // onFinish is reported from a dedicated effect, once a timer's committed
  // status becomes "done", rather than from inside the interval tick above:
  // that keeps the side effect ordered after React has actually applied the
  // state update, regardless of how many ticks batch together first.
  const prevStatusRef = React.useRef<Record<string, CountdownStatus>>({});
  React.useEffect(() => {
    const prev = prevStatusRef.current;
    for (const t of timers) {
      if (t.status === "done" && prev[t.id] !== "done") {
        onFinishRef.current?.(t);
      }
    }
    prevStatusRef.current = Object.fromEntries(timers.map((t) => [t.id, t.status]));
  }, [timers]);

  const setStatus = React.useCallback((id: string, status: CountdownStatus) => {
    setTimers((ts) => ts.map((t) => (t.id === id ? { ...t, status } : t)));
  }, []);

  const start = React.useCallback((id: string) => setStatus(id, "running"), [setStatus]);
  const pause = React.useCallback((id: string) => setStatus(id, "paused"), [setStatus]);
  const resume = React.useCallback((id: string) => setStatus(id, "running"), [setStatus]);

  const toggle = React.useCallback((id: string) => {
    setTimers((ts) =>
      ts.map((t) =>
        t.id === id ? { ...t, status: t.status === "running" ? "paused" : "running" } : t,
      ),
    );
  }, []);

  const reset = React.useCallback((id: string) => {
    setTimers((ts) =>
      ts.map((t) =>
        t.id === id
          ? { ...t, remaining: t.total, status: "ready", completed: false, acknowledged: false }
          : t,
      ),
    );
  }, []);

  // AC-022: dismissing/acknowledging a finished countdown's alert only
  // silences its sound; it does not touch status, remaining or completed,
  // so the countdown keeps showing as completed.
  const acknowledge = React.useCallback((id: string) => {
    setTimers((ts) => ts.map((t) => (t.id === id ? { ...t, acknowledged: true } : t)));
  }, []);

  const add = React.useCallback((timer: CountdownTimer) => {
    setTimers((ts) => [...ts, timer]);
  }, []);

  const remove = React.useCallback((id: string) => {
    setTimers((ts) => ts.filter((t) => t.id !== id));
  }, []);

  return { timers, setTimers, start, pause, resume, toggle, reset, acknowledge, add, remove };
}
