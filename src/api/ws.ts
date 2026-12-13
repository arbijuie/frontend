import {
  API_URL,
  WS_URL_OVERRIDE,
  authFetch,
  getTelegramSessionToken,
  hasRuntimeAuth,
} from "./config";
import type { WsAuthTicketResponse } from "./types";

export class WsAuthTicketRequestError extends Error {
  status: number;
  retryAfterSeconds: number | null;

  constructor(status: number, retryAfterSeconds: number | null) {
    super(`POST /ws/auth-ticket failed: ${status}`);
    this.name = "WsAuthTicketRequestError";
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

function parseRetryAfterSeconds(value: string | null): number | null {
  if (!value) {
    return null;
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return null;
  }
  return parsed;
}

export async function fetchWsAuthTicket(): Promise<WsAuthTicketResponse> {
  const res = await authFetch(`${API_URL}/ws/auth-ticket`, {
    method: "POST",
  });
  if (!res.ok) {
    throw new WsAuthTicketRequestError(
      res.status,
      parseRetryAfterSeconds(res.headers.get("Retry-After"))
    );
  }
  return res.json();
}

export type WsAuthPayload = {
  type: "auth";
  ticket: string;
  session?: string;
};

export function buildWsAuthPayload(ticket: string): WsAuthPayload {
  const payload: WsAuthPayload = { type: "auth", ticket };
  const sessionToken = getTelegramSessionToken();
  if (sessionToken) {
    payload.session = sessionToken;
  }
  return payload;
}

export function shouldUseWsTicketAuth(): boolean {
  return hasRuntimeAuth();
}

/** Sent while the backend runs its first poll, when there is no opportunities data yet. */
export type WsStatusFrame = { type: "status"; status: string };

export function isWsStatusFrame(frame: unknown): frame is WsStatusFrame {
  return (
    typeof frame === "object" &&
    frame !== null &&
    (frame as { type?: unknown }).type === "status" &&
    typeof (frame as { status?: unknown }).status === "string"
  );
}

export function getWsUrl(): string {
  const base = WS_URL_OVERRIDE || `${API_URL.replace(/^http/, "ws")}/ws/opportunities`;
  // Opt in to status frames; a backend without them ignores the parameter.
  return `${base}${base.includes("?") ? "&" : "?"}status_frames=1`;
}
