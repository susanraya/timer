import { expect, test, type Locator, type Page } from "@playwright/test";

// US-012: The stopwatch and any number of countdowns run independently.
//
// The Timer Workspace screen for this story gives no test IDs and no visible
// messages, so these tests find the "add a countdown" form and each added
// countdown's own Start/Pause/Resume/Reset buttons and remaining-time clock
// the same way the US-004 and US-005 E2E tests for this screen do: by the
// exact accessible names of the form ("Label (optional)", "Hours",
// "Minutes", "Seconds", "Add countdown") and by scoping each countdown's own
// controls to the list item (li) that carries the label it was given. The
// stopwatch has no label of its own and is not part of that list, so -- the
// same way the US-010 E2E tests for this screen do -- its own
// Start/Pause/Resume/Reset buttons and its own elapsed-time clock (an exact
// HH:MM:SS text) are found as the *last* such button or clock on the page,
// after every countdown card's own.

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

function countdownControlsFor(card: Locator) {
  return {
    startButton: card.getByRole("button", { name: "Start" }),
    pauseButton: card.getByRole("button", { name: "Pause" }),
    resumeButton: card.getByRole("button", { name: "Resume" }),
    resetButton: card.getByRole("button", { name: "Reset" }),
    remaining: card.getByText(/^\d\d:\d\d:\d\d$/),
  };
}

function stopwatchControls(page: Page) {
  return {
    startButton: page.getByRole("button", { name: "Start" }).last(),
    pauseButton: page.getByRole("button", { name: "Pause" }).last(),
    resumeButton: page.getByRole("button", { name: "Resume" }).last(),
    resetButton: page.getByRole("button", { name: "Reset" }).last(),
    elapsed: page.getByText(/^\d\d:\d\d:\d\d$/).last(),
  };
}

test("TC-043 Stopwatch and a running countdown run independently at the same time", async ({
  page,
}) => {
  await page.goto("/");

  // Step 1: enter a countdown duration of 00:02:00 and start it; the
  // countdown shows time decreasing once per second from 2:00.
  const cardA = await addCountdown(page, "Countdown A", { m: 2 });
  const { startButton: startA, remaining: remainingA } = countdownControlsFor(cardA);
  await startA.click();
  await expect(remainingA).toHaveText(clock(0, 2, 0));

  // Step 2: wait 5 seconds, then start the stopwatch; the stopwatch shows
  // elapsed time increasing from 0:00 while the countdown keeps decreasing
  // on its own, now showing around 1:55 remaining.
  await page.waitForTimeout(5300);
  await expect(remainingA).toHaveText(clock(0, 1, 55));
  const { startButton: startStopwatch, elapsed } = stopwatchControls(page);
  await startStopwatch.click();
  await expect(elapsed).toHaveText(clock(0, 0, 0));

  // Step 3: wait another 5 seconds and look at both timers; the countdown
  // shows around 1:50 remaining and the stopwatch shows around 0:05
  // elapsed, both still running at the same time without affecting each
  // other.
  await page.waitForTimeout(5300);
  await expect(remainingA).toHaveText(clock(0, 1, 50));
  await expect(elapsed).toHaveText(clock(0, 0, 5));

  // Post-condition: both the countdown and the stopwatch remain running.
});

test("TC-044 Pausing the stopwatch does not affect a running countdown", async ({ page }) => {
  await page.goto("/");

  // Step 1: enter a countdown duration of 00:01:00 and start it; the
  // countdown shows time decreasing once per second from 1:00.
  const cardA = await addCountdown(page, "Countdown A", { m: 1 });
  const { startButton: startA, remaining: remainingA } = countdownControlsFor(cardA);
  await startA.click();
  await expect(remainingA).toHaveText(clock(0, 1, 0));

  // Step 2: start the stopwatch; the stopwatch shows elapsed time
  // increasing from 0:00 while the countdown keeps decreasing.
  const {
    startButton: startStopwatch,
    pauseButton: pauseStopwatch,
    elapsed,
  } = stopwatchControls(page);
  await startStopwatch.click();
  await expect(elapsed).toHaveText(clock(0, 0, 0));

  // Step 3: wait 5 seconds, then pause the stopwatch; the stopwatch stops
  // increasing and holds at around 0:05.
  await page.waitForTimeout(5300);
  await expect(elapsed).toHaveText(clock(0, 0, 5));
  await pauseStopwatch.click();
  await expect(elapsed).toHaveText(clock(0, 0, 5));

  // Step 4: wait another 5 seconds and look at both timers; the countdown
  // has continued decreasing on its own and now shows around 0:50
  // remaining, while the paused stopwatch still shows around 0:05,
  // unchanged.
  await page.waitForTimeout(5300);
  await expect(remainingA).toHaveText(clock(0, 0, 50));
  await expect(elapsed).toHaveText(clock(0, 0, 5));

  // Post-condition: the stopwatch remains paused at its held value and the
  // countdown remains running.
});

