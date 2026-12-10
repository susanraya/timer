import { expect, test, type Locator, type Page } from "@playwright/test";

// US-009: Stop or silence the completion alert.
//
// The Timer Workspace screen for this story gives no test IDs and no
// visible messages, so these tests find the "add a countdown" form and each
// added countdown's own card the same way the US-004/US-005/US-006/US-007
// E2E tests for this screen do: the form by the exact accessible names
// ("Label (optional)", "Hours", "Minutes", "Seconds", "Add countdown"), and
// each countdown by the list item (li) that carries the label it was given.
//
// Two things this story's cases need that are specific to it:
//
// - Whether a sound is currently audible, not just whether one was ever
//   started: the page is instrumented, before it loads, to track every call
//   that would make an in-page sound audible -- HTMLMediaElement.play(), or
//   starting an oscillator/buffer source or resuming an AudioContext for the
//   Web Audio API -- and every call that would silence it again --
//   HTMLMediaElement.pause() or its "ended" event, an oscillator/buffer
//   source's stop() or its "ended" event, or an AudioContext's suspend() or
//   close() -- so "the sound stops" can be asserted as a real change in
//   audible state, not just as one call having happened at some point.
// - Dismissing or acknowledging the alert: with no test ID or message given
//   for it, the control is found, scoped to the countdown's own list item,
//   by the accessible name a dismiss/acknowledge control for an alert would
//   carry (dismiss/acknowledge/stop/silence/clear/close/ok), which does not
//   collide with this screen's own Start/Pause/Resume/Reset controls.
// - "The countdown is visibly shown as completed": found the same way as in
//   the US-007 tests for this screen -- an accessible alert region, or any
//   of the plain-English words a completed countdown would show
//   (completed/done/finished/"time's up") -- scoped to the countdown's own
//   list item.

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

// The control that dismisses or acknowledges a playing completion alert,
// scoped to the countdown's own list item. Its accessible name is one of
// the plain-English words such a control would carry; none of these collide
// with this screen's own Start/Pause/Resume/Reset controls.
function dismissControl(card: Locator): Locator {
  return card.getByRole("button", {
    name: /dismiss|acknowledge|silence|stop|clear|close|^ok$/i,
  });
}

// Instruments the page, before any script on it runs, to track whether an
// in-page sound is currently audible: true from the moment it is made to
// play until it is explicitly stopped or runs to its own end.
async function instrumentAudio(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { __soundPlaying: boolean };
    w.__soundPlaying = false;
    const markPlaying = () => {
      w.__soundPlaying = true;
    };
    const markStopped = () => {
      w.__soundPlaying = false;
    };

    const mediaProto = window.HTMLMediaElement && window.HTMLMediaElement.prototype;
    if (mediaProto) {
      const originalPlay = mediaProto.play;
      mediaProto.play = function (this: HTMLMediaElement, ...args: unknown[]) {
        markPlaying();
        this.addEventListener("pause", markStopped);
        this.addEventListener("ended", markStopped);
        return (originalPlay as (...a: unknown[]) => unknown).apply(this, args);
      } as typeof mediaProto.play;
    }

    const OscillatorNodeCtor = (
      window as unknown as {
        OscillatorNode?: {
          prototype: {
            start: (...a: unknown[]) => unknown;
            stop: (...a: unknown[]) => unknown;
            addEventListener: (...a: unknown[]) => unknown;
          };
        };
      }
    ).OscillatorNode;
    if (OscillatorNodeCtor) {
      const originalStart = OscillatorNodeCtor.prototype.start;
      OscillatorNodeCtor.prototype.start = function (this: EventTarget, ...args: unknown[]) {
        markPlaying();
        this.addEventListener("ended", markStopped);
        return originalStart.apply(this, args);
      };
      const originalStop = OscillatorNodeCtor.prototype.stop;
      OscillatorNodeCtor.prototype.stop = function (this: unknown, ...args: unknown[]) {
        markStopped();
        return originalStop.apply(this, args);
      };
    }

    const BufferSourceCtor = (
      window as unknown as {
        AudioBufferSourceNode?: {
          prototype: {
            start: (...a: unknown[]) => unknown;
            stop: (...a: unknown[]) => unknown;
            addEventListener: (...a: unknown[]) => unknown;
          };
        };
      }
    ).AudioBufferSourceNode;
    if (BufferSourceCtor) {
      const originalStart = BufferSourceCtor.prototype.start;
      BufferSourceCtor.prototype.start = function (this: EventTarget, ...args: unknown[]) {
        markPlaying();
        this.addEventListener("ended", markStopped);
        return originalStart.apply(this, args);
      };
      const originalStop = BufferSourceCtor.prototype.stop;
      BufferSourceCtor.prototype.stop = function (this: unknown, ...args: unknown[]) {
        markStopped();
        return originalStop.apply(this, args);
      };
    }

    const AudioContextCtor =
      (
        window as unknown as {
          AudioContext?: {
            prototype: {
              resume: (...a: unknown[]) => unknown;
              suspend: (...a: unknown[]) => unknown;
              close: (...a: unknown[]) => unknown;
            };
          };
          webkitAudioContext?: {
            prototype: {
              resume: (...a: unknown[]) => unknown;
              suspend: (...a: unknown[]) => unknown;
              close: (...a: unknown[]) => unknown;
            };
          };
        }
      ).AudioContext ??
      (
        window as unknown as {
          webkitAudioContext?: {
            prototype: {
              resume: (...a: unknown[]) => unknown;
              suspend: (...a: unknown[]) => unknown;
              close: (...a: unknown[]) => unknown;
            };
          };
        }
      ).webkitAudioContext;
    if (AudioContextCtor) {
      const originalResume = AudioContextCtor.prototype.resume;
      AudioContextCtor.prototype.resume = function (this: unknown, ...args: unknown[]) {
        markPlaying();
        return originalResume.apply(this, args);
      };
      const originalSuspend = AudioContextCtor.prototype.suspend;
      AudioContextCtor.prototype.suspend = function (this: unknown, ...args: unknown[]) {
        markStopped();
        return originalSuspend.apply(this, args);
      };
      const originalClose = AudioContextCtor.prototype.close;
      AudioContextCtor.prototype.close = function (this: unknown, ...args: unknown[]) {
        markStopped();
        return originalClose.apply(this, args);
      };
    }
  });
}

