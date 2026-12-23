# Arbijuie — UX redesign (final, v4)

Status (23 December 2026): Binance is out of the active prototype. Active venues are Hyperliquid, Aster, Extended, Lighter, and Bybit. The Binance mentions below are historical findings from the 19 October 2026 snapshot.

For: a new trader opening Arbijuie inside Telegram on a phone.
Based on: the live app, its public deals feed (fresh download, 19 Oct 2026) and the code in the arbitrage repo.
Scope: design and plan only. Visual style stays the same (dark navy, violet accent).

## 1. Summary

The app today is an operator console. It should answer three questions on every screen: **Can I make money right now? What do I tap? Is everything OK?**

| 5 biggest problems | 5 biggest fixes |
|---|---|
| 0 of 932 deals are ready to enter; the main screen is a wall of blocked cards | Show ready deals first, a clear empty state when there are none |
| Every deal is blocked by missing fee data from 4 exchanges | Get real fee data (or accept configured fees as "estimated") |
| The top 3 deals are a wrong token (PRL on Lighter is 22.8× the price elsewhere) | Price-comparison check that blocks wrong-token deals |
| Jargon and raw codes everywhere (bps, basis, score, real_fee_unavailable) | One headline number "≈ % / year" and plain English for every code |
| 7-item menu with cut labels; onboarding is a connection test | 4-item menu; a real 3-step introduction |

## 2. What we found

2.1 Data (live deals feed)

| Finding | Number | What it means |
|---|---|---|
| Ready deals | 0 of 932 | The trader never sees a deal they can take |
| Status | 869 blocked, 63 watching | |
| Fee data missing | on 932 of 932 deals (Bybit 592, Binance 526, Aster 248, Extended 242 mentions) | The single biggest blocker |
| Other top reasons | score too low 865, takes too long to pay off 841, payout direction flips 88 | |
| Wrong token | PRL on Lighter $1.98 vs $0.087 on Extended, Binance, Bybit | Different coin, same ticker |
| Wrong-token deals rank #1–#3 | scores 18 335–18 393 | The price gap is counted as profit |
| Score scale | middle value −24, top 18 393 | Useless for sorting |
| Duplicates | 101 of 831 coin + exchange pairs appear twice | Same pair under two strategies |
| Breakeven empty | 737 of 932 (79%) | Dead field on most cards |
| Unusual gaps (2–20%) | 2 deals | Should get a softer warning |
| Statistics page | counts reasons, not deals | Numbers don't add up |

Numbers change all the time; earlier in the day there were 1 252 deals. The pattern was the same.

2.2 Design

- **Overload:** technical chips (count, raw, post-cost), "Runtime knobs", poll timers and "RECONNECTING" are always on screen.
- **Jargon:** bps, basis, funding edge, score, APR, preflight, dry-run.
- **Colour:** green is used for risky values (a huge price gap shows green).
- **Menu:** 7 equal items, labels cut ("Opport…"), the refresh button covers the bar.
- **Onboarding:** checks the browser and API address; it doesn't explain the app.
- **Learning pages** (How it works, Statistics, Journal) live in a separate section with no link from the app. Journal is switched off.
- **Contradictions:** Auto says "disabled" but the Pause button works; "OPERATOR" badge shown to everyone.

## 3. New structure

```text
Deals    ready deals first · on watch (collapsed) · deal detail
Auto     on/off · Test / Real money · style · 3 limits
Health   traffic light · to do · exchanges · my open deals
More     → Settings (style, notifications, language)
More     → Learn (How it works, Glossary, Statistics)
More     → For experts (Full config, Backtest, Pre-trade check, Manual orders, System logs)
```

First launch: 3 onboarding steps → choose style → Deals, in test mode.

## 4. Screens

| # | Screen | What and why |
|---|---|---|
| 01 | Deals | Status pill, "Ready to enter now: 3", top deals with one number each, "On watch" collapsed. The trader sees what to do in 2 seconds |
| 02 | Deals — empty | Honest "No deals ready yet", how many we watch, "Notify me in Telegram", one line on why. Replaces 900 blocked cards |
| 03 | Deal detail | Net income per year, a simple sum (income − fees = you keep), next payout, one button "Enter in test mode". Expert numbers collapsed |
| 04 | Deal — on watch | Plain reasons why not yet, and what would make it ready. Turns a dead end into a reason to wait |
| 05 | Deal — wrong token | Red warning, prices per exchange with the outlier marked, gap vs normal. Deal is blocked automatically |
| 06 | Onboarding 1 | What the app does in one paragraph |
| 07 | Onboarding 2 | Three risks in plain words and how the app handles each |
| 08 | Onboarding 3 | Careful / Balanced / Bold, test mode on by default |
| 09 | Auto | One switch; if it can't turn on, says why and links to the fix |
| 10 | Health | Traffic light, to-do list, exchange status, open deals |
| 11 | More | Settings, Learn, For experts |
| 12 | Switch to real money | Summary of limits + "I understand the risks" before the button unlocks |

The same example deals are used across screens (BTC 18% on the list = BTC 18% on detail; 0.10% kept over 2 days ≈ 18% a year).

