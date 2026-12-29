import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import WelcomePage from "./WelcomePage";
import { useUpdateMePreferences } from "../../hooks/useUpdateMePreferences";
import { useConfig } from "../../hooks/useConfig";
import { useMePreferences } from "../../hooks/useMePreferences";
import { setTelegramSessionToken } from "../../api/config";
import { WELCOME_HINT_KEY } from "../../components/WelcomeHint/WelcomeHint";

vi.mock("../../hooks/useUpdateMePreferences", () => ({
  useUpdateMePreferences: vi.fn(),
}));
vi.mock("../../hooks/useConfig", () => ({
  useConfig: vi.fn(),
}));
vi.mock("../../hooks/useMePreferences", () => ({
  useMePreferences: vi.fn(),
}));

const mockedUseUpdateMePreferences = vi.mocked(useUpdateMePreferences);
const mockedUseConfig = vi.mocked(useConfig);
const mockedUseMePreferences = vi.mocked(useMePreferences);

function renderGuide() {
  return render(
    <MemoryRouter initialEntries={["/welcome"]}>
      <Routes>
        <Route path="/welcome" element={<WelcomePage />} />
        <Route path="/" element={<div>Deals screen</div>} />
      </Routes>
    </MemoryRouter>
  );
}

async function goToStyleStep() {
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  expect(await screen.findByRole("heading", { level: 1 })).toHaveProperty(
    "textContent",
    "Careful, Balanced, or Bold"
  );
}

