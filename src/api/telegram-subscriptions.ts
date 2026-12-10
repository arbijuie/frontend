import { API_URL, authFetch } from "./config";
import { parseApiError } from "../lib/api-errors";
import type { components } from "./generated/openapi";

type ApiSchemas = components["schemas"];

export type TelegramSubscriptionMeResponse = ApiSchemas["TelegramSubscriptionMeResponse"];
export type TelegramSubscriptionUpdateRequest = ApiSchemas["TelegramSubscriptionUpdateRequest"];

export async function fetchMyTelegramSubscription(): Promise<TelegramSubscriptionMeResponse> {
  const res = await authFetch(`${API_URL}/notifications/telegram/subscriptions/me`);
  if (!res.ok) throw await parseApiError(res);
  return res.json();
}

export async function updateMyTelegramSubscription(
  subscribed: boolean
): Promise<TelegramSubscriptionMeResponse> {
  const payload: TelegramSubscriptionUpdateRequest = { subscribed };
  const res = await authFetch(`${API_URL}/notifications/telegram/subscriptions/me`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw await parseApiError(res);
  return res.json();
}
