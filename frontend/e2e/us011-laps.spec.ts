import { expect, test, type Locator, type Page } from "@playwright/test";

// US-011: Record lap times.
//
// The Timer Workspace screen for this story gives no test IDs and no visible
// messages. As established by the US-010 stopwatch tests for this same
// screen, the stopwatch's own Start/Pause/Resume/Reset controls are the last
// such group on the page (the countdown's own group comes first), so they
// are found with .last(). The stopwatch also has exactly one "Lap" button
// on the whole page, and exactly one table on the whole page: the lap list,
// whose rows (one per recorded lap) hold the lap number, its split time and
// the running total at the time it was recorded. The stopwatch's own
// elapsed-time reading is not inside that table, so it is found as the last
// time-shaped text on the page that is not a descendant of the table -- this
// stays correct however many laps pile up below it.
//
// The clock format itself is not assumed to be one particular shape: a
// reading is parsed into seconds from either an "H:MM:SS" or an
// "MM:SS.ss"-style display, so the same helper reads both the overall
// elapsed time and each lap's split/total cells.

const TIME_RE = /^\d{1,2}:\d{2}(?::\d{2})?(?:\.\d{2})?$/;

function parseSeconds(text: string): number {
  const trimmed = text.trim();
  const match = trimmed.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.(\d{2}))?$/);
  if (!match) {
    throw new Error(`Unrecognised time reading: "${text}"`);
  }
  const fraction = match[4] ? Number(match[4]) / 100 : 0;
  if (match[3] !== undefined) {
    // H:MM:SS
    return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]) + fraction;
  }
  // MM:SS(.ss)
  return Number(match[1]) * 60 + Number(match[2]) + fraction;
}

function stopwatchControls(page: Page) {
  return {
    startButton: page.getByRole("button", { name: "Start" }).last(),
    pauseButton: page.getByRole("button", { name: "Pause" }).last(),
    resumeButton: page.getByRole("button", { name: "Resume" }).last(),
    resetButton: page.getByRole("button", { name: "Reset" }).last(),
    lapButton: page.getByRole("button", { name: "Lap" }),
    elapsed: page.getByText(TIME_RE).locator("xpath=self::*[not(ancestor::table)]").last(),
    lapRows: page.locator("table tbody tr"),
  };
}

async function elapsedSeconds(elapsed: Locator): Promise<number> {
  return parseSeconds((await elapsed.textContent()) ?? "");
}

async function lapTotalSeconds(lapRows: Locator, index: number): Promise<number> {
  const text = await lapRows.nth(index).locator("td").last().textContent();
  return parseSeconds(text ?? "");
}

async function lapSplitSeconds(lapRows: Locator, index: number): Promise<number> {
  const text = await lapRows.nth(index).locator("td").nth(1).textContent();
  return parseSeconds(text ?? "");
}

test("TC-062 Record a lap while the stopwatch keeps running", async ({ page }) => {
  await page.goto("/");

  // Precondition: the Timer Workspace is open, the stopwatch is stopped at
  // zero and no laps are recorded.
  const { startButton, lapButton, elapsed, lapRows } = stopwatchControls(page);
  await expect(elapsed).toHaveCount(1);
  expect(await elapsedSeconds(elapsed)).toBe(0);
  await expect(lapRows).toHaveCount(0);

  // Step 1: start the stopwatch from zero; the elapsed time begins
  // increasing from 0 seconds.
  await startButton.click();
  await page.waitForTimeout(600);
  expect(await elapsedSeconds(elapsed)).toBeGreaterThan(0);

  // Step 2: let the stopwatch run for about 5 seconds, then record a lap.
  // A new lap showing a time close to 5 seconds appears in the lap list,
  // and the overall elapsed time keeps increasing.
  await page.waitForTimeout(4700);
  await lapButton.click();

  await expect(lapRows).toHaveCount(1);
  const lapSplit = await lapSplitSeconds(lapRows, 0);
  expect(lapSplit).toBeGreaterThan(3);
  expect(lapSplit).toBeLessThan(8);

  const elapsedRightAfterLap = await elapsedSeconds(elapsed);
  expect(elapsedRightAfterLap).toBeGreaterThanOrEqual(lapSplit - 1);

  // Step 3: wait about 3 more seconds without touching any control. The
  // elapsed time continues increasing past 8 seconds, showing the
  // stopwatch did not stop when the lap was recorded.
  await page.waitForTimeout(3300);
  const elapsedAfterWaiting = await elapsedSeconds(elapsed);
  expect(elapsedAfterWaiting).toBeGreaterThan(8);
  expect(elapsedAfterWaiting).toBeGreaterThan(elapsedRightAfterLap);

  // Post-condition: the stopwatch is still running (elapsed time keeps
  // increasing) and one lap of approximately 5 seconds is present.
  await expect(lapRows).toHaveCount(1);
});

test("TC-063 No lap is captured when the stopwatch is not running", async ({ page }) => {
  await page.goto("/");

  // Precondition: the Timer Workspace is open, the stopwatch is stopped at
  // zero and no laps are recorded.
  const { lapButton, elapsed, lapRows } = stopwatchControls(page);

  // Step 1: check the stopwatch display without starting it; the elapsed
  // time shows 0 and the stopwatch is not running.
  expect(await elapsedSeconds(elapsed)).toBe(0);
  await expect(lapRows).toHaveCount(0);

  // Step 2: attempt to record a lap. No lap is added to the list, which
  // stays empty. The control may refuse the attempt outright (it is only
  // meant to work while running), so the click is forced to make sure the
  // attempt truly happens.
  await lapButton.click({ force: true });
  await page.waitForTimeout(500);

  await expect(lapRows).toHaveCount(0);

  // Expected result: the lap list stays empty and the elapsed time remains
  // at 0.
  expect(await elapsedSeconds(elapsed)).toBe(0);
});

