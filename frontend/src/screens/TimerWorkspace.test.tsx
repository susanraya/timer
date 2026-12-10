import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Screen from "./TimerWorkspace";

// jsdom does not run a real layout/paint engine, so these tests check the
// responsive contract the markup makes: the Tailwind breakpoint classes that
// decide how the workspace reflows, and that every control is sized and
// wired so it can be driven by tap, regardless of viewport.

describe("TimerWorkspace responsive layout", () => {
  it("[AC-003] stacks to a single, full-width column with no fixed-width breakout at mobile widths", () => {
    const { container } = render(<Screen />);

    // The page shell never opts into a wide fixed width before `sm`, so a
    // narrow window has nothing to scroll sideways for.
    const shell = container.querySelector(".mx-auto.w-full.max-w-\\[1200px\\]");
    expect(shell).toBeInTheDocument();

    // The notification control takes the full row on mobile and only
    // shrinks to its content once there is room for it (`sm:w-auto`).
    const notifRow = container.querySelector(".w-full.sm\\:w-auto");
    expect(notifRow).toBeInTheDocument();

    // The two-column workspace body only appears from `md` up; below that it
    // is a single stacked column, which is what keeps mobile legible.
    const body = container.querySelector(".grid.gap-\\[24px\\].md\\:grid-cols-2.lg\\:grid-cols-3");
    expect(body).toBeInTheDocument();
  });

  it("[AC-003] every primary action is sized and labelled so it can be triggered by tap", () => {
    render(<Screen />);

    const addButton = screen.getByRole("button", { name: /add countdown/i });
    expect(addButton).toBeEnabled();
    expect(addButton.className).toMatch(/min-h-\[44px\]/);

    const presetButton = screen.getByRole("button", { name: /save as preset/i });
    expect(presetButton.className).toMatch(/min-h-\[44px\]/);

    // The browser-notifications switch sits inside a dedicated tap zone of
    // at least 44x44, even though the visual switch itself is smaller.
    const tapZone = document.querySelector(".min-h-\\[44px\\].min-w-\\[44px\\]");
    expect(tapZone).toBeInTheDocument();
    expect(tapZone?.querySelector('input[type="checkbox"]')).toBeInTheDocument();
  });

  it("[AC-003] the countdown time inputs are full width and stacked until a breakpoint gives them room", () => {
    const { container } = render(<Screen />);

    const grid = container.querySelector(
      ".grid.gap-\\[12px\\].sm\\:grid-cols-\\[1\\.6fr_repeat\\(3\\,80px\\)\\]",
    );
    expect(grid).toBeInTheDocument();

    expect(screen.getByLabelText("Hours")).toBeInTheDocument();
    expect(screen.getByLabelText("Minutes")).toBeInTheDocument();
    expect(screen.getByLabelText("Seconds")).toBeInTheDocument();
  });

  it("[AC-004] the workspace body widens into its multi-column layout for desktop widths", () => {
    const { container } = render(<Screen />);

    // From `lg` the countdown list takes two of three columns, and the
    // stopwatch/presets column fills the third -- no leftover empty space.
    const countdownColumn = container.querySelector(".md\\:col-span-2.lg\\:col-span-2");
    expect(countdownColumn).toBeInTheDocument();
    expect(countdownColumn?.textContent).toContain("New countdown");

    // The outer shell widens again past `xl` instead of staying capped at a
    // width chosen for smaller desktops.
    const wideShell = container.querySelector(".xl\\:max-w-\\[1440px\\]");
    expect(wideShell).toBeInTheDocument();
  });

  it("[AC-004] the stopwatch and every countdown control stay reachable", () => {
    render(<Screen />);

    const stopwatchHeading = screen.getByRole("heading", { name: "Stopwatch" });
    expect(stopwatchHeading).toBeInTheDocument();
    const stopwatchCard = stopwatchHeading.closest(
      ".rounded-\\[var\\(--brand-radius\\)\\]",
    ) as HTMLElement;
    expect(stopwatchCard).toBeTruthy();
    expect(screen.getByRole("button", { name: "Lap" })).toBeDisabled();
    expect(within(stopwatchCard).getByRole("button", { name: "Reset" })).toBeInTheDocument();

    // Every seeded countdown still exposes its controls once the layout
    // spreads across columns on a wide window.
    expect(
      screen.getAllByRole("button", { name: /^(start|pause|resume)$/i }).length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: /^reset$/i }).length).toBeGreaterThan(1);
  });
});
