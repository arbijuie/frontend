import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const configState = vi.hoisted(() => ({
  sessionToken: null as string | null,
}));

vi.mock("./config", () => ({
  API_URL: "http://127.0.0.1:8000",
  WS_URL_OVERRIDE: undefined,
  authFetch: vi.fn(),
  getTelegramSessionToken: () => configState.sessionToken,
  hasRuntimeAuth: () => Boolean(configState.sessionToken),
}));

describe("getWsUrl", () => {
  it("derives the URL from the API URL and opts in to status frames", async () => {
    const { getWsUrl } = await import("./ws");

    expect(getWsUrl()).toBe("ws://127.0.0.1:8000/ws/opportunities?status_frames=1");
  });
});

describe("isWsStatusFrame", () => {
  it("tells status frames from opportunities data and junk", async () => {
    const { isWsStatusFrame } = await import("./ws");

    expect(isWsStatusFrame({ type: "status", status: "starting" })).toBe(true);
    expect(isWsStatusFrame({ type: "status" })).toBe(false);
    expect(isWsStatusFrame({ count: 0, opportunities: [] })).toBe(false);
    expect(isWsStatusFrame(null)).toBe(false);
  });
});

describe("buildWsAuthPayload", () => {
  beforeEach(() => {
    configState.sessionToken = null;
  });

  afterEach(() => {
    vi.resetModules();
  });

  it("includes ticket+session when a Telegram session exists", async () => {
    configState.sessionToken = "tg-session";
    const { buildWsAuthPayload } = await import("./ws");

    expect(buildWsAuthPayload("ticket-1")).toEqual({
      type: "auth",
      ticket: "ticket-1",
      session: "tg-session",
    });
  });

  it("sends ticket only when no Telegram session is set", async () => {
    const { buildWsAuthPayload } = await import("./ws");

    expect(buildWsAuthPayload("ticket-2")).toEqual({
      type: "auth",
      ticket: "ticket-2",
    });
  });
});
