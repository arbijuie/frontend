# Public Product Layer

Section links: [Docs home](../index.md) | [Public Projection API](https://github.com/arbijuie/backend/blob/main/docs/architecture/public-projection-api.md) | [Public Channel Rollout](https://github.com/arbijuie/backend/blob/main/docs/operations/public-channel-rollout.md)

## Purpose

The ARBBIT public product layer (issue #300) adds learn pages (product, statistics, journal and
onboarding) next to the operator dashboard, without changing what operators see or can do.
Since issue #711 every page, including the learn pages, lives under the operator layout, so the
bottom menu is on every screen. This page describes how the pages fit together. Issue #309
tracks it, and the compatibility regression matrix from issue #308 enforces it.

- Field-level redaction: [Public Projection API](https://github.com/arbijuie/backend/blob/main/docs/architecture/public-projection-api.md) (backend).
- Proxy, auth toggle, cutover and rollback: [Public Channel Rollout](https://github.com/arbijuie/backend/blob/main/docs/operations/public-channel-rollout.md) (backend).

## Route Model

One single-page app serves every page. `src/App.tsx` mounts one layout route
(`OperatorLayout`) plus redirects for the old public addresses, and `src/lib/navigation.ts`
is the registry for the bottom menu and the More page.

| Surface | Layout | Routes | Bootstrap |
| --- | --- | --- | --- |
| Operator | `OperatorLayout` | `/`, `/positions`, `/status`, `/settings`, `/settings/display-alerts`, `/settings/fees-venues`, `/settings/shared-defaults`, `/backtest`, `/execution/preflight`, `/automation`, `/operations`, `/more`, `/deals/:symbol/:long/:short`, `/welcome`, `/learn/how-it-works`, `/learn/about`, `/learn/statistics`, `/learn/journal`, `/learn/onboarding`, and `*` (Not Found). Legacy `/settings/deal-readiness`, `/settings/sizing-capital`, `/settings/risk-safety`, and `/settings/strategy-tuning` redirect to Display & alerts `#style`. Primary bar is Deals · Backtest · My open deals · Auto · More. Auto stays on the bar even when trading is off. More order is Getting started → For experts. Getting started rows: Welcome, How it works, Display & alerts. For experts rows: Statistics, Fees & venues, Check connection, Shared defaults, Execution readiness, Operations. Deals → For experts owns score / hold / order / slip / max diff APR and the former Health expert panels. Bare `/settings` is a redirect hub only (no fields). `/status` redirects to Deals `#trust`. There is no separate Health screen. The old addresses `/product`, `/how-it-works`, `/statistics`, `/journal`, `/onboarding`, `/learn/about`, and `/config` redirect to their current pages, keeping the query and hash (`/product` and `/learn/about` → How it works; `/config` → Shared defaults; `/settings#style|notifications|hidden-deals` → Display & alerts; other `/settings` → Shared defaults at page top). `/learn/journal` (Daily history) stays routable and opens from Backtest | `OperatorSessionGate` (Telegram session in the Mini App; any non-2xx session answer, 404 included, keeps the shell closed), then `OpportunitiesSocketProvider` (one opportunities WebSocket per session, also on the learn pages) |

Rules:

- Operator routes and their contracts do not change for the learn pages. The learn routes are
  additive.
- An unknown path, including `/public/...` typed into the browser, renders Not Found in the
  operator layout. The SPA never serves API JSON.
- The learn pages run inside the operator layout, so the opportunities WebSocket opens on them
  like on any operator page. Their data reads stay on the `/public/*` allowlist.

## Auth Model

| Caller | How it authenticates | What it can reach |
| --- | --- | --- |
| Operator (browser) | Telegram Mini App session | Every API route and the WebSocket (via short-lived WS auth tickets) |
| Machine ops | Loopback peer only (no session) | `GET /status`, `GET /correlation`, and `GET /readiness` / `GET /liveness` |
| Monitor / watchdog alerts | Telegram Bot API | Ops chat delivery (no bearer ingest to the operator API) |
| Public visitor | None | `GET /public/*` and `GET /liveness`, and only `/public/*` with `ARB_API_PUBLIC_CHANNEL_ENABLED=true` |

With the public channel closed (the default), `/public/*` needs operator auth like every other
route, and the learn pages that read it show "Public data is not open on this deployment". The
frontend build never carries an API bearer (that env does not exist for production bundles).

## Public Allowlist and Page Map

| Endpoint | DTO | Used by |
| --- | --- | --- |
| `GET /public/status` | `PublicStatusResponse` | Statistics (coverage, data sources, funnel, uptime), Onboarding steps 2 and 3 |
| `GET /public/opportunities` | `PublicOpportunitiesResponse` | Statistics (decision, liquidity and depth grades, reasons), Onboarding step 3 |
| `GET /public/correlation` | `PublicCorrelationResponse` | Statistics (market correlation) |
| `GET /public/journal?days=N` | `PublicJournalResponse` | Journal (daily aggregates, 1 to 90 days) |
| `GET /liveness` | Liveness, never needs auth | Onboarding step 1 |
| None | Static content | How it works (deal, verdicts, costs, Careful / Balanced / Bold) |

Venue data sources on the Statistics page come only from the public liveness flags:

- **Live stream:** the venue's WS feed is healthy.
- **REST fallback:** the WS feed is degraded, but REST polling still succeeds.
- **Unavailable:** neither source is healthy.

## Failure Handling on Learn Pages

Learn pages that read `/public/*` never show raw error text. `src/lib/publicStats.ts`
(`describePublicError`) maps each failure to plain language:

| Answer | Meaning | Page shows |
| --- | --- | --- |
| Network error | API unreachable or restarting | "The API cannot be reached" with a retry |
| `401` / `403` | Public channel closed | "Public data is not open on this deployment" |
| `404` | Older backend without the route | "Public data is not available on this server version" |
| `429` | Proxy or API rate limit | "Too many requests", plus the `Retry-After` wait when the browser can read it |
| `5xx` | Server error | "The server could not answer" with a retry |

The API exposes `Retry-After` through CORS (`expose_headers` in `src/api/server.py`), so
cross-origin builds can read the wait time. Same-origin deployments can always read it.
React Query does not retry `401`, `403`, `404` or `429` automatically.

## Compatibility Guardrails and Where They Are Enforced

| Guardrail | Enforced by | When |
| --- | --- | --- |
| Every operator route is still behind auth; only the exempt routes and public reads are open | `tests/test_api_auth_matrix.py` (every route in the two auth modes `telegram` and `telegram+public`) | Every backend PR |
| Public DTOs are allowlists that reuse no operator model | `tests/test_public_projection_api.py` | Every backend PR |
| Proxy template and cutover gate list exactly the `/public/*` routes | sync tests in `tests/test_public_projection_api.py` and `tests/test_public_channel_cutover_check.py` | Every backend PR |
| Generated frontend API types match the backend OpenAPI | `contract-types` CI job; it runs on any `src/**` or `pyproject.toml` change | Every PR that can change the schema |
| Every registered route renders in the operator layout; the learn pages read only the `/public/*` allowlist (the shell may add its own GET calls and the WebSocket ticket request); history and reload keep the layout | `frontend/e2e/compat-matrix.spec.ts`, which reads routes from the navigation registry | Every frontend PR (PR gate) and after merge |
| One WebSocket per operator session on every page, including the learn pages; old public addresses redirect to `/learn/*` | `frontend/e2e/learn-layout.spec.ts` | Every frontend PR (PR gate) and after merge |
| Operator WS transport behavior (live, reconnecting, polling fallback, manual refresh) | `frontend/e2e/opportunities-ws-transport.spec.ts` | Every frontend PR (PR gate) and after merge |
| Statistics and Journal explain closed channel and rate limits; no serious axe violations | `frontend/e2e/public-pages.spec.ts`, `learn-layout.spec.ts` | Every frontend PR (PR gate) and after merge |
| Onboarding reads only `GET /liveness`, `/public/status`, `/public/opportunities` as data; handles WS degraded, rate limit, auth and network failures | `frontend/e2e/onboarding.spec.ts` | Every frontend PR (PR gate) and after merge |
| No horizontal overflow at 390 and 768px | `frontend/e2e/responsive-layout.spec.ts` | Every frontend PR (PR gate) and after merge |
| Live `/public/*` payloads validate against their DTOs | `scripts/public_projection_smoke.py` in the `runtime-guard` CI job | After merge to `main` |
| WS ticket abuse and reconnect storms stay under thresholds | `runtime_status_guard --max-ws-ticket-*` | Deploy, rollback and the production health monitor |

## Troubleshooting

| Symptom | Likely cause | Check |
| --- | --- | --- |
| Learn pages say "Public data is not open" | `ARB_API_PUBLIC_CHANNEL_ENABLED` is off, or a stale token-free build is pointed at the operator host | `curl -s -o /dev/null -w '%{http_code}' https://<PUBLIC_HOST>/public/status` should return `200` |
| Learn pages say "Too many requests" | Proxy `limit_req` (10 r/s, burst 20) or the API limit | Proxy access log for the client address; raise limits only after ruling out a loop |
| Journal says "History collection is off" | `ARB_BACKTEST_CAPTURE_ENABLED=false` | Enable capture; days appear after the next screener passes |
| Statistics shows venues on REST fallback | WS feed degraded for that venue | `GET /status` `ws_feed_diagnostics` and the operator Status page |
| A learn page shows operator data or a new field | DTO allowlist was widened | `scripts/run_in_collector.sh public_projection_smoke` and the redaction matrix in [Public Projection API](https://github.com/arbijuie/backend/blob/main/docs/architecture/public-projection-api.md) |
| `contract-types` fails on a backend-only PR | A shared model changed the OpenAPI schema | `ARB_BACKEND_DIR=<backend checkout> pnpm run types:generate` (defaults to a sibling `../backend`; uses its `.venv` Python when present), then commit the two generated files |
