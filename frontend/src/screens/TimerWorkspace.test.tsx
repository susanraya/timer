import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Screen from "./TimerWorkspace";
import { listPresets, savePreset } from "@/lib/timerPresets";
import { loadLastUsedSettings } from "@/lib/localSettings";

// jsdom does not run a real layout/paint engine, so these tests check the
// responsive contract the markup makes: the Tailwind breakpoint classes that
// decide how the workspace reflows, and that every control is sized and
// wired so it can be driven by tap, regardless of viewport.

describe("TimerWorkspace responsive layout", () => {
  it("[AC-003] stacks to a single, full-width column with no fixed-width breakout at mobile widths", () => {
    const { container } = render(<Screen />);

    // The page shell never opts into a wide fixed width before `sm`, so a
    // narrow window has nothing to scroll sideways for.
    const shell = container.querySelector(".mx-auto.w-full.max-w-\\[1200px\\]");
    expect(shell).toBeInTheDocument();

    // The notification control takes the full row on mobile and only
    // shrinks to its content once there is room for it (`sm:w-auto`).
    const notifRow = container.querySelector(".w-full.sm\\:w-auto");
    expect(notifRow).toBeInTheDocument();

    // The two-column workspace body only appears from `md` up; below that it
    // is a single stacked column, which is what keeps mobile legible.
    const body = container.querySelector(".grid.gap-\\[24px\\].md\\:grid-cols-2.lg\\:grid-cols-3");
    expect(body).toBeInTheDocument();
  });

  it("[AC-003] every primary action is sized and labelled so it can be triggered by tap", () => {
    render(<Screen />);

    const addButton = screen.getByRole("button", { name: /add countdown/i });
    expect(addButton).toBeEnabled();
    expect(addButton.className).toMatch(/min-h-\[44px\]/);

    const presetButton = screen.getByRole("button", { name: /save as preset/i });
    expect(presetButton.className).toMatch(/min-h-\[44px\]/);

    // The browser-notifications switch sits inside a dedicated tap zone of
    // at least 44x44, even though the visual switch itself is smaller.
    const tapZone = document.querySelector(".min-h-\\[44px\\].min-w-\\[44px\\]");
    expect(tapZone).toBeInTheDocument();
    expect(tapZone?.querySelector('input[type="checkbox"]')).toBeInTheDocument();
  });

  it("[AC-003] the countdown time inputs are full width and stacked until a breakpoint gives them room", () => {
    const { container } = render(<Screen />);

    const grid = container.querySelector(
      ".grid.gap-\\[12px\\].sm\\:grid-cols-\\[1\\.6fr_repeat\\(3\\,80px\\)\\]",
    );
    expect(grid).toBeInTheDocument();

    expect(screen.getByLabelText("Hours")).toBeInTheDocument();
    expect(screen.getByLabelText("Minutes")).toBeInTheDocument();
    expect(screen.getByLabelText("Seconds")).toBeInTheDocument();
  });

  it("[AC-004] the workspace body widens into its multi-column layout for desktop widths", () => {
    const { container } = render(<Screen />);

    // From `lg` the countdown list takes two of three columns, and the
    // stopwatch/presets column fills the third -- no leftover empty space.
    const countdownColumn = container.querySelector(".md\\:col-span-2.lg\\:col-span-2");
    expect(countdownColumn).toBeInTheDocument();
    expect(countdownColumn?.textContent).toContain("New countdown");

    // The outer shell widens again past `xl` instead of staying capped at a
    // width chosen for smaller desktops.
    const wideShell = container.querySelector(".xl\\:max-w-\\[1440px\\]");
    expect(wideShell).toBeInTheDocument();
  });

  it("[AC-004] the stopwatch and every countdown control stay reachable", () => {
    render(<Screen />);

    const stopwatchHeading = screen.getByRole("heading", { name: "Stopwatch" });
    expect(stopwatchHeading).toBeInTheDocument();
    const stopwatchCard = stopwatchHeading.closest(
      ".rounded-\\[var\\(--brand-radius\\)\\]",
    ) as HTMLElement;
    expect(stopwatchCard).toBeTruthy();
    expect(screen.getByRole("button", { name: "Lap" })).toBeDisabled();
    expect(within(stopwatchCard).getByRole("button", { name: "Reset" })).toBeInTheDocument();

    // Every seeded countdown still exposes its controls once the layout
    // spreads across columns on a wide window.
    expect(
      screen.getAllByRole("button", { name: /^(start|pause|resume)$/i }).length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: /^reset$/i }).length).toBeGreaterThan(1);
  });
});

