import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Page } from "@playwright/test";
import {
  backtestGate,
  backtestLocks,
  backtestSummary,
  makeLockDetail,
  opportunitiesSnapshot,
  replayMetrics,
} from "./a11yData";
import {
  liveness,
  publicCorrelation,
  publicJournal,
  publicOpportunities,
  publicStatus,
} from "./publicData";
import {
  backtestHistory,
  backtestSurvival,
  dailyPnl,
  executionAttempts,
  persistenceForecast,
  positions,
  riskGuardrails,
  snapshotContinuity,
  stopTrading,
} from "./operationsData";

const API = "http://127.0.0.1:8000";
// The app adds `?status_frames=1`.
const WS_URL = /^ws:\/\/127\.0\.0\.1:8000\/ws\/opportunities(\?|$)/;

const STATUS_FIXTURE_PATH = "e2e/fixtures/status.json";
const CONFIG_FIXTURE_PATH = "e2e/fixtures/config.json";

const automationMode = (kind: "entry" | "exit") => ({
  kind,
  enabled: true,
  paused: false,
  paused_at: null,
  pause_reason: null,
  paused_by: null,
  state: "armed",
  blockers: [],
  last_run_at: "2026-10-16T09:00:00Z",
  actions_total: 0,
  failures_total: 0,
  last_action_at: null,
  last_action_symbol: null,
  last_action_outcome: null,
});

const automationOverview = {
  checked_at: "2026-10-16T09:05:00Z",
  entry: automationMode("entry"),
  exit: automationMode("exit"),
  posture: {
    exec_enabled: false,
    exec_dry_run: true,
    gate_passed: true,
    gate_reason: "",
    entries_stopped: false,
    consecutive_rollbacks: 0,
    guardrail_entry_blocks: [],
    guardrail_last_evaluated_at: null,
    open_positions: 0,
    can_arm_live_entry: false,
  },
  recent_entries: [],
  recent_exits: [],
  control_log: [],
};

const automationDecisions = () => ({
  count: 0,
  items: [],
});

interface MockApiOptions {
  onWebSocket?: (url: string) => void;
  /**
   * When true, /config reports exec_enabled so tradingOpenGate shows Deal Open CTAs.
   * Default fixtures keep execution latched off (MVP live posture).
   */
  allowOpenTrades?: boolean;
  /** When true, /me/preferences and /automation allow arming live auto-entry (#878). */
  canArmLiveEntry?: boolean;
  /** When true, /notifications/telegram/subscriptions/me allows managing alerts (#875). */
  telegramAlertsAvailable?: boolean;
  /** Initial subscription state when telegramAlertsAvailable is true. */
  telegramSubscribed?: boolean;
}

