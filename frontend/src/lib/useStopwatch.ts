import * as React from "react";

// AC-023, AC-024, AC-025, AC-026, NFR-003: a small state machine for the
// stopwatch. It starts at zero, counts upward continuously while running,
// holds its value while paused, resumes from where it was held, and resets
// back to zero and stopped. Like useCountdown, every tick advances the
// elapsed time by the real time since the previous tick (not a fixed step),
// which keeps it accurate independently of countdowns running alongside it.

export interface UseStopwatchResult {
  /** Elapsed time, in milliseconds. */
  ms: number;
  running: boolean;
  /** AC-023: starts a stopped stopwatch counting up from zero. */
  start: () => void;
  /** AC-024: pauses a running stopwatch; its elapsed time holds. */
  pause: () => void;
  /** AC-025: resumes a paused stopwatch from where it was held. */
  resume: () => void;
  /** Flips between running and paused/stopped. */
  toggle: () => void;
  /** AC-026: returns the elapsed time to zero and stops the stopwatch. */
  reset: () => void;
}

export function useStopwatch(initialMs = 0, tickMs = 100): UseStopwatchResult {
  const [state, setState] = React.useState({ ms: initialMs, running: false });

  const lastTickRef = React.useRef(Date.now());

  React.useEffect(() => {
    const id = setInterval(() => {
      const now = Date.now();
      const elapsed = now - lastTickRef.current;
      lastTickRef.current = now;

      // A functional updater, not a ref snapshot: several ticks of this
      // interval can fire before React re-renders (notably under fake
      // timers in tests), and computing from a stale snapshot would
      // silently drop all but the last tick's delta.
      setState((prev) => (prev.running ? { ...prev, ms: prev.ms + elapsed } : prev));
    }, tickMs);
    return () => clearInterval(id);
  }, [tickMs]);

  const start = React.useCallback(() => {
    lastTickRef.current = Date.now();
    setState((prev) => ({ ...prev, running: true }));
  }, []);

  const pause = React.useCallback(() => {
    setState((prev) => ({ ...prev, running: false }));
  }, []);

  const resume = React.useCallback(() => {
    lastTickRef.current = Date.now();
    setState((prev) => ({ ...prev, running: true }));
  }, []);

  const toggle = React.useCallback(() => {
    lastTickRef.current = Date.now();
    setState((prev) => ({ ...prev, running: !prev.running }));
  }, []);

  const reset = React.useCallback(() => {
    lastTickRef.current = Date.now();
    setState({ ms: 0, running: false });
  }, []);

  return { ms: state.ms, running: state.running, start, pause, resume, toggle, reset };
}