describe("TimerWorkspace duration input", () => {
  it("[AC-005] shows the total configured duration as hours, minutes and seconds are entered", () => {
    render(<Screen />);

    fireEvent.change(screen.getByLabelText("Hours"), { target: { value: "1" } });
    fireEvent.change(screen.getByLabelText("Minutes"), { target: { value: "2" } });
    fireEvent.change(screen.getByLabelText("Seconds"), { target: { value: "3" } });

    const preview = screen.getByTestId("duration-preview");
    expect(preview.textContent).toBe("Total duration 01:02:03 is ready to start.");

    const addButton = screen.getByRole("button", { name: /add countdown/i });
    expect(addButton).toBeEnabled();
  });

  it("[AC-006] normalises a seconds value of 60 or more into the rolled-up total", () => {
    render(<Screen />);

    fireEvent.change(screen.getByLabelText("Hours"), { target: { value: "0" } });
    fireEvent.change(screen.getByLabelText("Minutes"), { target: { value: "0" } });
    fireEvent.change(screen.getByLabelText("Seconds"), { target: { value: "90" } });

    expect(screen.getByTestId("duration-preview").textContent).toBe(
      "Total duration 00:01:30 is ready to start.",
    );
  });

  it("[AC-006] normalises a minutes value of 60 or more into the rolled-up total", () => {
    render(<Screen />);

    fireEvent.change(screen.getByLabelText("Hours"), { target: { value: "0" } });
    fireEvent.change(screen.getByLabelText("Minutes"), { target: { value: "75" } });
    fireEvent.change(screen.getByLabelText("Seconds"), { target: { value: "0" } });

    expect(screen.getByTestId("duration-preview").textContent).toBe(
      "Total duration 01:15:00 is ready to start.",
    );
  });

  it("[AC-006] treats a negative entry as zero so the configured duration stays non-negative", () => {
    render(<Screen />);

    fireEvent.change(screen.getByLabelText("Hours"), { target: { value: "0" } });
    fireEvent.change(screen.getByLabelText("Minutes"), { target: { value: "-5" } });
    fireEvent.change(screen.getByLabelText("Seconds"), { target: { value: "0" } });

    expect(screen.getByTestId("duration-preview").textContent).toBe(
      "Set hours, minutes or seconds above zero to start a countdown.",
    );
  });

  it("[AC-006] treats a negative minutes entry as zero rather than subtracting from the total", () => {
    render(<Screen />);

    fireEvent.change(screen.getByLabelText("Hours"), { target: { value: "1" } });
    fireEvent.change(screen.getByLabelText("Minutes"), { target: { value: "-30" } });
    fireEvent.change(screen.getByLabelText("Seconds"), { target: { value: "0" } });

    // A negative minutes value must not reduce the hour below its own value:
    // it is normalised to zero minutes, not -30 minutes.
    expect(screen.getByTestId("duration-preview").textContent).toBe(
      "Total duration 01:00:00 is ready to start.",
    );
  });

  it("[AC-007] blocks starting the timer when hours, minutes and seconds are all zero", () => {
    render(<Screen />);

    fireEvent.change(screen.getByLabelText("Hours"), { target: { value: "0" } });
    fireEvent.change(screen.getByLabelText("Minutes"), { target: { value: "0" } });
    fireEvent.change(screen.getByLabelText("Seconds"), { target: { value: "0" } });

    const addButton = screen.getByRole("button", { name: /add countdown/i });
    expect(addButton).toBeDisabled();
    expect(screen.getByTestId("duration-preview").textContent).toBe(
      "Set hours, minutes or seconds above zero to start a countdown.",
    );

    const countBefore = screen.getByText(/your countdowns/i).textContent;
    fireEvent.click(addButton);
    expect(screen.getByText(/your countdowns/i).textContent).toBe(countBefore);
  });
});

