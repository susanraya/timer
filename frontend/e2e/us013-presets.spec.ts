import { expect, test, type Locator, type Page } from "@playwright/test";

// US-013: Save and reuse timer presets.
//
// The Timer Workspace screen for this story gives no test IDs and no
// visible messages, so these tests find the duration-entry form by the
// exact accessible names the earlier US-003/US-004/US-005/US-006 E2E tests
// for this screen use ("Label (optional)", "Hours", "Minutes", "Seconds"),
// and the "Save as preset" button by its accessible name. A saved preset is
// a list item (li) that carries its name and holds its own "Use" button, so
// it is never confused with a countdown card that was set up from it -- a
// countdown card is instead a list item that carries the same name but
// holds a Start/Pause/Resume button, the same way earlier E2E tests for
// this screen scope a countdown's own controls to the list item carrying
// its label. Deleting a preset asks for confirmation inline in its own row
// (a "Delete <name>?" prompt with "Delete" and "Keep" buttons), found the
// same way once that row no longer carries a "Use" button but now carries
// a "Keep" button instead.

function durationForm(page: Page) {
  return {
    labelInput: page.getByLabel("Label (optional)"),
    hoursInput: page.getByLabel("Hours"),
    minutesInput: page.getByLabel("Minutes"),
    secondsInput: page.getByLabel("Seconds"),
    savePresetButton: page.getByRole("button", { name: /save as preset/i }),
    addCountdownButton: page.getByRole("button", { name: /add countdown/i }),
    preview: page.getByTestId("duration-preview"),
  };
}

function clock(hours: number, minutes: number, seconds: number): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function configureDuration(
  page: Page,
  label: string,
  duration: { h?: number; m?: number; s?: number },
): Promise<void> {
  const { labelInput, hoursInput, minutesInput, secondsInput } = durationForm(page);
  await labelInput.fill(label);
  await hoursInput.fill(String(duration.h ?? 0));
  await minutesInput.fill(String(duration.m ?? 0));
  await secondsInput.fill(String(duration.s ?? 0));
}

async function saveCurrentDurationAsPreset(
  page: Page,
  name: string,
  duration: { h?: number; m?: number; s?: number },
): Promise<void> {
  await configureDuration(page, name, duration);
  await durationForm(page).savePresetButton.click();
}

// The preset's own row: carries its name and a "Use" button. Valid only
// before any action (such as starting a deletion) removes the "Use" button
// from that row.
function presetRow(page: Page, name: string): Locator {
  return page
    .locator("li")
    .filter({ hasText: name })
    .filter({ has: page.getByRole("button", { name: "Use" }) });
}

// The same preset row once a deletion has been started on it: it now
// carries a "Keep" button (and a confirming "Delete" button) instead of
// "Use".
function presetConfirmRow(page: Page, name: string): Locator {
  return page
    .locator("li")
    .filter({ hasText: name })
    .filter({ has: page.getByRole("button", { name: "Keep" }) });
}

async function deletePreset(page: Page, name: string): Promise<void> {
  await presetRow(page, name)
    .getByRole("button", { name: new RegExp(`delete preset ${escapeRegExp(name)}`, "i") })
    .click();
  await presetConfirmRow(page, name).getByRole("button", { name: "Delete" }).click();
}

// A countdown card set up from a preset: a list item carrying the same
// name as the preset, but holding one of the countdown's own run controls
// instead of "Use" -- so a preset row and the countdown card it produced,
// which share the same name, are never confused with one another.
function countdownCard(page: Page, label: string): Locator {
  return page
    .locator("li")
    .filter({ hasText: label })
    .filter({ has: page.getByRole("button", { name: /^(start|pause|resume)$/i }) });
}

function countdownControlsFor(card: Locator) {
  return {
    startButton: card.getByRole("button", { name: "Start" }),
    pauseButton: card.getByRole("button", { name: "Pause" }),
    remaining: card.getByText(/^\d\d:\d\d:\d\d$/),
  };
}

test("TC-083 Save a configured duration as a preset", async ({ page }) => {
  // Precondition: the app is freshly opened with no presets saved in this
  // (isolated) browser context.
  const response = await page.goto("/");
  expect(response?.ok()).toBeTruthy();
  await expect(page.getByText("No presets saved")).toBeVisible();

  // Step 1: the Timer Workspace loads with a countdown ready to configure.
  const { preview } = durationForm(page);
  await expect(preview).toBeVisible();

  // Step 2: enter hours 0, minutes 25, seconds 0; the countdown shows a
  // configured duration of 25:00.
  await configureDuration(page, "Focus 25", { m: 25 });
  await expect(preview).toContainText(clock(0, 25, 0));

  // Step 3: save the configured duration as a preset named Focus 25; a
  // preset named Focus 25 appears in the list of presets, with duration
  // 25:00.
  await durationForm(page).savePresetButton.click();

  const row = presetRow(page, "Focus 25");
  await expect(row).toBeVisible();
  await expect(row.getByText(clock(0, 25, 0))).toBeVisible();
});

test("TC-084 Saved preset persists after reloading the page", async ({ page }) => {
  await page.goto("/");

  // Precondition: a preset named Focus 25 with duration 25:00 has been
  // saved.
  await saveCurrentDurationAsPreset(page, "Focus 25", { m: 25 });
  await expect(presetRow(page, "Focus 25")).toBeVisible();

  // Step 1: reload the page in the same browser; the Timer Workspace
  // reloads.
  const response = await page.reload();
  expect(response?.ok()).toBeTruthy();

  // Step 2: open the list of presets; the preset Focus 25 with duration
  // 25:00 is still present.
  const row = presetRow(page, "Focus 25");
  await expect(row).toBeVisible();
  await expect(row.getByText(clock(0, 25, 0))).toBeVisible();
});

