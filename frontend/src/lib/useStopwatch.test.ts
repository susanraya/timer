import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { vi } from "vitest";

import { useStopwatch } from "./useStopwatch";

describe("useStopwatch laps", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("[AC-027] captures a lap and keeps the stopwatch running", () => {
    const { result } = renderHook(() => useStopwatch());

    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(1000));
    act(() => result.current.lap());

    expect(result.current.laps).toHaveLength(1);
    expect(result.current.running).toBe(true);
    const msAfterLap = result.current.ms;

    act(() => vi.advanceTimersByTime(1000));
    expect(result.current.running).toBe(true);
    expect(result.current.ms).toBeGreaterThan(msAfterLap);
  });

  it("[AC-027] does not record a lap while the stopwatch is not running", () => {
    const { result } = renderHook(() => useStopwatch());

    act(() => result.current.lap());

    expect(result.current.laps).toHaveLength(0);
  });

  it("[AC-028] shows each lap in the order it was recorded", () => {
    const { result } = renderHook(() => useStopwatch());

    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(1000));
    act(() => result.current.lap());
    act(() => vi.advanceTimersByTime(1000));
    act(() => result.current.lap());
    act(() => vi.advanceTimersByTime(1000));
    act(() => result.current.lap());

    expect(result.current.laps.map((l) => l.n)).toEqual([1, 2, 3]);
    // Each lap's total keeps increasing, matching the order recorded.
    expect(result.current.laps[0].total).toBeLessThan(result.current.laps[1].total);
    expect(result.current.laps[1].total).toBeLessThan(result.current.laps[2].total);
  });

  it("[AC-029] clears the elapsed time and the recorded laps once reset", () => {
    const { result } = renderHook(() => useStopwatch());

    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(1000));
    act(() => result.current.lap());
    act(() => vi.advanceTimersByTime(1000));
    act(() => result.current.lap());

    expect(result.current.laps.length).toBeGreaterThan(0);

    act(() => result.current.reset());

    expect(result.current.ms).toBe(0);
    expect(result.current.running).toBe(false);
    expect(result.current.laps).toHaveLength(0);
  });
});
