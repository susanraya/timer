import { expect, test, type Locator, type Page } from "@playwright/test";

// US-007: Be alerted when a countdown reaches zero.
//
// The Timer Workspace screen for this story gives no test IDs and no
// visible messages, so these tests find the "add a countdown" form by the
// exact accessible names the earlier US-004/US-005/US-006 E2E tests for this
// screen use ("Label (optional)", "Hours", "Minutes", "Seconds", and an "Add
// countdown" button), and each added countdown by the list item (li) that
// carries the label it was given, the same way those tests do.
//
// Two things this story's cases need that no earlier story needed:
//
// - "An audible sound plays in the page": the page is instrumented, before
//   it loads, to record every call an in-page sound would actually have to
//   make to be heard -- HTMLMediaElement.play() for an <audio> element, or
//   starting an oscillator/buffer source or resuming an AudioContext for the
//   Web Audio API -- so the assertion is about a sound really being made
//   audible, not about one particular implementation of it.
// - "The countdown is visibly shown as completed": with no test ID or
//   message given for this state, the tests look for an accessible alert
//   (role="alert", the standard way a completion announcement is made
//   available to assistive technology) or any of the plain-English words a
//   completed countdown would show (completed/done/finished/"time's up"),
//   scoped to the list item of the countdown it belongs to.

function addForm(page: Page) {
  return {
    labelInput: page.getByLabel("Label (optional)"),
    hoursInput: page.getByLabel("Hours"),
    minutesInput: page.getByLabel("Minutes"),
    secondsInput: page.getByLabel("Seconds"),
    addButton: page.getByRole("button", { name: /add countdown/i }),
  };
}

function clock(hours: number, minutes: number, seconds: number): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

async function addCountdown(
  page: Page,
  label: string,
  duration: { h?: number; m?: number; s?: number },
): Promise<Locator> {
  const { labelInput, hoursInput, minutesInput, secondsInput, addButton } = addForm(page);
  await labelInput.fill(label);
  await hoursInput.fill(String(duration.h ?? 0));
  await minutesInput.fill(String(duration.m ?? 0));
  await secondsInput.fill(String(duration.s ?? 0));
  await addButton.click();

  const card = page.locator("li").filter({ hasText: label });
  await expect(card).toBeVisible();
  return card;
}

function controlsFor(card: Locator) {
  return {
    startButton: card.getByRole("button", { name: "Start" }),
    pauseButton: card.getByRole("button", { name: "Pause" }),
    remaining: card.getByText(/^\d\d:\d\d:\d\d$/),
  };
}

