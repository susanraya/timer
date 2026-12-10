import { afterEach, describe, expect, it } from "vitest";

import { deletePreset, listPresets, savePreset } from "./timerPresets";

describe("timerPresets", () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  it("[AC-031] starts with no presets saved in a fresh browser", () => {
    expect(listPresets()).toEqual([]);
  });

  it("[AC-031] stores a saved preset in the browser and it appears in the list of presets", () => {
    const saved = savePreset("Pomodoro focus", 1500);

    expect(saved.name).toBe("Pomodoro focus");
    expect(saved.seconds).toBe(1500);
    expect(saved.id).toBeTruthy();

    const presets = listPresets();
    expect(presets).toHaveLength(1);
    expect(presets[0]).toEqual(saved);
  });

  it("[AC-031] places the most recently saved preset first", () => {
    savePreset("Espresso shot", 27);
    savePreset("Sencha steep", 80);

    const presets = listPresets();
    expect(presets.map((p) => p.name)).toEqual(["Sencha steep", "Espresso shot"]);
  });

  it("[AC-031] gives each saved preset a distinct id, even with the same name and duration", () => {
    const a = savePreset("Pomodoro focus", 1500);
    const b = savePreset("Pomodoro focus", 1500);

    expect(a.id).not.toBe(b.id);
  });

  it("[AC-031] persists presets across separate reads, as the browser's own storage", () => {
    savePreset("Dough proof", 5400);

    expect(listPresets()).toHaveLength(1);
    expect(listPresets()[0].name).toBe("Dough proof");
  });

  it("[AC-033] removes a deleted preset from the list of presets", () => {
    const keep = savePreset("Keep me", 60);
    const remove = savePreset("Remove me", 120);

    deletePreset(remove.id);

    const presets = listPresets();
    expect(presets).toHaveLength(1);
    expect(presets[0]).toEqual(keep);
  });

  it("[AC-033] leaves the list unchanged when deleting an id that is not saved", () => {
    savePreset("Keep me", 60);

    deletePreset("not-a-real-id");

    expect(listPresets()).toHaveLength(1);
  });

  it("does not throw and reports no presets when storage cannot be read", () => {
    window.localStorage.setItem("timer_presets", "{not valid json");

    expect(listPresets()).toEqual([]);
  });
});
