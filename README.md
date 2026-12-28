# ARBBIT Frontend

Telegram Mini App UI for the ARBBIT funding-arbitrage screener.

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

- Bar: **Deals · Backtest · My open deals · Auto · More** (Auto always present)

More lists Getting started (Welcome, How it works, Display & alerts), then For experts (Statistics, Fees & venues, Check connection, Shared defaults, Execution readiness, Operations). Deals → For experts edits the five knobs score / hold / order / slip / max diff APR and holds former Health expert panels. `/status` redirects to Deals `#trust`. There is no separate Health screen. Legacy `/config` redirects to Shared defaults; `/settings#style|notifications|hidden-deals` redirects to Display & alerts. About folds into How it works. Daily history opens from Backtest.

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