## 5. Rules

**Colours:** green = income only · yellow = caution / on watch · red = blocked, danger, costs · violet = actions.

**Words:** plain English, no codes on screen; "Buy on X → Sell on Y" instead of long/short venue.

**Numbers:** one headline per deal: net income after fees, "≈ % / year". Basis points shown as % (10 bps = 0.10%). Round to whole % on lists, 2 decimals in detail.

**Wrong-token / odd-gap check (no AI, simple rule):**
- Compare the coin's price on every exchange that lists it with the middle value of the others.
- More than 3× away, or gap over 20% → red "Possible wrong token". Deal blocked, removed from lists, gap never counted as profit.
- Gap 2–20% → yellow "Unusual price gap". Deal stays, warning shown.
- Fixed text: "{Exchange} price is {N}× higher than on {K} other exchanges. This is likely a different coin with the same name."

**Safety:** new users start in test mode; real money needs the confirmation sheet; Auto controls that can't work are disabled with a reason.

## 6. Glossary (real codes from the live feed)

| Code | On screen |
|---|---|
| real_fee_unavailable | {Exchange} fee data is missing |
| score_below_min | Income too small to enter |
| break_even_window | Takes too long to pay off (about {N} days) |
| funding_flips | Payout rate changed direction {N}× today |
| funding_unstable | Payout rate is jumping around |
| executable_spread_below_entry | Price gap too small to enter right now |
| depth_quality_below_min | Not enough buyers and sellers on {Exchange} |
| basis_trend_unstable | Price gap between exchanges is unstable |
| execution_disabled | Trading is turned off in settings |
| (new) token_mismatch | Possible wrong token |
| (new) unusual_gap | Unusual price gap |
| READY / WATCHING / BLOCKED | Ready / On watch / Blocked |
| funding_diff_apr | ≈ income per year |
| total_cost_bps | Fees and slippage |
| min_profitable_hours | Pays off after |
| dry-run | Test mode |
| preflight | Pre-trade check |
| Steady / Standard / Aggressive | Careful / Balanced / Bold |

## 7. Rollout

Trust in the numbers first, then new screens. S = up to 1 day, M = 2–4 days.

| Step | Task | Who | Size | Done when |
|---|---|---|---|---|
| 1 | Wrong-token check (rule in section 5) | Backend | S | PRL Lighter deals are blocked as token_mismatch |
| 2 | Remove price-gap profit from score; show net % / year | Backend | M | Top 10 has no deal with a gap over 20% |
| 3 | Real fee data for Bybit, Binance, Aster, Extended, or mark configured fees "estimated" | Backend | M | Fee data is no longer the top reason |
| 4 | One card per coin + exchange pair (best strategy shown) | Backend + front | S | No pair appears twice |
| 5 | Plain-English text for every code (section 6) | Front | S | No raw codes on any screen |
| 6 | 4-item menu + More screen | Front | S | No cut labels at phone width |
| 7 | Deals list + empty state | Front | M | Matches 01, 02 |
| 8 | Deal detail, on watch, wrong token | Front | M | Matches 03, 04, 05 |
| 9 | Statistics counts deals, not reasons | Front | S | Ready + watching + blocked = total |
| 10 | Health screen | Front | M | Matches 10 |
| 11 | Auto + real-money confirmation | Front | M | Matches 09, 12; no active control that can't work |
| 12 | First-launch onboarding | Front | M | Matches 06–08; shown once |
| 13 | Telegram message when a deal becomes ready | Backend | S | Arrives within a minute |

## 8. Where in the code

| Change | Files (arbitrage repo) |
|---|---|
| Menu, More | frontend/src/lib/navigation.ts, frontend/src/layouts/OperatorLayout, components/AppHeader |
| Deals list, cards, empty state, detail | frontend/src/pages/OpportunitiesPage |
| Reason text | one shared glossary module used by OpportunitiesPage and ExecutionPreflightPage |
| Onboarding | frontend/src/pages/OnboardingPage (new content), App.tsx (first launch) |
| Health | StatusPage + parts of ExecutionPreflightPage |
| Auto, confirmation | frontend/src/pages/AutomationPage |
| Styles | ConfigPage product modes |
| Wrong-token check, score, duplicates, fees | backend screener / scoring (feeds /opportunities) |
| Counters | StatisticsPage |

## 9. Open questions for you

1. Are 3× / 20% (red) and 2% (yellow) the right thresholds for the price check?
2. Duplicates: show only the best strategy, or one card with both strategies inside?
3. Fees: wait for real fee data, or allow configured fees marked "estimated" so deals can become ready?
4. Style names: Careful / Balanced / Bold — OK, and which current mode maps to each?
5. Should regular users see "For experts" at all, or only the operator?

Implementation plan (screens, gaps against `main`, order of work, metrics): [UX-PLAN.md](UX-PLAN.md).

## Note on the mockups
Coins and numbers on 01, 03 and 04 are examples; 02, 05 and 10 use real figures from the live feed. Exchange logos on the Health screen are drawn, not official.