describe("TimerWorkspace countdown controls", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const readyCard = () => screen.getByText("Countdown 4").closest("li") as HTMLElement;

  const countdownCard = (container: HTMLElement, label: string) => {
    const list = container.querySelector(
      "ul.mt-\\[12px\\].grid.gap-\\[12px\\].sm\\:grid-cols-2",
    ) as HTMLElement;
    return within(list).getByText(label).closest("li") as HTMLElement;
  };

  it("[AC-008] decreases the remaining time once per second once a ready countdown is started", () => {
    render(<Screen />);
    const card = readyCard();
    const startBtn = within(card).getByRole("button", { name: "Start" });

    fireEvent.click(startBtn);
    expect(within(card).getByRole("button", { name: "Pause" })).toBeInTheDocument();

    const before = within(card).getByText(/^\d\d:\d\d:\d\d$/).textContent;
    act(() => vi.advanceTimersByTime(1000));
    const after = within(card).getByText(/^\d\d:\d\d:\d\d$/).textContent;
    expect(after).not.toBe(before);
  });

  it("[AC-009] holds the remaining time once a running countdown is paused", () => {
    render(<Screen />);
    const card = readyCard();

    fireEvent.click(within(card).getByRole("button", { name: "Start" }));
    act(() => vi.advanceTimersByTime(2000));
    fireEvent.click(within(card).getByRole("button", { name: "Pause" }));

    const held = within(card).getByText(/^\d\d:\d\d:\d\d$/).textContent;
    act(() => vi.advanceTimersByTime(3000));
    expect(within(card).getByText(/^\d\d:\d\d:\d\d$/).textContent).toBe(held);
    expect(within(card).getByRole("button", { name: "Resume" })).toBeInTheDocument();
  });

  it("[AC-010] continues decreasing from where it was paused once resumed", () => {
    render(<Screen />);
    const card = readyCard();

    fireEvent.click(within(card).getByRole("button", { name: "Start" }));
    act(() => vi.advanceTimersByTime(2000));
    fireEvent.click(within(card).getByRole("button", { name: "Pause" }));
    const held = within(card).getByText(/^\d\d:\d\d:\d\d$/).textContent;

    fireEvent.click(within(card).getByRole("button", { name: "Resume" }));
    act(() => vi.advanceTimersByTime(1000));

    expect(within(card).getByRole("button", { name: "Pause" })).toBeInTheDocument();
    expect(within(card).getByText(/^\d\d:\d\d:\d\d$/).textContent).not.toBe(held);
  });

  it("[AC-011] returns a running countdown to its configured duration and stops it once reset", () => {
    render(<Screen />);
    const card = readyCard();
    const configured = within(card).getByText(/^\d\d:\d\d:\d\d$/).textContent;

    fireEvent.click(within(card).getByRole("button", { name: "Start" }));
    act(() => vi.advanceTimersByTime(2000));
    fireEvent.click(within(card).getByRole("button", { name: "Reset" }));

    expect(within(card).getByText(/^\d\d:\d\d:\d\d$/).textContent).toBe(configured);
    expect(within(card).getByRole("button", { name: "Start" })).toBeInTheDocument();
  });

  it("[AC-011] returns a paused countdown to its configured duration and stops it once reset", () => {
    render(<Screen />);
    const card = readyCard();
    const configured = within(card).getByText(/^\d\d:\d\d:\d\d$/).textContent;

    fireEvent.click(within(card).getByRole("button", { name: "Start" }));
    act(() => vi.advanceTimersByTime(2000));
    fireEvent.click(within(card).getByRole("button", { name: "Pause" }));
    fireEvent.click(within(card).getByRole("button", { name: "Reset" }));

    expect(within(card).getByText(/^\d\d:\d\d:\d\d$/).textContent).toBe(configured);
    expect(within(card).getByRole("button", { name: "Start" })).toBeInTheDocument();
  });

  it("[AC-012] both a newly added countdown and one already running count down independently at the same time", () => {
    const { container } = render(<Screen />);
    const already = countdownCard(container, "Dough proof");

    fireEvent.change(screen.getByLabelText("Hours"), { target: { value: "0" } });
    fireEvent.change(screen.getByLabelText("Minutes"), { target: { value: "5" } });
    fireEvent.change(screen.getByLabelText("Seconds"), { target: { value: "0" } });
    fireEvent.click(screen.getByRole("button", { name: /add countdown/i }));

    const newCard = screen.getByText("Countdown 5").closest("li") as HTMLElement;
    fireEvent.click(within(newCard).getByRole("button", { name: "Start" }));

    const alreadyBefore = within(already).getByText(/^\d\d:\d\d:\d\d$/).textContent;
    const newBefore = within(newCard).getByText(/^\d\d:\d\d:\d\d$/).textContent;

    act(() => vi.advanceTimersByTime(1000));

    expect(within(already).getByText(/^\d\d:\d\d:\d\d$/).textContent).not.toBe(alreadyBefore);
    expect(within(newCard).getByText(/^\d\d:\d\d:\d\d$/).textContent).not.toBe(newBefore);
    expect(within(already).getByRole("button", { name: "Pause" })).toBeInTheDocument();
    expect(within(newCard).getByRole("button", { name: "Pause" })).toBeInTheDocument();
  });

  it("[AC-013] pausing one of several running countdowns only affects that one; the others keep running", () => {
    const { container } = render(<Screen />);
    const running1 = countdownCard(container, "Dough proof");
    const running2 = countdownCard(container, "Pomodoro focus");
    fireEvent.click(within(running2).getByRole("button", { name: "Resume" }));

    const before2 = within(running2).getByText(/^\d\d:\d\d:\d\d$/).textContent;
    fireEvent.click(within(running1).getByRole("button", { name: "Pause" }));
    const held1 = within(running1).getByText(/^\d\d:\d\d:\d\d$/).textContent;

    act(() => vi.advanceTimersByTime(2000));

    expect(within(running1).getByText(/^\d\d:\d\d:\d\d$/).textContent).toBe(held1);
    expect(within(running1).getByRole("button", { name: "Resume" })).toBeInTheDocument();
    expect(within(running2).getByText(/^\d\d:\d\d:\d\d$/).textContent).not.toBe(before2);
    expect(within(running2).getByRole("button", { name: "Pause" })).toBeInTheDocument();
  });

  it("[AC-013] resetting one of several running countdowns only affects that one; the others keep running", () => {
    const { container } = render(<Screen />);
    const running1 = countdownCard(container, "Dough proof");
    const running2 = countdownCard(container, "Pomodoro focus");
    fireEvent.click(within(running2).getByRole("button", { name: "Resume" }));

    const setFor1 = within(running1).getByText(/^set for/).textContent;
    act(() => vi.advanceTimersByTime(1000));

    fireEvent.click(within(running1).getByRole("button", { name: "Reset" }));
    const before2 = within(running2).getByText(/^\d\d:\d\d:\d\d$/).textContent;

    act(() => vi.advanceTimersByTime(2000));

    expect(within(running1).getByRole("button", { name: "Start" })).toBeInTheDocument();
    expect(within(running1).getByText(/^set for/).textContent).toBe(setFor1);
    expect(within(running2).getByText(/^\d\d:\d\d:\d\d$/).textContent).not.toBe(before2);
    expect(within(running2).getByRole("button", { name: "Pause" })).toBeInTheDocument();
  });

  it("[AC-014] removing a countdown takes it out of the workspace and leaves the remaining countdowns unaffected", () => {
    const { container } = render(<Screen />);
    const toRemove = countdownCard(container, "Pomodoro focus");
    const toKeep = countdownCard(container, "Dough proof");
    const keepBefore = within(toKeep).getByText(/^\d\d:\d\d:\d\d$/).textContent;

    fireEvent.click(within(toRemove).getByRole("button", { name: /remove pomodoro focus/i }));
    fireEvent.click(screen.getByRole("button", { name: "Yes, remove" }));

    const list = container.querySelector(
      "ul.mt-\\[12px\\].grid.gap-\\[12px\\].sm\\:grid-cols-2",
    ) as HTMLElement;
    expect(within(list).queryByText("Pomodoro focus")).not.toBeInTheDocument();
    expect(within(list).getByText("Dough proof")).toBeInTheDocument();
    expect(within(toKeep).getByText(/^\d\d:\d\d:\d\d$/).textContent).toBe(keepBefore);
    expect(within(toKeep).getByRole("button", { name: "Pause" })).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(1000));
    expect(within(toKeep).getByText(/^\d\d:\d\d:\d\d$/).textContent).not.toBe(keepBefore);
  });

  it("[NFR-003] keeps two running countdowns independent: pausing one leaves the other decreasing", () => {
    const { container } = render(<Screen />);
    const paused = countdownCard(container, "Pomodoro focus");
    const running = countdownCard(container, "Dough proof");

    const runningBefore = within(running).getByText(/^\d\d:\d\d:\d\d$/).textContent;
    fireEvent.click(within(paused).getByRole("button", { name: "Resume" }));
    act(() => vi.advanceTimersByTime(2000));
    fireEvent.click(within(paused).getByRole("button", { name: "Pause" }));
    const pausedHeld = within(paused).getByText(/^\d\d:\d\d:\d\d$/).textContent;

    act(() => vi.advanceTimersByTime(2000));

    expect(within(paused).getByText(/^\d\d:\d\d:\d\d$/).textContent).toBe(pausedHeld);
    expect(within(running).getByText(/^\d\d:\d\d:\d\d$/).textContent).not.toBe(runningBefore);
  });
});

