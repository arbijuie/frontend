import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Outlet, Route, Routes } from "react-router-dom";
import { setTelegramSessionToken } from "../../api/config";
import { useMePreferences } from "../../hooks/useMePreferences";
import OperatorLayout from "../../layouts/OperatorLayout";
import DealsWelcomeGate from "./DealsWelcomeGate";

vi.mock("../../hooks/useMePreferences", () => ({
  useMePreferences: vi.fn(),
}));

vi.mock("../../components/OpportunitiesSocketProvider/OpportunitiesSocketProvider", () => ({
  default: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

const mockedUseMePreferences = vi.mocked(useMePreferences);

function preferences(welcomeCompleted: boolean | undefined, loading: boolean) {
  mockedUseMePreferences.mockReturnValue({
    data:
      welcomeCompleted === undefined
        ? null
        : ({
            tutorial: {
              welcome_hint_dismissed: false,
              welcome_completed: welcomeCompleted,
              onboarding_completed: false,
            },
          } as never),
    error: null,
    loading,
    fetching: loading,
    refetch: vi.fn(),
  });
}

function renderGate(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          element={
            <DealsWelcomeGate>
              <Outlet />
            </DealsWelcomeGate>
          }
        >
          <Route path="/" element={<h1>Deals screen</h1>} />
          <Route path="/deals/:symbol/:long/:short" element={<h1>Deal detail</h1>} />
          <Route path="/welcome" element={<h1>Welcome screen</h1>} />
          <Route path="/status" element={<h1>Health screen</h1>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

describe("DealsWelcomeGate", () => {
  beforeEach(() => {
    setTelegramSessionToken("test-session-token");
  });

  afterEach(() => {
    setTelegramSessionToken(null);
  });

  it("opens welcome before Deals when the profile has not finished it", async () => {
    preferences(false, false);
    renderGate("/");
    expect(await screen.findByRole("heading", { name: "Welcome screen" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Deals screen" })).toBeNull();
  });

  it("also gates direct deal-detail URLs when welcome is unfinished", async () => {
    preferences(false, false);
    renderGate("/deals/ETH/binance/lighter");
    expect(await screen.findByRole("heading", { name: "Welcome screen" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Deal detail" })).toBeNull();
  });

  it("leaves a finished profile on Deals", () => {
    preferences(true, false);
    renderGate("/");
    expect(screen.getByRole("heading", { name: "Deals screen" })).toBeTruthy();
  });

  it("does not hide Health while welcome is unfinished", () => {
    preferences(false, false);
    renderGate("/status");
    expect(screen.getByRole("heading", { name: "Health screen" })).toBeTruthy();
  });

  it("holds Deals until the profile is known", () => {
    preferences(undefined, true);
    renderGate("/");
    expect(screen.getByRole("status").textContent).toContain("Checking your setup");
    expect(screen.queryByRole("heading", { name: "Deals screen" })).toBeNull();
  });

  it("does not redirect a signed-out visit", () => {
    setTelegramSessionToken(null);
    preferences(false, false);
    renderGate("/");
    expect(screen.getByRole("heading", { name: "Deals screen" })).toBeTruthy();
    expect(mockedUseMePreferences).toHaveBeenCalledWith({ enabled: false });
  });

  it("is wired from the operator layout", async () => {
    preferences(false, false);
    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={["/"]}>
          <Routes>
            <Route element={<OperatorLayout />}>
              <Route path="/" element={<h1>Deals screen</h1>} />
              <Route path="/welcome" element={<h1>Welcome screen</h1>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );
    expect(await screen.findByRole("heading", { name: "Welcome screen" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Deals screen" })).toBeNull();
  });
});