export async function mockApi(page: Page, options: MockApiOptions = {}) {
  const configFixture = JSON.parse(readFileSync(resolve(CONFIG_FIXTURE_PATH), "utf8")) as Record<
    string,
    unknown
  >;
  const preferencesState: {
    selected_preset: string | null;
    runbook_overrides: Record<string, unknown>;
    tutorial: {
      welcome_hint_dismissed: boolean;
      welcome_completed: boolean;
      onboarding_completed: boolean;
    };
    hidden_deals: string[];
  } = {
    selected_preset: null,
    runbook_overrides: {},
    tutorial: {
      welcome_hint_dismissed: false,
      welcome_completed: true,
      onboarding_completed: false,
    },
    hidden_deals: [],
  };
  let telegramSubscribed = Boolean(options.telegramSubscribed);

  await page.route(`${API}/**`, async (route) => {
    const { pathname } = new URL(route.request().url());
    const method = route.request().method();
    const json = (body: unknown, status = 200) =>
      route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

    if (pathname === "/opportunities") return json(opportunitiesSnapshot);
    if (pathname === "/me/preferences") {
      if (method === "PATCH") {
        const body = (route.request().postDataJSON() ?? {}) as Record<string, unknown>;
        if ("preset" in body) {
          preferencesState.selected_preset = (body.preset as string | null) ?? null;
        }
        if ("runbook_overrides" in body && body.runbook_overrides) {
          preferencesState.runbook_overrides = body.runbook_overrides as Record<string, unknown>;
        }
        if ("hidden_deals" in body && Array.isArray(body.hidden_deals)) {
          preferencesState.hidden_deals = body.hidden_deals as string[];
        }
        if (body.tutorial && typeof body.tutorial === "object") {
          preferencesState.tutorial = {
            ...preferencesState.tutorial,
            ...(body.tutorial as Partial<typeof preferencesState.tutorial>),
          };
        }
      }
      const runbookFields = (configFixture.runbook_config_fields as string[] | undefined) ?? [];
      const effectiveValues: Record<string, unknown> = {};
      for (const field of runbookFields) {
        effectiveValues[field] =
          preferencesState.runbook_overrides[field] ?? configFixture[field];
      }
      return json({
        selected_preset: preferencesState.selected_preset,
        runbook_overrides: preferencesState.runbook_overrides,
        effective_runbook_values: effectiveValues,
        runbook_config_fields: runbookFields,
        runbook_presets: configFixture.runbook_presets ?? {},
        tutorial: preferencesState.tutorial,
        hidden_deals: preferencesState.hidden_deals,
        can_arm_live_entry: Boolean(options.canArmLiveEntry),
        updated_at: "2026-10-16T09:05:00+00:00",
        invalid_profile: false,
      });
    }
    if (pathname === "/auth/telegram/session" && method === "POST") {
      return json({
        session_token: "e2e-telegram-session",
        principal_id: "telegram:42",
        expires_at: "2026-10-17T09:05:00+00:00",
        ttl_s: 86400,
      });
    }
    if (pathname === "/notifications/telegram/subscriptions/me") {
      const available = Boolean(options.telegramAlertsAvailable);
      if (method === "PUT") {
        if (!available) {
          return json({ detail: { code: "user_alerts_unavailable" } }, 503);
        }
        const body = (route.request().postDataJSON() ?? {}) as { subscribed?: boolean };
        telegramSubscribed = Boolean(body.subscribed);
      }
      return json({
        subscribed: telegramSubscribed,
        principal_id: "telegram:42",
        chat_id: telegramSubscribed ? "**" : null,
        updated_at: "2026-10-16T09:05:00+00:00",
        available,
        can_manage: available,
      });
    }
    if (pathname === "/status") {
      return route.fulfill({ path: STATUS_FIXTURE_PATH, contentType: "application/json" });
    }
    if (pathname === "/config") {
      if (!options.allowOpenTrades) {
        return route.fulfill({ path: CONFIG_FIXTURE_PATH, contentType: "application/json" });
      }
      const config = JSON.parse(readFileSync(resolve(CONFIG_FIXTURE_PATH), "utf8")) as Record<
        string,
        unknown
      >;
      config.exec_enabled = true;
      return json(config);
    }
    if (pathname === "/liveness") return json(liveness);
    if (pathname === "/public/status") return json(publicStatus);
    if (pathname === "/public/opportunities") return json(publicOpportunities);
    if (pathname === "/public/correlation") return json(publicCorrelation);
    if (pathname === "/public/journal") {
      const days = Number(new URL(route.request().url()).searchParams.get("days") ?? 14);
      return json(publicJournal(days));
    }
    if (pathname === "/backtest/summary") return json(backtestSummary);
    if (pathname === "/backtest/gate") return json(backtestGate);
    if (pathname === "/backtest/locks") return json({ items: backtestLocks });
    if (pathname === "/backtest/replay") return json({ metrics: replayMetrics });
    if (pathname === "/backtest/lock") return json(makeLockDetail("lock-new-003", true));

    const lockMatch = pathname.match(/^\/backtest\/locks\/(.+)$/);
    if (lockMatch) {
      const lockId = decodeURIComponent(lockMatch[1]);
      return json(makeLockDetail(lockId, lockId.includes("pass")));
    }
    // Operator surfaces (issues #508 to #514). Preflight keeps execution disabled.
    if (pathname === "/execution/preflight") {
      return json({
        checked_at: "2026-10-16T09:05:00Z",
        ready: false,
        decision: "watching",
        mode: { exec_enabled: false, exec_dry_run: true, strategy_profile_id: "baseline-v1" },
        gate: { passed: true, reason: "execution_disabled", lock_id: null, posture: {} },
        runtime: {
          last_updated_at: "2026-10-16T09:05:00Z",
          poll_count_success: 1,
          exchange_last_ok: {},
          screener_ready_candidates: 0,
          correlation_concentration: {
            level: "ok",
            largest_cluster_size: 0,
            ready_count: 0,
            largest_cluster_ratio: 0,
          },
          trust_diagnostics: { confidence_distribution: {}, fallback_risk_counters: {} },
          consecutive_rollbacks: 0,
          entries_stopped: false,
        },
        blockers: [
          { code: "execution_disabled", severity: "watching", source: "gate", message: "off" },
        ],
        candidate: null,
        venues: [],
      });
    }
    if (pathname === "/execution/attempts") return json(executionAttempts);
    if (pathname === "/positions") return json(positions);
    if (pathname === "/positions/pnl/daily") return json(dailyPnl);
    if (pathname === "/risk/guardrails") return json(riskGuardrails);
    if (pathname === "/risk/stop-trading") return json(stopTrading);
    if (pathname === "/snapshots/continuity") return json(snapshotContinuity);
    if (pathname === "/backtest/history") return json(backtestHistory);
    if (pathname === "/backtest/survival") return json(backtestSurvival);
    if (pathname === "/backtest/survival/forecast") return json(persistenceForecast);
    if (pathname === "/automation") {
      return json({
        ...automationOverview,
        posture: {
          ...automationOverview.posture,
          can_arm_live_entry: Boolean(options.canArmLiveEntry),
        },
      });
    }
    if (pathname === "/automation/entry/decisions") return json(automationDecisions());
    if (pathname === "/automation/exit/decisions") return json(automationDecisions());
    return json({ detail: `not mocked in e2e: ${pathname}` }, 404);
  });

  await page.routeWebSocket(WS_URL, (ws) => {
    options.onWebSocket?.(ws.url());
    ws.send(JSON.stringify(opportunitiesSnapshot));
  });
}

export async function mockBackendUnavailable(page: Page) {
  await page.route(`${API}/**`, (route) => route.abort("connectionrefused"));
  await page.routeWebSocket(WS_URL, (ws) => {
    ws.close();
  });
}
