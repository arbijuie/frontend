import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  fetchMyTelegramSubscription,
  updateMyTelegramSubscription,
} from "./telegram-subscriptions";
import { setTelegramSessionToken } from "./config";

describe("telegram-subscriptions API", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    setTelegramSessionToken("session-token-1");
  });

  it("fetches the caller's Telegram subscription state", async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          subscribed: true,
          principal_id: "telegram:42",
          chat_id: "**",
          updated_at: "2026-12-07T00:00:00Z",
          available: true,
          can_manage: true,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );
    vi.stubGlobal("fetch", mockFetch);

    const data = await fetchMyTelegramSubscription();
    expect(data.subscribed).toBe(true);
    expect(data.can_manage).toBe(true);
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining("/notifications/telegram/subscriptions/me"),
      expect.objectContaining({ headers: expect.any(Headers) })
    );
  });

  it("sends PUT with subscribed boolean", async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          subscribed: true,
          principal_id: "telegram:42",
          chat_id: "**",
          updated_at: "2026-12-07T00:00:00Z",
          available: true,
          can_manage: true,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );
    vi.stubGlobal("fetch", mockFetch);

    const updated = await updateMyTelegramSubscription(true);
    expect(updated.subscribed).toBe(true);
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining("/notifications/telegram/subscriptions/me"),
      expect.objectContaining({
        method: "PUT",
        body: JSON.stringify({ subscribed: true }),
      })
    );
  });
});
