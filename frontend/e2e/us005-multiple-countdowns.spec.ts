import { expect, test, type Locator, type Page } from "@playwright/test";

// US-005: Run several countdowns at once.
//
// The Timer Workspace screen for this story gives no test IDs and no visible
// messages, so these tests find the "add a countdown" form by the exact
// accessible names the app's own component tests use for it ("Label
// (optional)", "Hours", "Minutes", "Seconds", and an "Add countdown" button),
// and each added countdown by the list item (li) that carries the label it
// was given, the same way the US-004 E2E tests for this screen do. Each
// countdown's own Start/Pause/Resume/Reset buttons and its remaining-time
// text (an exact HH:MM:SS clock, e.g. "00:00:10") are found scoped to that
// list item, so several countdowns running at once never get confused with
// one another. Removing a countdown is done through its own "Remove
// <label>" button followed by the "Yes, remove" confirmation, the same
// accessible names the app's own component tests use for that flow.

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

async function removeCountdown(page: Page, card: Locator, label: string): Promise<void> {
  await card.getByRole("button", { name: new RegExp(`remove ${label}`, "i") }).click();
  await page.getByRole("button", { name: "Yes, remove" }).click();
}

test("TC-059 Two countdowns run independently at the same time", async ({ page }) => {
  await page.goto("/");

  // Precondition: the Timer Workspace is open with no countdowns configured.

  // Step 1: configure and start Countdown A at 00:00:10; it begins counting
  // down from 10 seconds.
  const cardA = await addCountdown(page, "Countdown A", { s: 10 });
  const { startButton: startA, remaining: remainingA } = controlsFor(cardA);
  await expect(remainingA).toHaveText(clock(0, 0, 10));
  await startA.click();
  await expect(remainingA).toHaveText(clock(0, 0, 10));

  // Step 2: while Countdown A is running, configure and start Countdown B
  // at 00:00:20; it begins counting down from 20 seconds, independently of
  // Countdown A.
  const cardB = await addCountdown(page, "Countdown B", { s: 20 });
  const { startButton: startB, remaining: remainingB } = controlsFor(cardB);
  await expect(remainingB).toHaveText(clock(0, 0, 20));
  await startB.click();
  await expect(remainingB).toHaveText(clock(0, 0, 20));

  // Step 3: after 5 seconds, Countdown A shows about 5 seconds remaining and
  // Countdown B shows about 15 seconds remaining, each having decreased
  // independently and at the same time.
  await page.waitForTimeout(5300);
  await expect(remainingA).toHaveText(clock(0, 0, 5));
  await expect(remainingB).toHaveText(clock(0, 0, 15));

  // Post-condition: both countdowns remain in the workspace and keep
  // running.
  await expect(cardA).toBeVisible();
  await expect(cardB).toBeVisible();
});

test("TC-060 Pausing or resetting one countdown does not affect others", async ({ page }) => {
  await page.goto("/");

  // Precondition: three countdowns are configured and running: Countdown A
  // at 00:00:30, Countdown B at 00:01:00, Countdown C at 00:02:00.
  const cardA = await addCountdown(page, "Countdown A", { s: 30 });
  const cardB = await addCountdown(page, "Countdown B", { m: 1 });
  const cardC = await addCountdown(page, "Countdown C", { m: 2 });

  const { startButton: startA, resetButton: resetA, remaining: remainingA } = controlsFor(cardA);
  const { startButton: startB, pauseButton: pauseB, remaining: remainingB } = controlsFor(cardB);
  const { startButton: startC, remaining: remainingC } = controlsFor(cardC);

  await startA.click();
  await startB.click();
  await startC.click();

  // Step 1: after 5 seconds, all three show about 5 seconds less remaining
  // time than when they started.
  await page.waitForTimeout(5300);
  await expect(remainingA).toHaveText(clock(0, 0, 25));
  await expect(remainingB).toHaveText(clock(0, 0, 55));
  await expect(remainingC).toHaveText(clock(0, 1, 55));

  // Step 2: pause Countdown B; its remaining time stops decreasing and
  // holds at its current value.
  await pauseB.click();
  await expect(remainingB).toHaveText(clock(0, 0, 55));

  // Step 3: after 5 more seconds, Countdown A and Countdown C continue
  // decreasing further, while Countdown B's remaining time is unchanged.
  await page.waitForTimeout(5300);
  await expect(remainingA).toHaveText(clock(0, 0, 20));
  await expect(remainingC).toHaveText(clock(0, 1, 50));
  await expect(remainingB).toHaveText(clock(0, 0, 55));

  // Step 4: reset Countdown A; it returns to its configured starting
  // duration of 00:00:30 and stops, while Countdown C keeps running and
  // Countdown B remains paused at its held value.
  await resetA.click();
  await expect(remainingA).toHaveText(clock(0, 0, 30));
  await expect(remainingC).toHaveText(clock(0, 1, 50));
  await expect(remainingB).toHaveText(clock(0, 0, 55));

  // Post-condition: Countdown C continues running, Countdown B stays
  // paused at its held value, and Countdown A is stopped at its starting
  // duration.
  await page.waitForTimeout(3000);
  await expect(remainingC).not.toHaveText(clock(0, 1, 50));
  await expect(remainingB).toHaveText(clock(0, 0, 55));
  await expect(remainingA).toHaveText(clock(0, 0, 30));
});

test("TC-061 Removing one countdown leaves the others unaffected", async ({ page }) => {
  await page.goto("/");

  // Precondition: two countdowns are configured and running: Countdown A at
  // 00:01:00, Countdown B at 00:00:45.
  const cardA = await addCountdown(page, "Countdown A", { m: 1 });
  const cardB = await addCountdown(page, "Countdown B", { s: 45 });

  const { startButton: startA, remaining: remainingA } = controlsFor(cardA);
  const { startButton: startB, remaining: remainingB } = controlsFor(cardB);

  await startA.click();
  await startB.click();

  // Step 1: after 5 seconds, both show about 5 seconds less remaining time
  // than when they started.
  await page.waitForTimeout(5300);
  await expect(remainingA).toHaveText(clock(0, 0, 55));
  await expect(remainingB).toHaveText(clock(0, 0, 40));

  // Step 2: remove Countdown A from the workspace; it is no longer shown.
  await removeCountdown(page, cardA, "Countdown A");
  await expect(page.locator("li").filter({ hasText: "Countdown A" })).toHaveCount(0);

  // Step 3: observe Countdown B for 5 more seconds; it continues counting
  // down normally, decreasing a further 5 seconds, unaffected by the
  // removal.
  await page.waitForTimeout(5300);
  await expect(remainingB).toHaveText(clock(0, 0, 35));

  // Post-condition: only Countdown B remains in the workspace and continues
  // running.
  await expect(cardB).toBeVisible();
  await expect(page.locator("li").filter({ hasText: "Countdown A" })).toHaveCount(0);
});
