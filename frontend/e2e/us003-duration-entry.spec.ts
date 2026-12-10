import { expect, test, type Page } from "@playwright/test";

// US-003: Set a countdown duration in hours, minutes and seconds.
//
// The Timer Workspace screen for this story gives no test IDs and no visible
// messages, so these tests find the duration fields by role and by the
// visible name ("hour"/"minute"/"second"), the same way the earlier US-001
// and US-002 E2E tests for this screen find the minutes input and the start/
// pause/reset controls.

function durationControls(page: Page) {
  return {
    hoursInput: page
      .getByRole("spinbutton", { name: /hour/i })
      .or(page.getByLabel(/hour/i))
      .first(),
    minutesInput: page
      .getByRole("spinbutton", { name: /minute/i })
      .or(page.getByLabel(/minute/i))
      .first(),
    secondsInput: page
      .getByRole("spinbutton", { name: /second/i })
      .or(page.getByLabel(/second/i))
      .first(),
    startButtons: page.getByRole("button", { name: /start/i }),
  };
}

test("TC-019 enter hours, minutes and seconds and see the total configured duration", async ({
  page,
}) => {
  // Step 1: the Timer Workspace loads with the hours, minutes and seconds
  // fields visible, each showing 0.
  const response = await page.goto("/");
  expect(response?.ok()).toBeTruthy();

  const { hoursInput, minutesInput, secondsInput } = durationControls(page);
  await expect(hoursInput).toBeVisible();
  await expect(minutesInput).toBeVisible();
  await expect(secondsInput).toBeVisible();
  await expect(hoursInput).toHaveValue("0");
  await expect(minutesInput).toHaveValue("0");
  await expect(secondsInput).toHaveValue("0");

  // Step 2: enter 1 hour, 30 minutes and 15 seconds; each field displays the
  // value just entered.
  await hoursInput.fill("1");
  await minutesInput.fill("30");
  await secondsInput.fill("15");
  await secondsInput.press("Tab");

  await expect(hoursInput).toHaveValue("1");
  await expect(minutesInput).toHaveValue("30");
  await expect(secondsInput).toHaveValue("15");

  // Step 3: the displayed countdown duration shows the total of 01:30:15,
  // ready to start.
  await expect(page.getByText(/0?1:30:15/).first()).toBeVisible();
});

test("TC-021 seconds value of 60 or more is normalised into minutes", async ({ page }) => {
  // Step 1: the Timer Workspace loads with all duration fields showing 0.
  const response = await page.goto("/");
  expect(response?.ok()).toBeTruthy();

  const { minutesInput, secondsInput } = durationControls(page);
  await expect(secondsInput).toHaveValue("0");
  await expect(minutesInput).toHaveValue("0");

  // Step 2: enter 75 into the seconds field and confirm the entry; the
  // seconds field no longer shows 75.
  await secondsInput.fill("75");
  await secondsInput.press("Tab");
  await expect(secondsInput).not.toHaveValue("75");

  // Step 3: after confirming, the minutes field shows 1 and the seconds
  // field shows 15.
  await expect(minutesInput).toHaveValue("1");
  await expect(secondsInput).toHaveValue("15");
});

test("TC-022 minutes value of 60 or more is normalised into hours", async ({ page }) => {
  // Step 1: the Timer Workspace loads with all duration fields showing 0.
  const response = await page.goto("/");
  expect(response?.ok()).toBeTruthy();

  const { hoursInput, minutesInput } = durationControls(page);
  await expect(hoursInput).toHaveValue("0");
  await expect(minutesInput).toHaveValue("0");

  // Step 2: enter 65 into the minutes field and confirm the entry; the
  // minutes field no longer shows 65.
  await minutesInput.fill("65");
  await minutesInput.press("Tab");
  await expect(minutesInput).not.toHaveValue("65");

  // Step 3: after confirming, the hours field shows 1 and the minutes field
  // shows 5.
  await expect(hoursInput).toHaveValue("1");
  await expect(minutesInput).toHaveValue("5");
});

test("TC-023 negative seconds value is rejected or normalised to zero", async ({ page }) => {
  // Step 1: the Timer Workspace loads with all duration fields showing 0.
  const response = await page.goto("/");
  expect(response?.ok()).toBeTruthy();

  const { secondsInput } = durationControls(page);
  await expect(secondsInput).toHaveValue("0");

  // Step 2: enter -5 into the seconds field and confirm the entry; the
  // seconds field no longer shows -5.
  await secondsInput.fill("-5");
  await secondsInput.press("Tab");
  await expect(secondsInput).not.toHaveValue("-5");

  // Step 3: after confirming, the seconds field shows 0, not a negative
  // number.
  await expect(secondsInput).toHaveValue("0");
});

test("TC-024 negative minutes value is rejected or normalised to zero", async ({ page }) => {
  // Step 1: the Timer Workspace loads with all duration fields showing 0.
  const response = await page.goto("/");
  expect(response?.ok()).toBeTruthy();

  const { minutesInput } = durationControls(page);
  await expect(minutesInput).toHaveValue("0");

  // Step 2: enter -10 into the minutes field and confirm the entry; the
  // minutes field no longer shows -10.
  await minutesInput.fill("-10");
  await minutesInput.press("Tab");
  await expect(minutesInput).not.toHaveValue("-10");

  // Step 3: after confirming, the minutes field shows 0, not a negative
  // number.
  await expect(minutesInput).toHaveValue("0");
});

test("TC-026 timer does not start when hours, minutes and seconds are all zero", async ({
  page,
}) => {
  // Step 1: the Timer Workspace loads with the hours, minutes and seconds
  // fields all visible, showing 0.
  const response = await page.goto("/");
  expect(response?.ok()).toBeTruthy();

  const { hoursInput, minutesInput, secondsInput, startButtons } = durationControls(page);
  await expect(hoursInput).toHaveValue("0");
  await expect(minutesInput).toHaveValue("0");
  await expect(secondsInput).toHaveValue("0");

  // Step 2: try to start the timer without changing any field; the timer
  // does not begin counting down.
  await startButtons.first().click();
  await page.waitForTimeout(1100);
  await expect(hoursInput).toHaveValue("0");
  await expect(minutesInput).toHaveValue("0");
  await expect(secondsInput).toHaveValue("0");
  await expect(page.getByText(/^0?0:00:00$/).first()).toBeVisible();

  // Step 3: a message indicates that a non-zero duration is needed before
  // the timer can start.
  await expect(
    page
      .getByText(
        /(enter|set|needs?|requires?).{0,40}(duration|time).{0,40}(greater than|more than|non-?zero|0)|duration.{0,40}(can('|')?t be|cannot be|must be).{0,20}zero/i,
      )
      .first(),
  ).toBeVisible();
});
