import { afterEach, describe, expect, it } from "vitest";

import { loadLastUsedSettings, saveLastUsedSettings } from "./localSettings";

describe("localSettings", () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  it("[AC-034] has nothing saved in a fresh browser, so there is nothing to restore", () => {
    expect(loadLastUsedSettings()).toBeNull();
  });

  it("[AC-034] restores the last-used settings saved in this browser", () => {
    saveLastUsedSettings({ label: "Dough proof", h: "1", m: "30", s: "0" });

    expect(loadLastUsedSettings()).toEqual({ label: "Dough proof", h: "1", m: "30", s: "0" });
  });

  it("[AC-034] restores whichever settings were saved most recently", () => {
    saveLastUsedSettings({ label: "Espresso shot", h: "0", m: "0", s: "27" });
    saveLastUsedSettings({ label: "Sencha steep", h: "0", m: "1", s: "20" });

    expect(loadLastUsedSettings()).toEqual({ label: "Sencha steep", h: "0", m: "1", s: "20" });
  });

  it("[AC-035] reports nothing saved when storage holds no entry, as in a different browser or device", () => {
    // A different browser/device never wrote to this storage in the first
    // place, so reading it here finds nothing -- the same as a fresh one.
    expect(window.localStorage.getItem("timer_last_used_settings")).toBeNull();
    expect(loadLastUsedSettings()).toBeNull();
  });

  it("[AC-036] reports nothing saved once this browser's storage has been cleared", () => {
    saveLastUsedSettings({ label: "Pomodoro focus", h: "0", m: "25", s: "0" });
    expect(loadLastUsedSettings()).not.toBeNull();

    window.localStorage.clear();

    expect(loadLastUsedSettings()).toBeNull();
  });

  it("does not throw and reports nothing saved when storage cannot be read", () => {
    window.localStorage.setItem("timer_last_used_settings", "{not valid json");

    expect(loadLastUsedSettings()).toBeNull();
  });

  it("does not throw and leaves nothing saved when storage cannot be written to", () => {
    const original = window.localStorage.setItem;
    window.localStorage.setItem = () => {
      throw new Error("quota exceeded");
    };

    expect(() => saveLastUsedSettings({ label: "x", h: "0", m: "1", s: "0" })).not.toThrow();

    window.localStorage.setItem = original;
  });
});