describe("TimerWorkspace countdown labels", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("[AC-015] shows the label entered for a countdown alongside that countdown", () => {
    const { container } = render(<Screen />);

    fireEvent.change(screen.getByLabelText("Label (optional)"), {
      target: { value: "Yoga break" },
    });
    fireEvent.change(screen.getByLabelText("Hours"), { target: { value: "0" } });
    fireEvent.change(screen.getByLabelText("Minutes"), { target: { value: "5" } });
    fireEvent.change(screen.getByLabelText("Seconds"), { target: { value: "0" } });
    fireEvent.click(screen.getByRole("button", { name: /add countdown/i }));

    const list = container.querySelector(
      "ul.mt-\\[12px\\].grid.gap-\\[12px\\].sm\\:grid-cols-2",
    ) as HTMLElement;
    const card = within(list).getByText("Yoga break").closest("li") as HTMLElement;
    expect(card).toBeInTheDocument();
    expect(within(card).getByText(/^set for/).textContent).toBe("set for 00:05:00");
  });

  it("[AC-016] gives an unlabelled countdown a distinct, non-empty name so it is told apart from the others", () => {
    const { container } = render(<Screen />);

    const list = container.querySelector(
      "ul.mt-\\[12px\\].grid.gap-\\[12px\\].sm\\:grid-cols-2",
    ) as HTMLElement;
    const unlabeled = within(list).getByText("Countdown 4").closest("li") as HTMLElement;
    expect(unlabeled).toBeInTheDocument();

    // It must be a different name from any labelled countdown already shown.
    expect(within(list).queryAllByText("Dough proof").length).toBeGreaterThan(0);
    expect(within(unlabeled).queryByText("Dough proof")).not.toBeInTheDocument();
  });

  it("[AC-016] still lets an unlabelled countdown be started, paused and reset like any other", () => {
    const { container } = render(<Screen />);

    const list = container.querySelector(
      "ul.mt-\\[12px\\].grid.gap-\\[12px\\].sm\\:grid-cols-2",
    ) as HTMLElement;
    const card = within(list).getByText("Countdown 4").closest("li") as HTMLElement;

    fireEvent.click(within(card).getByRole("button", { name: "Start" }));
    expect(within(card).getByRole("button", { name: "Pause" })).toBeInTheDocument();

    const before = within(card).getByText(/^\d\d:\d\d:\d\d$/).textContent;
    act(() => vi.advanceTimersByTime(1000));
    expect(within(card).getByText(/^\d\d:\d\d:\d\d$/).textContent).not.toBe(before);

    fireEvent.click(within(card).getByRole("button", { name: "Pause" }));
    fireEvent.click(within(card).getByRole("button", { name: "Reset" }));
    expect(within(card).getByRole("button", { name: "Start" })).toBeInTheDocument();
  });
});

