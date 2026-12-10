import * as React from "react";

// AC-023, AC-024, AC-025, AC-026, NFR-003: a small state machine for the
// stopwatch. It starts at zero, counts upward continuously while running,
// holds its value while paused, resumes from where it was held, and resets
// back to zero and stopped. Like useCountdown, every tick advances the
// elapsed time by the real time since the previous tick (not a fixed step),
// which keeps it accurate independently of countdowns running alongside it.

/** AC-027, AC-028: a single recorded lap. `split` is the time since the
 * previous lap (or since start, for the first lap); `total` is the elapsed
 * time at the moment the lap was recorded. */
export interface StopwatchLap {
  n: number;
  split: number;
  total: number;
}

export interface UseStopwatchResult {
  /** Elapsed time, in milliseconds. */
  ms: number;
  running: boolean;
  /** AC-027, AC-028: laps recorded so far, in the order they were recorded. */
  laps: StopwatchLap[];
  /** AC-023: starts a stopped stopwatch counting up from zero. */
  start: () => void;
  /** AC-024: pauses a running stopwatch; its elapsed time holds. */
  pause: () => void;
  /** AC-025: resumes a paused stopwatch from where it was held. */
  resume: () => void;
  /** Flips between running and paused/stopped. */
  toggle: () => void;
  /** AC-027: while running, captures the current elapsed time as a new lap,
   * appended after the ones already recorded, without affecting the count. */
  lap: () => void;
  /** AC-026, AC-029: returns the elapsed time to zero, stops the stopwatch,
   * and clears any recorded laps. */
  reset: () => void;
}

export function useStopwatch(
  initialMs = 0,
  tickMs = 100,
  initialLaps: StopwatchLap[] = [],
): UseStopwatchResult {
  const [state, setState] = React.useState({ ms: initialMs, running: false });
  const [laps, setLaps] = React.useState<StopwatchLap[]>(initialLaps);

  const lastTickRef = React.useRef(Date.now());
  // Mirrors `state` so `lap` can read the current elapsed time and running
  // flag without depending on them (and so without being recreated every
  // tick).
  const stateRef = React.useRef(state);
  stateRef.current = state;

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

  // AC-027: only captures a lap while the stopwatch is running; the elapsed
  // time keeps counting up uninterrupted.
  const lap = React.useCallback(() => {
    const current = stateRef.current;
    if (!current.running) return;
    setLaps((ls) => {
      const previousTotal = ls.length ? ls[ls.length - 1].total : 0;
      return [...ls, { n: ls.length + 1, split: current.ms - previousTotal, total: current.ms }];
    });
  }, []);

  // AC-029: resetting the stopwatch clears the elapsed time and the
  // recorded laps together.
  const reset = React.useCallback(() => {
    lastTickRef.current = Date.now();
    setState({ ms: 0, running: false });
    setLaps([]);
  }, []);

  return { ms: state.ms, running: state.running, laps, start, pause, resume, toggle, lap, reset };
}