async function soundPlaying(page: Page): Promise<boolean> {
  return page.evaluate(() =>
    Boolean((window as unknown as { __soundPlaying?: boolean }).__soundPlaying),
  );
}

test("TC-040 Dismissing the completion alert stops the sound and keeps the countdown shown as completed", async ({
  page,
}) => {
  await instrumentAudio(page);
  await page.goto("/");

  // Precondition: the Timer Workspace is open with no countdown configured.

  // Step 1: enter the countdown duration of 0 hours, 0 minutes, 3 seconds;
  // the timer shows a configured duration of 00:00:03, ready to start.
  const card = await addCountdown(page, "Alert Dismissal Countdown", { s: 3 });
  const { startButton, remaining } = controlsFor(card);
  await expect(remaining).toHaveText(clock(0, 0, 3));
  await expect(soundPlaying(page)).resolves.toBe(false);

  // Step 2: start the countdown; the remaining time begins counting down
  // from 00:00:03.
  await startButton.click();
  await expect(remaining).toHaveText(clock(0, 0, 3));

  // Step 3: wait for the countdown to reach zero without interacting; the
  // countdown shows as completed and a completion sound begins playing.
  await page.waitForTimeout(3300);
  await expect(remaining).toHaveText(clock(0, 0, 0));
  await expect(completedIndicator(card).first()).toBeVisible();
  await expect(soundPlaying(page)).resolves.toBe(true);

  // Step 4: dismiss or acknowledge the alert; the completion sound stops
  // immediately.
  await dismissControl(card).first().click();
  await expect(soundPlaying(page)).resolves.toBe(false);

  // Step 5: look at the countdown display; it still shows as completed.
  await expect(remaining).toHaveText(clock(0, 0, 0));
  await expect(completedIndicator(card).first()).toBeVisible();

  // Post-condition: no sound is playing, and the countdown stays completed.
  await page.waitForTimeout(1000);
  await expect(soundPlaying(page)).resolves.toBe(false);
  await expect(remaining).toHaveText(clock(0, 0, 0));
  await expect(completedIndicator(card).first()).toBeVisible();
});

test("TC-041 Completion sound keeps playing on its own until it is dismissed", async ({ page }) => {
  await instrumentAudio(page);
  await page.goto("/");

  // Precondition: the Timer Workspace is open with no countdown configured.

  // Step 1: enter the countdown duration of 0 hours, 0 minutes, 3 seconds;
  // the timer shows a configured duration of 00:00:03, ready to start.
  const card = await addCountdown(page, "Self Playing Alert Countdown", { s: 3 });
  const { startButton, remaining } = controlsFor(card);
  await expect(remaining).toHaveText(clock(0, 0, 3));
  await expect(soundPlaying(page)).resolves.toBe(false);

  // Step 2: start the countdown; the remaining time begins counting down
  // from 00:00:03.
  await startButton.click();
  await expect(remaining).toHaveText(clock(0, 0, 3));

  // Step 3: wait for the countdown to reach zero without interacting; the
  // countdown shows as completed and the completion sound starts playing.
  await page.waitForTimeout(3300);
  await expect(remaining).toHaveText(clock(0, 0, 0));
  await expect(completedIndicator(card).first()).toBeVisible();
  await expect(soundPlaying(page)).resolves.toBe(true);

  // Step 4: wait several more seconds (5 seconds) without dismissing or
  // acknowledging the alert; the sound is still playing on its own and the
  // countdown still shows completed.
  await page.waitForTimeout(5000);
  await expect(soundPlaying(page)).resolves.toBe(true);
  await expect(remaining).toHaveText(clock(0, 0, 0));
  await expect(completedIndicator(card).first()).toBeVisible();

  // Step 5: dismiss or acknowledge the alert; the sound stops.
  await dismissControl(card).first().click();
  await expect(soundPlaying(page)).resolves.toBe(false);

  // Post-condition: no sound is playing, and the countdown remains shown as
  // completed.
  await expect(remaining).toHaveText(clock(0, 0, 0));
  await expect(completedIndicator(card).first()).toBeVisible();
});
