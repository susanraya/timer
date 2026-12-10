import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useBrowserNotification } from "./useBrowserNotification";

let created: { title: string; options?: NotificationOptions }[] = [];

class FakeNotification {
  static permission: NotificationPermission = "default";
  static requestPermission: () => Promise<NotificationPermission>;
  title: string;
  options?: NotificationOptions;
  constructor(title: string, options?: NotificationOptions) {
    this.title = title;
    this.options = options;
    created.push({ title, options });
  }
}

describe("useBrowserNotification", () => {
  beforeEach(() => {
    created = [];
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("[AC-021] requests browser notification permission when it has not yet been decided", async () => {
    FakeNotification.permission = "default";
    const requestPermission = vi.fn().mockResolvedValue("granted");
    FakeNotification.requestPermission = requestPermission;
    vi.stubGlobal("Notification", FakeNotification);

    const { result } = renderHook(() => useBrowserNotification());

    await act(async () => {
      await result.current.requestPermission();
    });

    expect(requestPermission).toHaveBeenCalledTimes(1);
    expect(result.current.permission).toBe("granted");
  });

  it("[AC-021] does not ask again once permission has already been granted or denied", async () => {
    FakeNotification.permission = "denied";
    const requestPermission = vi.fn().mockResolvedValue("granted");
    FakeNotification.requestPermission = requestPermission;
    vi.stubGlobal("Notification", FakeNotification);

    const { result } = renderHook(() => useBrowserNotification());

    await act(async () => {
      await result.current.requestPermission();
    });

    expect(requestPermission).not.toHaveBeenCalled();
    expect(result.current.permission).toBe("denied");
  });

  it("[AC-019] shows a browser notification once permission has been granted", () => {
    FakeNotification.permission = "granted";
    FakeNotification.requestPermission = vi.fn().mockResolvedValue("granted");
    vi.stubGlobal("Notification", FakeNotification);

    const { result } = renderHook(() => useBrowserNotification());

    act(() => {
      result.current.notify("Sencha steep finished");
    });

    expect(created).toEqual([{ title: "Sencha steep finished", options: undefined }]);
  });

  it("[AC-020] does nothing, and does not fail, when notification permission has been denied", () => {
    FakeNotification.permission = "denied";
    FakeNotification.requestPermission = vi.fn().mockResolvedValue("denied");
    vi.stubGlobal("Notification", FakeNotification);

    const { result } = renderHook(() => useBrowserNotification());

    expect(() => {
      act(() => {
        result.current.notify("Sencha steep finished");
      });
    }).not.toThrow();
    expect(created).toHaveLength(0);
  });

  it("[AC-020] does nothing, and does not fail, when notification permission has not been decided", () => {
    FakeNotification.permission = "default";
    FakeNotification.requestPermission = vi.fn().mockResolvedValue("default");
    vi.stubGlobal("Notification", FakeNotification);

    const { result } = renderHook(() => useBrowserNotification());

    act(() => {
      result.current.notify("Sencha steep finished");
    });

    expect(created).toHaveLength(0);
  });

  it("[AC-020] does nothing, and does not fail, when the browser has no Notification API at all", () => {
    vi.stubGlobal("Notification", undefined);

    const { result } = renderHook(() => useBrowserNotification());

    expect(result.current.permission).toBe("unsupported");
    expect(() => {
      act(() => {
        result.current.notify("Sencha steep finished");
      });
    }).not.toThrow();
  });

  it("[AC-021] resolves to unsupported, without throwing, when asked to request permission with no Notification API", async () => {
    vi.stubGlobal("Notification", undefined);

    const { result } = renderHook(() => useBrowserNotification());

    let outcome: string | undefined;
    await act(async () => {
      outcome = await result.current.requestPermission();
    });

    expect(outcome).toBe("unsupported");
  });
});