test("TC-045 Resetting one countdown does not affect another countdown or the stopwatch", async ({
  page,
}) => {
  await page.goto("/");

  // Step 1: enter a duration for Countdown A (00:01:00) and start it, then
  // enter a duration for Countdown B (00:02:00) and start it; both
  // countdowns show their times decreasing once per second independently.
  const cardA = await addCountdown(page, "Countdown A", { m: 1 });
  const {
    startButton: startA,
    resetButton: resetA,
    remaining: remainingA,
  } = countdownControlsFor(cardA);
  await startA.click();
  await expect(remainingA).toHaveText(clock(0, 1, 0));

  const cardB = await addCountdown(page, "Countdown B", { m: 2 });
  const { startButton: startB, remaining: remainingB } = countdownControlsFor(cardB);
  await startB.click();
  await expect(remainingB).toHaveText(clock(0, 2, 0));

  // Step 2: start the stopwatch; it shows elapsed time increasing from
  // 0:00 while both countdowns keep decreasing.
  const { startButton: startStopwatch, elapsed } = stopwatchControls(page);
  await startStopwatch.click();
  await expect(elapsed).toHaveText(clock(0, 0, 0));

  // Step 3: wait 5 seconds, then reset Countdown A; Countdown A returns to
  // its configured 1:00 and stops.
  await page.waitForTimeout(5300);
  await resetA.click();
  await expect(remainingA).toHaveText(clock(0, 1, 0));

  // Step 4: look at Countdown B and the stopwatch; Countdown B continues
  // decreasing on its own, now showing around 1:55 remaining, and the
  // stopwatch continues increasing on its own, now showing around 0:05
  // elapsed.
  await expect(remainingB).toHaveText(clock(0, 1, 55));
  await expect(elapsed).toHaveText(clock(0, 0, 5));

  // Post-condition: Countdown A is stopped at its configured duration;
  // Countdown B and the stopwatch remain running.
});

test("TC-046 A countdown finishing does not affect the stopwatch", async ({ page }) => {
  await page.goto("/");

  // Step 1: enter a short countdown duration of 00:00:05 and start it; the
  // countdown shows time decreasing once per second from 0:05.
  const cardA = await addCountdown(page, "Countdown A", { s: 5 });
  const { startButton: startA, remaining: remainingA } = countdownControlsFor(cardA);
  await startA.click();
  await expect(remainingA).toHaveText(clock(0, 0, 5));

  // Step 2: start the stopwatch at the same time; it shows elapsed time
  // increasing from 0:00.
  const { startButton: startStopwatch, elapsed } = stopwatchControls(page);
  await startStopwatch.click();
  await expect(elapsed).toHaveText(clock(0, 0, 0));

  // Step 3: wait until the countdown reaches zero; the countdown stops at
  // 0:00 and shows it has finished.
  await page.waitForTimeout(5300);
  await expect(remainingA).toHaveText(clock(0, 0, 0));

  // Step 4: look at the stopwatch; it has continued increasing without
  // interruption and now shows around 0:05 elapsed.
  await expect(elapsed).toHaveText(clock(0, 0, 5));

  // Post-condition: the finished countdown remains stopped at zero and the
  // stopwatch remains running.
});

test("TC-047 Pausing a countdown does not affect the running stopwatch", async ({ page }) => {
  await page.goto("/");

  // Step 1: enter a countdown duration of 00:01:00 and start it; the
  // countdown shows time decreasing once per second from 1:00.
  const cardA = await addCountdown(page, "Countdown A", { m: 1 });
  const {
    startButton: startA,
    pauseButton: pauseA,
    remaining: remainingA,
  } = countdownControlsFor(cardA);
  await startA.click();
  await expect(remainingA).toHaveText(clock(0, 1, 0));

  // Step 2: start the stopwatch; it shows elapsed time increasing from
  // 0:00 while the countdown keeps decreasing.
  const { startButton: startStopwatch, elapsed } = stopwatchControls(page);
  await startStopwatch.click();
  await expect(elapsed).toHaveText(clock(0, 0, 0));

  // Step 3: wait 5 seconds, then pause the countdown; the countdown stops
  // decreasing and holds at around 0:55.
  await page.waitForTimeout(5300);
  await expect(remainingA).toHaveText(clock(0, 0, 55));
  await pauseA.click();
  await expect(remainingA).toHaveText(clock(0, 0, 55));

  // Step 4: wait another 5 seconds and look at both timers; the paused
  // countdown still shows around 0:55, unchanged, while the stopwatch has
  // continued increasing on its own and now shows around 0:10 elapsed.
  await page.waitForTimeout(5300);
  await expect(remainingA).toHaveText(clock(0, 0, 55));
  await expect(elapsed).toHaveText(clock(0, 0, 10));

  // Post-condition: the countdown remains paused at its held value and the
  // stopwatch remains running.
});

test("TC-048 Resetting the stopwatch does not affect a running countdown", async ({ page }) => {
  await page.goto("/");

  // Step 1: enter a countdown duration of 00:02:00 and start it; the
  // countdown shows time decreasing once per second from 2:00.
  const cardA = await addCountdown(page, "Countdown A", { m: 2 });
  const { startButton: startA, remaining: remainingA } = countdownControlsFor(cardA);
  await startA.click();
  await expect(remainingA).toHaveText(clock(0, 2, 0));

  // Step 2: start the stopwatch; it shows elapsed time increasing from
  // 0:00 while the countdown keeps decreasing.
  const {
    startButton: startStopwatch,
    resetButton: resetStopwatch,
    elapsed,
  } = stopwatchControls(page);
  await startStopwatch.click();
  await expect(elapsed).toHaveText(clock(0, 0, 0));

  // Step 3: wait 5 seconds, then reset the stopwatch; the stopwatch
  // returns to 0:00 and stops.
  await page.waitForTimeout(5300);
  await resetStopwatch.click();
  await expect(elapsed).toHaveText(clock(0, 0, 0));

  // Step 4: look at the countdown; it has continued decreasing on its
  // own, unaffected by the stopwatch reset, now showing around 1:55
  // remaining.
  await expect(remainingA).toHaveText(clock(0, 1, 55));

  // Post-condition: the stopwatch is stopped at zero and the countdown
  // remains running.
});
