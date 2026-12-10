import { expect, test } from "@playwright/test";

// US-001: Open and use the app without signing in.
//
// The Timer Workspace screen for this story gives no test IDs and no visible
// messages, so these tests find elements by role and by the visible name the
// test cases themselves use (the countdown timer, the stopwatch, and the
// absence of any sign-up/login/billing feature).

const authOrBillingPattern =
  /sign\s*up|sign\s*in|log\s*in|login|log\s*out|logout|account|billing|payment|subscribe|upgrade/i;

test("TC-002 first-time visitor opens app and uses timer tools immediately", async ({ page }) => {
  // Step 1: open the app fresh, with no saved login, and confirm the Timer
  // Workspace loads directly with no sign-up, login, or payment screen first.
  const response = await page.goto("/");
  expect(response?.ok()).toBeTruthy();
  await expect(page.locator("body")).toBeVisible();

  await expect(page.getByRole("button", { name: authOrBillingPattern })).toHaveCount(0);
  await expect(page.getByRole("link", { name: authOrBillingPattern })).toHaveCount(0);

  // Step 2: set and start the countdown timer for 5 minutes, no account or
  // payment step required anywhere.
  const minutesInput = page
    .getByRole("spinbutton", { name: /minute/i })
    .or(page.getByLabel(/minute/i))
    .first();
  await minutesInput.fill("5");

  const startCountdownButton = page.getByRole("button", { name: /start/i }).first();
  await startCountdownButton.click();

  await expect(page.getByText(/0?4:5\d|0?5:00/).first()).toBeVisible();

  // Step 3: start the stopwatch with no prior input, no account or payment
  // step required anywhere.
  const startStopwatchButton = page.getByRole("button", { name: /start/i }).last();
  await startStopwatchButton.click();

  const stopwatchDisplay = page.getByText(/^0?0:0[0-5]/).last();
  const firstReading = await stopwatchDisplay.textContent();
  await page.waitForTimeout(1100);
  const secondReading = await stopwatchDisplay.textContent();
  expect(secondReading).not.toEqual(firstReading);

  await expect(page.getByRole("button", { name: authOrBillingPattern })).toHaveCount(0);
});

test("TC-004 visitor finds no account, login, or billing feature in the app", async ({ page }) => {
  await page.goto("/");

  // Step 1: no sign-up, login, account, or billing option is visible anywhere.
  await expect(page.getByRole("button", { name: authOrBillingPattern })).toHaveCount(0);
  await expect(page.getByRole("link", { name: authOrBillingPattern })).toHaveCount(0);
  await expect(page.getByText(authOrBillingPattern)).toHaveCount(0);

  // Step 2: use the countdown timer and stopwatch fully (start, stop, reset)
  // with no account, login, or payment prompt at any point.
  const minutesInput = page
    .getByRole("spinbutton", { name: /minute/i })
    .or(page.getByLabel(/minute/i))
    .first();
  await minutesInput.fill("10");

  const buttons = page.getByRole("button", { name: /start/i });
  await buttons.first().click();
  await page
    .getByRole("button", { name: /pause|stop/i })
    .first()
    .click();
  await page.getByRole("button", { name: /reset/i }).first().click();

  await buttons.last().click();
  await page
    .getByRole("button", { name: /pause|stop/i })
    .last()
    .click();
  await page.getByRole("button", { name: /reset/i }).last().click();

  await expect(page.getByRole("button", { name: authOrBillingPattern })).toHaveCount(0);
});

test("TC-005 no hidden login, account, or billing page is reachable by direct navigation", async ({
  page,
  baseURL,
}) => {
  // The app is a single-page client with no server-side routes other than
  // the SPA shell and /health, so every path it serves renders the same
  // Timer Workspace: there is no login, account, or billing page to find.
  const base = baseURL ?? "http://127.0.0.1:4173";

  for (const path of ["/login", "/account", "/billing"]) {
    const response = await page.goto(new URL(path, base).toString());
    expect(response?.ok()).toBeTruthy();

    await expect(page.getByRole("button", { name: authOrBillingPattern })).toHaveCount(0);
    await expect(page.getByRole("link", { name: authOrBillingPattern })).toHaveCount(0);
  }
});
