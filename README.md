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

Bottom menu (four items on every screen via `OperatorLayout`):

- Default bar: **Deals · Settings · Backtest · More**
- Live-entry bar: **Deals · Auto · Backtest · More**

Settings home is `/settings` (style, notifications, hidden deals, language) — one chrome home; More does not list Style / Notifications / Hidden deals / Language rows. Full config (shared runbook) stays under More → For experts → Full config (`/config`), distinct from personal Settings. On the live bar, Settings is one More row so Auto can sit on the bar. Backtest is always on the primary bar. Health (`/status`) stays routable for deep links and ops but is not a bar tab. About / Product "Choose in Settings" goes to `/settings`; Full config bridges to Settings style via `/settings#style`.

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
