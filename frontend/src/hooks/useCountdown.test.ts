import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useCountdown, type CountdownTimer } from "./useCountdown";

const makeTimer = (overrides: Partial<CountdownTimer> = {}): CountdownTimer => ({
  id: "c1",
  label: "Sencha steep",
  total: 5000,
  remaining: 5000,
  status: "ready",
  ...overrides,
});

describe("useCountdown", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("[AC-008] decreases the remaining time toward zero, once started, once per second", () => {
    const { result } = renderHook(() => useCountdown([makeTimer()]));

    act(() => result.current.start("c1"));
    act(() => vi.advanceTimersByTime(1000));

    expect(result.current.timers[0].status).toBe("running");
    expect(result.current.timers[0].remaining).toBeLessThan(5000);
    expect(Math.round(result.current.timers[0].remaining / 1000)).toBe(4);
  });

  it("[AC-009] holds the remaining time at its current value once paused", () => {
    const { result } = renderHook(() => useCountdown([makeTimer()]));

    act(() => result.current.start("c1"));
    act(() => vi.advanceTimersByTime(2000));
    const heldAt = result.current.timers[0].remaining;

    act(() => result.current.pause("c1"));
    act(() => vi.advanceTimersByTime(3000));

    expect(result.current.timers[0].status).toBe("paused");
    expect(result.current.timers[0].remaining).toBe(heldAt);
  });

  it("[AC-010] continues decreasing from where it was paused, once resumed", () => {
    const { result } = renderHook(() => useCountdown([makeTimer()]));

    act(() => result.current.start("c1"));
    act(() => vi.advanceTimersByTime(2000));
    act(() => result.current.pause("c1"));
    const heldAt = result.current.timers[0].remaining;

    act(() => result.current.resume("c1"));
    act(() => vi.advanceTimersByTime(1000));

    expect(result.current.timers[0].status).toBe("running");
    expect(result.current.timers[0].remaining).toBeLessThan(heldAt);
  });

  it("[AC-011] returns a running countdown to its configured duration and stops it, once reset", () => {
    const { result } = renderHook(() => useCountdown([makeTimer()]));

    act(() => result.current.start("c1"));
    act(() => vi.advanceTimersByTime(2000));

    act(() => result.current.reset("c1"));

    expect(result.current.timers[0].remaining).toBe(5000);
    expect(result.current.timers[0].status).toBe("ready");
  });

  it("[AC-011] returns a paused countdown to its configured duration and stops it, once reset", () => {
    const { result } = renderHook(() => useCountdown([makeTimer()]));

    act(() => result.current.start("c1"));
    act(() => vi.advanceTimersByTime(2000));
    act(() => result.current.pause("c1"));

    act(() => result.current.reset("c1"));

    expect(result.current.timers[0].remaining).toBe(5000);
    expect(result.current.timers[0].status).toBe("ready");
  });

  it("[NFR-003] keeps several running countdowns independent: pausing one does not affect another", () => {
    const { result } = renderHook(() =>
      useCountdown([
        makeTimer({ id: "c1" }),
        makeTimer({ id: "c2", total: 8000, remaining: 8000 }),
      ]),
    );

    act(() => {
      result.current.start("c1");
      result.current.start("c2");
    });
    act(() => vi.advanceTimersByTime(2000));

    act(() => result.current.pause("c1"));
    const c1HeldAt = result.current.timers.find((t) => t.id === "c1")!.remaining;

    act(() => vi.advanceTimersByTime(2000));

    const c1 = result.current.timers.find((t) => t.id === "c1")!;
    const c2 = result.current.timers.find((t) => t.id === "c2")!;
    expect(c1.status).toBe("paused");
    expect(c1.remaining).toBe(c1HeldAt);
    expect(c2.status).toBe("running");
    expect(c2.remaining).toBeLessThan(8000 - 2000);
  });

  it("[AC-012] runs a newly added countdown independently alongside one already running", () => {
    const { result } = renderHook(() => useCountdown([makeTimer({ id: "c1" })]));

    act(() => result.current.start("c1"));
    act(() => vi.advanceTimersByTime(1000));

    act(() => result.current.add(makeTimer({ id: "c2", total: 9000, remaining: 9000 })));
    act(() => result.current.start("c2"));
    act(() => vi.advanceTimersByTime(2000));

    const c1 = result.current.timers.find((t) => t.id === "c1")!;
    const c2 = result.current.timers.find((t) => t.id === "c2")!;
    expect(c1.status).toBe("running");
    expect(c2.status).toBe("running");
    // c1 has been running for 3s total, c2 for 2s: each decreased by its own
    // elapsed running time, not by a shared clock.
    expect(Math.round(c1.remaining / 1000)).toBe(2);
    expect(Math.round(c2.remaining / 1000)).toBe(7);
  });

  it("[AC-013] pausing one of several running countdowns leaves the others running", () => {
    const { result } = renderHook(() =>
      useCountdown([
        makeTimer({ id: "c1" }),
        makeTimer({ id: "c2", total: 8000, remaining: 8000 }),
        makeTimer({ id: "c3", total: 6000, remaining: 6000 }),
      ]),
    );

    act(() => {
      result.current.start("c1");
      result.current.start("c2");
      result.current.start("c3");
    });
    act(() => vi.advanceTimersByTime(1000));

    act(() => result.current.pause("c2"));
    const c2HeldAt = result.current.timers.find((t) => t.id === "c2")!.remaining;

    act(() => vi.advanceTimersByTime(2000));

    const c1 = result.current.timers.find((t) => t.id === "c1")!;
    const c2 = result.current.timers.find((t) => t.id === "c2")!;
    const c3 = result.current.timers.find((t) => t.id === "c3")!;
    expect(c2.status).toBe("paused");
    expect(c2.remaining).toBe(c2HeldAt);
    expect(c1.status).toBe("running");
    expect(c1.remaining).toBeLessThan(5000 - 1000);
    expect(c3.status).toBe("running");
    expect(c3.remaining).toBeLessThan(6000 - 1000);
  });

  it("[AC-013] resetting one of several running countdowns leaves the others running untouched", () => {
    const { result } = renderHook(() =>
      useCountdown([
        makeTimer({ id: "c1" }),
        makeTimer({ id: "c2", total: 8000, remaining: 8000 }),
      ]),
    );

    act(() => {
      result.current.start("c1");
      result.current.start("c2");
    });
    act(() => vi.advanceTimersByTime(2000));
    const c2Before = result.current.timers.find((t) => t.id === "c2")!.remaining;

    act(() => result.current.reset("c1"));

    const c1 = result.current.timers.find((t) => t.id === "c1")!;
    const c2 = result.current.timers.find((t) => t.id === "c2")!;
    expect(c1.status).toBe("ready");
    expect(c1.remaining).toBe(5000);
    expect(c2.status).toBe("running");
    expect(c2.remaining).toBe(c2Before);
  });

  it("[AC-014] removing one countdown leaves the remaining countdowns, and their state, unaffected", () => {
    const { result } = renderHook(() =>
      useCountdown([
        makeTimer({ id: "c1" }),
        makeTimer({ id: "c2", total: 8000, remaining: 8000 }),
      ]),
    );

    act(() => result.current.start("c2"));
    act(() => vi.advanceTimersByTime(2000));
    const c2Before = result.current.timers.find((t) => t.id === "c2")!.remaining;

    act(() => result.current.remove("c1"));

    expect(result.current.timers.find((t) => t.id === "c1")).toBeUndefined();
    const c2 = result.current.timers.find((t) => t.id === "c2")!;
    expect(c2.status).toBe("running");
    expect(c2.remaining).toBe(c2Before);
    expect(result.current.timers).toHaveLength(1);
  });

  it("[AC-008] calls onFinish once a running countdown reaches zero, and marks it done", () => {
    const onFinish = vi.fn();
    const { result } = renderHook(() =>
      useCountdown([makeTimer({ total: 1000, remaining: 1000 })], { onFinish }),
    );

    act(() => result.current.start("c1"));
    act(() => vi.advanceTimersByTime(1200));

    expect(result.current.timers[0].status).toBe("done");
    expect(result.current.timers[0].remaining).toBe(0);
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ id: "c1", status: "done" }));
  });

  it("[AC-017] exposes a completed flag, false while running and true once remaining time reaches zero", () => {
    const { result } = renderHook(() =>
      useCountdown([makeTimer({ total: 1000, remaining: 1000 })]),
    );

    expect(result.current.timers[0].completed).not.toBe(true);

    act(() => result.current.start("c1"));
    act(() => vi.advanceTimersByTime(500));
    expect(result.current.timers[0].completed).not.toBe(true);

    act(() => vi.advanceTimersByTime(700));
    expect(result.current.timers[0].status).toBe("done");
    expect(result.current.timers[0].completed).toBe(true);
  });

  it("[AC-017] clears the completed flag once a finished countdown is reset", () => {
    const { result } = renderHook(() =>
      useCountdown([makeTimer({ total: 1000, remaining: 1000 })]),
    );

    act(() => result.current.start("c1"));
    act(() => vi.advanceTimersByTime(1200));
    expect(result.current.timers[0].completed).toBe(true);

    act(() => result.current.reset("c1"));
    expect(result.current.timers[0].completed).not.toBe(true);
    expect(result.current.timers[0].status).toBe("ready");
  });

  it("[AC-018] identifies the finished countdown, among several running at once, by the timer passed to onFinish", () => {
    const onFinish = vi.fn();
    const { result } = renderHook(() =>
      useCountdown(
        [
          makeTimer({ id: "c1", label: "Espresso shot", total: 1000, remaining: 1000 }),
          makeTimer({ id: "c2", label: "Dough proof", total: 9000, remaining: 9000 }),
        ],
        { onFinish },
      ),
    );

    act(() => {
      result.current.start("c1");
      result.current.start("c2");
    });
    act(() => vi.advanceTimersByTime(1200));

    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith(
      expect.objectContaining({ id: "c1", label: "Espresso shot", status: "done" }),
    );
    const c2 = result.current.timers.find((t) => t.id === "c2")!;
    expect(c2.status).toBe("running");
    expect(c2.completed).not.toBe(true);
  });

  it("[AC-022] marks a finished countdown acknowledged without changing its status, remaining time or completed flag", () => {
    const { result } = renderHook(() =>
      useCountdown([makeTimer({ total: 1000, remaining: 1000 })]),
    );

    act(() => result.current.start("c1"));
    act(() => vi.advanceTimersByTime(1200));
    expect(result.current.timers[0].status).toBe("done");
    expect(result.current.timers[0].completed).toBe(true);
    expect(result.current.timers[0].acknowledged).not.toBe(true);

    act(() => result.current.acknowledge("c1"));

    expect(result.current.timers[0].acknowledged).toBe(true);
    expect(result.current.timers[0].status).toBe("done");
    expect(result.current.timers[0].completed).toBe(true);
    expect(result.current.timers[0].remaining).toBe(0);
  });

  it("[AC-022] clears the acknowledged flag once a finished countdown is reset", () => {
    const { result } = renderHook(() =>
      useCountdown([makeTimer({ total: 1000, remaining: 1000 })]),
    );

    act(() => result.current.start("c1"));
    act(() => vi.advanceTimersByTime(1200));
    act(() => result.current.acknowledge("c1"));
    expect(result.current.timers[0].acknowledged).toBe(true);

    act(() => result.current.reset("c1"));

    expect(result.current.timers[0].acknowledged).not.toBe(true);
    expect(result.current.timers[0].status).toBe("ready");
  });
});
