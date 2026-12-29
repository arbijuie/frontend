# ARBBIT Frontend guide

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

Web UI for the ARBBIT funding-arbitrage screener (Telegram Mini App).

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

Every page uses one layout (`OperatorLayout`) with a bottom menu on every screen:

- Bar: **Deals · Backtest · My open deals · Auto · More**. Auto stays on the bar even when trading is off.

- `Deals` (`/`): Trader first view with All / Ready / On watch / Blocked tiles, a trust block, fee warning, full venue list, current problems, Ready cards, and a collapsed On watch group. One card per coin and venue pair. The card shows the best Ready % / year before fees, otherwise the best Watching % / year before fees, and names the strategy inside. Pairs whose strategies are all Blocked stay off the trader list and remain under Deals → For experts, including a wrong-token pair. The Blocked tile opens For experts and scrolls to the blocked pairs, which then sit right under the filters, above the expert panels. A wrong-token pair that is not all-Blocked also stays off the trader list, in a separate For experts group that keeps the card's Ready, On watch, or Blocked status. Missing-fee Watching stays visible with a warning; Aster copy names the wallet-deposit wait. More details on such a card shows Unknown for Costs to enter and exit and for Pays off in, like the deal page. Deals → For experts edits the five personal knobs `min_score_bps`, `expected_hold_hours`, `default_order_size_usd`, `max_entry_slippage_bps`, and `max_reasonable_apr` via `PATCH /me/preferences`, and holds the former Health expert panels.
- `Backtest` (`/backtest`): Replay, history, and survival analysis — always on the primary bar. Summary, Replay, Execution gate, Strategy locks, Detail, History, and Survival stay. Replay names the data source. An after-cost result appears only when replay returns closed trades and cost fields. Daily history opens from Backtest.
- `My open deals` (`/positions`): open pairs. Empty book names the reason: trading off, no Ready deal, or nothing opened yet.
- `Auto` (`/automation`): one trader switch, locked reason, Test posture, style, and three limits. Real money stays out of the first view.
- `More` (`/more`): Getting started, then For experts. It stays highlighted on Learn pages, on `/welcome`, and on `/settings*`.

Groups under More (order: Getting started → For experts):

- Getting started: Getting started (`/welcome`), How it works (`/learn/how-it-works`), Display & alerts (`/settings/display-alerts`).
- For experts: Statistics (`/learn/statistics`), Fees & venues (`/settings/fees-venues`), Check connection (`/learn/onboarding`), Shared defaults (`/settings/shared-defaults`), Execution readiness (`/execution/preflight`), Operations (`/operations`).
- Daily history (`/learn/journal`) stays routable and opens from Backtest. `/learn/about` and `/product` redirect to How it works.
- `/status` redirects to Deals `#trust`. There is no separate Health screen.
- Legacy `/settings/deal-readiness`, `/settings/sizing-capital`, `/settings/risk-safety`, and `/settings/strategy-tuning` redirect to Display & alerts `#style`. Bare `/settings` redirects (Display & alerts hashes → that page; otherwise Shared defaults at page top). Legacy `/config` redirects to Shared defaults.

The header has a Back and a Forward button. They follow the in-app history,
including filter changes on Deals, and stay reachable with the keyboard when
unavailable (`aria-disabled`). After a reload the history starts again, so
Forward is unavailable until the user goes back.

The menu lives in `NAV_ITEMS` and the groups under More in `MORE_SECTIONS`,
both in [src/lib/navigation.ts](../src/lib/navigation.ts). A new
screen is added to `MORE_SECTIONS` unless it truly belongs on the bottom menu.

## Main Routes

Routes are in [src/App.tsx](../src/App.tsx):

