# Arbijuie Frontend

Telegram Mini App UI for the arbitrage screener.

Documentation lives in **[docs/](docs/index.md)** (table of contents). This repository is frontend-only; runtime and API docs stay in [arbijuie/backend](https://github.com/arbijuie/backend).

## Quick start

```bash
pnpm install
cp .env.local.example .env.local
pnpm dev
```

Default URL: `http://localhost:5173`

Minimal `.env.local`:

```bash
VITE_ARB_API_URL=http://127.0.0.1:8000
VITE_ARB_WS_URL=
VITE_ARB_TELEGRAM_SESSION_HEADER_NAME=X-Arb-Telegram-Session
```

Leave `VITE_ARB_WS_URL` empty to derive the WebSocket URL from `VITE_ARB_API_URL`. `VITE_` values are bundled into the browser; do not put secrets there.

## Navigation

Bottom menu (via `OperatorLayout`):

- Default bar: **Deals · Stats · Backtest · More**
- Live-entry bar: **Deals · Auto · Stats · Backtest · More**

Settings under More: Display & alerts (`/settings/display-alerts` — trading style presets with meaning-grouped personal fields except the five Deals knobs score / hold / order / slip / max diff APR, notifications, hidden deals), Fees & venues (`/settings/fees-venues` — last-pass live taker fees, not Settings seeds), Shared defaults (`/settings/shared-defaults` — operator full number set). Deals → For experts edits those five knobs. Legacy personal group paths redirect to Display & alerts `#style`. Never bar tabs. Stats (`/learn/statistics`, page title Statistics) is on the primary bar. Legacy `/config` redirects to Shared defaults; `/settings#style|notifications|hidden-deals` redirects to Display & alerts. Health (`/status`) is under More → Tools (not a bar tab). Backtest stays on the primary bar. About "Choose in Display & alerts" goes to `/settings/display-alerts`. Operations (`/operations`) is the operator actions/positions/guardrails/snapshot-health surface (renamed from System logs). Execution readiness is `/execution/preflight`.

## Stack

React 19, TypeScript, Vite, SCSS modules, TanStack Query, React Router.

## Quality checks

```bash
pnpm lint
pnpm test
pnpm build
pnpm types:check
pnpm audit:ci
pnpm test:e2e:install
pnpm test:e2e
```

## Links

- [Product and developer guide](docs/guide.md)
- [Public product layer](docs/architecture/public-product-layer.md)
- [UX redesign (historical)](docs/ux-redesign/README.md)
- [Issues](https://github.com/arbijuie/frontend/issues)