test("TC-086 Selecting a saved preset loads its duration ready to start", async ({ page }) => {
  await page.goto("/");

  // Precondition: two presets are saved: Focus 25 with duration 25:00 and
  // Short Break with duration 5:00.
  await saveCurrentDurationAsPreset(page, "Focus 25", { m: 25 });
  await saveCurrentDurationAsPreset(page, "Short Break", { m: 5 });
  await expect(presetRow(page, "Focus 25")).toBeVisible();
  await expect(presetRow(page, "Short Break")).toBeVisible();

  // Step 1: open the list of presets and select Short Break; a countdown
  // is set up showing a configured duration of 5:00.
  await presetRow(page, "Short Break").getByRole("button", { name: "Use" }).click();

  const card = countdownCard(page, "Short Break");
  await expect(card).toBeVisible();
  const { startButton, remaining } = countdownControlsFor(card);
  await expect(remaining).toHaveText(clock(0, 5, 0));
  await expect(startButton).toBeVisible();

  // Step 2: check that the countdown has not started yet; it remains
  // stopped and ready to start at 5:00.
  await page.waitForTimeout(1100);
  await expect(remaining).toHaveText(clock(0, 5, 0));
  await expect(startButton).toBeVisible();
});

test("TC-087 Selecting a preset replaces an unsaved manually entered duration", async ({
  page,
}) => {
  await page.goto("/");

  // Precondition: a preset named Focus 25 with duration 25:00 is saved.
  await saveCurrentDurationAsPreset(page, "Focus 25", { m: 25 });

  // Step 1: enter hours 0, minutes 10, seconds 0 for a new countdown
  // without saving it; the countdown shows a configured duration of 10:00.
  const { minutesInput, preview } = durationForm(page);
  await minutesInput.fill("10");
  await expect(preview).toContainText(clock(0, 10, 0));
  await expect(page.locator("li").filter({ hasText: "10:00" })).toHaveCount(0);

  // Step 2: select the preset Focus 25 from the list of presets; the
  // countdown's configured duration changes to 25:00 instead of the
  // previously entered 10:00, ready to start.
  await presetRow(page, "Focus 25").getByRole("button", { name: "Use" }).click();

  const { hoursInput, secondsInput } = durationForm(page);
  await expect(hoursInput).toHaveValue("0");
  await expect(minutesInput).toHaveValue("25");
  await expect(secondsInput).toHaveValue("0");
  await expect(preview).toContainText(clock(0, 25, 0));

  const card = countdownCard(page, "Focus 25");
  await expect(card).toBeVisible();
  await expect(countdownControlsFor(card).remaining).toHaveText(clock(0, 25, 0));
});

test("TC-089 Delete a saved preset", async ({ page }) => {
  await page.goto("/");

  // Precondition: a preset named Focus 25 with duration 25:00 is saved.
  await saveCurrentDurationAsPreset(page, "Focus 25", { m: 25 });
  await expect(presetRow(page, "Focus 25")).toBeVisible();

  // Step 1: open the list of presets and delete the preset Focus 25; it no
  // longer appears in the list.
  await deletePreset(page, "Focus 25");

  await expect(page.locator("li").filter({ hasText: "Focus 25" })).toHaveCount(0);
  await expect(page.getByText("No presets saved")).toBeVisible();
});

test("TC-090 Deleting a preset does not affect a countdown already set up from it", async ({
  page,
}) => {
  await page.goto("/");

  // Precondition: a preset named Focus 25 with duration 25:00 is saved.
  await saveCurrentDurationAsPreset(page, "Focus 25", { m: 25 });

  // Step 1: select the preset Focus 25 to set up a countdown; a countdown
  // is configured with duration 25:00.
  await presetRow(page, "Focus 25").getByRole("button", { name: "Use" }).click();
  const card = countdownCard(page, "Focus 25");
  const { startButton, remaining } = countdownControlsFor(card);
  await expect(remaining).toHaveText(clock(0, 25, 0));

  // Step 2: open the list of presets and delete the preset Focus 25; the
  // preset Focus 25 is removed from the list of presets.
  await deletePreset(page, "Focus 25");
  await expect(presetRow(page, "Focus 25")).toHaveCount(0);

  // Step 3: check the countdown that was already set up; it still shows
  // duration 25:00 and remains usable (it can still be started).
  await expect(remaining).toHaveText(clock(0, 25, 0));
  await startButton.click();
  await page.waitForTimeout(1300);
  await expect(remaining).not.toHaveText(clock(0, 25, 0));
});

test("TC-092 Preset list shows an empty state after all presets are deleted", async ({ page }) => {
  await page.goto("/");

  // Precondition: exactly one preset named Focus 25 with duration 25:00 is
  // saved.
  await saveCurrentDurationAsPreset(page, "Focus 25", { m: 25 });
  await expect(presetRow(page, "Focus 25")).toBeVisible();

  // Step 1: open the list of presets and delete the preset Focus 25; the
  // preset Focus 25 is removed.
  await deletePreset(page, "Focus 25");

  // Step 2: look at the list of presets; it shows no presets and no errors
  // appear, and the workspace remains usable.
  await expect(page.getByText("No presets saved")).toBeVisible();
  await expect(page.locator("li").filter({ hasText: "Focus 25" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Presets" })).toBeVisible();
  await expect(durationForm(page).preview).toBeVisible();
});
