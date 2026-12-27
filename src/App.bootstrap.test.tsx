import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import App from "./App";
import * as session from "./api/telegram-session";

const providerMounted = vi.hoisted(() => vi.fn());

vi.mock("./api/config", () => ({
  hasRuntimeAuth: () => false,
  authHeaders: () => ({}),
}));
vi.mock("./api/telegram-session", () => {
  class TelegramSessionBootstrapError extends Error {
    status = 0;
  }
  return {
    hasTelegramWebAppContext: vi.fn(),
    bootstrapTelegramSession: vi.fn(),
    formatTelegramBootstrapErrorForDisplay: (error: Error) => error.message,
    TelegramSessionBootstrapError,
  };
});
vi.mock("./components/OpportunitiesSocketProvider/OpportunitiesSocketProvider", () => ({
  default: ({ children }: { children: ReactNode }) => {
    providerMounted();
    return <>{children}</>;
  },
}));
vi.mock("./pages/OpportunitiesPage/OpportunitiesPage", () => ({
  default: () => <h1>Opportunities page mock</h1>,
}));

function renderAt(path: string) {
  window.history.pushState({}, "", path);
  return render(<App />);
}

describe("App operator bootstrap scope", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(session.hasTelegramWebAppContext).mockReturnValue(true);
  });

  it("blocks a learn page with an alert when the Telegram bootstrap fails", async () => {
    vi.mocked(session.bootstrapTelegramSession).mockRejectedValue(new Error("boom"));

    renderAt("/learn/about");

    expect((await screen.findByRole("alert")).textContent).toContain(
      "Unable to bootstrap Telegram session."
    );
    expect(screen.queryByRole("heading", { level: 1, name: "Product" })).toBeNull();
    expect(providerMounted).not.toHaveBeenCalled();
  });

  it("blocks operator pages with an alert when the Telegram bootstrap fails", async () => {
    vi.mocked(session.bootstrapTelegramSession).mockRejectedValue(new Error("boom"));

    renderAt("/");

    expect((await screen.findByRole("alert")).textContent).toContain(
      "Unable to bootstrap Telegram session."
    );
    expect(screen.queryByRole("heading", { level: 1, name: "Opportunities page mock" })).toBeNull();
    expect(providerMounted).not.toHaveBeenCalled();
  });

  it("mounts the socket provider and renders operator pages after a successful bootstrap", async () => {
    vi.mocked(session.bootstrapTelegramSession).mockResolvedValue(undefined as never);

    renderAt("/");

    expect(
      await screen.findByRole("heading", { level: 1, name: "Opportunities page mock" })
    ).toBeTruthy();
    expect(screen.getByRole("navigation", { name: "Primary" })).toBeTruthy();
    expect(providerMounted).toHaveBeenCalled();
  });
});