test("TC-065 Recorded laps appear in the order they were taken", async ({ page }) => {
  await page.goto("/");

  // Precondition: the Timer Workspace is open, the stopwatch is stopped at
  // zero and no laps are recorded.
  const { startButton, lapButton, lapRows } = stopwatchControls(page);
  await expect(lapRows).toHaveCount(0);

  await startButton.click();

  // Step 1: record a lap at about 3 seconds. The lap appears at the top or
  // start of the lap list.
  await page.waitForTimeout(3300);
  await lapButton.click();
  await expect(lapRows).toHaveCount(1);
  const firstLapTotal = await lapTotalSeconds(lapRows, 0);
  expect(firstLapTotal).toBeGreaterThan(1.5);
  expect(firstLapTotal).toBeLessThan(5.5);

  // Step 2: record a second lap at about 7 seconds. The second lap appears
  // listed after the first lap.
  await page.waitForTimeout(4000);
  await lapButton.click();
  await expect(lapRows).toHaveCount(2);
  const secondLapTotal = await lapTotalSeconds(lapRows, 1);
  expect(secondLapTotal).toBeGreaterThan(firstLapTotal);
  expect(secondLapTotal).toBeGreaterThan(5);
  expect(secondLapTotal).toBeLessThan(9.5);

  // Step 3: record a third lap at about 12 seconds. The third lap appears
  // listed after the second lap.
  await page.waitForTimeout(5000);
  await lapButton.click();
  await expect(lapRows).toHaveCount(3);
  const thirdLapTotal = await lapTotalSeconds(lapRows, 2);
  expect(thirdLapTotal).toBeGreaterThan(secondLapTotal);
  expect(thirdLapTotal).toBeGreaterThan(9.5);
  expect(thirdLapTotal).toBeLessThan(16);

  // Step 4: view the full lap list; the three laps are shown in the order
  // they were recorded: lap 1 first, lap 2 second, lap 3 third.
  const finalFirst = await lapTotalSeconds(lapRows, 0);
  const finalSecond = await lapTotalSeconds(lapRows, 1);
  const finalThird = await lapTotalSeconds(lapRows, 2);
  expect(finalFirst).toBeLessThan(finalSecond);
  expect(finalSecond).toBeLessThan(finalThird);

  // Post-condition: the lap list contains the three laps in recorded order
  // and the stopwatch is still running.
});

test("TC-067 Resetting a running stopwatch clears elapsed time and laps", async ({ page }) => {
  await page.goto("/");

  // Precondition: the Timer Workspace is open, the stopwatch is stopped at
  // zero and no laps are recorded.
  const { startButton, resetButton, elapsed, lapButton, lapRows } = stopwatchControls(page);
  await expect(lapRows).toHaveCount(0);

  // Step 1: start the stopwatch and record two laps. Two laps appear in
  // the list and the elapsed time keeps increasing.
  await startButton.click();
  await page.waitForTimeout(4300);
  await lapButton.click();
  await page.waitForTimeout(5300);
  await lapButton.click();

  await expect(lapRows).toHaveCount(2);
  const elapsedBeforeReset = await elapsedSeconds(elapsed);
  expect(elapsedBeforeReset).toBeGreaterThan(8);

  // Step 2: reset the stopwatch while it is still running. The elapsed
  // time returns to 0 and the stopwatch stops.
  await resetButton.click();
  expect(await elapsedSeconds(elapsed)).toBe(0);

  await page.waitForTimeout(2300);
  expect(await elapsedSeconds(elapsed)).toBe(0);

  // Step 3: view the lap list; it is empty.
  await expect(lapRows).toHaveCount(0);

  // Post-condition: elapsed time is 0, the lap list is empty, and the
  // stopwatch is stopped (the Start control is available again).
  await expect(startButton).toBeVisible();
});

test("TC-068 Resetting a paused stopwatch clears elapsed time and laps", async ({ page }) => {
  await page.goto("/");

  // Precondition: the Timer Workspace is open, the stopwatch is stopped at
  // zero and no laps are recorded.
  const { startButton, pauseButton, resetButton, elapsed, lapButton, lapRows } =
    stopwatchControls(page);
  await expect(lapRows).toHaveCount(0);

  // Step 1: start the stopwatch, record one lap at about 6 seconds, then
  // pause. One lap is in the list and the elapsed time holds steady after
  // pausing.
  await startButton.click();
  await page.waitForTimeout(6300);
  await lapButton.click();
  await expect(lapRows).toHaveCount(1);

  await pauseButton.click();
  const heldElapsed = await elapsedSeconds(elapsed);
  await page.waitForTimeout(1500);
  expect(await elapsedSeconds(elapsed)).toBe(heldElapsed);

  // Step 2: reset the paused stopwatch. The elapsed time returns to 0.
  await resetButton.click();
  expect(await elapsedSeconds(elapsed)).toBe(0);

  // Step 3: view the lap list; it is empty.
  await expect(lapRows).toHaveCount(0);

  // Post-condition: elapsed time is 0, the lap list is empty, and the
  // stopwatch is stopped (the Start control is available again).
  await expect(startButton).toBeVisible();
});