- `/` Deals: All / Ready / On watch / Blocked tiles, trust block (`#trust`), fee warning, full venue list, current problems, Ready cards, collapsed On watch. Combined cards and all-Blocked hide are described above. When nothing is Ready, the empty banner names the On watch count and the leading reason, with Why so few pointing at `#trust`, Show deals on watch, and Notify when Telegram alerts work. Expert search, sort, strategy controls, former Health panels, all-Blocked pairs, and wrong-token pairs that are not all-Blocked stay under "For experts". A Ready card can open a deal (see "Opening a position") and link to the deal page.
- `/deals/:symbol/:long/:short` Deal page: Buy / Sell, ≈ % / year, How it adds up, next payout, reasons, wrong-coin warning. When fees, `min_profitable_hours`, and the hold window are known, the headline is what you keep after fees over that hold window, and Pays off in is the time to earn back the costs. A null `hours_to_breakeven` only means the entry price gap is already in the trader's favour. Otherwise the headline is the gross payout difference. The size calculator shows only when fees and payoff are trustworthy. Enter in test mode when Ready and trading is on. Details for experts stay collapsed.
- `/positions` My open deals (menu): open pairs with Net PnL, funding income, notional and Net APR, the 7 day realized PnL, and "Close position" (see "Closing a position"). Empty book names trading off, no Ready deal, or nothing opened yet. The Positions tab in `/operations` stays the operator view.
- `/welcome` Getting started (More → Getting started): three short screens (Earn from funding payments, Know the risks, Careful / Balanced / Bold) with Skip and Start in test mode. Signed-in profiles that have not finished or skipped Welcome are redirected here from `/` and `/deals/*`. An unsigned browser visit is optional. Check connection stays linked, pointing at For experts. An authenticated save failure stays on Welcome with an error alert rather than falling back to localStorage. Existing custom Config overrides are preserved unless the user selects a new style. Real money stays out of first-run.
- `/status` redirects to `/#trust` on Deals. The page scrolls to the trust block when that link is followed and when status first arrives, then leaves the scroll position alone on later status refreshes. Trust copy (System OK / Running with limits, freshness, silent venues, why nothing is Ready, current problems, full venue list) lives on Deals. Former Health expert panels — Runtime Knobs, Pipeline Diagnostics, Live Transport, Stop-Trading Latch — live under Deals → For experts. The Stop-Trading Latch card reads `GET /risk/stop-trading`. When a critical stop needs a manual acknowledgment, expand **For experts**, enter a reason, review the confirmation step, and submit `POST /risk/stop-trading/ack`.
- `/settings/display-alerts` Display & alerts (More → Getting started): Notifications (`#notifications`) and Hidden deals (`#hidden-deals`) come first, then Style (`#style`). Style is the personal preset entry: a compact Careful / Balanced / Bold picker with the selected style's description below it. The collapsed **Customize** section holds Discovery and the Style-owned fields. Score, hold, order, slip, and max diff APR stay editable on Deals → For experts and are hidden here. `anti_churn_cooldown_s`, `anti_churn_score_multiplier`, `basis_exit_bps` and `basis_max_hold_multiplier` do not affect the personal Deals feed, so Style hides them; they stay on Shared defaults and any stored personal values are still saved. Save writes the full personal field set through `PATCH /me/preferences` (`preset` + `runbook_overrides`) via `src/lib/runbookPreferences.ts` so hidden Deals overrides persist. Changing the style preset, here, on Deals → For experts or in Welcome, keeps those stored values. **Use live defaults** followed by **Save style** clears the whole personal style. Legacy `/settings#style|notifications|hidden-deals` redirects here.
- `/settings/deal-readiness`, `/settings/sizing-capital`, `/settings/risk-safety`,
  `/settings/strategy-tuning` redirect to `/settings/display-alerts#style` (Style-owned fields live under Style; the five Deals knobs live on Deals).
- `/settings/fees-venues` Fees & venues (More → For experts): last-pass live taker fees from `GET /status`
  `venue_fees`, Hyperliquid wallet lookup identity from `GET /config`, and paired-venue /
  book-fetch knobs (`ConfigAccordion` mode `fees-venues`). The fee warning stays on Deals.
- `/settings/shared-defaults` Shared defaults (More → For experts): everyone-affecting runbook editor (`PATCH /config`
  with persist / preview; no preset revert buttons) plus a read-only operator runtime snapshot
  without fees/venues. The snapshot lists only the 26 runtime values the editor does not cover.
  This is the only Settings screen that shows the full shared number set at once. Runtime-based
  personal profiles inherit the latest shared defaults after shared saves. Style and Shared
  defaults share one field component (`src/components/SettingsFields`) and one grouping from
  `src/lib/settingsModel.ts`: Deal readiness, Sizing & capital, Risk & safety, Price gap and
  Cash & carry. Field help opens from the `?` tooltip, a short inline note stays only where 0
  switches a limit off, and units sit inside the inputs. `max_position_pct`,
  `max_volume_fraction`, `correlation_threshold` and `hold_window_instability_scale` are edited
  as percentages and stored as 0–1 fractions; an untouched value is kept exactly. Max
  auto-deleverage risk is a 0–5 selector, booleans and the Auto switch use the shared `Switch`,
  and an invalid or out-of-range number shows its error next to the field. The ranges in
  `src/lib/settingsValidation.ts` mirror the backend `Settings` validators. Save and Reset appear only after a change. Save
  payloads keep the raw stored values. The Deals knobs use the same units and help tooltips.
