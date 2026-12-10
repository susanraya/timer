import { expect, test, type Locator, type Page } from "@playwright/test";

// US-006: Label each countdown.
//
// The Timer Workspace screen for this story gives no test IDs and no
// visible messages, so these tests find the "add a countdown" form by the
// exact accessible names the app's own component tests use for it ("Label
// (optional)", "Hours", "Minutes", "Seconds", and an "Add countdown"
// button), the same way the US-004 and US-005 E2E tests for this screen do,
// and each added countdown by the list item (li) that carries the label it
// was given (or, for an unlabeled one, by its position in the list, newest
// last). Each countdown's own Start/Pause/Resume/Reset buttons and its
// remaining-time text (an exact HH:MM:SS clock, e.g. "00:05:00") are found
// scoped to that list item, so several countdowns on screen at once never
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
  if (label) {
    await labelInput.fill(label);
  }
  await hoursInput.fill(String(duration.h ?? 0));
  await minutesInput.fill(String(duration.m ?? 0));
  await secondsInput.fill(String(duration.s ?? 0));
  await addButton.click();

  const card = label ? page.locator("li").filter({ hasText: label }) : page.locator("li").last();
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

test("TC-050 Entered label is shown with its countdown", async ({ page }) => {
  await page.goto("/");

  // Precondition / Step 1: the Timer Workspace loads with no countdowns
  // present.
  await expect(page.locator("li")).toHaveCount(0);

  // Step 2: add a new countdown with no label entered; it appears with no
  // label shown yet.
  const card = await addCountdown(page, "", {});
  await expect(card).not.toContainText("Workout");

  // Step 3: enter the label "Workout" for the countdown; the label is now
  // shown with that countdown.
  const { labelInput } = addForm(page);
  await labelInput.fill("Workout");
  await expect(card).toContainText("Workout");

  // Step 4: set the countdown duration to 00:05:00 and start it; it runs
  // and the label "Workout" remains shown with it.
  const { minutesInput } = addForm(page);
  await minutesInput.fill("5");
  const { startButton, remaining } = controlsFor(card);
  await startButton.click();
  await expect(remaining).toHaveText(clock(0, 5, 0));
  await expect(card).toContainText("Workout");

  // Post-condition: the countdown keeps running, still showing the label.
  await page.waitForTimeout(1200);
  await expect(card).toContainText("Workout");
});

test("TC-051 Labels correctly match their own countdown among several", async ({ page }) => {
  await page.goto("/");

  // Precondition: the Timer Workspace is open with no countdowns present.
  await expect(page.locator("li")).toHaveCount(0);

  // Step 1: add a countdown and enter the label "Tea Timer" for it; that
  // label is shown with the first countdown.
  const cardTea = await addCountdown(page, "Tea Timer", { m: 3 });
  await expect(cardTea).toContainText("Tea Timer");

  // Step 2: add a second countdown and enter a different label, "Workout",
  // for it; that label is shown with the second countdown.
  const cardWorkout = await addCountdown(page, "Workout", { m: 5 });
  await expect(cardWorkout).toContainText("Workout");

  // Step 3: review both countdowns; each shows only its own label, with no
  // mix-up.
  await expect(cardTea).toContainText("Tea Timer");
  await expect(cardTea).not.toContainText("Workout");
  await expect(cardWorkout).toContainText("Workout");
  await expect(cardWorkout).not.toContainText("Tea Timer");

  // Post-condition: both countdowns remain on screen with their own
  // distinct labels shown.
  await expect(cardTea).toBeVisible();
  await expect(cardWorkout).toBeVisible();
  await expect(cardTea).toContainText("Tea Timer");
  await expect(cardWorkout).toContainText("Workout");
});

test("TC-052 Unlabeled countdowns still work and are distinguishable", async ({ page }) => {
  await page.goto("/");

  // Precondition / Step 1: the Timer Workspace loads with no countdowns
  // present.
  await expect(page.locator("li")).toHaveCount(0);

  // Step 2: add a countdown, set its duration to 00:05:00, and enter no
  // label; it appears and is ready to run, with no label shown.
  const cardA = await addCountdown(page, "", { m: 5 });
  const controlsA = controlsFor(cardA);
  await expect(controlsA.remaining).toHaveText(clock(0, 5, 0));
  await expect(controlsA.startButton).toBeVisible();

  // Step 3: add a second countdown, set a different duration, 00:10:00,
  // and enter no label; it appears separately from the first, each with
  // its own configured duration and no label.
  const cardB = await addCountdown(page, "", { m: 10 });
  const controlsB = controlsFor(cardB);
  await expect(controlsB.remaining).toHaveText(clock(0, 10, 0));
  await expect(controlsA.remaining).toHaveText(clock(0, 5, 0));

  // Step 4: start both countdowns; they run independently, each showing
  // its own remaining time counting down from its own configured duration,
  // so they remain distinguishable from one another.
  await controlsA.startButton.click();
  await controlsB.startButton.click();
  await expect(controlsA.remaining).toHaveText(clock(0, 5, 0));
  await expect(controlsB.remaining).toHaveText(clock(0, 10, 0));

  await page.waitForTimeout(1300);
  await expect(controlsA.remaining).toHaveText(clock(0, 4, 59));
  await expect(controlsB.remaining).toHaveText(clock(0, 9, 59));

  // Post-condition: both unlabeled countdowns continue counting down
  // independently.
  await page.waitForTimeout(1000);
  await expect(controlsA.remaining).toHaveText(clock(0, 4, 58));
  await expect(controlsB.remaining).toHaveText(clock(0, 9, 58));
});