// An accessible alert region, or plain-English completion wording, scoped to
// the countdown's own list item so several countdowns on screen are never
// confused with one another.
function completedIndicator(card: Locator): Locator {
  return card
    .getByRole("alert")
    .or(card.getByText(/\bcomplete(d)?\b/i))
    .or(card.getByText(/\bdone\b/i))
    .or(card.getByText(/\bfinished\b/i))
    .or(card.getByText(/time(?:'|\u2019)s up/i));
}

// Instruments the page, before any script on it runs, to record whether an
// in-page sound was actually made audible: either through an <audio>/<video>
// element's play(), or through the Web Audio API (starting an oscillator or
// buffer source, or resuming an AudioContext).
async function instrumentAudio(page: Page): Promise<void> {
  await page.addInitScript(() => {
    (window as unknown as { __soundPlayed: boolean }).__soundPlayed = false;
    const markPlayed = () => {
      (window as unknown as { __soundPlayed: boolean }).__soundPlayed = true;
    };

    const mediaProto = window.HTMLMediaElement && window.HTMLMediaElement.prototype;
    if (mediaProto) {
      const originalPlay = mediaProto.play;
      mediaProto.play = function (this: HTMLMediaElement, ...args: unknown[]) {
        markPlayed();
        return (originalPlay as (...a: unknown[]) => unknown).apply(this, args);
      } as typeof mediaProto.play;
    }

    const OscillatorNodeCtor = (
      window as unknown as {
        OscillatorNode?: { prototype: { start: (...a: unknown[]) => unknown } };
      }
    ).OscillatorNode;
    if (OscillatorNodeCtor) {
      const originalStart = OscillatorNodeCtor.prototype.start;
      OscillatorNodeCtor.prototype.start = function (this: unknown, ...args: unknown[]) {
        markPlayed();
        return originalStart.apply(this, args);
      };
    }

    const BufferSourceCtor = (
      window as unknown as {
        AudioBufferSourceNode?: { prototype: { start: (...a: unknown[]) => unknown } };
      }
    ).AudioBufferSourceNode;
    if (BufferSourceCtor) {
      const originalStart = BufferSourceCtor.prototype.start;
      BufferSourceCtor.prototype.start = function (this: unknown, ...args: unknown[]) {
        markPlayed();
        return originalStart.apply(this, args);
      };
    }

    const AudioContextCtor =
      (
        window as unknown as {
          AudioContext?: { prototype: { resume: (...a: unknown[]) => unknown } };
          webkitAudioContext?: { prototype: { resume: (...a: unknown[]) => unknown } };
        }
      ).AudioContext ??
      (
        window as unknown as {
          webkitAudioContext?: { prototype: { resume: (...a: unknown[]) => unknown } };
        }
      ).webkitAudioContext;
    if (AudioContextCtor) {
      const originalResume = AudioContextCtor.prototype.resume;
      AudioContextCtor.prototype.resume = function (this: unknown, ...args: unknown[]) {
        markPlayed();
        return originalResume.apply(this, args);
      };
    }
  });
}

async function soundPlayed(page: Page): Promise<boolean> {
  return page.evaluate(() =>
    Boolean((window as unknown as { __soundPlayed?: boolean }).__soundPlayed),
  );
}

test("TC-054 Countdown reaching zero plays a sound and shows as completed", async ({ page }) => {
  await instrumentAudio(page);
  await page.goto("/");

  // Precondition: the Timer Workspace is open with no countdown configured.

  // Step 1: enter the countdown duration of 0 hours, 0 minutes, 3 seconds;
  // the timer shows 00:00:03, ready to start.
  const card = await addCountdown(page, "Oven Timer", { s: 3 });
  const { startButton, remaining } = controlsFor(card);
  await expect(remaining).toHaveText(clock(0, 0, 3));
  await expect(soundPlayed(page)).resolves.toBe(false);

  // Step 2: start the countdown; the remaining time begins counting down
  // from 00:00:03.
  await startButton.click();
  await expect(remaining).toHaveText(clock(0, 0, 3));

  // Step 3: wait until the remaining time reaches zero; an audible sound
  // plays in the page and the countdown is visibly shown as completed, with
  // the remaining time at 00:00:00.
  await page.waitForTimeout(3300);
  await expect(remaining).toHaveText(clock(0, 0, 0));
  await expect(completedIndicator(card).first()).toBeVisible();
  await expect(soundPlayed(page)).resolves.toBe(true);

  // Post-condition: the countdown remains displayed as completed.
  await page.waitForTimeout(1000);
  await expect(remaining).toHaveText(clock(0, 0, 0));
  await expect(completedIndicator(card).first()).toBeVisible();
});

test("TC-055 No completion alert while countdown is still running", async ({ page }) => {
  await instrumentAudio(page);
  await page.goto("/");

  // Precondition: the Timer Workspace is open with no countdown configured.

  // Step 1: enter the countdown duration of 0 hours, 0 minutes, 5 seconds,
  // and start it; the countdown begins counting down from 00:00:05.
  const card = await addCountdown(page, "Tea Timer", { s: 5 });
  const { startButton, remaining } = controlsFor(card);
  await expect(remaining).toHaveText(clock(0, 0, 5));
  await startButton.click();
  await expect(remaining).toHaveText(clock(0, 0, 5));

  // Step 2: about 2 seconds after starting, observe the display; no
  // completion sound has played and the countdown is not shown as
  // completed, with remaining time still above zero.
  await page.waitForTimeout(2000);
  await expect(soundPlayed(page)).resolves.toBe(false);
  await expect(completedIndicator(card).first()).not.toBeVisible();
  await expect(remaining).not.toHaveText(clock(0, 0, 0));

  // Step 3: wait until the remaining time reaches zero; the completion
  // sound now plays and the countdown is shown as completed.
  await page.waitForTimeout(3400);
  await expect(remaining).toHaveText(clock(0, 0, 0));
  await expect(soundPlayed(page)).resolves.toBe(true);
  await expect(completedIndicator(card).first()).toBeVisible();

  // Post-condition: the countdown remains displayed as completed after
  // reaching zero.
  await page.waitForTimeout(1000);
  await expect(remaining).toHaveText(clock(0, 0, 0));
  await expect(completedIndicator(card).first()).toBeVisible();
});

test("TC-057 Completion alert identifies which of several running countdowns finished", async ({
  page,
}) => {
  await instrumentAudio(page);
  await page.goto("/");

  // Precondition: the Timer Workspace is open with no countdowns
  // configured.

  // Step 1: add two countdowns and set their durations; both show their
  // configured durations, ready to start.
  const cardFirst = await addCountdown(page, "First Countdown", { s: 3 });
  const { startButton: startFirst, remaining: remainingFirst } = controlsFor(cardFirst);
  await expect(remainingFirst).toHaveText(clock(0, 0, 3));

  const cardSecond = await addCountdown(page, "Second Countdown", { s: 10 });
  const { startButton: startSecond, remaining: remainingSecond } = controlsFor(cardSecond);
  await expect(remainingSecond).toHaveText(clock(0, 0, 10));

  // Step 2: start both countdowns; both count down at the same time, each
  // showing its own remaining time.
  await startFirst.click();
  await startSecond.click();
  await expect(remainingFirst).toHaveText(clock(0, 0, 3));
  await expect(remainingSecond).toHaveText(clock(0, 0, 10));

  // Step 3: wait until the first countdown's remaining time reaches zero
  // while the second is still running; a completion sound plays and the
  // visible alert clearly indicates it is the first countdown (by its own
  // label or position, here found scoped to its own list item) that
  // finished, while the second countdown keeps counting down.
  await page.waitForTimeout(3300);
  await expect(remainingFirst).toHaveText(clock(0, 0, 0));
  await expect(soundPlayed(page)).resolves.toBe(true);
  await expect(completedIndicator(cardFirst).first()).toBeVisible();

  // The second countdown is not shown as completed and keeps counting
  // down.
  await expect(completedIndicator(cardSecond)).toHaveCount(0);
  await expect(remainingSecond).not.toHaveText(clock(0, 0, 0));
  const secondRemainingAtFirstCompletion = await remainingSecond.textContent();
  await page.waitForTimeout(2000);
  await expect(remainingSecond).not.toHaveText(secondRemainingAtFirstCompletion ?? "");

  // Post-condition: the first countdown stays shown as completed; the
  // second countdown continues running.
  await expect(remainingFirst).toHaveText(clock(0, 0, 0));
  await expect(completedIndicator(cardFirst).first()).toBeVisible();
});
