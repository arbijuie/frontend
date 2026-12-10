# Arbijuie — UX/UI plan (v4)

Status: v4 UX feature branches (#883–#888) merged to `main` (2026-12-07) with review and e2e fixes.
Base: `main`. Sources: `docs/ux-redesign/mockups/01`–`12`, `docs/ux-redesign/README.md`,
`docs/ux-redesign/Arbijuie-UX-redesign.pdf`.
Out of scope: the Settings plain-label dictionary and the Basic / For experts field split.
That work stays a separate change. This plan only says where Settings sits in the app.

Visual language is already in `frontend/src/styles/_tokens.scss`: background `#0b0e14`,
violet actions `#7c4dec`, green income `#22c55e`, yellow caution `#facc15`, red danger
`#f87171`. Do not invent a second palette.

## 1. Who the app is for

A new trader opens Arbijuie inside Telegram on a phone. Every screen answers one of three
questions: can I make money right now, what do I tap, is everything OK. Real money is a
later, explicit choice. Test mode is the default.

## 2. Scenarios

| ID | Person | Goal | Success |
|---|---|---|---|
| S1 | First launch | Understand the app and leave in test mode with a style | Lands on Deals, test mode on, style stored |
| S2 | Returning, deals exist | See what to open in two seconds | Ready count, one %/year per card, one Open |
| S3 | Returning, nothing ready | Know why and what to do | Empty state, reason, notify or Health |
| S4 | Opens a ready deal | Check the sum and enter in test | Income − fees = kept, one test button |
| S5 | Opens a watched deal | Learn why it is not ready | Reasons plus what would make it ready |
| S6 | Hits a wrong token | Not treat the gap as profit | Red block, prices, no enter button |
| S7 | Wants automation | Turn Auto on, or see why it cannot | One switch, Test / Real money, three limits |
| S8 | Switches to real money | Accept the risk with the limits in view | Sheet, checkbox, button stays off until checked |
| S9 | Something is wrong | See the traffic light and the next action | Health: status, to-do, exchanges, open deals |
| S10 | Wants depth | Find learn material or expert tools | More, experts collapsed away from the first tap |

## 3. Path from first launch to real money

```text
Telegram opens the mini app
  → Welcome, once (screens 06–08)
      1. What the app does
      2. Three risks
      3. Style: Careful / Balanced / Bold, test mode on
  → Deals (01, or 02 if nothing is ready)
  → Deal (03 ready, 04 on watch, 05 wrong token)
  → Enter in test mode (no real-money sheet)
  → Auto (09), still on Test
  → Real money sheet (12): limits + "I understand the risks"
  → Only then a live order
Health (10) is the side door whenever a control says it cannot work.
More (11) is style, learn, and experts. It is not a step on the money path.
```

Skip on step 1 still must leave test mode on and must not skip the real-money sheet later.

## 4. What each mockup gives the trader

| Screen | File | Gives | Primary control |
|---|---|---|---|
| Deals | `mockups/01-deals.jpg` | Ready count, three cards, watch collapsed | Open on a card |
| Deals empty | `mockups/02-deals-empty.jpg` | Honest empty, why, where to go | Notify me in Telegram |
| Deal ready | `mockups/03-deal-detail.jpg` | One %/year, the sum, next payout | Enter in test mode |
| Deal on watch | `mockups/04-deal-blocked.jpg` | Why not yet, what would unlock it | Notify me when ready |
| Wrong token | `mockups/05-deal-warning.jpg` | Outlier price, deal hidden from the list | Hide this deal |
| Onboarding 1 | `mockups/06-onboarding-1.jpg` | One paragraph, no connection test | Next, Skip |
| Onboarding 2 | `mockups/07-onboarding-risks.jpg` | Fees, rate flips, exchange failure | Next |
| Onboarding 3 | `mockups/08-onboarding-style.jpg` | Careful / Balanced / Bold, test on | Start |
| Auto | `mockups/09-auto.jpg` | One switch, mode, style, three limits | Switch, or Fix in Health |
| Health | `mockups/10-health.jpg` | Light, to-do, exchanges, open deals | First to-do row |
| More | `mockups/11-more.jpg` | Settings, Learn, For experts | Style, or Full config for experts |
| Real money | `mockups/12-confirm-real-money.jpg` | Limits repeated, risk accepted | Use real money, after the checkbox |

Coins and numbers on 01, 03 and 04 are examples. 02, 05 and 10 use figures from the live
feed of 19 Oct 2026. Exchange marks on Health are drawn, not official logos.

## 5. Code on main versus the mockups

### Already aligned

- Palette and type ramp: `frontend/src/styles/_tokens.scss`.
- Four-item bottom menu and the More registry: `frontend/src/lib/navigation.ts`,
  `frontend/src/pages/MorePage/MorePage.tsx`.
- Deals title, plain sentence when nothing is ready, expert numbers behind a disclosure:
  `frontend/src/pages/OpportunitiesPage/OpportunitiesPage.tsx`,
  `frontend/src/lib/dealsSummary.ts`.
- Card headline in %/year: `frontend/src/components/OpportunityCard/OpportunityCard.tsx`,
  `frontend/src/lib/dealFormat.ts`.
- Deal page: Buy/Sell, expected income, costs, payoff, plain reasons, price warning,
  expert `<details>`, sticky action: `frontend/src/pages/DealPage/DealPage.tsx`,
  `frontend/src/lib/plainReasons.ts`, `frontend/src/lib/priceCheck.ts`.
- Welcome copy (four steps, not three) and a dismissible hint:
  `frontend/src/pages/WelcomePage/`, `frontend/src/components/WelcomeHint/WelcomeHint.tsx`.
- Real-money checkbox that disables the live action:
  `frontend/src/components/RealMoneyConfirm/RealMoneyConfirm.tsx`, used by
  `frontend/src/pages/AutomationPage/AutomationPage.tsx`.
- Health light and exchange list: `frontend/src/components/HealthLight/HealthLight.tsx`,
  `frontend/src/components/ExchangeHealthList/`.
- Style presets exist, under other names: `frontend/src/lib/productModes.ts`
  (Steady → conservative, Standard → balanced, Active → aggressive, Discovery → exploratory).

### Diverges

| Mockup | Current behaviour | Files |
|---|---|---|
| Menu Deals / Auto / Health / More | Deals / Health / Settings / More. Auto is under More → For experts while execution is latched off | `navigation.ts` |
| Deals is a ready count plus three cards | Strategy `<select>`, transport line, StatsGrid, search, sort, status chips, full list | `OpportunitiesPage.tsx`, `OpportunitiesList`, `StatsGrid` |
| Empty state explains missing fees and offers Telegram | "No deals right now" plus "nothing currently meets the configured thresholds" | `OpportunitiesPage.tsx` |
| Enter in test mode, experts collapsed | Button says "Open position". Expert block exists. bps still on the card when expanded | `DealPage.tsx`, `OpportunityCard.tsx` |
| On watch: why, and what would make it ready | Reasons only. No "what would make it ready", no per-deal notify | `DealPage.tsx` |
| Wrong token hidden from the list, Hide button | Warning on the deal. Opening is blocked. The card can still appear in the list | `priceCheck.ts`, `DealPage.tsx`, `OpportunitiesList` |
| 3-step welcome with style and test mode | 4-step lesson. Style is not chosen. Route is optional via the hint, not a gate | `welcomeSteps.ts`, `WelcomeHint.tsx` |
| Connection test is not the introduction | `/learn/onboarding` is still a device and API check | `OnboardingPage.tsx` |
| Auto: one switch, Test / Real money, three limits | Two cards, Auto-entry and Auto-exit, pause reason, decision logs | `AutomationPage.tsx` |
| Real-money sheet over Auto with limits | Inline checkbox block, not a sheet, limits not repeated | `RealMoneyConfirm.tsx` |
| Health: light, to-do, exchanges, my open deals | Light plus runtime knobs, pipeline diagnostics, WS cards, stop-trading | `StatusPage.tsx` |
| More → Style, Notifications, Language | More has Learn and For experts only. Settings is its own tab, the runbook editor | `MorePage.tsx`, `ConfigPage.tsx` |
| Careful / Balanced / Bold | Steady / Standard / Active / Discovery, thresholds still say "bps" | `productModes.ts` |

### Missing as screens or states

- First-launch gate. `welcome_completed` is stored, nothing routes a new session to `/welcome`.
- Telegram "notify me" from the empty list and from a watched deal. No UI, no client call.
- "Hide this deal" with a place the trader can undo it.
- Glossary screen. Codes are translated in `plainReasons.ts` and have no page.
- Language row. English only. Do not build a picker with one language; show the row as English.
- Notifications screen. One switch, "Tell me when a deal is ready".
- Trader Settings home (Style, Notifications, Language). The runbook editor is Full config
  and stays out of this plan's field-label work.
- To-do list on Health derived from the same reasons the empty state and Auto use.
- Open deals block on Health. Positions already live at `/positions`.

## 6. UX problems

1. The first screen still offers a strategy filter, a transport status and a full list.
   A new trader cannot see "what do I tap" before reading chrome.
2. The empty state describes the screener, not the trader's next action.
3. Welcome can be skipped forever via "Got it", and it never sets a style or test mode.
4. "Open position" does not say whether money moves. Test and live share one verb.
5. A personalized profile blocks opening with an operator sentence ("Turn off personal
   profile overrides"). That is a dead end on the money path.
6. Wrong-token deals can still occupy the list, which is how a gap gets read as profit.
7. Auto's disabled state is split across two mode cards. The mockup's single reason plus
   "Fix in Health" is the pattern to keep.
8. Health answers "is everything OK" after operator cards. The light is there; the to-do
   is not the first action.
9. Experts are one tap away in the tab bar (Settings → the full editor) and also correctly
   collapsed on Deals and the deal page. The tab is the leak.
10. Phone ergonomics: the sticky deal action is right; the deals header is tall; the
    floating refresh competes with the bottom menu. Targets under 44px in filter chips
    and expert summaries need a pass with the existing axe suites.
11. Trust: green %/year while fee data is missing over-claims. README section 5: green is
    income only, and missing fees must say "estimated" or block the deal.
12. `ExecutionSheet` is a second confirmation with its own language. The trader should
    meet one test button or one real-money sheet, not both vocabularies.

## 7. Target UX

### Information architecture

```text
Tab Deals     /                         ready, then on watch
Tab Health    /status                   light, to-do, exchanges, open deals
Tab More      /more
  Settings    (new short screen)        Style, Notifications, Language
  Learn       /welcome, /learn/*        how it works, glossary, statistics
  For experts /config, /backtest, /execution/preflight, /operations, /automation logs
Deal          /deals/:symbol/:long/:short
Sheet         real money, from Auto and from a live open
```

Auto is not a fourth tab while execution is latched off (`navigation.ts` already says so).
When live entry is allowed for this user, Auto replaces the Settings tab. Until then, Auto
is the first row of More, and the tab bar stays Deals / Health / Settings only if Settings
is the short screen. The runbook editor must not be a tab. That placement is in this plan.
Renaming the editor's fields is not.

### Principles

- One question per screen. Secondary facts go behind "Details for experts".
- One headline number: net %/year after fees. Lists use whole percent. Detail uses two
  decimals. 10 bps is shown as 0.10% where a percent is required.
- Green means income or ready. Yellow means waiting. Red means blocked, cost, or danger.
- Words: "Buy on X → Sell on Y". No raw reason codes on screen. Preset keys stay in the API.
- Test mode is the default and is named on the button. Real money has its own sheet.
- A control that cannot work is disabled and says why, with one link to the fix.
- Experts stay in the product. They are a section, not the home screen.

### Tone

Short, concrete, second person. Say what happened and what to tap. Do not say "screener",
"runtime", "payload", "bps" on a trader surface. Risk sentences are already good in
`RealMoneyConfirm` and `welcomeSteps.ts`; reuse them instead of writing a new voice.

### Flow details worth fixing in copy

- Ready deal ends in "Enter in test mode" and the line "No real money is used".
- Watched deal has no open button. It has reasons and "Notify me when ready".
- Wrong token has no open button. Copy the fixed sentence from README section 5.
- Auto off because trading is off: "Can't turn on: trading is off in settings." Link to Health.
- Real-money button label is "Use real money". It is disabled until the checkbox is on.
  "Stay in test mode" closes the sheet.

## 8. Work plan

Each item is one reviewable change. Done means the criterion is true on a 390px viewport
and the existing Vitest or Playwright coverage for that screen is updated. Backend work
is called out; do not fake its result in the UI.

### Now

1. **Trust gate for the list.** A deal with a price gap over 20% or 3× the other venues
   does not appear in the default Deals list. The deal route still opens it as screen 05.
   Files: `priceCheck.ts`, `OpportunitiesList` (or the finder, if the list must not receive
   it), `DealPage.tsx`. Done: a PRL-style fixture is absent from `/` and present on its URL
   with the red warning and no open button.
2. **Deals, ready path (screen 01).** Default `/` shows a ready count, up to three ready
   cards (symbol, buy → sell, %/year, risk word, Open), and a collapsed "On watch (N)".
   Strategy, sort, search, raw counts and knobs stay inside the existing expert disclosure.
   Files: `OpportunitiesPage.tsx`, `OpportunitiesList`, `OpportunityCard.tsx`. Done: with
   three ready fixtures, no strategy `<select>` is visible until experts are opened.
3. **Deals, empty path (screen 02).** Zero ready deals show the empty state, the watch
   count, one reason, and a link to `/status`. Notify is present only if a client API
   exists; otherwise the button is omitted, not faked. Files: `OpportunitiesPage.tsx`,
   `EmptyState`, `dealsSummary.ts`. Done: the words "configured thresholds" are gone.
4. **Deal actions (screens 03 and 04).** Ready and dry-run: button "Enter in test mode".
   Not ready: no button, reasons, and a "what would change" line from `plainReasons`.
   Files: `DealPage.tsx`, `plainReasons.ts`, `ExecutionSheet.tsx` copy. Done: a ready
   fixture in dry-run does not say "Open position".
5. **Welcome once (screens 06–08).** If `tutorial.welcome_completed` is false, the app
   opens `/welcome` before Deals. Three steps. Step 3 writes the existing preset
   (Careful → conservative, Balanced → balanced, Bold → aggressive) and leaves test mode
   on. Discovery / exploratory is not on this step. Files: `WelcomePage.tsx`,
   `welcomeSteps.ts`, the session gate that already wraps operator routes, `productModes.ts`
   labels only. Done: a new profile cannot reach `/` without completing or explicitly
   skipping, and a skip still does not enable live orders.

### Next

6. **Auto page (screen 09).** One switch, Test / Real money, style link, three limits
   (size, deals at once, minimum %/year). Entry and exit logs move under a disclosure.
   If the switch cannot arm, show the existing `postureWarnings` sentence and a Health link.
   File: `AutomationPage.tsx`. Done: the default view has one switch, not two mode cards.
7. **Real-money sheet (screen 12).** `RealMoneyConfirm` becomes the sheet: limits, checkbox,
   disabled "Use real money", "Stay in test mode". Used by Auto and by a live open.
   A dry-run open does not show it. Done: the confirm control is disabled while unchecked,
   and a test-mode open never mounts the sheet.
8. **Health trader view (screen 10).** Order: `HealthLight`, a to-do built from the same
   gate messages, `ExchangeHealthList`, a link to `/positions` for open deals. Knobs,
   pipeline, WS and stop-trading stay, inside "For experts". File: `StatusPage.tsx`.
   Done: the first heading under the title is the light, and a missing-fee fixture shows
   one to-do row.
9. **More and the short Settings home (screen 11).** Add Style, Notifications, Language
   above Learn. Style reuses the step-3 control. Notifications is one switch when the API
   exists. Language is the word English with no picker. Full config remains `/config`.
   Files: `navigation.ts`, `MorePage.tsx`, one new page. Done: a trader can change style
   without scrolling the runbook editor. Field relabeling of that editor is a different PR.
10. **Card and deal expert collapse.** Expanded card metrics that say "bps" or "score"
    move under the existing expert disclosure. The visible card matches screen 01.
    File: `OpportunityCard.tsx`. Done: the collapsed card has no "bps" string.

### Later

11. Glossary page using the README section 6 table, rendered from the same map as
    `plainReasons.ts`. Link from More → Learn.
12. Per-deal and empty-state Telegram notify, after a backend subscription exists.
13. "Hide this deal" plus a way to unhide, persisted per user.
14. Statistics count deals rather than reasons (README rollout step 9).
15. Replace the connection-test role of `OnboardingPage.tsx` in Learn with a labeled
    "Check connection", so it is no longer mistakable for first launch.
16. Bottom-tab swap: Auto takes the third tab only when this user can arm live entry.
    Until then the comment in `navigation.ts` stands.
17. Official exchange marks. The mockup logos are placeholders. Do not ship them as brand.

### Delivery status (merged 2026-12-07)

All six UX feature branches (#883–#888) are merged into `main` along with review fixes, Playwright
e2e selector updates (#881), and `GlossaryPage` wired to `plainReasons.ts` (#877).

| Branch | PR | Plan items | State |
|---|---|---|---|
| `ux/redesign-work` | #882 | Plan document only | Merged |
| `ux/health-trader` | #883 | 8 | Merged |
| `ux/deals-feed` | #884 | 1, 2, 3, 10 | Merged |
| `ux/money-path` | #885 | 4, 6, 7 | Merged |
| `ux/statistics-counts` | #886 | 14 | Merged |
| `ux/welcome-once` | #887 | 5 | Merged |
| `ux/more-learn` | #888 | 9, 11, 15 | Merged |

**GitHub tracking:** program parent
[#619](https://github.com/MarchenkoRuslan/arbitrage/issues/619) (milestone *Distribution
Readiness*). Closed UX issues #303 and #550 are historical; do not reopen.

### Delivered on `main` (known gaps)

- **Deals feed:** danger `priceCheck` hidden from default list; per-user hidden deals excluded
  with Settings unhide path (#876); ready-first UI; empty state with Health link and real Telegram
  notify action when user alerts are enabled (#875); collapsed card without bps; filtered
  zero-result state and personalized preview switch to shared list. Gap: On watch row only when
  some ready deals exist.
- **Money path:** "Enter in test mode"; Auto single-switch layout (mixed-mode pause safe, surfaces
  per-mode blockers, correlated cap labeled accurately, Style links to `/settings#style`);
  real-money sheet with checkbox and keyboard/focus trap; dynamic bottom tab swaps Settings for
  Auto when `can_arm_live_entry` is true (#878). Gap: UI cannot flip `exec_dry_run` via
  `PATCH /config` (#880).
- **Welcome:** three steps + gate on `/` and `/deals/*`; posture read from `/config`; preserves
  existing custom overrides. Gap: unsigned sessions not redirected; preferences load failure leaves
  `/` visible.
- **Health:** light, to-do, exchanges, positions link; operator cards under For experts. Gap:
  to-do text is gate-derived, not per-venue fee names; exchange list stays text-only pending
  approved official assets (#879).
- **More / Learn / Settings:** trader Settings page on primary `Settings` tab (`/settings`) with
  Style, real Telegram Notifications toggle (#875), Hidden deals unhide manager (#876), and
  Language; Full config (`/config`) split into Basic and For experts with plain-English labels,
  one-line help, and On/Off diff previews (#873); glossary driven from `plainReasons.ts` (#877);
  onboarding title "Check connection".
- **Statistics:** deal counts for headline grades. Gap: funnel card still uses
  `screener_ready_candidates`.

### Remaining work (tracked as GitHub issues under #619)

| Issue | Topic | State |
|---|---|---|
| [#873](https://github.com/MarchenkoRuslan/arbitrage/issues/873) | Settings: plain labels, Basic / For experts, accessible full config | Delivered |
| [#874](https://github.com/MarchenkoRuslan/arbitrage/issues/874) | Rebase branches, dedupe plan, open PRs | Delivered |
| [#875](https://github.com/MarchenkoRuslan/arbitrage/issues/875) | Telegram notify when deal ready (plan 12) | Delivered |
| [#876](https://github.com/MarchenkoRuslan/arbitrage/issues/876) | Hide deal + unhide (plan 13) | Delivered |
| [#877](https://github.com/MarchenkoRuslan/arbitrage/issues/877) | Glossary from `plainReasons.ts` (plan 11) | Delivered |
| [#878](https://github.com/MarchenkoRuslan/arbitrage/issues/878) | Auto tab when live entry allowed (plan 16) | Delivered |
| [#879](https://github.com/MarchenkoRuslan/arbitrage/issues/879) | Exchange logos on Health (plan 17) | Open (awaits approved brand assets or text-only call) |
| [#880](https://github.com/MarchenkoRuslan/arbitrage/issues/880) | Real-money mode needs config/API | Open (awaits product/safety decision on `exec_dry_run`) |
| [#881](https://github.com/MarchenkoRuslan/arbitrage/issues/881) | Playwright / e2e after merge | Delivered |

All are native sub-issues of [#619](https://github.com/MarchenkoRuslan/arbitrage/issues/619)
(milestone **Distribution Readiness**). Label: `feature`, `javascript` where applicable.

### Explicitly not in these six feature branches

- `FIELD_LABELS`, Basic / For experts split, and `ConfigDiffPreview` copy for the runbook
  editor (Settings issue above).
- New execution, risk automation, or alert behaviour. Notify and Auto only display and
  call paths the API already has, unless a later item says a backend is required.
- Renaming preset keys (`conservative`, `balanced`, `aggressive`, `exploratory`).

## 9. Risks

| Risk | Why it matters | Guard |
|---|---|---|
| Pretty %/year on bad inputs | A wrong token or missing fees looks like yield | Item 1 before items 2–4. If fees are missing, say so or hide the deal |
| Test button submits a live order | The label would be a lie | Item 4 reads `exec_dry_run` / the open gate. Live uses item 7 |
| Welcome writes a preset the trader did not mean | Style changes the deals they see | Step 3 shows one sentence of effect. Skip keeps the previous preset |
| Two style editors | Welcome, short Settings, and Product Modes can drift | One component, three call sites. Preset keys unchanged |
| Personalized feed cannot open | Current DealPage dead end | Say "This list is a preview. Open from the shared list." Do not mention overrides |
| Nginx sends `/status` and `/config` to the API | A full reload of those paths returns JSON | Do not add trader routes on those paths. New Settings home needs a path the SPA owns |
| Empty notify button | A control that does nothing destroys trust | Omit it until the API exists |
| Scope creep into the runbook editor | Mixes two programmes | Section 8, "not in this plan" |

## 10. Metrics

Instrument only events the UI can already emit, or add one analytics hook per item.
Do not block the UX work on a new warehouse.

| Question | Event | Read |
|---|---|---|
| Activation | `welcome_completed` from the existing preferences write | Share of new sessions that finish or skip `/welcome` within the first session |
| Time to value | First paint of `/` with `ready_count > 0` after welcome | Median time. A rising median means the list is still too heavy |
| Test-mode intent | Tap "Enter in test mode", then confirm on the dry-run sheet | Funnel: deal view → tap → confirm. The confirm step should be near 1. If it is not, the sheet is a second obstacle |
| Real-money intent | Sheet opened, checkbox on, "Use real money" confirmed | Three counts. A large drop at the checkbox is the guard working, not a failure |
| False confidence | Deal opened from `/` that `priceCheck` would mark danger | Must stay zero after item 1 |
| Empty usefulness | Empty state shown, then tap Health or return within a day | Health taps mean the reason was actionable. Immediate leaves mean it was not |
| Expert leak | Open of `/config` in the first session | Should fall once Settings in the tab is the short screen |
| Comprehension | Support or feedback text containing "bps", "score", "screener" | Direction only, not a KPI |

Review the funnel after items 1–5 ship. Do not start item 16 (tab swap) until test-mode
confirm is the common successful path and the real-money sheet is the only live path.