- `/settings` redirects: `#style|notifications|hidden-deals` → Display & alerts; otherwise →
  Shared defaults at page top (legacy hashes like `#shared-screener` are dropped).
- `/config` redirects to `/settings/shared-defaults` (legacy SPA address).
- `/backtest` (primary bar) includes Summary, Replay, Execution gate, Strategy locks, History
  (per-pair replay history), and Survival (READY-episode survival and the persistence forecast).
  Replay shows the data source in plain words (`runtime_capture` or `vooi_seed_overlay`). After-cost
  copy appears only when replay returns closed trades. Empty capture does not invent a result.
  Daily history opens from Backtest.
- `/execution/preflight` Execution readiness (More → For experts).
- `/automation` Auto-trading (bar label Auto) provides one combined trader switch (`POST /automation/controls`
  with `target="all"`), Test posture on the first view, key limits, active blockers, and the collapsed **Entry and exit
  decision logs**. Real money stays out of the first view. If the server is already live, arming still asks for the existing confirmation sheet.
  The switch stays active and pauseable whenever either auto-entry or auto-exit is running.
- `/operations` Operations (More → For experts) has one tab per operator
  surface, kept in the URL as `?tab=`: `actions` (open/close with an explicit confirmation
  step and the attempt timeline), `positions` (open pairs, venue accounts,
  daily PnL), `guardrails` (risk decisions and next steps), and `continuity`
  (Snapshot health: durable snapshot capture health). Opens and closes are only enabled while
  `/execution/preflight` reports execution enabled, and the mode (dry-run or
  live) is shown before confirmation.
- `/more` More.
- Any other path shows the not-found page.

Learn pages (under the same layout, so the bottom menu stays):

- `/learn/about` and `/product` redirect to How it works. About content lives on How it works.
- `/learn/how-it-works` explains what a deal is, the Ready / On watch / Blocked
  verdicts (each links to Deals with that status), the costs taken off the
  income, and Careful / Balanced / Bold (static, no API calls).
- `/learn/statistics` (More → For experts) and `/learn/journal` (Daily history, opened from Backtest) show live aggregates and daily
  history from the read-only `/public/*` projections, and explain
  closed-channel, rate-limit and network failures. Venue rows on Statistics
  link to Deals `#trust`.
- `/learn/onboarding` is the guided 3-step technical check (prerequisites,
  public access and venue connectivity, first runtime signal); its checks only
  read `GET /liveness`, `/public/status` and `/public/opportunities`. Steps
  already reached can be selected again. It is not the Getting started guide
  for traders, which is `/welcome`. When step 3 reaches "passed", onboarding
  completion is recorded in the user's profile. More → For experts.
- The old addresses `/product`, `/how-it-works`, `/statistics`, `/journal`,
  `/onboarding`, and `/status` redirect and keep the query. `/status` lands on Deals `#trust`.

Deep links: the single-host nginx template already serves the SPA for a page load of
`/status`, `/config`, `/positions`, `/automation`, `/backtest` and
`/execution/preflight`. A ship check still confirms a full-page load of those menu paths
opens the Mini App. Prefer `/settings/shared-defaults` for the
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

## Production Deploy

[deploy-production.yml](../.github/workflows/deploy-production.yml) deploys automatically only
after a successful CI run for a push to this repository's own `main`. Pull request runs, forks,
the nightly CI run and manual CI runs never deploy.

[rollback-production.yml](../.github/workflows/rollback-production.yml) writes
`<repo_dir>/.rollback.hold` on the host before it syncs the target. While that file exists, every
deploy, dry runs included, fails before syncing. To resume, run Deploy Production manually with
`dry_run=false` and `release_rollback_hold=true`, usually with `ref=main`. The hold is removed
only after that deploy's probe passes.

Deploy and rollback share the host lock `<repo_dir>/.deploy.lock`. A run waits up to five minutes
for it and then fails. If a lost runner leaves the lock behind, confirm that no frontend deploy or
rollback is running and delete the file on the host.

The API URL must use `https://`. The post-deploy probe uses verified HTTPS only: the SPA root
must answer `200`, and anonymous `GET /status` and `GET /opportunities` must answer a JSON `401`.
`node --test scripts/deploy-workflow.test.mjs` checks these rules.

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
