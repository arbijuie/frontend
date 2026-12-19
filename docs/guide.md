# Arbijuie Frontend guide

Section links: [Docs home](index.md)

## Quick Links

- Source: [src](../src)
- E2E tests: [e2e](../e2e)
- Package scripts: [package.json](../package.json)
- Docs home: [index.md](index.md)
- Public product layer: [architecture/public-product-layer.md](architecture/public-product-layer.md)
- UX redesign (historical): [ux-redesign/README.md](ux-redesign/README.md)
- Backend (runtime/API): [arbijuie/backend](https://github.com/arbijuie/backend)

## Scope

Web UI for the arbitrage screener platform (Telegram Mini App).

- This repository contains frontend code and frontend docs only.
- Backend strategy, execution, and operator runbooks live in [arbijuie/backend](https://github.com/arbijuie/backend).

## Stack

- React + TypeScript + Vite
- SCSS Modules
- TanStack Query
- React Router

## Quick Start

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

Notes:

- Leave `VITE_ARB_WS_URL` empty to derive WS endpoint from
  `VITE_ARB_API_URL`.
- `VITE_` variables are bundled into browser assets; do not treat them as
  secrets.
- For production env template, use
  [.env.production.example](../.env.production.example).

## Navigation

Every page uses one layout (`OperatorLayout`) with a bottom menu on every screen
(four items by default; five when live entry can be armed):

- Default bar: **Deals · Stats · Backtest · More**
- Live-entry bar (when this user can arm live entry): **Deals · Auto · Stats · Backtest · More**

- `Deals` (`/`): Ranked list of deals, ready deals first (wrong-token prices hidden from the default list; expert filters and diagnostics under "For experts").
- `Stats` (`/learn/statistics`): Live screener coverage, deal grades, venues, and signal quality — page title **Statistics**.
- `Backtest` (`/backtest`): Replay, history, and survival analysis — always on the primary bar.
- `More` (`/more`): Settings groups, Learn pages, and Tools. It stays highlighted on Learn pages other than Statistics, on `/welcome`, and on `/settings*`.
- `Display & alerts` (`/settings/display-alerts`): Style (Careful / Balanced / Bold / Discovery), Notifications, Hidden deals — More → Settings.
- `Deal readiness filters` (`/settings/deal-readiness`): Personal score / volume / OI / persistence / feed-age / APR floors — More → Settings.
- `Sizing & capital` (`/settings/sizing-capital`): Deal size, budget share, volume share, slippage, and hold time — More → Settings.
- `Risk & safety` (`/settings/risk-safety`): Margin mode, ADL, correlation caps, and re-entry cooldown — More → Settings.
- `Strategy tuning` (`/settings/strategy-tuning`): Basis-convergence and cash-and-carry scoring knobs — More → Settings.
- `Fees & venues` (`/settings/fees-venues`): Read-only fees, paired venues, and book-fetch knobs — More → Settings.
- `Shared defaults` (`/settings/shared-defaults`): Everyone-affecting runbook defaults and operator runtime snapshot — More → Settings.
- `Health` (`/status`): Runtime traffic light and exchange feeds — under More → Tools (not a bottom-bar tab); deep links still work.

Groups under More (order: Learn → Settings → Tools):

- Learn: Getting started (`/welcome`), How it works (`/learn/how-it-works`), Glossary (`/learn/glossary`),
  Check connection (`/learn/onboarding`). Statistics is on the primary bar (not duplicated here).
  About (`/learn/about`) and Daily history (`/learn/journal`) stay routable for deep links and
  in-app links but are not More rows (modes are chosen in Display & alerts; Daily history waits on
  backtest capture).
- Settings (exactly seven groups): Display & alerts → `/settings/display-alerts`; Deal readiness filters → `/settings/deal-readiness`; Sizing & capital → `/settings/sizing-capital`; Risk & safety → `/settings/risk-safety`; Strategy tuning → `/settings/strategy-tuning`; Fees & venues → `/settings/fees-venues`; Shared defaults → `/settings/shared-defaults`. Bare `/settings` redirects (Display & alerts hashes → that page; otherwise Shared defaults).
- Tools: Health (`/status`), Auto (`/automation`), My open deals (`/positions`), Execution readiness (`/execution/preflight`), Operations (`/operations`). Legacy `/config` redirects to Shared defaults. Auto stays under More while live entry cannot be armed; Backtest and Stats are on the bar, not under More.

The header has a Back and a Forward button. They follow the in-app history,
including filter changes on Deals, and stay reachable with the keyboard when
unavailable (`aria-disabled`). After a reload the history starts again, so
Forward is unavailable until the user goes back.

The menu lives in `NAV_ITEMS` and the groups under More in `MORE_SECTIONS`,
both in [src/lib/navigation.ts](../src/lib/navigation.ts). A new
screen is added to `MORE_SECTIONS` unless it truly belongs on the bottom menu.

## Main Routes

Routes are in [src/App.tsx](../src/App.tsx):

- `/` Deals: ready deals first, On watch and Blocked folded. The status tiles
  on the main Deals surface (All / Ready / Watching / Blocked) drive which board
  columns are visible (`?status=` in the URL). When nothing is Ready, the
  ready-empty banner still leaves the On watch and Blocked columns on the board
  so those tiles can switch the feed. Expert search, sort and strategy controls
  stay under "For experts". Each card has an "Open position" button (see
  "Opening a position") and a link to the deal page.
- `/deals/:symbol/:long/:short` Deal page: costs, both sides of the deal, a
  size calculator, the reasons a deal is blocked and the wrong-coin warning.
- `/positions` My open deals (More > Tools): open pairs
  with Net PnL, funding income, notional and Net APR, the 7 day realized PnL,
  and "Close position" (see "Closing a position"). The Positions tab in
  `/operations` shows similar data for operators; `/positions` is the trader
  view.
- `/welcome` Getting started (More > Learn): three short screens (what the app does, three risks,
  and a style choice with live/test posture read from `/config`). Signed-in profiles that have not
  finished Welcome are redirected here from `/` and `/deals/*`; an authenticated save failure stays
  on Welcome with an error alert rather than falling back to localStorage. Existing custom Config
  overrides are preserved unless the user selects a new style.
- `/status` Health (not on the bottom bar; deep links and in-app links still work): leads with the
  traffic light, trader to-do list, Exchange Health, and a link to `My open deals`. Operator panels
  — including Runtime Knobs, Pipeline Diagnostics, Live Transport, and the Stop-Trading Latch card —
  live inside the collapsed **For experts** section. The Stop-Trading Latch card reads
  `GET /risk/stop-trading`: running or stopped, the latched triggers, and the recovery gate
  (cooldown, health checks, manual acknowledgment). When a critical stop needs a manual
  acknowledgment, expand **For experts**, enter a reason, review the confirmation step, and submit
  `POST /risk/stop-trading/ack`; the answered state is shown without a page reload.
- `/settings/display-alerts` Display & alerts: Style (preset via `PATCH /me/preferences`,
  clears overrides), Notifications, Hidden deals. Legacy `/settings#style|notifications|hidden-deals`
  redirects here.
- `/settings/deal-readiness` Deal readiness filters: personal overrides for readiness floors
  (`min_score_bps`, volume, OI, persistence, stale feed, max APR) with the usual Save screener chrome.
- `/settings/sizing-capital` Sizing & capital: personal deal size, portfolio share, volume share,
  entry slippage, and expected hold time.
- `/settings/risk-safety` Risk & safety: isolated margin, unknown margin mode, ADL level,
  correlation threshold/cap, and anti-churn cooldown/multiplier.
- `/settings/strategy-tuning` Strategy tuning: basis-convergence and cash-and-carry scoring
  fields (weights, entry/exit gaps, hold multipliers, borrow/lend rates).
- `/settings/fees-venues` Fees & venues: read-only live snapshot of fees, paired venues, and
  book-fetch knobs (`ConfigAccordion` mode `fees-venues`).
- `/settings/shared-defaults` Shared defaults: everyone-affecting runbook editor (`PATCH /config`
  with persist / preview / preset revert) plus a read-only operator runtime snapshot without
  fees/venues. Runtime-based personal profiles inherit the latest shared defaults after shared
  saves. "Disable profile" on personal group pages clears only personal preset/override fields
  and keeps tutorial progress flags.
- `/settings` redirects: `#style|notifications|hidden-deals` → Display & alerts; otherwise →
  Shared defaults (legacy hub; no fields of its own).
- `/config` redirects to `/settings/shared-defaults` (legacy SPA address).
- `/backtest` (primary bar) includes Summary, Replay, Execution gate, Strategy locks, History
  (per-pair replay history), and Survival (READY-episode survival and the persistence forecast).
- `/execution/preflight` Execution readiness (More > Tools).
- `/automation` Auto-trading (bar label Auto; More > Tools while live entry cannot be armed) provides one combined trader switch (`POST /automation/controls`
  with `target="all"`), a Test / Real money posture indicator (with an explicit confirmation sheet
  before arming live automation), key limits, active blockers, and the collapsed **Entry and exit
  decision logs** (evaluator decision logs with a page-size control plus the operator control log).
  The switch stays active and pauseable whenever either auto-entry or auto-exit is running.
- `/operations` Operations (More > Tools) has one tab per operator
  surface, kept in the URL as `?tab=`: `actions` (open/close with an explicit confirmation
  step and the attempt timeline), `positions` (open pairs, venue accounts,
  daily PnL), `guardrails` (risk decisions and next steps), and `continuity`
  (Snapshot health: durable snapshot capture health). Opens and closes are only enabled while
  `/execution/preflight` reports execution enabled, and the mode (dry-run or
  live) is shown before confirmation.
- `/more` More.
- Any other path shows the not-found page.

Learn pages (under the same layout, so the bottom menu stays):

- `/learn/about` About: explains the screener and the product modes; each
  mode card links to Settings, where the mode is chosen per user (static, no
  API calls). Reachable from Statistics / Check connection next steps and the
  `/product` redirect — not listed under More (avoids a second modes surface
  next to Settings).
- `/learn/how-it-works` explains the pipeline, the READY/WATCHING/BLOCKED
  verdicts (each links to Deals with that status), and the costs taken off the
  edge (static, no API calls).
- `/learn/glossary` Glossary: renders plain-English deal check phrases directly from `plainReasons.ts` (static, no API calls).
- `/learn/statistics` and `/learn/journal` (Daily history) show live aggregates and daily
  history from the read-only `/public/*` projections, and explain
  closed-channel, rate-limit and network failures. Cards and rows on Statistics
  link to Deals and Health. Daily history stays routable but off the menu until
  backtest capture is on.
- `/learn/onboarding` is the guided 3-step technical check (prerequisites,
  public access and venue connectivity, first runtime signal); its checks only
  read `GET /liveness`, `/public/status` and `/public/opportunities`. Steps
  already reached can be selected again. It is not the Getting started guide
  for traders, which is `/welcome`. When step 3 reaches "passed", onboarding
  completion is recorded in the user's profile.
- The old addresses `/product`, `/how-it-works`, `/statistics`, `/journal` and
  `/onboarding` redirect to their `/learn/*` page and keep the query and hash.

Known limitation (deep links): the single-host nginx template routes `/status`,
`/config`, `/positions`, `/opportunities`, `/automation`, `/backtest` and
`/execution/preflight` to the API, so a full-page load or refresh of those
paths returns API JSON instead of the SPA. Prefer `/settings/shared-defaults` for the
shared runbook editor (in-app `/config` redirects there). Template:
[nginx-arbitrage-single-host.conf](https://github.com/arbijuie/backend/blob/main/docs/operations/templates/nginx-arbitrage-single-host.conf).

Navigation registry:

- Bottom menu and More groups:
  [src/lib/navigation.ts](../src/lib/navigation.ts)

## Opening a position

"Open position" opens the Execution Sheet (`ExecutionSheet`). The button on a
deal card is only shown for Ready deals without a wrong-coin warning, and the
sheet checks the same rules itself.
"Open Both Legs" is enabled only when all of these are true:

- the pre-trade safety check (`GET /execution/preflight`) has answered;
- trading is turned on;
- the exchange route is ready (no `vooi_route_unavailable` blocker);
- the safety check does not block opening;
- the deal status is Ready;
- the price check does not show "probably not the same coin" (see [`src/lib/priceCheck.ts`](../src/lib/priceCheck.ts));
- in real-money mode, the risk box is ticked. It is asked every time and never
  shown in
  practice mode.

When a rule fails, a short sentence on the sheet says why. The backend also
refuses a manual open of a route that is not in the last screener output or is
not Ready, with
409 `route_not_screened` or 409 `route_not_ready`.

## Closing a position

"Close position" on `/positions` opens `ClosePositionDialog`. It names the
symbol and both exchanges and says that orders are sent to close both legs.
Outside practice mode it also says that the orders use real money. There are
two buttons, "Close both legs" and "Keep open", and no checkbox, so a trader
can exit quickly when funding flips.

The dialog behaves like the Execution Sheet for the keyboard: focus starts on
"Keep open", Tab stays inside, Escape cancels, and focus returns to the button
that opened it (or to the page heading when that button is disabled or gone).

## Supported Viewports

Layouts are mobile-first. Every primary page must be usable without
horizontal page scroll at these widths:

- Phone (`390px`): Single column; navigation is a fixed bottom tab
  bar.
- Tablet (`768px`): Two to four column grids; bottom tab bar.
- Desktop (`960px` and up): Navigation moves into the sticky top header;
  content up to `72rem`.

Wide tables scroll inside their own container; the page itself never scrolls sideways.
[e2e/responsive-layout.spec.ts](../e2e/responsive-layout.spec.ts) checks
every primary page, including the learn pages, at 390px and 768px for
horizontal overflow and keeps the title and navigation on screen. Playwright
also runs the whole e2e suite on a phone (`chromium-mobile`, Pixel 7) and a
tablet (`chromium-tablet`, 768px) project next to `chromium-desktop`.

## Design Tokens

The design system lives in [src/styles](../src/styles):

- `_tokens.scss`: the only place that holds raw values. Colors, type scale,
  spacing (0.25rem grid), radius, shadows, z-index, motion, layout sizes and
  the 390 / 768 / 960 / 1280px breakpoints. Each token is emitted once as a
  CSS custom property on `:root`
  (`--color-surface`, `--space-3`, ...).
- `_mixins.scss`: base styles built from tokens: `card`, `button($variant)`,
  `badge($tone)`, `pill`, `input`, `select`, `chip`, `callout($tone)`,
  `focus-ring`, and the shared page frame.
- `_variables.scss`: injected into every SCSS module as `v`. It forwards the
  two files above
  and keeps the older `$bg-card`-style names as aliases.

Usage in a module:

```scss
.panel {
  @include v.card;
  gap: v.space(3);
  color: v.color(text-secondary);

  @include v.bp-up(md) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
```

Rules:

- Do not put hex or rgba values in modules; add or reuse a token.
- Text colors and fill colors are separate tokens. `*-text` colors are for
  text on dark surfaces; `*-fill` colors are solid backgrounds under
  `text-on-fill` (white). Both clear WCAG AA 4.5:1, which the axe e2e suites
  enforce.
- State is never shown by color alone: badges and dots always come with a text label.
- Keep the visible focus ring (`focus-ring` mixin) on every interactive element.

## Quality Checks

```bash
pnpm lint
pnpm test
pnpm build
pnpm types:check
pnpm audit:ci
pnpm test:e2e:install
pnpm test:e2e
pnpm test:e2e:local
```

## Accessibility and E2E

Primary suites:

- Accessibility scan: [e2e/accessibility.spec.ts](../e2e/accessibility.spec.ts)
- Keyboard navigation:
  [e2e/keyboard-navigation.spec.ts](../e2e/keyboard-navigation.spec.ts)
- Learn pages and redirects: [e2e/learn-layout.spec.ts](../e2e/learn-layout.spec.ts)
- Responsive layout (390px and 768px):
  [e2e/responsive-layout.spec.ts](../e2e/responsive-layout.spec.ts)

Read-only guard: the Statistics, Daily history and Onboarding specs
([e2e/public-pages.spec.ts](../e2e/public-pages.spec.ts),
[e2e/onboarding.spec.ts](../e2e/onboarding.spec.ts)) record every API request.
Public reads must stay on the allowlist (`/liveness`, `/public/status`,
`/public/opportunities`, `/public/correlation`, `/public/journal`); everything
else must be a GET, apart from the WebSocket ticket request of the shell
(`POST /ws/auth-ticket`).

Fixture data:

- [e2e/fixtures](../e2e/fixtures)

## Contributing

- Open frontend issues:
  [github.com/arbijuie/frontend/issues](https://github.com/arbijuie/frontend/issues)
- Backend issue workflow:
  [issue-management-workflow.md](https://github.com/arbijuie/backend/blob/main/docs/operations/issue-management-workflow.md)
