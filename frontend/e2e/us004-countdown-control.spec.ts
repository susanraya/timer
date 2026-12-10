import { expect, test, type Locator, type Page } from "@playwright/test";

// US-004: Start, pause and reset a countdown.
//
// The Timer Workspace screen for this story gives no test IDs and no visible
// messages, so these tests find the "add a countdown" form by the exact
// accessible names the app's own component tests use for it ("Label
// (optional)", "Hours", "Minutes", "Seconds", and an "Add countdown" button),
// and each added countdown by the list item (li) that carries the label it
// was given. Each countdown's own Start/Pause/Resume/Reset buttons and its
// remaining-time text (an exact HH:MM:SS clock, e.g. "00:00:10") are then
// found scoped to that list item, so two countdowns running at once never
// get confused with one another.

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
    resumeButton: card.getByRole("button", { name: "Resume" }),
    resetButton: card.getByRole("button", { name: "Reset" }),
    remaining: card.getByText(/^\d\d:\d\d:\d\d$/),
  };
}

test("TC-028 Starting a countdown decreases the remaining time once per second", async ({
  page,
}) => {
  await page.goto("/");

  // Precondition: Countdown A is configured with a duration of 00:00:10 and
  // is stopped.
  const card = await addCountdown(page, "Countdown A", { s: 10 });
  const { startButton, remaining } = controlsFor(card);
  await expect(remaining).toHaveText(clock(0, 0, 10));

  // Step 1: click Start; the countdown begins running and shows 00:00:10.
  await startButton.click();
  await expect(remaining).toHaveText(clock(0, 0, 10));

  // Step 2: after 3 seconds, the remaining time shows 00:00:07.
  await page.waitForTimeout(3300);
  await expect(remaining).toHaveText(clock(0, 0, 7));

  // Step 3: a further 4 seconds later (7 seconds total), the remaining time
  // shows 00:00:03.
  await page.waitForTimeout(4100);
  await expect(remaining).toHaveText(clock(0, 0, 3));
});

test("TC-029 Starting a countdown configured with zero duration displays 00:00:00", async ({
  page,
}) => {
  await page.goto("/");

  // Precondition: a countdown named Countdown Z is configured with a
  // duration of 00:00:00. The add-a-countdown form is used with the label
  // set and every duration field left at zero.
  const { labelInput } = addForm(page);
  await labelInput.fill("Countdown Z");

  // The displayed remaining time for the countdown being configured, read
  // the same way as any added countdown's clock: an exact HH:MM:SS text.
  const remaining = page.getByText(/^\d\d:\d\d:\d\d$/).first();
  await expect(remaining).toHaveText(clock(0, 0, 0));

  // Step 1: click Start; the displayed remaining time shows 00:00:00
  // immediately after the click. AC-008 does not define whether the
  // countdown becomes running or stays stopped for a zero duration, so that
  // is not asserted here.
  const startButton = page.getByRole("button", { name: "Start" }).first();
  await startButton.click();
  await expect(remaining).toHaveText(clock(0, 0, 0));

  // Step 2: after waiting 3 seconds, the remaining time still shows
  // 00:00:00.
  await page.waitForTimeout(3000);
  await expect(remaining).toHaveText(clock(0, 0, 0));
});

test("TC-031 Pausing a running countdown holds the remaining time", async ({ page }) => {
  await page.goto("/");

  // Precondition: Countdown A is running with a duration of 00:00:10,
  // currently at remaining time 00:00:07.
  const card = await addCountdown(page, "Countdown A", { s: 10 });
  const { startButton, pauseButton, remaining } = controlsFor(card);
  await startButton.click();
  await page.waitForTimeout(3300);
  await expect(remaining).toHaveText(clock(0, 0, 7));

  // Step 1: click Pause; the displayed remaining time stops at 00:00:07.
  await pauseButton.click();
  await expect(remaining).toHaveText(clock(0, 0, 7));

  // Step 2: after waiting 5 seconds, the remaining time still shows
  // 00:00:07.
  await page.waitForTimeout(5000);
  await expect(remaining).toHaveText(clock(0, 0, 7));
});