describe("TimerWorkspace completion alerts", () => {
  let oscillators: { start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> }[];

  beforeEach(() => {
    vi.useFakeTimers();
    oscillators = [];
    class FakeAudioContext {
      currentTime = 0;
      destination = {};
      createGain() {
        return {
          gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
          connect: vi.fn(),
        };
      }
      createOscillator() {
        const osc = { frequency: { value: 0 }, connect: vi.fn(), start: vi.fn(), stop: vi.fn() };
        oscillators.push(osc);
        return osc;
      }
    }
    vi.stubGlobal("AudioContext", FakeAudioContext);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const addCountdown = (seconds: number, label = "") => {
    fireEvent.change(screen.getByLabelText("Label (optional)"), { target: { value: label } });
    fireEvent.change(screen.getByLabelText("Hours"), { target: { value: "0" } });
    fireEvent.change(screen.getByLabelText("Minutes"), { target: { value: "0" } });
    fireEvent.change(screen.getByLabelText("Seconds"), { target: { value: String(seconds) } });
    fireEvent.click(screen.getByRole("button", { name: /add countdown/i }));
  };

  it("[AC-017] plays an in-page sound and shows the countdown as completed once its remaining time reaches zero", () => {
    const { container } = render(<Screen />);
    addCountdown(1, "Egg timer");

    const list = container.querySelector(
      "ul.mt-\\[12px\\].grid.gap-\\[12px\\].sm\\:grid-cols-2",
    ) as HTMLElement;
    const card = within(list).getByText("Egg timer").closest("li") as HTMLElement;

    fireEvent.click(within(card).getByRole("button", { name: "Start" }));
    act(() => vi.advanceTimersByTime(1200));

    expect(within(card).getByText("Finished")).toBeInTheDocument();
    expect(oscillators.length).toBeGreaterThan(0);
    expect(oscillators[0].start).toHaveBeenCalled();
  });

  it("[AC-018] identifies which countdown finished, by label, when several are running", () => {
    const { container } = render(<Screen />);
    addCountdown(1, "Espresso shot");
    addCountdown(9, "Pour-over bloom");

    const list = container.querySelector(
      "ul.mt-\\[12px\\].grid.gap-\\[12px\\].sm\\:grid-cols-2",
    ) as HTMLElement;
    const short = within(list).getByText("Espresso shot").closest("li") as HTMLElement;
    const long = within(list).getByText("Pour-over bloom").closest("li") as HTMLElement;

    fireEvent.click(within(short).getByRole("button", { name: "Start" }));
    fireEvent.click(within(long).getByRole("button", { name: "Start" }));
    act(() => vi.advanceTimersByTime(1200));

    const alert = screen.getByRole("alert");
    expect(
      within(alert).getByText(/Espresso shot reached 00:00:00\. Sound is playing\./),
    ).toBeInTheDocument();
    expect(within(long).getByRole("button", { name: "Pause" })).toBeInTheDocument();
  });

  it("[AC-018] identifies an unlabelled countdown that finished by its position, when several are running", () => {
    const { container } = render(<Screen />);
    addCountdown(1, "");
    addCountdown(9, "Pour-over bloom");

    const list = container.querySelector(
      "ul.mt-\\[12px\\].grid.gap-\\[12px\\].sm\\:grid-cols-2",
    ) as HTMLElement;
    const unlabeled = within(list).getByText("Countdown 5").closest("li") as HTMLElement;
    const long = within(list).getByText("Pour-over bloom").closest("li") as HTMLElement;

    fireEvent.click(within(unlabeled).getByRole("button", { name: "Start" }));
    fireEvent.click(within(long).getByRole("button", { name: "Start" }));
    act(() => vi.advanceTimersByTime(1200));

    const alert = screen.getByRole("alert");
    expect(
      within(alert).getByText(/Countdown 5 reached 00:00:00\. Sound is playing\./),
    ).toBeInTheDocument();
  });
});

describe("TimerWorkspace browser notifications", () => {
  let oscillators: { start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> }[];
  let notifications: { title: string; options?: NotificationOptions }[];

  class FakeNotification {
    static permission: NotificationPermission;
    static requestPermission: () => Promise<NotificationPermission>;
    constructor(title: string, options?: NotificationOptions) {
      notifications.push({ title, options });
    }
  }

  beforeEach(() => {
    vi.useFakeTimers();
    oscillators = [];
    notifications = [];
    class FakeAudioContext {
      currentTime = 0;
      destination = {};
      createGain() {
        return {
          gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
          connect: vi.fn(),
        };
      }
      createOscillator() {
        const osc = { frequency: { value: 0 }, connect: vi.fn(), start: vi.fn(), stop: vi.fn() };
        oscillators.push(osc);
        return osc;
      }
    }
    vi.stubGlobal("AudioContext", FakeAudioContext);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const addCountdown = (seconds: number, label = "") => {
    fireEvent.change(screen.getByLabelText("Label (optional)"), { target: { value: label } });
    fireEvent.change(screen.getByLabelText("Hours"), { target: { value: "0" } });
    fireEvent.change(screen.getByLabelText("Minutes"), { target: { value: "0" } });
    fireEvent.change(screen.getByLabelText("Seconds"), { target: { value: String(seconds) } });
    fireEvent.click(screen.getByRole("button", { name: /add countdown/i }));
  };

  const notifSwitch = () => document.querySelector('input[type="checkbox"]') as HTMLInputElement;

  it("[AC-021] requests browser notification permission once notifications are enabled, while it has not yet been decided", async () => {
    FakeNotification.permission = "default";
    const requestPermission = vi.fn().mockResolvedValue("granted");
    FakeNotification.requestPermission = requestPermission;
    vi.stubGlobal("Notification", FakeNotification);

    render(<Screen />);

    await act(async () => {
      fireEvent.click(notifSwitch());
    });

    expect(requestPermission).toHaveBeenCalledTimes(1);
  });

  it("[AC-019] shows a browser notification naming the countdown once it reaches zero, with permission already granted", async () => {
    FakeNotification.permission = "granted";
    FakeNotification.requestPermission = vi.fn().mockResolvedValue("granted");
    vi.stubGlobal("Notification", FakeNotification);

    render(<Screen />);
    await act(async () => {
      fireEvent.click(notifSwitch());
    });
    addCountdown(1, "Egg timer");

    const card = screen.getByText("Egg timer").closest("li") as HTMLElement;
    fireEvent.click(within(card).getByRole("button", { name: "Start" }));
    act(() => vi.advanceTimersByTime(1200));

    expect(notifications.some((n) => n.title.includes("Egg timer"))).toBe(true);
  });

  it("[AC-020] still plays the in-page sound and shows the visual alert, without failing, when permission has been denied", () => {
    FakeNotification.permission = "denied";
    FakeNotification.requestPermission = vi.fn().mockResolvedValue("denied");
    vi.stubGlobal("Notification", FakeNotification);

    render(<Screen />);
    addCountdown(1, "Egg timer");

    const card = screen.getByText("Egg timer").closest("li") as HTMLElement;
    expect(() => {
      fireEvent.click(within(card).getByRole("button", { name: "Start" }));
      act(() => vi.advanceTimersByTime(1200));
    }).not.toThrow();

    expect(within(card).getByText("Finished")).toBeInTheDocument();
    expect(oscillators.length).toBeGreaterThan(0);
    expect(notifications).toHaveLength(0);
  });

  it("[AC-020] still plays the in-page sound and shows the visual alert, without failing, when there is no Notification API at all", () => {
    vi.stubGlobal("Notification", undefined);

    render(<Screen />);
    addCountdown(1, "Egg timer");

    const card = screen.getByText("Egg timer").closest("li") as HTMLElement;
    expect(() => {
      fireEvent.click(within(card).getByRole("button", { name: "Start" }));
      act(() => vi.advanceTimersByTime(1200));
    }).not.toThrow();

    expect(within(card).getByText("Finished")).toBeInTheDocument();
    expect(oscillators.length).toBeGreaterThan(0);
  });
});

describe("TimerWorkspace stopwatch controls", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const stopwatchCard = () =>
    screen.getByRole("heading", { name: "Stopwatch" }).closest("div")!.parentElement as HTMLElement;

  const stopwatchValue = (card: HTMLElement) =>
    within(card).getByText(/^\d\d:\d\d\.\d\d$/).textContent;

  it("[AC-023] increases the elapsed time continuously once a stopped stopwatch at zero is started", () => {
    render(<Screen />);
    const card = stopwatchCard();
    fireEvent.click(within(card).getByRole("button", { name: "Reset" }));

    expect(stopwatchValue(card)).toBe("00:00.00");
    fireEvent.click(within(card).getByRole("button", { name: "Start" }));

    act(() => vi.advanceTimersByTime(1000));
    const after = stopwatchValue(card);
    expect(after).not.toBe("00:00.00");
  });

  it("[AC-024] stops the elapsed time increasing and holds its value once a running stopwatch is paused", () => {
    render(<Screen />);
    const card = stopwatchCard();
    fireEvent.click(within(card).getByRole("button", { name: "Reset" }));
    fireEvent.click(within(card).getByRole("button", { name: "Start" }));

    act(() => vi.advanceTimersByTime(2000));
    fireEvent.click(within(card).getByRole("button", { name: "Pause" }));
    const held = stopwatchValue(card);

    act(() => vi.advanceTimersByTime(3000));
    expect(stopwatchValue(card)).toBe(held);
    expect(within(card).getByRole("button", { name: "Resume" })).toBeInTheDocument();
  });

  it("[AC-025] continues increasing from where it was paused once a paused stopwatch is resumed", () => {
    render(<Screen />);
    const card = stopwatchCard();
    fireEvent.click(within(card).getByRole("button", { name: "Reset" }));
    fireEvent.click(within(card).getByRole("button", { name: "Start" }));

    act(() => vi.advanceTimersByTime(2000));
    fireEvent.click(within(card).getByRole("button", { name: "Pause" }));
    const held = stopwatchValue(card);

    fireEvent.click(within(card).getByRole("button", { name: "Resume" }));
    act(() => vi.advanceTimersByTime(1000));

    expect(within(card).getByRole("button", { name: "Pause" })).toBeInTheDocument();
    expect(stopwatchValue(card)).not.toBe(held);
  });

  it("[AC-026] returns the elapsed time to zero and stops the stopwatch once a running stopwatch is reset", () => {
    render(<Screen />);
    const card = stopwatchCard();
    fireEvent.click(within(card).getByRole("button", { name: "Resume" }));
    act(() => vi.advanceTimersByTime(2000));

    fireEvent.click(within(card).getByRole("button", { name: "Reset" }));

    expect(stopwatchValue(card)).toBe("00:00.00");
    expect(within(card).getByRole("button", { name: "Start" })).toBeInTheDocument();
  });

  it("[AC-026] returns the elapsed time to zero and stops the stopwatch once a paused stopwatch is reset", () => {
    render(<Screen />);
    const card = stopwatchCard();
    fireEvent.click(within(card).getByRole("button", { name: "Resume" }));
    act(() => vi.advanceTimersByTime(2000));
    fireEvent.click(within(card).getByRole("button", { name: "Pause" }));

    fireEvent.click(within(card).getByRole("button", { name: "Reset" }));

    expect(stopwatchValue(card)).toBe("00:00.00");
    expect(within(card).getByRole("button", { name: "Start" })).toBeInTheDocument();
  });

  it("[NFR-003] keeps the stopwatch independent from a running countdown: pausing the stopwatch leaves the countdown decreasing", () => {
    const { container } = render(<Screen />);
    const card = stopwatchCard();
    const list = container.querySelector(
      "ul.mt-\\[12px\\].grid.gap-\\[12px\\].sm\\:grid-cols-2",
    ) as HTMLElement;
    const countdown = within(list).getByText("Dough proof").closest("li") as HTMLElement;

    fireEvent.click(within(card).getByRole("button", { name: "Reset" }));
    fireEvent.click(within(card).getByRole("button", { name: "Start" }));
    const countdownBefore = within(countdown).getByText(/^\d\d:\d\d:\d\d$/).textContent;

    act(() => vi.advanceTimersByTime(2000));
    fireEvent.click(within(card).getByRole("button", { name: "Pause" }));
    const stopwatchHeld = stopwatchValue(card);

    act(() => vi.advanceTimersByTime(2000));

    expect(stopwatchValue(card)).toBe(stopwatchHeld);
    expect(within(countdown).getByText(/^\d\d:\d\d:\d\d$/).textContent).not.toBe(countdownBefore);
  });
});

describe("TimerWorkspace concurrent stopwatch and countdowns", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const stopwatchCard = () =>
    screen.getByRole("heading", { name: "Stopwatch" }).closest("div")!.parentElement as HTMLElement;

  const stopwatchValue = (card: HTMLElement) =>
    within(card).getByText(/^\d\d:\d\d\.\d\d$/).textContent;

  it("[AC-030] runs the stopwatch and running countdowns independently once the stopwatch is started", () => {
    const { container } = render(<Screen />);
    const card = stopwatchCard();
    const list = container.querySelector(
      "ul.mt-\\[12px\\].grid.gap-\\[12px\\].sm\\:grid-cols-2",
    ) as HTMLElement;
    const running1 = within(list).getByText("Dough proof").closest("li") as HTMLElement;
    const running2 = within(list).getByText("Pomodoro focus").closest("li") as HTMLElement;
    fireEvent.click(within(running2).getByRole("button", { name: "Resume" }));

    // Stopwatch starts from zero and stopped; starting it must not disturb
    // either already-running countdown.
    fireEvent.click(within(card).getByRole("button", { name: "Reset" }));
    const countdown1Before = within(running1).getByText(/^\d\d:\d\d:\d\d$/).textContent;
    const countdown2Before = within(running2).getByText(/^\d\d:\d\d:\d\d$/).textContent;

    fireEvent.click(within(card).getByRole("button", { name: "Start" }));
    act(() => vi.advanceTimersByTime(2000));

    expect(stopwatchValue(card)).not.toBe("00:00.00");
    expect(within(running1).getByText(/^\d\d:\d\d:\d\d$/).textContent).not.toBe(countdown1Before);
    expect(within(running2).getByText(/^\d\d:\d\d:\d\d$/).textContent).not.toBe(countdown2Before);
    expect(within(running1).getByRole("button", { name: "Pause" })).toBeInTheDocument();
    expect(within(running2).getByRole("button", { name: "Pause" })).toBeInTheDocument();

    // Pausing one countdown while the stopwatch and the other countdown keep
    // going must leave the stopwatch and that other countdown unaffected.
    fireEvent.click(within(running1).getByRole("button", { name: "Pause" }));
    const stopwatchAfterPause = stopwatchValue(card);
    const countdown1Held = within(running1).getByText(/^\d\d:\d\d:\d\d$/).textContent;
    const countdown2AfterPause = within(running2).getByText(/^\d\d:\d\d:\d\d$/).textContent;

    act(() => vi.advanceTimersByTime(2000));

    expect(within(running1).getByText(/^\d\d:\d\d:\d\d$/).textContent).toBe(countdown1Held);
    expect(stopwatchValue(card)).not.toBe(stopwatchAfterPause);
    expect(within(running2).getByText(/^\d\d:\d\d:\d\d$/).textContent).not.toBe(
      countdown2AfterPause,
    );

    // Resetting the stopwatch while countdowns keep running must leave them
    // unaffected.
    fireEvent.click(within(card).getByRole("button", { name: "Pause" }));
    fireEvent.click(within(card).getByRole("button", { name: "Reset" }));
    const countdown2BeforeStopwatchReset =
      within(running2).getByText(/^\d\d:\d\d:\d\d$/).textContent;

    expect(stopwatchValue(card)).toBe("00:00.00");
    act(() => vi.advanceTimersByTime(1000));
    expect(within(running2).getByText(/^\d\d:\d\d:\d\d$/).textContent).not.toBe(
      countdown2BeforeStopwatchReset,
    );
  });
});

describe("TimerWorkspace stopwatch laps", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const stopwatchCard = () =>
    screen.getByRole("heading", { name: "Stopwatch" }).closest("div")!.parentElement as HTMLElement;

  it("[AC-027] adds a recorded lap to the lap list while the stopwatch keeps running", () => {
    render(<Screen />);
    const card = stopwatchCard();
    fireEvent.click(within(card).getByRole("button", { name: "Reset" }));
    fireEvent.click(within(card).getByRole("button", { name: "Start" }));

    act(() => vi.advanceTimersByTime(1000));
    fireEvent.click(within(card).getByRole("button", { name: "Lap" }));

    expect(within(card).getAllByRole("row")).toHaveLength(2); // header row + 1 lap row
    expect(within(card).getByRole("button", { name: "Pause" })).toBeInTheDocument();
  });

  it("[AC-028] shows several recorded laps in the order they were recorded", () => {
    render(<Screen />);
    const card = stopwatchCard();
    fireEvent.click(within(card).getByRole("button", { name: "Reset" }));
    fireEvent.click(within(card).getByRole("button", { name: "Start" }));

    act(() => vi.advanceTimersByTime(1000));
    fireEvent.click(within(card).getByRole("button", { name: "Lap" }));
    act(() => vi.advanceTimersByTime(1000));
    fireEvent.click(within(card).getByRole("button", { name: "Lap" }));
    act(() => vi.advanceTimersByTime(1000));
    fireEvent.click(within(card).getByRole("button", { name: "Lap" }));

    const rows = within(card).getAllByRole("row").slice(1); // drop the header row
    expect(rows).toHaveLength(3);
    expect(within(rows[0]).getByText("01")).toBeInTheDocument();
    expect(within(rows[1]).getByText("02")).toBeInTheDocument();
    expect(within(rows[2]).getByText("03")).toBeInTheDocument();
  });

  it("[AC-029] clears the elapsed time and the recorded laps once the stopwatch is reset", () => {
    render(<Screen />);
    const card = stopwatchCard();
    fireEvent.click(within(card).getByRole("button", { name: "Reset" }));
    fireEvent.click(within(card).getByRole("button", { name: "Start" }));

    act(() => vi.advanceTimersByTime(1000));
    fireEvent.click(within(card).getByRole("button", { name: "Lap" }));

    fireEvent.click(within(card).getByRole("button", { name: "Pause" }));
    fireEvent.click(within(card).getByRole("button", { name: "Reset" }));

    expect(
      within(card).getByText(
        "No laps yet. Press Lap while the stopwatch runs and each split lands here.",
      ),
    ).toBeInTheDocument();
    expect(within(card).getByText(/^\d\d:\d\d\.\d\d$/).textContent).toBe("00:00.00");
  });
});

describe("TimerWorkspace completion alert", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("[AC-022] shows the completion alert, with the sound playing, for an already-finished countdown", () => {
    render(<Screen />);

    const banner = screen.getByRole("alert");
    expect(
      within(banner).getByText(/Sencha steep reached 00:00:00\. Sound is playing\./),
    ).toBeInTheDocument();
    expect(
      within(banner).getByRole("button", { name: /stop sound and dismiss/i }),
    ).toBeInTheDocument();
  });

  it("[AC-022] stops the sound and removes the alert once dismissed, while the countdown still shows completed", () => {
    const { container } = render(<Screen />);

    fireEvent.click(screen.getByRole("button", { name: /stop sound and dismiss/i }));

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    const list = container.querySelector(
      "ul.mt-\\[12px\\].grid.gap-\\[12px\\].sm\\:grid-cols-2",
    ) as HTMLElement;
    const finished = within(list).getByText("Sencha steep").closest("li") as HTMLElement;
    expect(within(finished).getByText("Finished")).toBeInTheDocument();
  });

  it("[AC-022] raises a fresh alert, naming the countdown, once a running countdown finishes, and dismissing it keeps that countdown completed", () => {
    const { container } = render(<Screen />);
    const already = screen.getByRole("alert");
    fireEvent.click(within(already).getByRole("button", { name: /stop sound and dismiss/i }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    const list = container.querySelector(
      "ul.mt-\\[12px\\].grid.gap-\\[12px\\].sm\\:grid-cols-2",
    ) as HTMLElement;
    const doughProof = within(list).getByText("Dough proof").closest("li") as HTMLElement;
    // Dough proof (t1) is seeded running with 4127000ms remaining: advance it
    // all the way to zero so it finishes on its own.
    act(() => vi.advanceTimersByTime(4127000));

    const banner = screen.getByRole("alert");
    expect(
      within(banner).getByText(/Dough proof reached 00:00:00\. Sound is playing\./),
    ).toBeInTheDocument();

    fireEvent.click(within(banner).getByRole("button", { name: /stop sound and dismiss/i }));

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(within(doughProof).getByText("Finished")).toBeInTheDocument();
  });
});

describe("TimerWorkspace preset controls", () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  const countdownList = (container: HTMLElement) =>
    container.querySelector("ul.mt-\\[12px\\].grid.gap-\\[12px\\].sm\\:grid-cols-2") as HTMLElement;

  const presetsCard = () =>
    screen.getByRole("heading", { name: "Presets" }).closest("div")!.parentElement as HTMLElement;

  it("[AC-031] shows no presets saved when none have been saved in this browser yet", () => {
    render(<Screen />);

    expect(screen.getByText("No presets saved")).toBeInTheDocument();
  });

  it("[AC-031] saves a configured duration as a preset, storing it in the browser and listing it", () => {
    render(<Screen />);

    fireEvent.change(screen.getByLabelText("Label (optional)"), {
      target: { value: "Yoga break" },
    });
    fireEvent.change(screen.getByLabelText("Hours"), { target: { value: "0" } });
    fireEvent.change(screen.getByLabelText("Minutes"), { target: { value: "5" } });
    fireEvent.change(screen.getByLabelText("Seconds"), { target: { value: "0" } });

    fireEvent.click(screen.getByRole("button", { name: /save as preset/i }));

    expect(screen.getByText("Yoga break")).toBeInTheDocument();
    expect(screen.getByText("Preset saved in this browser.")).toBeInTheDocument();

    const stored = listPresets();
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ name: "Yoga break", seconds: 300 });
  });

  it("[AC-031] refuses to save a preset when the configured duration is zero", () => {
    render(<Screen />);

    fireEvent.change(screen.getByLabelText("Hours"), { target: { value: "0" } });
    fireEvent.change(screen.getByLabelText("Minutes"), { target: { value: "0" } });
    fireEvent.change(screen.getByLabelText("Seconds"), { target: { value: "0" } });

    fireEvent.click(screen.getByRole("button", { name: /save as preset/i }));

    expect(
      screen.getByText("Set a duration above zero before starting. Even 30 seconds will do."),
    ).toBeInTheDocument();
    expect(listPresets()).toHaveLength(0);
  });

  it("[AC-032] sets up a ready countdown with the selected preset's duration once it is selected", () => {
    savePreset("Pomodoro focus", 1500);
    const { container } = render(<Screen />);

    fireEvent.click(screen.getByRole("button", { name: "Use" }));

    expect(screen.getByText("Pomodoro focus is set up and ready to start.")).toBeInTheDocument();

    const list = countdownList(container);
    const matches = within(list).getAllByText("Pomodoro focus");
    const newCard = matches[matches.length - 1].closest("li") as HTMLElement;
    expect(within(newCard).getByText("set for 00:25:00")).toBeInTheDocument();
    expect(within(newCard).getByRole("button", { name: "Start" })).toBeInTheDocument();
  });

  it("[AC-033] removes a deleted preset from the list of presets, and from the browser's storage", () => {
    const preset = savePreset("Espresso shot", 27);
    render(<Screen />);

    expect(screen.getByText("Espresso shot")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /delete preset espresso shot/i }));
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(screen.queryByText("Espresso shot")).not.toBeInTheDocument();
    expect(screen.getByText("No presets saved")).toBeInTheDocument();
    expect(listPresets().some((p) => p.id === preset.id)).toBe(false);
  });

  it("[AC-033] keeps the preset in the list when the deletion is cancelled", () => {
    savePreset("Dough proof", 5400);
    render(<Screen />);
    const card = presetsCard();

    fireEvent.click(within(card).getByRole("button", { name: /delete preset dough proof/i }));
    fireEvent.click(within(card).getByRole("button", { name: "Keep" }));

    expect(within(card).getByText("Dough proof")).toBeInTheDocument();
    expect(listPresets()).toHaveLength(1);
  });
});

