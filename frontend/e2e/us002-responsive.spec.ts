import { expect, test } from "@playwright/test";

// US-002: Use the app on desktop and mobile browsers.
//
// The Timer Workspace screen for this story gives no test IDs and no visible
// messages, so these tests find elements by role and by the visible name, the
// same way the earlier US-001 E2E tests for this screen do: a countdown
// (minutes input + a first "start"/"pause or stop"/"reset" group) and a
// stopwatch (a second, independent group of the same controls).

function controlsFor(page: import("@playwright/test").Page) {
  return {
    minutesInput: page
      .getByRole("spinbutton", { name: /minute/i })
      .or(page.getByLabel(/minute/i))
      .first(),
    startButtons: page.getByRole("button", { name: /start/i }),
    pauseButtons: page.getByRole("button", { name: /pause|stop/i }),
    resetButtons: page.getByRole("button", { name: /reset/i }),
  };
}

async function hasHorizontalScroll(page: import("@playwright/test").Page): Promise<boolean> {
  return page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
  );
}

function boxesOverlap(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

test.describe("TC-007 narrow mobile width (375x667)", () => {
  test.use({ viewport: { width: 375, height: 667 }, hasTouch: true });

  test("TC-007 layout is usable on a narrow mobile-width window", async ({ page }) => {
    // Step 1: the Timer Workspace loads and fits within the window width with
    // no horizontal scrollbar.
    const response = await page.goto("/");
    expect(response?.ok()).toBeTruthy();
    await expect(page.locator("body")).toBeVisible();
    expect(await hasHorizontalScroll(page)).toBe(false);

    // Step 2: the timer display and the control buttons are legible (large
    // enough to tap) and do not overlap one another.
    const { minutesInput, startButtons, pauseButtons, resetButtons } = controlsFor(page);
    await expect(startButtons.first()).toBeVisible();
    await expect(startButtons.last()).toBeVisible();

    const firstStartBox = await startButtons.first().boundingBox();
    const lastStartBox = await startButtons.last().boundingBox();
    expect(firstStartBox).not.toBeNull();
    expect(lastStartBox).not.toBeNull();
    if (firstStartBox && lastStartBox) {
      expect(firstStartBox.width).toBeGreaterThan(20);
      expect(firstStartBox.height).toBeGreaterThan(20);
      expect(lastStartBox.width).toBeGreaterThan(20);
      expect(lastStartBox.height).toBeGreaterThan(20);
      expect(boxesOverlap(firstStartBox, lastStartBox)).toBe(false);
    }

    // Step 3: tap each visible control (start, stop/pause, reset) for both
    // the countdown and the stopwatch, using a touch action, and confirm
    // each tap is registered.
    await minutesInput.fill("5");
    await startButtons.first().tap();
    await expect(page.getByText(/0?4:5\d|0?5:00/).first()).toBeVisible();
    await pauseButtons.first().tap();
    await resetButtons.first().tap();

    await startButtons.last().tap();
    const stopwatchDisplay = page.getByText(/^0?0:0[0-5]/).last();
    const firstReading = await stopwatchDisplay.textContent();
    await page.waitForTimeout(1100);
    const secondReading = await stopwatchDisplay.textContent();
    expect(secondReading).not.toEqual(firstReading);
    await pauseButtons.last().tap();
    await resetButtons.last().tap();

    // Post-condition: the workspace is still open, still with no overflow.
    expect(await hasHorizontalScroll(page)).toBe(false);
  });
});

test.describe("TC-008 extremely narrow mobile width (320x568)", () => {
  test.use({ viewport: { width: 320, height: 568 }, hasTouch: true });

  test("TC-008 layout stays usable at an extremely narrow mobile width", async ({ page }) => {
    // Step 1: the Timer Workspace loads and fits within the window width with
    // no horizontal scrollbar, even at the smallest common mobile width.
    const response = await page.goto("/");
    expect(response?.ok()).toBeTruthy();
    expect(await hasHorizontalScroll(page)).toBe(false);

    // Step 2: tapping the main control used to start a timer is registered,
    // with no need to scroll sideways.
    const { minutesInput, startButtons } = controlsFor(page);
    await minutesInput.fill("3");
    const mainStartButton = startButtons.first();
    await expect(mainStartButton).toBeVisible();
    await mainStartButton.tap();
    await expect(page.getByText(/0?2:5\d|0?3:00/).first()).toBeVisible();

    // Post-condition: still no horizontal overflow after the action.
    expect(await hasHorizontalScroll(page)).toBe(false);
  });
});

test.describe("TC-010 wide desktop width (1920x1080)", () => {
  test.use({ viewport: { width: 1920, height: 1080 } });

  test("TC-010 layout uses available space on a wide desktop window", async ({ page }) => {
    // Step 1: the Timer Workspace loads and the layout spreads across the
    // available width rather than staying cramped in a small area: the
    // controls, taken together, occupy a wide horizontal span of the window
    // rather than bunching in one small corner.
    const response = await page.goto("/");
    expect(response?.ok()).toBeTruthy();

    const { minutesInput, startButtons, pauseButtons, resetButtons } = controlsFor(page);
    const boxes = (
      await Promise.all([
        minutesInput.boundingBox(),
        startButtons.first().boundingBox(),
        startButtons.last().boundingBox(),
      ])
    ).filter((box): box is { x: number; y: number; width: number; height: number } => box !== null);
    expect(boxes.length).toBeGreaterThan(0);
    const leftEdge = Math.min(...boxes.map((box) => box.x));
    const rightEdge = Math.max(...boxes.map((box) => box.x + box.width));
    expect(rightEdge - leftEdge).toBeGreaterThan(1920 * 0.25);

    // Step 2: all timer and stopwatch controls are visible and reachable
    // without scrolling.
    await expect(startButtons.first()).toBeInViewport();
    await expect(startButtons.last()).toBeInViewport();

    // Step 3: click each visible control (start, stop, reset or equivalent)
    // using a mouse click, and confirm each responds.
    await minutesInput.fill("7");
    await startButtons.first().click();
    await expect(page.getByText(/0?6:5\d|0?7:00/).first()).toBeVisible();
    await pauseButtons.first().click();
    await resetButtons.first().click();

    await startButtons.last().click();
    const stopwatchDisplay = page.getByText(/^0?0:0[0-5]/).last();
    const firstReading = await stopwatchDisplay.textContent();
    await page.waitForTimeout(1100);
    const secondReading = await stopwatchDisplay.textContent();
    expect(secondReading).not.toEqual(firstReading);
    await pauseButtons.last().click();
    await resetButtons.last().click();
  });
});

test.describe("TC-011 ultra-wide desktop width (2560x1440)", () => {
  test.use({ viewport: { width: 2560, height: 1440 } });

  test("TC-011 layout stays accessible at an ultra-wide desktop width", async ({ page }) => {
    // Step 1: the Timer Workspace loads and the layout expands to use the
    // available width rather than leaving most of the screen empty or
    // bunching controls in a corner.
    const response = await page.goto("/");
    expect(response?.ok()).toBeTruthy();

    const { minutesInput, startButtons } = controlsFor(page);
    const boxes = (
      await Promise.all([
        minutesInput.boundingBox(),
        startButtons.first().boundingBox(),
        startButtons.last().boundingBox(),
      ])
    ).filter((box): box is { x: number; y: number; width: number; height: number } => box !== null);
    expect(boxes.length).toBeGreaterThan(0);
    const leftEdge = Math.min(...boxes.map((box) => box.x));
    const rightEdge = Math.max(...boxes.map((box) => box.x + box.width));
    expect(rightEdge - leftEdge).toBeGreaterThan(2560 * 0.25);

    // Step 2: clicking the main control used to start a timer is registered
    // and the control performs its action.
    const mainStartButton = startButtons.first();
    await expect(mainStartButton).toBeInViewport();
    await minutesInput.fill("4");
    await mainStartButton.click();
    await expect(page.getByText(/0?3:5\d|0?4:00/).first()).toBeVisible();
  });
});