test("TC-032 Pausing one countdown does not affect another running countdown", async ({ page }) => {
  await page.goto("/");

  // Precondition: Countdown A is running (duration 00:00:10, currently at
  // 00:00:07) and Countdown B is running (duration 00:00:15, started at the
  // same time as Countdown A, currently at 00:00:12).
  const cardA = await addCountdown(page, "Countdown A", { s: 10 });
  const { startButton: startA, pauseButton: pauseA, remaining: remainingA } = controlsFor(cardA);
  await startA.click();

  const cardB = await addCountdown(page, "Countdown B", { s: 15 });
  const { startButton: startB, remaining: remainingB } = controlsFor(cardB);
  await startB.click();

  await page.waitForTimeout(3300);
  await expect(remainingA).toHaveText(clock(0, 0, 7));
  await expect(remainingB).toHaveText(clock(0, 0, 12));

  // Step 1: click Pause on Countdown A; its remaining time holds at
  // 00:00:07.
  await pauseA.click();
  await expect(remainingA).toHaveText(clock(0, 0, 7));

  // Step 2: after waiting 3 seconds, Countdown B's remaining time shows
  // 00:00:09, continuing to decrease.
  await page.waitForTimeout(3000);
  await expect(remainingB).toHaveText(clock(0, 0, 9));
  // Countdown A stays held at its paused value throughout.
  await expect(remainingA).toHaveText(clock(0, 0, 7));
});

test("TC-034 Resuming a paused countdown continues from where it stopped", async ({ page }) => {
  await page.goto("/");

  // Precondition: Countdown A is paused at remaining time 00:00:07
  // (duration 00:00:10).
  const card = await addCountdown(page, "Countdown A", { s: 10 });
  const { startButton, pauseButton, resumeButton, remaining } = controlsFor(card);
  await startButton.click();
  await page.waitForTimeout(3300);
  await expect(remaining).toHaveText(clock(0, 0, 7));
  await pauseButton.click();
  await expect(remaining).toHaveText(clock(0, 0, 7));

  // Step 1: click Resume; the countdown continues from 00:00:07.
  await resumeButton.click();
  await expect(remaining).toHaveText(clock(0, 0, 7));

  // Step 2: after waiting 3 seconds, the remaining time shows 00:00:04.
  await page.waitForTimeout(3300);
  await expect(remaining).toHaveText(clock(0, 0, 4));
});

test("TC-036 Resetting a running countdown returns it to its configured duration and stops it", async ({
  page,
}) => {
  await page.goto("/");

  // Precondition: Countdown A is running with remaining time 00:00:04
  // (configured duration 00:00:10).
  const card = await addCountdown(page, "Countdown A", { s: 10 });
  const { startButton, resetButton, remaining } = controlsFor(card);
  await startButton.click();
  await page.waitForTimeout(6300);
  await expect(remaining).toHaveText(clock(0, 0, 4));

  // Step 1: click Reset; the displayed remaining time returns to 00:00:10
  // and the countdown is stopped.
  await resetButton.click();
  await expect(remaining).toHaveText(clock(0, 0, 10));

  // Step 2: after waiting 5 seconds, the remaining time still shows
  // 00:00:10, confirming it is stopped.
  await page.waitForTimeout(5000);
  await expect(remaining).toHaveText(clock(0, 0, 10));
});

test("TC-037 Resetting a paused countdown returns it to its configured duration and stops it", async ({
  page,
}) => {
  await page.goto("/");

  // Precondition: Countdown A is paused at remaining time 00:00:07
  // (configured duration 00:00:10).
  const card = await addCountdown(page, "Countdown A", { s: 10 });
  const { startButton, pauseButton, resetButton, remaining } = controlsFor(card);
  await startButton.click();
  await page.waitForTimeout(3300);
  await expect(remaining).toHaveText(clock(0, 0, 7));
  await pauseButton.click();
  await expect(remaining).toHaveText(clock(0, 0, 7));

  // Step 1: click Reset; the displayed remaining time returns to 00:00:10
  // and the countdown is stopped.
  await resetButton.click();
  await expect(remaining).toHaveText(clock(0, 0, 10));
});

test("TC-038 Resetting one countdown does not affect another running countdown", async ({
  page,
}) => {
  await page.goto("/");

  // Precondition: Countdown A is running with remaining time 00:00:04
  // (configured duration 00:00:10), and Countdown B is running with
  // remaining time 00:00:09 (configured duration 00:00:15).
  const cardA = await addCountdown(page, "Countdown A", { s: 10 });
  const { startButton: startA, resetButton: resetA, remaining: remainingA } = controlsFor(cardA);
  await startA.click();

  const cardB = await addCountdown(page, "Countdown B", { s: 15 });
  const { startButton: startB, remaining: remainingB } = controlsFor(cardB);
  await startB.click();

  await page.waitForTimeout(6300);
  await expect(remainingA).toHaveText(clock(0, 0, 4));
  await expect(remainingB).toHaveText(clock(0, 0, 9));

  // Step 1: click Reset on Countdown A; its remaining time returns to
  // 00:00:10 and it stops.
  await resetA.click();
  await expect(remainingA).toHaveText(clock(0, 0, 10));

  // Step 2: after waiting 3 seconds, Countdown B's remaining time shows
  // 00:00:06, continuing to decrease unaffected.
  await page.waitForTimeout(3000);
  await expect(remainingB).toHaveText(clock(0, 0, 6));
  await expect(remainingA).toHaveText(clock(0, 0, 10));
});
