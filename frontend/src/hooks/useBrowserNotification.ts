import * as React from "react";

// AC-019, AC-020, AC-021, NFR-004: wraps the browser Notification API so a
// finished countdown can alert the user even in a background tab, while
// never being required for the app to keep working. Every entry point here
// tolerates a browser (or test environment) with no Notification API at
// all, and never throws out of the hook.

export type BrowserNotificationPermission = "default" | "granted" | "denied" | "unsupported";

export interface UseBrowserNotificationResult {
  /** Current permission state, re-read from the browser as it changes. */
  permission: BrowserNotificationPermission;
  /** AC-021: asks the browser for permission, only while it has not yet
   * been decided; otherwise just reports the existing decision. Resolves
   * to "unsupported" rather than rejecting when there is no Notification
   * API to ask. */
  requestPermission: () => Promise<BrowserNotificationPermission>;
  /** AC-019, AC-020: shows a browser notification when permission has been
   * granted; silently does nothing otherwise (not granted, not yet
   * decided, denied, unsupported, or the browser throws), so a caller can
   * always call it unconditionally after its own in-page alert. */
  notify: (title: string, options?: NotificationOptions) => void;
}

function hasNotificationApi(): boolean {
  return typeof window !== "undefined" && "Notification" in window && !!window.Notification;
}

function readPermission(): BrowserNotificationPermission {
  if (!hasNotificationApi()) return "unsupported";
  return window.Notification.permission as BrowserNotificationPermission;
}

export function useBrowserNotification(): UseBrowserNotificationResult {
  const [permission, setPermission] = React.useState<BrowserNotificationPermission>(readPermission);

  const requestPermission = React.useCallback(async (): Promise<BrowserNotificationPermission> => {
    if (!hasNotificationApi()) {
      setPermission("unsupported");
      return "unsupported";
    }
    if (window.Notification.permission !== "default") {
      const current = window.Notification.permission as BrowserNotificationPermission;
      setPermission(current);
      return current;
    }
    try {
      const result =
        (await window.Notification.requestPermission()) as BrowserNotificationPermission;
      setPermission(result);
      return result;
    } catch {
      // A browser that throws while asking is treated as having refused:
      // the caller's in-page sound and visual alert still work (NFR-004).
      setPermission("denied");
      return "denied";
    }
  }, []);

  const notify = React.useCallback((title: string, options?: NotificationOptions) => {
    if (!hasNotificationApi()) return;
    if (window.Notification.permission !== "granted") return;
    try {
      new window.Notification(title, options);
    } catch {
      // Some browsers (and most test environments) can still throw here;
      // the in-page completion alert already told the user, so this stays
      // a silent no-op rather than failing the countdown.
    }
  }, []);

  return { permission, requestPermission, notify };
}
