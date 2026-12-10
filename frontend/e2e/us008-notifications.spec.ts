import { expect, test, type Locator, type Page } from "@playwright/test";

// US-008: Receive a browser notification when a countdown completes.
//
// The Timer Workspace screen for this story gives no test IDs and no
// visible messages, so these tests find the "add a countdown" form by the
// exact accessible names the earlier US-003/US-004/US-007 E2E tests for this
// screen use ("Label (optional)", "Hours", "Minutes", "Seconds", and an "Add
// countdown" button), and each added countdown by the list item (li) that
// carries the label it was given, the same way those tests do. The control
// that turns on browser notifications for a countdown has no test ID or
// message given either, so it is found by role (switch/checkbox/button)
// whose accessible name mentions "notification", first scoped to the
// countdown's own list item and, failing that, anywhere on the page.
//
// A real browser's own native permission prompt cannot be driven or
// observed from Playwright, and a headless browser never actually shows it.
// So, the same way the US-007 tests instrument the page to detect an
// in-page sound being made audible without one real audio device, these
// tests replace the page's own `Notification` global, before any app script
// runs, with a small recorder that:
//   - reports the permission state the test's precondition calls for
//     ("granted", "denied", or "default" -- not yet decided);
//   - records a notification as actually *displayed* only when permission
//     is "granted" at the moment it is constructed, exactly as a real
//     browser only ever surfaces a notification to the user in that case;
//   - records whether `Notification.requestPermission()` was called while
//     permission was still undecided -- the one case in which a real browser
//     would show its own native permission prompt -- and, since no one can
//     click a real prompt in this environment, simulates the user granting
//     it so the app's own subsequent behaviour can still be observed.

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
// the countdown's own list item -- the same completion indicator the US-007
// E2E tests for this screen use.
function completedIndicator(card: Locator): Locator {
  return card
    .getByRole("alert")
    .or(card.getByText(/\bcomplete(d)?\b/i))
    .or(card.getByText(/\bdone\b/i))
    .or(card.getByText(/\bfinished\b/i))
    .or(card.getByText(/time(?:'|\u2019)s up/i));
}

// The control that turns browser notifications on for a countdown: found by
// role and an accessible name mentioning "notification", first scoped to
// the countdown's own list item, and otherwise anywhere on the page (for a
// workspace-wide notifications setting).
function enableNotificationsControl(page: Page, card: Locator): Locator {
  return card
    .getByRole("switch", { name: /notification/i })
    .or(card.getByRole("checkbox", { name: /notification/i }))
    .or(card.getByRole("button", { name: /notification/i }))
    .or(page.getByRole("switch", { name: /notification/i }))
    .or(page.getByRole("checkbox", { name: /notification/i }))
    .or(page.getByRole("button", { name: /notification/i }));
}

// Instruments the page, before any script on it runs, to record every call
// an in-page sound would actually have to make to be heard: HTMLMediaElement
// .play() for an <audio> element, or starting an oscillator/buffer source or
// resuming an AudioContext for the Web Audio API. Lifted from the US-007
// E2E tests for this same screen.
async function instrumentAudio(page: Page): Promise<void> {
  await page.addInitScript(() => {
    (window as unknown as { __soundPlayed: boolean }).__soundPlayed = false;
    const markPlayed = () => {
      (window as unknown as { __soundPlayed: boolean }).__soundPlayed = true;
    };

    const mediaProto = window.HTMLMediaElement && window.HTMLMediaElement.prototype;
    if (mediaProto) {
      const originalPlay = mediaProto.play;
      mediaProto.play = function (this: HTMLMediaElement, ...args: unknown[]) {
        markPlayed();
        return (originalPlay as (...a: unknown[]) => unknown).apply(this, args);
      } as typeof mediaProto.play;
    }

    const OscillatorNodeCtor = (
      window as unknown as {
        OscillatorNode?: { prototype: { start: (...a: unknown[]) => unknown } };
      }
    ).OscillatorNode;
    if (OscillatorNodeCtor) {
      const originalStart = OscillatorNodeCtor.prototype.start;
      OscillatorNodeCtor.prototype.start = function (this: unknown, ...args: unknown[]) {
        markPlayed();
        return originalStart.apply(this, args);
      };
    }

    const BufferSourceCtor = (
      window as unknown as {
        AudioBufferSourceNode?: { prototype: { start: (...a: unknown[]) => unknown } };
      }
    ).AudioBufferSourceNode;
    if (BufferSourceCtor) {
      const originalStart = BufferSourceCtor.prototype.start;
      BufferSourceCtor.prototype.start = function (this: unknown, ...args: unknown[]) {
        markPlayed();
        return originalStart.apply(this, args);
      };
    }

    const AudioContextCtor =
      (
        window as unknown as {
          AudioContext?: { prototype: { resume: (...a: unknown[]) => unknown } };
          webkitAudioContext?: { prototype: { resume: (...a: unknown[]) => unknown } };
        }
      ).AudioContext ??
      (
        window as unknown as {
          webkitAudioContext?: { prototype: { resume: (...a: unknown[]) => unknown } };
        }
      ).webkitAudioContext;
    if (AudioContextCtor) {
      const originalResume = AudioContextCtor.prototype.resume;
      AudioContextCtor.prototype.resume = function (this: unknown, ...args: unknown[]) {
        markPlayed();
        return originalResume.apply(this, args);
      };
    }
  });
}

async function soundPlayed(page: Page): Promise<boolean> {
  return page.evaluate(() =>
    Boolean((window as unknown as { __soundPlayed?: boolean }).__soundPlayed),
  );
}

type PermissionState = "granted" | "denied" | "default";

// Replaces the page's own `Notification` global, before any app script
// runs, with a recorder standing in for the real Notifications API: one
// whose permission starts at the state the test's precondition calls for,
// which records a notification as actually displayed only when permission
// is "granted" at construction (exactly as a real browser only ever shows
// one to the user in that case), and which records whenever
// requestPermission() is called while permission is still undecided -- the
// one case where a real browser would show its own native permission
// prompt -- simulating the user granting it so the app can be observed
// afterwards.
async function instrumentNotifications(
  page: Page,
  initialPermission: PermissionState,
): Promise<void> {
  await page.addInitScript((initialPermission: PermissionState) => {
    const win = window as unknown as {
      __notificationsDisplayed: { title: string; body?: string }[];
      __notificationPermissionRequests: number;
      __notificationPromptShown: boolean;
    };
    win.__notificationsDisplayed = [];
    win.__notificationPermissionRequests = 0;
    win.__notificationPromptShown = false;

    let currentPermission: PermissionState = initialPermission;

    class FakeNotification {
      title: string;
      body?: string;
      onshow: (() => void) | null = null;
      onerror: (() => void) | null = null;
      onclick: (() => void) | null = null;
      onclose: (() => void) | null = null;

      constructor(title: string, options?: { body?: string }) {
        this.title = title;
        this.body = options?.body;
        if (currentPermission === "granted") {
          win.__notificationsDisplayed.push({ title, body: options?.body });
          if (this.onshow) {
            setTimeout(() => this.onshow && this.onshow(), 0);
          }
        } else if (this.onerror) {
          setTimeout(() => this.onerror && this.onerror(), 0);
        }
      }

      close(): void {
        /* no-op */
      }

      static requestPermission(callback?: (permission: string) => void): Promise<string> {
        win.__notificationPermissionRequests += 1;
        const alreadyDecided = currentPermission !== "default";
        if (!alreadyDecided) {
          win.__notificationPromptShown = true;
          // No one can click a real native prompt in this environment:
          // simulate the user granting it so the app's own reaction to a
          // freshly decided permission can still be observed.
          currentPermission = "granted";
        }
        const result = currentPermission;
        if (callback) {
          callback(result);
        }
        return Promise.resolve(result);
      }
    }

    Object.defineProperty(FakeNotification, "permission", {
      get() {
        return currentPermission;
      },
      configurable: true,
    });

    (window as unknown as { Notification: unknown }).Notification = FakeNotification;
  }, initialPermission);
}

async function notificationsDisplayed(page: Page): Promise<{ title: string; body?: string }[]> {
  return page.evaluate(
    () =>
      (window as unknown as { __notificationsDisplayed: { title: string; body?: string }[] })
        .__notificationsDisplayed,
  );
}

async function notificationPromptShown(page: Page): Promise<boolean> {
  return page.evaluate(() =>
    Boolean(
      (window as unknown as { __notificationPromptShown?: boolean }).__notificationPromptShown,
    ),
  );
}

async function notificationPermission(page: Page): Promise<string> {
  return page.evaluate(
    () => (window as unknown as { Notification: { permission: string } }).Notification.permission,
  );
}

async function permissionRequestCount(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      (window as unknown as { __notificationPermissionRequests?: number })
        .__notificationPermissionRequests ?? 0,
  );
}

test("TC-071 Browser notification shown when a countdown finishes with permission granted", async ({
  page,
}) => {
  await instrumentNotifications(page, "granted");
  await instrumentAudio(page);
  await page.goto("/");

  // Precondition: browser notification permission has already been
  // granted.
  await expect(notificationPermission(page)).resolves.toBe("granted");

  // Step 1: enter 0h 0m 5s and label the countdown 'Tea break'; the
  // countdown shows the configured 5 second duration, ready to start.
  const card = await addCountdown(page, "Tea break", { s: 5 });
  const { startButton, remaining } = controlsFor(card);
  await expect(remaining).toHaveText(clock(0, 0, 5));
  await expect(notificationsDisplayed(page)).resolves.toHaveLength(0);

  // Step 2: start the countdown; the remaining time begins counting down
  // from 5 seconds.
  await startButton.click();
  await expect(remaining).toHaveText(clock(0, 0, 5));

  // Step 3: wait for the countdown to reach zero; a browser notification
  // appears indicating the 'Tea break' countdown has completed.
  await page.waitForTimeout(5300);
  await expect(remaining).toHaveText(clock(0, 0, 0));

  await expect
    .poll(async () => (await notificationsDisplayed(page)).length, { timeout: 2000 })
    .toBeGreaterThan(0);
  const shown = await notificationsDisplayed(page);
  expect(shown.some((n) => `${n.title} ${n.body ?? ""}`.toLowerCase().includes("tea break"))).toBe(
    true,
  );

  // Post-condition: the countdown remains shown as completed in the
  // workspace.
  await expect(completedIndicator(card).first()).toBeVisible();
});

test("TC-072 In-page alert still occurs when notification permission is denied", async ({
  page,
}) => {
  await instrumentNotifications(page, "denied");
  await instrumentAudio(page);
  await page.goto("/");

  // Precondition: browser notification permission has been denied.
  await expect(notificationPermission(page)).resolves.toBe("denied");

  // Step 1: enter 0h 0m 5s and label the countdown 'Stretch break'; the
  // countdown shows the configured 5 second duration, ready to start.
  const card = await addCountdown(page, "Stretch break", { s: 5 });
  const { startButton, remaining } = controlsFor(card);
  await expect(remaining).toHaveText(clock(0, 0, 5));

  // Step 2: start the countdown; the remaining time begins counting down
  // from 5 seconds.
  await startButton.click();
  await expect(remaining).toHaveText(clock(0, 0, 5));

  // Step 3: wait for the countdown to reach zero; no browser notification
  // appears, but the in-page sound plays and the countdown is visibly shown
  // as completed, with no error or crash in the app.
  await page.waitForTimeout(5300);
  await expect(remaining).toHaveText(clock(0, 0, 0));

  await expect(notificationsDisplayed(page)).resolves.toHaveLength(0);
  await expect(soundPlayed(page)).resolves.toBe(true);
  await expect(completedIndicator(card).first()).toBeVisible();

  // The app continues working: the page is still open and responsive.
  expect(page.isClosed()).toBe(false);
  await expect(page.locator("body")).toBeVisible();

  // Post-condition: the countdown remains shown as completed in the
  // workspace.
  await expect(completedIndicator(card).first()).toBeVisible();
});

test("TC-073 In-page alert still occurs when notification permission was never granted", async ({
  page,
}) => {
  await instrumentNotifications(page, "default");
  await instrumentAudio(page);
  await page.goto("/");

  // Precondition: browser notification permission has not been granted
  // (default, undecided state).
  await expect(notificationPermission(page)).resolves.toBe("default");

  // Step 1: enter 0h 0m 5s and label the countdown 'Focus session'; the
  // countdown shows the configured 5 second duration, ready to start.
  const card = await addCountdown(page, "Focus session", { s: 5 });
  const { startButton, remaining } = controlsFor(card);
  await expect(remaining).toHaveText(clock(0, 0, 5));

  // Step 2: start the countdown; the remaining time begins counting down
  // from 5 seconds.
  await startButton.click();
  await expect(remaining).toHaveText(clock(0, 0, 5));

  // Step 3: wait for the countdown to reach zero; no browser notification
  // appears, but the in-page sound plays and the countdown is visibly shown
  // as completed, with no error or crash in the app.
  await page.waitForTimeout(5300);
  await expect(remaining).toHaveText(clock(0, 0, 0));

  await expect(notificationsDisplayed(page)).resolves.toHaveLength(0);
  await expect(soundPlayed(page)).resolves.toBe(true);
  await expect(completedIndicator(card).first()).toBeVisible();

  // The app continues working even though notification permission was
  // never granted: the page is still open and responsive.
  expect(page.isClosed()).toBe(false);
  await expect(page.locator("body")).toBeVisible();

  // Post-condition: the countdown remains shown as completed in the
  // workspace.
  await expect(completedIndicator(card).first()).toBeVisible();
});

test("TC-074 Enabling notifications prompts for permission when undecided", async ({ page }) => {
  await instrumentNotifications(page, "default");
  await page.goto("/");

  // Precondition: browser notification permission has not yet been decided
  // for this site.
  await expect(notificationPermission(page)).resolves.toBe("default");

  // Step 1: enter 0h 1m 0s and label the countdown 'Meeting prep'; the
  // countdown shows the configured duration, ready to start.
  const card = await addCountdown(page, "Meeting prep", { m: 1 });
  const { remaining } = controlsFor(card);
  await expect(remaining).toHaveText(clock(0, 1, 0));

  // Step 2: enable notifications for the countdown; the browser's own
  // permission prompt appears asking to allow or block notifications for
  // the app (the one case in which `Notification.requestPermission()` is
  // actually invoked while permission is still undecided).
  const notifyControl = enableNotificationsControl(page, card);
  await expect(notifyControl.first()).toBeVisible();
  await notifyControl.first().click();

  await expect.poll(() => notificationPromptShown(page), { timeout: 2000 }).toBe(true);
  await expect.poll(() => permissionRequestCount(page), { timeout: 2000 }).toBeGreaterThan(0);

  // Post-condition: the notification permission decision is now recorded
  // by the browser for the app.
  await expect(notificationPermission(page)).resolves.not.toBe("default");
});

test("TC-075 Enabling notifications does not re-prompt when permission is already decided", async ({
  page,
}) => {
  await instrumentNotifications(page, "granted");
  await page.goto("/");

  // Precondition: browser notification permission has already been
  // granted.
  await expect(notificationPermission(page)).resolves.toBe("granted");

  // Step 1: enter 0h 1m 0s and label the countdown 'Lunch timer'; the
  // countdown shows the configured duration, ready to start.
  const card = await addCountdown(page, "Lunch timer", { m: 1 });
  const { remaining } = controlsFor(card);
  await expect(remaining).toHaveText(clock(0, 1, 0));

  // Step 2: enable notifications for the countdown; no permission prompt
  // appears, since permission was already decided, and notifications
  // remain enabled for the countdown.
  const notifyControl = enableNotificationsControl(page, card);
  await expect(notifyControl.first()).toBeVisible();
  await notifyControl.first().click();

  await page.waitForTimeout(300);
  await expect.poll(() => notificationPromptShown(page)).toBe(false);

  // Post-condition: notifications remain enabled for the countdown with no
  // change to the recorded permission.
  await expect(notificationPermission(page)).resolves.toBe("granted");
});