describe("TimerWorkspace last-used settings", () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  it("[AC-034] restores the last-used duration entry from this browser on return", () => {
    const first = render(<Screen />);
    fireEvent.change(screen.getByLabelText("Label (optional)"), {
      target: { value: "Dough proof" },
    });
    fireEvent.change(screen.getByLabelText("Hours"), { target: { value: "1" } });
    fireEvent.change(screen.getByLabelText("Minutes"), { target: { value: "30" } });
    fireEvent.change(screen.getByLabelText("Seconds"), { target: { value: "0" } });

    expect(loadLastUsedSettings()).toEqual({ label: "Dough proof", h: "1", m: "30", s: "0" });
    first.unmount();

    // Simulate returning to the app in the same browser: a fresh mount
    // picks the saved entry back up instead of the first-time default.
    render(<Screen />);

    expect(screen.getByLabelText("Label (optional)")).toHaveValue("Dough proof");
    expect(screen.getByLabelText("Hours")).toHaveValue(1);
    expect(screen.getByLabelText("Minutes")).toHaveValue(30);
    expect(screen.getByLabelText("Seconds")).toHaveValue(0);
  });

  it("[AC-035] starts from the first-time default when this browser's storage holds nothing, as on a different browser or device", () => {
    render(<Screen />);

    // Nothing was ever saved here, so it behaves exactly like a different
    // browser or device would: the plain first-time default, not another
    // browser's entry.
    expect(screen.getByLabelText("Label (optional)")).toHaveValue("");
    expect(screen.getByLabelText("Hours")).toHaveValue(0);
    expect(screen.getByLabelText("Minutes")).toHaveValue(10);
    expect(screen.getByLabelText("Seconds")).toHaveValue(0);
  });

  it("[AC-036] loses the last-used duration entry once this browser's storage is cleared", () => {
    const first = render(<Screen />);
    fireEvent.change(screen.getByLabelText("Label (optional)"), {
      target: { value: "Pomodoro focus" },
    });
    fireEvent.change(screen.getByLabelText("Minutes"), { target: { value: "25" } });

    expect(loadLastUsedSettings()).not.toBeNull();

    window.localStorage.clear();
    first.unmount();

    render(<Screen />);

    expect(screen.getByLabelText("Label (optional)")).toHaveValue("");
    expect(screen.getByLabelText("Minutes")).toHaveValue(10);
  });
});
