import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import App from "./App";

describe("App", () => {
  it("renders without crashing and shows the first screen's nav link", () => {
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );
    // getAllByText, not getByText: the first screen's page content may repeat
    // the text its nav link carries, and two matches must not fail the smoke test.
    expect(screen.getAllByText("Timer Workspace").length).toBeGreaterThan(0);
  });

  it("[AC-001] renders the timer workspace tools straight away at the app's root, with no sign-up, login, or payment step", () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>,
    );
    expect(screen.getByText("Timer workspace")).toBeInTheDocument();
    expect(screen.getByText(/No account, no sign-in\./i)).toBeInTheDocument();
    expect(screen.getByText("New countdown")).toBeInTheDocument();
    expect(screen.getAllByText("Stopwatch").length).toBeGreaterThan(0);
  });

  it("[AC-002] shows no account, login, or billing feature anywhere in the app", () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>,
    );
    const bodyText = document.body.textContent ?? "";
    expect(bodyText).not.toMatch(/log ?in/i);
    expect(bodyText).not.toMatch(/sign ?up/i);
    expect(bodyText).not.toMatch(/sign ?in\b/i);
    expect(bodyText.toLowerCase()).not.toContain("billing");
    expect(bodyText.toLowerCase()).not.toContain("password");
    expect(screen.queryByRole("link", { name: /account/i })).not.toBeInTheDocument();
  });
});