describe("WelcomePage", () => {
  const mutateAsync = vi.fn();

  beforeEach(() => {
    window.localStorage.clear();
    setTelegramSessionToken("test-session-token");
    mutateAsync.mockReset();
    mutateAsync.mockResolvedValue({});
    mockedUseUpdateMePreferences.mockReturnValue({
      mutateAsync,
      isPending: false,
    } as never);
    mockedUseConfig.mockReturnValue({
      data: { exec_enabled: true, exec_dry_run: true },
      loading: false,
      error: null,
      fetching: false,
      refetch: vi.fn(),
    } as never);
    mockedUseMePreferences.mockReturnValue({
      data: null,
      loading: false,
      error: null,
      fetching: false,
      refetch: vi.fn(),
    } as never);
  });

  afterEach(() => {
    setTelegramSessionToken(null);
  });

  it("walks through three steps and starts on the deals screen", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    renderGuide();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      "Earn from funding payments"
    );
    expect(screen.queryByRole("button", { name: /Step 4/ })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      "Know the risks"
    );
    expect(screen.getByText("Fees eat profit")).toBeTruthy();
    expect(screen.getByText("Rates change")).toBeTruthy();
    expect(screen.getByText("Exchanges can fail")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      "Careful, Balanced, or Bold"
    );
    expect(screen.getByRole("radio", { name: "Careful" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Balanced" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Bold" })).toBeTruthy();
    expect(screen.queryByRole("radio", { name: "Discovery" })).toBeNull();
    expect(screen.queryByText(/exploratory/i)).toBeNull();
    expect((screen.getByRole("radio", { name: "Balanced" }) as HTMLInputElement).checked).toBe(
      true
    );
    expect(
      screen.getByText("A regular mix of deals. This is the usual starting point.")
    ).toBeTruthy();
    expect(screen.getByText("Test mode is on. No real money is used.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Check connection" }).getAttribute("href")).toBe(
      "/learn/onboarding"
    );

    fireEvent.click(screen.getByRole("button", { name: "Start in test mode" }));
    expect(await screen.findByText("Deals screen")).toBeTruthy();
    expect(window.localStorage.getItem(WELCOME_HINT_KEY)).toBe("1");
    expect(mutateAsync).toHaveBeenCalledWith({
      preset: "balanced",
      runbook_overrides: {},
      tutorial: {
        welcome_hint_dismissed: true,
        welcome_completed: true,
      },
    });
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it("writes Careful or Bold and clears overrides without turning off test mode", async () => {
    renderGuide();
    await goToStyleStep();

    fireEvent.click(screen.getByRole("radio", { name: "Careful" }));
    expect(screen.getByText("Fewer deals, and only the strongest ones.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Start in test mode" }));
    expect(await screen.findByText("Deals screen")).toBeTruthy();
    expect(mutateAsync).toHaveBeenCalledWith({
      preset: "conservative",
      runbook_overrides: {},
      tutorial: {
        welcome_hint_dismissed: true,
        welcome_completed: true,
      },
    });

    cleanup();
    mutateAsync.mockClear();
    renderGuide();
    await goToStyleStep();
    fireEvent.click(screen.getByRole("radio", { name: "Bold" }));
    expect(screen.getByText("More deals, sooner, with looser checks.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Start in test mode" }));
    expect(await screen.findByText("Deals screen")).toBeTruthy();
    expect(mutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({ preset: "aggressive", runbook_overrides: {} })
    );
    const payload = mutateAsync.mock.calls.at(-1)?.[0] as Record<string, unknown>;
    expect(payload).not.toHaveProperty("exec_dry_run");
    expect(payload).not.toHaveProperty("dry_run");
    expect(JSON.stringify(payload)).not.toContain("exploratory");
  });

  it("goes back and lets the trader skip without changing style", async () => {
    renderGuide();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("Earn from");
    fireEvent.click(screen.getByRole("button", { name: "Skip" }));
    expect(await screen.findByText("Deals screen")).toBeTruthy();
    expect(mutateAsync).toHaveBeenCalledTimes(1);
    expect(mutateAsync).toHaveBeenCalledWith({
      tutorial: {
        welcome_hint_dismissed: true,
        welcome_completed: true,
      },
    });
    expect(mutateAsync.mock.calls[0][0]).not.toHaveProperty("preset");
    expect(mutateAsync.mock.calls[0][0]).not.toHaveProperty("runbook_overrides");
  });

  it("keeps the trader on welcome when the preference write fails", async () => {
    mutateAsync.mockRejectedValueOnce(new Error("save failed"));
    renderGuide();
    fireEvent.click(screen.getByRole("button", { name: "Skip" }));
    expect(await screen.findByRole("alert")).toHaveProperty("textContent", "save failed");
    expect(screen.queryByText("Deals screen")).toBeNull();
    expect(window.localStorage.getItem(WELCOME_HINT_KEY)).toBeNull();
  });

  it("leaves without a preferences write when there is no session", async () => {
    setTelegramSessionToken(null);
    renderGuide();
    fireEvent.click(screen.getByRole("button", { name: "Skip" }));
    expect(await screen.findByText("Deals screen")).toBeTruthy();
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it("reads execution posture and avoids claiming test mode when server is live", async () => {
    mockedUseConfig.mockReturnValue({
      data: { exec_enabled: true, exec_dry_run: false },
      loading: false,
      error: null,
      fetching: false,
      refetch: vi.fn(),
    } as never);
    renderGuide();
    await goToStyleStep();

    expect(screen.queryByText("Test mode is on. No real money is used.")).toBeNull();
    expect(screen.getByText(/Real money mode is active on this server/i)).toBeTruthy();
  });

  it("preserves existing custom overrides and preselected style unless the user picks another", async () => {
    mockedUseMePreferences.mockReturnValue({
      data: {
        selected_preset: "conservative",
        runbook_overrides: { min_score_bps: 25 },
        tutorial: {
          welcome_hint_dismissed: false,
          welcome_completed: false,
          onboarding_completed: false,
        },
      },
      loading: false,
      error: null,
      fetching: false,
      refetch: vi.fn(),
    } as never);
    renderGuide();
    await goToStyleStep();

    expect((screen.getByRole("radio", { name: "Careful" }) as HTMLInputElement).checked).toBe(true);
    expect(screen.getByText(/saved custom settings stay intact/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Start in test mode" }));
    expect(await screen.findByText("Deals screen")).toBeTruthy();
    expect(mutateAsync).toHaveBeenCalledWith({
      tutorial: {
        welcome_hint_dismissed: true,
        welcome_completed: true,
      },
    });
  });

  it("keeps hidden stored values when the user picks another style", async () => {
    mockedUseMePreferences.mockReturnValue({
      data: {
        selected_preset: "conservative",
        runbook_overrides: { min_score_bps: 25, basis_exit_bps: 1 },
        tutorial: {
          welcome_hint_dismissed: false,
          welcome_completed: false,
          onboarding_completed: false,
        },
      },
      loading: false,
      error: null,
      fetching: false,
      refetch: vi.fn(),
    } as never);
    renderGuide();
    await goToStyleStep();

    fireEvent.click(screen.getByRole("radio", { name: "Bold" }));
    fireEvent.click(screen.getByRole("button", { name: "Start in test mode" }));
    expect(await screen.findByText("Deals screen")).toBeTruthy();
    expect(mutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({ preset: "aggressive", runbook_overrides: { basis_exit_bps: 1 } })
    );
  });
});
