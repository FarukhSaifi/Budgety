# UX Research: Maximally User-Friendly & Effortless Design Across Budgety

**Date:** 2026-12-18  
**Status:** Research & UX Specification Only (Handoff for Implementation Agent)  
**Design System Alignment:** *Budgety Clarity* (`Luminous Precision` light / `Obsidian Flux` dark, `Geist` sans + `IBM Plex Mono` tabular numerics, Stitch SVG icons)  
**Related Plan Check:** Verified `docs/plans/budgety-design-system-redesign.md` is **intact (220 lines)** — **no restore needed**. Gmail money sync plan and domain flows remain untouched.

---

## 1. Executive Summary

Budgety already has a strong architectural and visual foundation: tokenized light/dark themes (`src/app/globals.css`), `IBM Plex Mono` tabular numerals for currency, a headless `TanStack Table` ledger (`DataTable`), token-bridged `BudgetyDatePicker`, AI-assisted statement parsing + Gmail money sync, and large-phone (`phone-lg: 430px`) breakpoints.

However, a full-app UX audit reveals **structural friction points** that increase cognitive load, slow down daily tasks, and create accessibility and mobile-ergonomic gaps:

1. **Core Action Asymmetry & FAB Collision:** Desktop (`md+`) has **no global "+ Add Transaction" trigger** in `TopBar` or `Sidebar` (requiring 2–3 clicks from Dashboard/Budgets/Bills), while mobile (`<md`) suffers from **two competing `56×56px` floating buttons** (`BottomNav` center `+` FAB and `AskBudgetyWidget` right-edge FAB) plus sticky bottom bars (`BillsSummaryBar`).
2. **Split & Broken Transaction Entry Flows:** `AddTransactionSheet` and `TransactionModal` diverge sharply. On desktop `TransactionsScreen`, clicking *Add Transaction* opens `AddTransactionSheet` with an on-screen calculator keypad that **ignores physical keyboard input**. On mobile, tapping the description field opens the native iOS keyboard **on top of** the custom `NumericKeypad`. Selecting `"Transfer"` in `AddTransactionSheet` silently saves an `"expense"`. Deleting in `TransactionModal` executes immediately with **no confirmation or Undo**.
3. **Zero First-Run Onboarding & Cold Empty Wall:** New users land directly on a Dashboard showing **7 stacked empty widgets** (~2,200px of zeros and *"No data available"* messages) with no guided setup for Gmail sync, statement upload, sample data, or initial monthly budget.
4. **Competing Balance Definitions:** Users encounter *Net Balance* (period net flow), *Current Balance* (all-time net), *Safe to Spend* (which clamps negative overcommitment to `₹0.00`), and *Net Worth* without plain-language disambiguation or pacing markers (*"Day 18 of 30"*).
5. **Chart Inconsistency & Dead Clicks:** Categories change colors between `CategoryBreakdownChart` (indexed palette) and `TransactionsScreen`/`BudgetsScreen` (name-hashed `CATEGORY_COLORS`). Dashboard chart segments show `cursor: pointer` yet do not drill down into filtered transactions.
6. **WCAG 2.2 AA Gaps in Financial UI:** Light-mode `--color-expense` (`#ff4d4d` = `3.41:1` on white), warning toasts (`#ffffff` on `#f59e0b` = `2.15:1`), and `getCategorySoftStyle` chips (`1.4:1–2.6:1`) fail 4.5:1 contrast; `CategorySelect` suppresses `focus-visible` outlines with no replacement; `BudgetsScreen` nests interactive menu buttons inside `<article role="button">`; modals/drawers lack focus trapping and swipe-to-dismiss on tall Pro Max screens (`430×932` and `440×956`).

This document provides **concrete, research-backed UX patterns** across all 8 required domains, **maps every recommendation to Budgety's exact screens and components**, and delivers a **prioritized Top 10 implementation backlog** that preserves Gmail sync, PDF unlock, and Import Review stability.

---

## 2. Research Findings & Concrete Recommendations by Topic

### Topic 1: UX Patterns for Financial Dashboards That Reduce Cognitive Load

Personal finance apps fail when they look like cockpit telemetry. Users open a finance app with **one primary anxiety**: *"Am I okay right now, and how much can I safely spend?"*

#### Key Findings
1. **Progressive Disclosure via 3-Question Hierarchy:** High-clarity dashboards answer three questions in strict visual order:
   - **First Fold (3-second glance):** *How am I doing this period?* (1 Hero metric + 2 supporting flows + pacing indicator).
   - **Second Fold (15-second check):** *Where did my money go?* (Category share + recent 5 transactions for instant verification).
   - **Third Fold (Planning):** *What's coming up?* (Upcoming bills within 7–14 days + budget health + net worth).
2. **Disambiguating "Balance" Mental Models:** Mixing *cash-flow net* (Income − Expense this month) with *account balance* and *disposable safe-to-spend* causes trust-eroding confusion. Every headline number needs a 3–5 word micro-definition or equation subtitle.
3. **Honest Overcommitment Math (Never Clamp Negative Disposable Cash to Zero):** In `SafeToSpendWidget`, `Math.max(0, amount)` masks deficits as `₹0.00`. When upcoming bills + spending exceed period income, hiding the shortfall prevents corrective action.
4. **Adaptive Zero/Low-Data Compression:** Rendering 7 empty widgets for a day-1 user creates choice paralysis. Empty secondary widgets should collapse into compact single-row setup prompts until populated.
5. **Eliminate Placebo Controls:** `MonthlyTrendChart` and `CategoryBreakdownChart` render a `Refresh` button in `DashboardWidget` that increments a local counter (`setRefreshKey`) against live Redux state — adding header noise without real network action.

#### Concrete Recommendations for Budgety
- **Hero + Paired Flow Layout in `SummaryCards`:** Make **Period Net Flow** (`Net Balance`) the dominant hero card (`phone-lg:col-span-2 lg:col-span-1`), paired with `+ Total Income` and `− Total Expenses` side-by-side (`50% / 50%` on `430px`/`440px`). Add an explicit micro-subtitle under Net Balance: `"Income minus expenses · {periodLabel}"`.
- **Add Month Pacing Context to Tier 1 / Budget Card:** Display a subtle `"Day {elapsed} of {totalDays} ({pct}% of month elapsed)"` indicator alongside `BudgetProgress` so users immediately know if `65% spent` on the 10th of the month is off-track vs. on the 25th is healthy.
- **Make `SafeToSpendWidget` Transparent & Actionable:**
  - Show a collapsible 1-line breakdown pill or tooltip: `Income (₹X) − Spent (₹Y) − Bills Due (₹Z) − Goal Pace (₹W)`.
  - When `amount < 0`, display `"Overcommitted by ₹{absAmount}"` in calm warning/amber tone (not alarming full-card red) with a 1-tap link to `Review bills & budgets`.
- **Remove Placebo `onRefresh` Props** on Redux-driven charts (`MonthlyTrendChart`, `CategoryBreakdownChart`) and remove the duplicate footer net-balance `<p>` at the bottom of `DashboardScreen`.

---

### Topic 2: Navigation Patterns — Core Actions in 1–2 Taps/Clicks

Every daily loop in Budgety revolves around three core jobs: **Check Balance**, **View Spending**, and **Add / Import Transaction**.

#### Current Tap/Click Audit & Bottlenecks
| Core Action | Mobile (`<768px`) Today | Desktop (`≥768px`) Today | Target |
| :--- | :--- | :--- | :--- |
| **Check Balance & Pace** | **0 taps** on Home; **1 tap** from other tabs | **0 clicks** (`TopBar` shows period Income/Expense globally) | **0–1 taps/clicks** everywhere |
| **Add Transaction** | **1 tap** via `BottomNav` `+` FAB (but collides visually with `AskBudgetyWidget` FAB) | **2–3 clicks** from Dashboard/Budgets/Bills/Goals (`Sidebar` → `Transactions` → `Add Transaction`) | **1 tap / 1 click** globally (+ `N` keyboard shortcut on desktop) |
| **View Category Spending** | **1 tap** (`Analytics` or `Transaction`), **no drill-down** from Dashboard donut | **1 click** (`Transactions` or `Analytics`), **no drill-down** from Dashboard charts | **1 tap/click** + direct chart-to-ledger drill-down |
| **Import Statement / Sync** | **2 taps** (`Transaction` → `Import Bank Statement`) | **2 clicks** (`Transactions` → `Import Bank Statement`) | **1–2 taps/clicks** (keep primary CTA on Home empty state + Desktop `+` split/quick action) |
| **Reach Budgets / Bills / Goals** | **1–2 taps** (Home cards or hamburger `MobileNavDrawer`), **EXCEPT on `TransactionsScreen`** which hides `TopBar` and omits `MobileShellMenuButton`! | **1 click** via `Sidebar` | **1–2 taps** consistently on every screen |

#### Concrete Recommendations for Budgety
1. **Global Desktop `+ Add Transaction` CTA in `TopBar`:** Add a primary `+ Add` button (and optional `Import` icon action) directly in `TopBar` (`hidden md:inline-flex`) plus a global keyboard shortcut (`n` when focus is not in an `<input>`/`<textarea>`/`[contenteditable]`) so adding a transaction is **1 click from every screen on desktop**.
2. **De-conflict Mobile Floating Buttons (`BottomNav` vs `AskBudgetyWidget`):**
   - Keep the center `+` FAB in `BottomNav` as the **sole persistent floating button** on mobile.
   - Move `AskBudgetyWidget` trigger on `<md` out of the bottom-right viewport corner and into a header action chip/icon button (`Ask AI` pill in mobile screen headers / `TopBar`), keeping the floating corner launcher for `md+` desktop only (or tucked cleanly away from sticky footers).
3. **Unify Mobile Header Chrome Across All Routes:**
   - Add `<MobileShellMenuButton />` to `TransactionsScreen`'s mobile header row so secondary destinations (`Budgets`, `Bills`, `Goals`, `Rules`, `Split`, `Debt`) are reachable in 2 taps from Transactions just like Home, Analytics, and Profile.
   - Standardize secondary screens (`Budgets`, `Bills`, `Goals`, `Debt`, `Split`, `Rules`) on mobile: either consistently show a compact mobile header with `Back / Menu + Title + Primary Action` or use `TopBar` uniformly without jarring chrome jumps.
4. **Sidebar Rail Ergonomics (`Sidebar.tsx`):**
   - Increase clarity on desktop by grouping primary vs. planning destinations with clear tooltips, active left-accent pill, and single-word labels (`Home`, `Ledger`, `Analytics`, `Profile` · `Budgets`, `Bills`, `Goals`, `Debt`, `Splits`, `Rules`) so `11px` text never wraps awkwardly onto 2 cramped lines inside the `80px` rail.

---

### Topic 3: Onboarding Flow Design for a Finance App

Finance apps suffer massive Day-1 drop-off because users face a "cold start" problem: charts are empty until transactions exist, manual entry of historical transactions feels tedious, and uploading bank statements raises privacy questions.

#### Best-in-Class Finance Onboarding Principles
1. **Zero-Friction Value First (Under 60 Seconds):** Never gate the app behind a 7-step questionnaire before showing the product. Authenticate → ask **one** routing question (*"How would you like to bring in your transactions?"*) → land on a live dashboard.
2. **Three Equal Entry Paths (Respecting Privacy & Effort Levels):**
   - **Automated:** *Connect Gmail Money Sync* (auto-detects bank/UPI alerts & statement PDFs — Budgety's superpower!).
   - **30-Second Upload:** *Upload PDF / CSV / Excel Bank Statement* with clear privacy reassurance (*"Parsed securely for your account only; duplicates auto-blocked"*).
   - **Manual or Sandbox:** *Log your first expense manually* OR **1-tap "Explore with Sample Data"** (reversible with 1 click, reusing Budgety's sample HDFC dataset concept) so hesitant users can experience charts, budgets, and AI insights immediately.
3. **Single-Step Baseline Budget ("Top 3 Categories" or "One Monthly Target"):** Instead of asking new users to configure individual category budgets from scratch, offer a 15-second step: *"Set a monthly spending target (e.g., ₹30,000 / ₹50,000 / ₹75,000 / Custom)"* or 1-tap toggle pills for common categories (`Groceries`, `Dining Out`, `Housing`, `Shopping`, `Transportation`).
4. **Dismissible "Getting Started" Checklist on Dashboard:** Replace the wall of empty states with a calm, persistent 4-step checklist card (`Account ready` → `Import or add first transaction` → `Set monthly budget target` → `Add upcoming bill reminder`) with a progress bar (`25% → 100%`) and a `"Dismiss"` option persisted per user (`budgety.onboarding.v1.{uid}`).

#### Concrete Recommendations for Budgety
- **Add a Lightweight `GettingStartedCard` on `DashboardScreen`** rendered when the user has `transactions.length === 0 && budgets.length === 0` (and not dismissed):
  - Step 1: **Bring in transactions** — Primary CTA: `Connect Gmail` or `Upload Statement` (`/transactions/import`), Secondary CTA: `Add Manually` (opens entry modal/sheet).
  - Step 2: **Set your monthly spending target** — Opens `BudgetModal` (with suggested starter categories).
  - Step 3: **Track your next bill** — Opens `BillModal` so `Safe to Spend` becomes accurate.
- **Compress Empty Widgets on Day-1 Dashboard:** When `transactions.length === 0`, collapse `MonthlyTrendChart` and `CategoryBreakdownChart` into a single compact preview card (*"Spending trends & category breakdowns appear automatically after your first transaction or statement import"*) rather than two 300px empty white boxes.

---

### Topic 4: Data Visualization Best Practices for Spending Trends & Category Breakdowns

Financial charts must prioritize **truthful comparison, instant scannability, and interactive drill-down** over decorative ink.

#### Key Findings in Budgety's Current Charts
1. **Cross-Screen Category Color Drift:** `CategoryBreakdownChart` on Dashboard assigns `STITCH_CHART_COLORS[index % 8]` by **rank order**, whereas `SpendSummaryBar`, `TransactionListRow`, and `BudgetsScreen` use `getCategoryChartColor(categoryName)` from `CATEGORY_COLORS`. As a result, `"Groceries"` changes color depending on whether you view it on Home vs. Transactions!
2. **Missing "Other" Aggregation in Top-N Donuts:** `CategoryBreakdownChart` slices `.slice(0, 8)` and computes `total` as the sum of *only those 8 slices* — inflating percentages if a user spent across 12 categories, and omitting the tail!
3. **Hardcoded Ghost Tooltip on `AnalyticsScreen`:** `AnalyticsScreen.tsx` computes `activeTooltip` from `spendSlices[1]` and renders a permanent floating pill on `DonutChartCard` even with no user interaction.
4. **Angled Labels in Mobile `Budget vs Actual` Column Chart:** `AnalyticsScreen` rotates X-axis category names by `-20°` (`height={56}`), causing truncation and poor readability on `430px`/`440px` screens for long category names like `Miscellaneous Expenses` or `Gifts & Donations`.
5. **Dead-End Charts (No Drill-Down):** Clicking a category slice or monthly bar does nothing, forcing users to manually navigate to `/transactions` and re-apply period + category filters.

#### Concrete Recommendations for Budgety
1. **Single Deterministic Category Palette Everywhere:** Update `CategoryBreakdownChart` (and all category charts) to use a single Contrast-Safe `getCategoryChartColor(name, index)` helper so `"Groceries"` or `"Dining Out"` has the **exact same color** on Dashboard, Transactions, Budgets, and Analytics.
2. **Cap Donuts at Top 5 + "Other" Bucket + Center Total:**
   - Group categories beyond Top 5 into an `"Other ({n} categories)"` slice so percentages always sum to **100% of true period spend**.
   - Display **Total Period Spend** (`₹XX,XXX`) + `"Spent"` label inside the hollow center of `CategoryBreakdownChart` (matching `DonutChartCard`), turning wasted whitespace into the primary anchor metric.
3. **Interactive Chart-to-Ledger Drill-Down:**
   - Clicking a slice or legend pill in `CategoryBreakdownChart` or `DonutChartCard` dispatches `setSelectedCategory(category)`, `setTypeFilter("expense")`, and navigates to `/transactions` (1 click from insight to underlying transactions!).
   - Clicking a month bar in `MonthlyTrendChart` dispatches `setViewPeriod({ viewPeriod: "monthly", selectedMonth, selectedYear })` to focus the period on that month.
4. **Replace Angled Mobile Column Bars with Horizontal Bullet / Progress Rows for `Budget vs Actual`:** On `<md` (or universally), render `Budget vs Actual` as horizontal comparison bars (`Category icon + name` left, `₹Spent / ₹Limit` tabular right, dual-layer bar showing actual vs. 100% limit + pacing tick). Zero rotated text, 100% readable category names.
5. **Remove Hardcoded `activeTooltip` Pill** in `AnalyticsScreen`; only show slice callouts on active hover/tap selection.

---

### Topic 5: Form / Input Design for Transaction Entry & Editing

Transaction entry is the highest-frequency form in any personal finance app. Every extra tap, keyboard switch, or ambiguous error multiplies daily friction.

#### Audit of Current Friction & Bugs
1. **Two Divergent Entry Components (`AddTransactionSheet` vs `TransactionModal`):**
   - `TransactionsScreen` desktop button (`line 292`) opens `AddTransactionSheet` — which renders a mobile `NumericKeypad` **without keyboard listeners** (`0–9`, `.`, `Backspace`, `Enter`, `Escape`) and **without a focusable amount `<input>`**, breaking desktop keyboard entry!
   - On mobile (`430×932` / `440×956`), `AddTransactionSheet` stacks `NumericKeypad` + text `<input>` inside one scrolling sheet; focusing `Description` triggers the native iOS QWERTY keyboard **over** the custom numeric keypad.
   - `AddTransactionSheet` offers `"Transfer"` in `SHEET_TYPE_OPTIONS`, yet maps `txType` to `"expense"` (`sheetType === "income" ? "income" : "expense"`), misclassifying transfers as expenses in budgets and analytics!
   - Default payment mode is hardcoded to `"Cash"` in both forms, whereas Indian personal finance ledger usage is overwhelmingly **`"UPI"`** (or last-used mode).
   - `AddTransactionSheet` skips `applyCategorizationRules(...)` (unlike `TransactionModal`), so Smart Rules don't auto-categorize entries added from the FAB!
2. **Unconfirmed 1-Click Delete in `TransactionModal`:** Clicking `Delete` in `TransactionModal` immediately dispatches `deleteTransaction` without a `ConfirmDialog` or Undo toast.
3. **Toast-Only Validation & Misleading Catch Errors:** Forms validate via generic `showError("Please fill in all required fields")` toasts instead of inline field errors (`Field` `error` prop), and `catch` blocks falsely toast `PLEASE_FILL_ALL_FIELDS` when network/Firestore writes fail!

#### Concrete Recommendations for Budgety
1. **Unify Entry Architecture (Responsive Smart Entry):**
   - **Desktop (`md+`):** Always open `TransactionModal` (clean keyboard-first form: auto-focused Amount `<Input inputMode="decimal">`, `Tab` → Description with rule/pattern auto-suggest → Category → Payment Mode pills → Date → `Enter` to Save).
   - **Mobile (`<md`):** Make `AddTransactionSheet` **stage-aware / keyboard-smart**:
     - Hide the custom `NumericKeypad` automatically whenever `Description` or `CategorySelect` search input has focus (so native iOS keyboard and custom keypad **never** appear simultaneously), and re-show `NumericKeypad` when tapping the Amount display!
     - Add quick-amount increment chips (`+₹100`, `+₹500`, `+₹1,000`) above the keypad and keyboard listeners (`0-9`, `.`, `Backspace`, `Escape`) as progressive enhancement.
     - Add a visible header with title (`Add Transaction` / `Edit Transaction`) and `44×44px` `Close` (`×`) button.
2. **Smart Defaults & Instant Rule/Pattern Pre-fill:**
   - Default `paymentMode` to the user's **last-used mode** (stored in `localStorage` fallback `"UPI"` instead of `"Cash"`).
   - As the user types `Description` (debounced 150ms) or blurs `Description`, run client-side `applyCategorizationRules` + `KNOWN_UPI_PAYEE_OVERRIDES` + `CATEGORY_PATTERNS` to **auto-preselect Category & Payment Mode** (if user hasn't manually picked one yet), showing a subtle `"Auto-matched"` hint!
   - Offer recent merchant autocomplete chips (top 5 recent matching titles from `state.transactions.items`) below Description so repeat entries like `"Swiggy"` or `"Metro"` take 1 tap.
3. **Fix Transfer Semantics:** Either persist transfers properly (`type` / transfer handling consistent with `filterByTransactionType`) or align `AddTransactionSheet` and `TransactionModal` type options (`Expense` | `Income`) so `"Transfer"` never silently inflates monthly Expenses.
4. **Inline Field Validation + Accurate Error Copy + Safe Delete:**
   - Wire inline `error` states on `Field` (`Amount`, `Description`, `Category`) and focus the first invalid field on submit instead of firing vague toasts.
   - Fix `catch` blocks in `TransactionModal` and `AddTransactionSheet` to show `ERROR_MESSAGES.SAVE_FAILED` (never `PLEASE_FILL_ALL_FIELDS`).
   - Add a 2-step confirmation (inline `"Tap again to confirm delete"` or `ConfirmDialog`) **or** 5-second Undo toast when deleting a transaction in `TransactionModal`.
   - Add a password visibility toggle (`Show/Hide password`) to `AuthForm.tsx`.

---

### Topic 6: Empty State and Error State Design That Guides Users

An empty or error state should never be a dead end; it must answer: **What is this space? Why is it empty/failing? What single button fixes it right now?**

#### Audit of Current Empty & Error States
1. **Silent / Actionless Empty States:**
   - `DashboardScreen` Upcoming Bills (`<p>No bill reminders...</p>`), `RecentTransactionsCard` (`<p>No transactions yet...</p>`), `MonthlyTrendChart`, `CategoryBreakdownChart`, `BudgetsScreen`, `BillsScreen` Recurring section, and `AnalyticsScreen` sub-tabs show empty text **without a primary CTA** or **without distinguishing "empty filter/period" from "empty account"**.
   - Filtering `TransactionsScreen` to a category or search query with 0 matches shows *"No transactions yet. Add your first transaction!"* (`UI_TEXT.NO_TRANSACTIONS`) — alarming an existing user with 500 transactions who merely searched a typo or shifted to next month!
2. **Developer-Centric Error Strings Exposed to End Users:**
   - `GmailIntegrationCard.tsx` renders: `Requires GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.local.`
   - `ERROR_MESSAGES` includes `.env`, `Vercel logs`, and `Deploy firestore.rules` instructions in user-facing alerts.

#### Concrete Recommendations for Budgety
1. **Distinguish "Zero Data in Account" vs. "Zero Matches for Filter/Period":**
   - When `allTransactions.length > 0` but `rows.length === 0` (due to search, category, type, or empty month), render a **Filtered Empty State**:
     - Title: `"No matching transactions in {periodLabel}"`
     - Actions: `[Clear filters]` (primary) + `[Jump to latest transaction month]` or `[Search all time]`.
   - Reserve `"No transactions yet"` + `[Import Bank Statement]` / `[+ Add Transaction]` strictly for `allTransactions.length === 0`.
2. **Every Empty Surface Gets 1 Contextual Primary Action:**
   - `RecentTransactionsCard` (empty): `[+ Add Transaction]` + `[Import Statement]`.
   - `DashboardScreen` Upcoming Bills (empty): `[+ Add Bill Reminder]`.
   - `BudgetsScreen` (empty): `[+ Create First Budget]` + optional 1-tap starter templates (*"Suggested from your top spending categories"* when transactions exist!).
   - `BillsScreen` Recurring (empty): `[+ Add Recurring Transaction]`.
3. **Human-Centered Error Recovery (Hide DevOps Jargon in Production):**
   - Replace raw `.env.local` / `firestore.rules` / `Vercel` strings in user UI with calm, actionable messages (e.g., *"Gmail auto-sync isn't available on this server yet. You can still upload PDF, CSV, or Excel statements anytime."* + `[Upload Statement]` link), gating developer configuration hints behind `process.env.NODE_ENV === "development"`.
4. **Scoped Route/Widget `ErrorBoundary`:** Wrap `<main>` content inside `AppShell` (and chart sections) with a non-fullscreen recovery card (`Try again` without losing `Sidebar`/`BottomNav` navigation).

---

### Topic 7: Accessibility (WCAG 2.2 AA) Applied to Finance UI

Financial interfaces carry heightened accessibility obligations: misreading a negative sign, missing an over-budget warning due to red/green color blindness, or losing keyboard focus inside a payment modal directly impacts financial decisions.

#### Specific WCAG 2.2 AA Findings & Remediation Spec

| WCAG 2.2 Criterion | Current Issue in Budgety | Concrete Remediation |
| :--- | :--- | :--- |
| **1.4.3 Contrast (Minimum — 4.5:1)** | 1) Light-mode `--color-expense: #ff4d4d` on `#ffffff` is **`3.41:1`** (fails AA on `12–14px` amounts & field errors).<br>2) `.Toastify__toast--warning` uses `#ffffff` on `#f59e0b` (**`2.15:1`**).<br>3) `getCategorySoftStyle` uses raw chart hex text on `0.16` alpha bg (**`1.4:1–2.6:1`** in light/dark). | 1) Update `:root` `--color-expense` to `#dc2626` (`4.83:1` on `#fff`, `4.55:1` on `#faf8ff`).<br>2) Set warning toast bg to `var(--color-warning)` (`#b45309`, `5.02:1` with white) or dark text `#131b2e` on amber.<br>3) In `getCategorySoftStyle` / `SpendSummaryBar`, compute accessible foreground via `color-mix(in srgb, <hex> 55%, var(--color-on-surface))` so both light and dark chips exceed `4.5:1`. |
| **1.4.1 Use of Color** | `BillsScreen` recurring list (`line 415`) and `AnalyticsScreen` cash-flow outlook (`line 560`) indicate income vs. expense/deficit by green/red color alone. | Prefix signed currency values consistently with `+` / `−` (`UI_TEXT.INCOME_SYMBOL` / `EXPENSE_SYMBOL`) or status badges (`Surplus` / `Deficit`), never color alone. |
| **2.4.7 Focus Visible** | `CategorySelect.tsx` (`line 137`) sets `focus:outline-none focus-visible:outline-none` with no replacement ring. | Replace with `focus-visible:ring-2 focus-visible:ring-(--focus-ring) focus-visible:ring-offset-2`. Audit `.input-pill-focus` wrappers to ensure `focus-within` ring has ≥3:1 contrast. |
| **2.4.3 Focus Order & 2.1.2 Keyboard Trap** | `Modal.tsx`, `AddTransactionSheet.tsx`, and `MobileNavDrawer.tsx` do not trap `Tab`/`Shift+Tab` inside `aria-modal="true"` or restore focus to the opener on close. | Add a shared lightweight `useFocusTrap(panelRef, open)` hook used by `Modal`, `AddTransactionSheet`, and `MobileNavDrawer` (initial focus inside dialog, cycle `Tab`, `Escape` closes, restore focus to trigger). |
| **2.4.11 Focus Not Obscured (Minimum)** *(New in 2.2)* | Sticky `TopBar` (`top-0`) and fixed `BottomNav` (`bottom-0`, ~102px with safe area) can cover focused elements during keyboard `Tab` navigation. | Add `scroll-padding-top: 5.5rem` and mobile `scroll-padding-bottom: calc(7rem + env(safe-area-inset-bottom, 0px))` on `html` / scroll containers. |
| **2.5.8 Target Size (Minimum — 24×24px; Mobile goal 44×44px)** *(New in 2.2)* | Explicit size classes shrink interactive controls: `AskBudgetyWidget` close (`24×24px`), PDF eye toggle (`28×28px`), search clear (`32×32px`), `Modal` close (`36×36px`), `BillsScreen` recurring Edit/Delete (`~24px` tall), `SpendSummaryBar` `4px`-wide bar segments. | Raise icon close/clear/eye buttons to `min-h-11 min-w-11` (`44×44px` hit area, visual icon `16–20px` inside); make `SpendSummaryBar` visual bar `aria-hidden` or pointer-only while keyboard/AT interacts with the `min-h-9`/`min-h-11` category pills below. |
| **2.5.7 Dragging Movements** *(New in 2.2)* | Any swipe-to-dismiss sheet or swipeable row must have a single-pointer tap alternative. | Always pair sheet swipe-down dismissal with a `44×44px` `Close` (`×`) button, and pair any row swipe gesture with tap-to-open modal actions. |
| **3.3.7 Redundant Entry & 3.3.8 Accessible Auth** *(New in 2.2)* | 1) Unlocking multiple locked PDFs from the same bank in `gmailLockedQueue` requires re-typing the same password.<br>2) `AuthForm` lacks password visibility toggle; `AddTransactionSheet` Description input lacks `<label>`/`aria-label`. | 1) Offer an opt-in checkbox `"Try this password for other locked statements from {bankLabel} in this batch"` (ephemeral memory only, cleared after queue).<br>2) Add `Show/Hide password` button to `AuthForm`; add `aria-label` to `AddTransactionSheet` Description input. |
| **4.1.2 Name, Role, Value** | 1) `BudgetsScreen.tsx` (`line 333`) nests `<BudgetCardMenu>` `<button>` inside `<article role="button" tabIndex={0}>` (invalid nested interactive controls).<br>2) Recharts SVGs lack screen-reader summaries. | 1) Remove `role="button"` from `<article>`; use a stretched primary `<button>` for the budget title/body alongside the sibling `<BudgetCardMenu>` button.<br>2) Add `role="img"` + descriptive `aria-label` (or visually hidden summary list) on chart wrappers. |

---

### Topic 8: Mobile-First Interaction Patterns for iPhone 15 Pro Max (`430`) and iPhone 18 Pro Max (`440`)

Budgety explicitly targets **iPhone 15 Pro Max (`430 × 932` CSS px)** and **iPhone 18 Pro Max (`440 × 956` CSS px)** via `DEVICE_VIEWPORTS` and `phone-lg: 430px`. Designing for 6.7″–6.9″ Pro Max hardware requires solving **tall-screen thumb reachability**, **Dynamic Island / home-indicator safe areas**, **430–440px horizontal density**, and **iOS Safari viewport mechanics**.

#### Pro Max Ergonomic Zones (`430×932` & `440×956`)
- **Natural Thumb Zone (`y: 520px – 900px`):** Effortless one-handed reach (`BottomNav`, center `+` FAB, sticky primary CTAs, bottom-sheet controls).
- **Comfort Stretch Zone (`y: 280px – 520px`):** Primary content cards, interactive filter pills, list rows.
- **Hard Stretch Zone (`y: 0px – 280px`):** Top status/Dynamic Island (`~59px`), header titles, top-right close/search icons — avoid placing high-frequency or modal-dismissal-only controls exclusively here.

#### Concrete Pro Max Recommendations for Budgety
1. **Exploit `390px–400px` Inner Content Width (`phone-lg: 430px` 2-Up Grids):**
   - With `20px` (`px-margin-mobile`) horizontal gutters, `430px` yields `390px` inner width and `440px` yields `400px` (`2 × 194px` cards with `12px` gap).
   - **Dashboard `SummaryCards`:** Hero `Net Balance` full-width (`phone-lg:col-span-2`), `Total Income` + `Total Expenses` 2-up (`phone-lg:grid-cols-2`) — eliminates the awkward 3rd-card orphan on row 2 and saves ~110px of vertical height on first fold!
   - **Transactions `StatCard` strip:** Make `Total Spend` + `Total Income` 2-up compact cards and merge transaction count into the live filter summary pill (`"42 transactions · Net -₹12,400"`), reclaiming ~96px above the transaction list!
   - **Analytics KPI grid (`AnalyticsScreen.tsx` line 609):** Change `grid-cols-1 sm:grid-cols-2` → `grid-cols-1 phone-lg:grid-cols-2` so the 4 KPI cards render in a crisp `2×2` grid on Pro Max instead of 4 full-width stacked blocks (~340px saved!).
2. **Real Touch Swipe-Down Dismissal on Bottom Sheets (`Modal` & `AddTransactionSheet`):**
   - Both `Modal.tsx` and `AddTransactionSheet.tsx` render a visual grabber pill (`h-1 w-10 rounded-full`) at the top of mobile sheets, but currently lack pointer/touch drag handlers.
   - Add vertical touch-drag dismissal on the sheet header/grabber area (`pointerdown` → `pointermove` `translateY` when scrolled to top → dismiss if `deltaY > 96px` or downward velocity > `0.5px/ms`, respecting `prefers-reduced-motion`) **paired with** a `44×44px` `Close` button. Users on `956px`-tall iPhone 18 Pro Max no longer have to stretch to the top of the sheet to close it!
3. **Eliminate Nested Scroll Traps on `/transactions/import` (`BankStatementImport.tsx`):**
   - Currently on `<lg`, `BankStatementImport` puts staging cards inside `max-h-[50vh] overflow-y-auto` inside the outer scrolling `<main>`. On iOS Safari, nested vertical scroll containers cause rubber-banding traps and hide the `Import {count} Items` button below the fold.
   - Replace `max-h-[50vh] overflow-y-auto` on mobile with natural document flow (or `TanStack Virtual` window scroll when `staging.length > 80`) and pin a **sticky bottom bar** (`pb-[env(safe-area-inset-bottom)]` / `fixed-above-mobile-nav`) showing `Selected ({count}) · ±₹Net` + `[Import {count}]`.
4. **Dynamic Viewport Height (`dvh`) & iOS Keyboard Resilience:**
   - Standardize mobile sheets (`AddTransactionSheet`, `Modal`, `MobileNavDrawer`) on `max-h-[min(92dvh,calc(100dvh-env(safe-area-inset-top,0px)-0.5rem))]` (using `dvh` instead of `vh`, which miscalculates when Safari's address bar or software keyboard expands) and keep primary `Save` / `Add` footers sticky above the keyboard.
5. **Bottom-Zone De-cluttering:**
   - Relocating `AskBudgetyWidget`'s floating FAB on `<md` into the header gives `BottomNav` (`68px` + safe area) and contextual sticky bars (`BillsSummaryBar`, Import sticky bar) clean, unobstructed ownership of the Pro Max thumb zone.

---

## 3. Screen-by-Screen UX Mapping Across Budgety

| Screen / Surface | Key Files | Current UX Pain Points | Concrete Target Improvements |
| :--- | :--- | :--- | :--- |
| **1. Dashboard** | `DashboardScreen.tsx`<br>`SummaryCards.tsx`<br>`SafeToSpendWidget.tsx`<br>`NetWorthWidget.tsx`<br>`RecentTransactionsCard.tsx` | • 7 empty widgets on Day 1.<br>• `SummaryCards` leaves 3rd card orphaned on `430px`/`440px`.<br>• `SafeToSpendWidget` hides deficits as `₹0.00`.<br>• Charts have placebo `Refresh` buttons & no click drill-down.<br>• Empty Upcoming Bills / Recent Activity lack CTAs. | • Add dismissible `GettingStartedCard` + compress empty charts when `tx.length === 0`.<br>• `SummaryCards`: `Net Balance` `phone-lg:col-span-2 lg:col-span-1` + `Income`/`Expense` 2-up.<br>• Add month-pacing marker (`Day X of Y`) to `BudgetProgress`.<br>• Show transparent `Safe to Spend` formula + honest `"Overcommitted by ₹X"` warning state.<br>• Wire chart slice/bar clicks to filtered `/transactions`; add CTAs to empty widgets; remove placebo `onRefresh`. |
| **2. Transactions** | `TransactionsScreen.tsx`<br>`TransactionsDataTable.tsx`<br>`TransactionGroup.tsx`<br>`TransactionListRow.tsx`<br>`TransactionCalendar.tsx`<br>`SpendSummaryBar.tsx` | • Missing `MobileShellMenuButton` on `<md`.<br>• Desktop `Add Transaction` opens mobile keypad sheet (`AddTransactionSheet`).<br>• Empty filter/search shows `"No transactions yet"` instead of `"No matches"`.<br>• 3rd `StatCard` takes full extra row on Pro Max. | • Add `<MobileShellMenuButton />` to mobile header row.<br>• Open `TransactionModal` on `md+` and stage-aware `AddTransactionSheet` on `<md`.<br>• Distinguish *Filtered Empty State* (`Clear filters` / `Search all time`) from *Account Empty State*.<br>• Compact transaction count into live summary strip on `phone-lg`; fix `SpendSummaryBar` chip contrast & a11y. |
| **3. Import & Review** *(Preserve domain logic!)* | `BankStatementImport.tsx`<br>`ImportStepper.tsx`<br>`ImportPreviewTable.tsx`<br>`ImportPreviewRow.tsx`<br>`GmailSyncPanel.tsx` | • Nested `max-h-[50vh]` scroll box on mobile.<br>• Header packs 4 full-width stacked buttons (`Support`, `Sample CSV` styled as primary CTA!, `Cleanup`) before the stepper on mobile.<br>• PDF password eye icon is `28×28px`; multi-PDF batch requires re-typing same bank password. | • **Do NOT alter Gmail sync, PDF unlock API, or dedupe logic.**<br>• Demote `Sample CSV` & `Support` from competing primary purple buttons to compact secondary/ghost header actions so `Gmail Sync` / `Upload` / `Import {count}` own visual hierarchy.<br>• Remove mobile nested `50vh` scroll trap; use sticky bottom review action bar on `<lg`.<br>• Make password eye toggle `44×44px`; add optional in-memory `"Reuse password for same-bank locked PDFs in queue"` toggle. |
| **4. Budgets** | `BudgetsScreen.tsx`<br>`BudgetModal.tsx`<br>`BudgetProgress.tsx`<br>`BudgetItemCard.tsx` | • `<article role="button">` wraps `<BudgetCardMenu>` `<button>` (invalid nested button ARIA).<br>• No month-pacing tick on category bars.<br>• Empty state lacks starter templates.<br>• No `+ Add Budget` CTA in top header (only at bottom of list). | • Fix nested button semantics (`<article>` container + separate edit trigger & menu button).<br>• Add top-right `+ Add Budget` button in header (avoid scrolling past 15 budgets on Pro Max to add one).<br>• Add subtle `"Today"` pace tick on monthly budget progress bars.<br>• Add 1-tap starter budget suggestions when empty. |
| **5. Bills & Recurring** | `BillsScreen.tsx`<br>`BillCard.tsx`<br>`BillsSummaryBar.tsx`<br>`BillsTimeline.tsx`<br>`BillModal.tsx`<br>`RecurringModal.tsx` | • `BillsSummaryBar` collides visually with `AskBudgetyWidget` FAB on mobile.<br>• Recurring list omits `+`/`−` signs (color-only) and has tiny `24px` Edit/Delete buttons.<br>• Recurring empty state has no `+ Add` button. | • De-conflict mobile bottom chrome (relocate `AskBudgetyWidget` trigger to header).<br>• Prefix recurring amounts with `+`/`−` + `tabular-nums`; increase Edit/Delete hit targets to `44×44px` (or overflow menu).<br>• Add `+ Add Recurring` CTA inside empty state; confirm before bulk `"Pay All"` to prevent accidental mass-marking. |
| **6. Goals** | `GoalsScreen.tsx`<br>`GoalModal.tsx` | • No quick `"Add Funds / Deposit"` micro-action (updating saved amount requires opening full edit modal and manually adding math in head!).<br>• `GoalModal` toasts `"Goal added"` even on edit (`SUCCESS_GOAL_ADDED`). | • Add a 1-tap `"+ Add Saved"` quick-contribute action on each Goal card (`+₹500`, `+₹1,000`, `+Custom` delta input) so users don't have to mentally compute `oldSaved + deposit`!<br>• Show monthly pace needed (`"Save ₹X/mo to hit target by {date}"`).<br>• Fix edit toast string (`Goal updated successfully!`). |
| **7. Analytics & Secondary Tools** | `AnalyticsScreen.tsx`<br>`ReportsInsightsPanel.tsx`<br>`DonutChartCard.tsx`<br>`DebtScreen.tsx`<br>`SplitScreen.tsx`<br>`RulesScreen.tsx` | • 4 KPI cards stack in 1 column on `430px`/`440px` (`sm:grid-cols-2` misses `phone-lg`).<br>• Hardcoded `spendSlices[1]` floating tooltip on `DonutChartCard`.<br>• `Budget vs Actual` rotates X-axis labels `-20°`.<br>• Sort button on Budget tab (`line 1077`) has **no `onClick` handler** (dead UI control!). | • Switch KPI grid to `phone-lg:grid-cols-2 xl:grid-cols-4`.<br>• Remove hardcoded `activeTooltip`; wire real interactive selection.<br>• Convert `Budget vs Actual` to horizontal comparison bars (or responsive horizontal layout on `<md`).<br>• Wire or remove the dead `Sort` button in `AnalyticsScreen` Budget tab; add `+`/`−` signs to Cash Flow Outlook. |
| **8. Profile & Settings** | `ProfileScreen.tsx`<br>`GmailIntegrationCard.tsx`<br>`ThemeToggle.tsx` | • `Edit Profile`, `Security & Privacy`, and `Currency & Language` rows render as clickable-looking settings rows (`ProfileSettingRow` with right chevron) **with no `onClick` handler** — tapping them does nothing!<br>• `GmailIntegrationCard` shows raw `.env.local` variable names when unconfigured. | • Never render dead/inert rows with interactive chevrons: either wire lightweight info/edit modals (e.g., Display Name edit via Firebase `updateProfile`) or badge non-editable metadata (`INR (₹)`) without fake navigation chevrons.<br>• Replace raw `.env.local` warning in `GmailIntegrationCard` with friendly status copy in production. |
| **9. Auth** | `AuthForm.tsx`<br>`/login/page.tsx`<br>`/register/page.tsx` | • No Show/Hide password toggle.<br>• Submit stays silent if fields are whitespace-only; errors rely solely on floating toasts.<br>• Google button is below email/password despite Google OAuth being the fastest path (especially for Gmail Money Sync users). | • Elevate `Continue with Google` above the divider (with subtle hint: *"Fastest setup · Works seamlessly with Gmail Sync"*) or equal prominence.<br>• Add `44×44px` `Show/Hide password` toggle, inline field error text (`aria-invalid` + `aria-describedby`), `autoCapitalize="none"`, and `spellCheck={false}` on email. |
| **10. Dialogs & Sheets** | `Modal.tsx`<br>`ConfirmDialog.tsx`<br>`AddTransactionSheet.tsx`<br>`TransactionModal.tsx`<br>`DialogActions.tsx` | • No keyboard focus trap (`Tab` escapes behind scrim) or focus return.<br>• Static grabber pill on mobile sheets (no swipe-down gesture).<br>• `Modal` close button is `36×36px`; `AddTransactionSheet` lacks close button & `Escape` handler. | • Implement shared `useFocusTrap` + focus return across `Modal`, `AddTransactionSheet`, and `MobileNavDrawer`.<br>• Add touch swipe-down-to-dismiss on mobile sheet headers + `44×44px` `Close` button.<br>• Use `dvh` max-height so iOS Safari keyboard never clips sticky dialog footers. |
| **11. Shell & Navigation** | `AppShell.tsx`<br>`BottomNav.tsx`<br>`Sidebar.tsx`<br>`TopBar.tsx`<br>`MobileNavDrawer.tsx`<br>`PeriodPicker.tsx`<br>`AskBudgetyWidget.tsx` | • No global `+ Add Transaction` CTA on desktop (`md+`).<br>• Two competing floating FABs on mobile (`BottomNav` `+` and `AskBudgetyWidget`).<br>• `UserMenu` on desktop only has `Sign out` (no quick link to `Profile & Settings` or `Import`). | • Add `+ Add Transaction` primary CTA (+ `N` shortcut) to desktop `TopBar`.<br>• Move mobile `AskBudgetyWidget` trigger into header chrome; keep single `+` FAB in `BottomNav`.<br>• Add `Profile & Settings` and `Gmail & Import` items to desktop `UserMenu`.<br>• Add `Today / This Month` 1-tap reset button inside `PeriodPicker` when viewing past months/ranges. |

---

## 4. Prioritized "Highest-Impact Improvements" Backlog (Top 10 for Implementation Agent)

Ordered by **User Impact × Frequency ÷ Implementation Risk**. Implementers must follow workspace rules (`@constants`, path aliases, no raw hex, no unused code, preserve Gmail sync / PDF unlock / Import Review behavior).

### P1. Unify & Fix Transaction Entry + Global 1-Click/1-Tap Access
- **Impact:** Critical (highest-frequency user flow; fixes broken desktop keyboard entry, mobile double-keyboard collision, silent `"Transfer"` → `"Expense"` bug, and 2–3 click desktop friction).
- **Files:** `TopBar.tsx`, `AppShell.tsx`, `TransactionsScreen.tsx`, `AddTransactionSheet.tsx`, `TransactionModal.tsx`, `NumericKeypad.tsx`.
- **Scope:**
  1. Add `+ Add Transaction` button to desktop `TopBar` (`md+`) + global `N` shortcut (when not focused in an input), opening `TransactionModal` on `md+` and `AddTransactionSheet` on `<md`.
  2. Fix `TransactionsScreen` desktop `Add Transaction` button to open `TransactionModal` on `md+`.
  3. In `AddTransactionSheet`: hide `NumericKeypad` while `Description` or `CategorySelect` search is focused; add header + `44×44px` `Close` button + `Escape`/numeric keyboard listeners; run `applyCategorizationRules` + pattern pre-fill on description; default `paymentMode` to last-used or `"UPI"`; fix `"Transfer"` misclassification; add `ConfirmDialog` or Undo toast before deleting in `TransactionModal`; fix `catch` error toast to `SAVE_FAILED`.

### P2. De-Conflict Mobile Thumb Zone & Unify Mobile Navigation Headers (`430px` / `440px`)
- **Impact:** Critical (eliminates dual-FAB collision on every mobile screen and restores missing drawer navigation on `TransactionsScreen`).
- **Files:** `AskBudgetyWidget.tsx`, `BottomNav.tsx`, `TransactionsScreen.tsx`, `TopBar.tsx`, `ShellMobileNav.tsx`.
- **Scope:**
  1. Hide the floating bottom-right `AskBudgetyWidget` launcher below `md` and expose a clean `Ask Budgety` trigger button in mobile headers / `TopBar` so `BottomNav` `+` FAB and `BillsSummaryBar` never collide.
  2. Add `<MobileShellMenuButton />` to `TransactionsScreen` mobile header so secondary tabs (`Budgets`, `Bills`, `Goals`, `Rules`, `Split`, `Debt`) are always 2 taps away.

### P3. Pro Max (`430` / `440`) First-Fold Density & Dashboard Clarity Upgrade
- **Impact:** High (immediately improves visual calm, scannability, and honesty of numbers on first paint).
- **Files:** `DashboardScreen.tsx`, `SummaryCards.tsx`, `SafeToSpendWidget.tsx`, `BudgetProgress.tsx`, `AnalyticsScreen.tsx`.
- **Scope:**
  1. `SummaryCards`: Full-width hero `Net Balance` (`phone-lg:col-span-2 lg:col-span-1`) with explicit `"Income minus expenses"` subtitle + side-by-side `Income` & `Expenses` (`phone-lg:grid-cols-2`).
  2. `SafeToSpendWidget`: Show honest `"Overcommitted by ₹X"` warning state when `< 0` + concise formula hint.
  3. `BudgetProgress` & `BudgetsScreen`: Add subtle `"Day X of Y"` month-pacing marker.
  4. `AnalyticsScreen`: Upgrade KPI row from `sm:grid-cols-2` to `phone-lg:grid-cols-2` (`2×2` on Pro Max); remove placebo `onRefresh` on Redux charts.

### P4. First-Run Onboarding Checklist & Contextual Empty States
- **Impact:** High (solves Day-1 cold start without blocking modals; eliminates misleading *"No transactions yet"* on filtered searches).
- **Files:** `DashboardScreen.tsx`, `TransactionsScreen.tsx`, `RecentTransactionsCard.tsx`, `BudgetsScreen.tsx`, `BillsScreen.tsx`, new `@components/features/dashboard/GettingStartedCard.tsx`, `src/constants/index.ts`.
- **Scope:**
  1. Build a dismissible `GettingStartedCard` on `DashboardScreen` for new users (`Connect Gmail` / `Upload Statement` / `Add First Expense` → `Set Monthly Budget` → `Add Bill Reminder`), compressing empty Dashboard charts until first transaction exists.
  2. Separate *Filtered Empty State* (`Clear filters` CTA) from *Zero-Data Empty State* across `TransactionsScreen` and `AnalyticsScreen`.
  3. Add contextual primary CTAs to every actionless empty state (`RecentTransactionsCard`, Upcoming Bills, Recurring, Budgets).

### P5. WCAG 2.2 AA Contrast, Focus Ring & Valid ARIA Pass
- **Impact:** High (ensures legibility of negative amounts, category chips, toasts, and keyboard/screen-reader usability).
- **Files:** `src/app/globals.css`, `src/utils/colorUtils.ts`, `SpendSummaryBar.tsx`, `CategorySelect.tsx`, `BudgetsScreen.tsx`, `BillsScreen.tsx`, `AnalyticsScreen.tsx`.
- **Scope:**
  1. Update `:root` `--color-expense` to `#dc2626` (`≥4.5:1` on light surfaces) and fix `.Toastify__toast--warning` contrast (`var(--color-warning)` `#b45309` with white text or dark ink on amber).
  2. Fix `getCategorySoftStyle` / `SpendSummaryBar` chip text contrast in both light and dark modes (`≥4.5:1`).
  3. Restore visible `focus-visible` ring on `CategorySelect`; add `scroll-padding-top` / `scroll-padding-bottom` for sticky bars (WCAG 2.4.11).
  4. Un-nest `<BudgetCardMenu>` from `<article role="button">` in `BudgetsScreen`; add `+`/`−` prefixes where color alone conveys sign (`BillsScreen` recurring, `AnalyticsScreen` cash flow).

### P6. Accessible Modal Focus Trap + Mobile Sheet Swipe-to-Dismiss (`dvh`)
- **Impact:** High (fixes WCAG 2.4.3 / 2.1.2 keyboard containment and Pro Max one-handed sheet dismissal).
- **Files:** `Modal.tsx`, `AddTransactionSheet.tsx`, `MobileNavDrawer.tsx`, new `@hooks/useFocusTrap.ts` & `@hooks/useSheetSwipeDismiss.ts`.
- **Scope:**
  1. Trap `Tab`/`Shift+Tab` inside open modals/sheets/drawers and restore focus to trigger on close.
  2. Make the mobile sheet grabber pill interactive (`pointer` swipe-down to dismiss with `44×44px` `Close` button fallback).
  3. Switch sheet max-heights from `vh` to `dvh` (`min(92dvh, 100dvh)`).

### P7. Consistent Category Visualization + Interactive Chart Drill-Down
- **Impact:** Medium-High (turns passive charts into 1-click navigation tools and unifies category color identity).
- **Files:** `CategoryBreakdownChart.tsx`, `MonthlyTrendChart.tsx`, `DonutChartCard.tsx`, `AnalyticsScreen.tsx`.
- **Scope:**
  1. Use deterministic `getCategoryChartColor(name, index)` in `CategoryBreakdownChart`; group slices beyond Top 5 into `"Other"` + show total spend in donut center.
  2. Wire category slice/legend clicks → `/transactions` pre-filtered to that category; wire month bar clicks → shift active period.
  3. Remove hardcoded `spendSlices[1]` `activeTooltip` in `AnalyticsScreen`; replace rotated `-20°` mobile `Budget vs Actual` X-axis bars with clean horizontal comparison rows.

### P8. Import & Review Mobile Polish (Zero Domain Logic Changes)
- **Impact:** Medium-High (eliminates nested-scroll frustration on Pro Max phones and clarifies primary CTA hierarchy).
- **Files:** `BankStatementImport.tsx`, `ImportPreviewRow.tsx`.
- **Scope:**
  1. **Guardrail:** Keep Gmail sync, PDF unlock endpoints, streaming import, and duplicate detection untouched.
  2. Restyle `Sample CSV` in header from primary purple fill to outline/ghost so `Gmail Sync` / `Upload` / `Import {count} Items` is the unmistakable primary action.
  3. Replace mobile `max-h-[50vh] overflow-y-auto` nested scroll container with natural page scroll + sticky bottom summary/import bar; expand PDF password visibility toggle hit target to `44×44px`.

### P9. Goal "Quick Contribute" + Period Picker "Jump to This Month"
- **Impact:** Medium (delightful micro-workflows that remove mental math and multi-tap date resetting).
- **Files:** `GoalsScreen.tsx`, `GoalModal.tsx`, `PeriodPicker.tsx`, `PeriodShiftPill.tsx`.
- **Scope:**
  1. Add `+ Add Saved` quick-deposit popover/inline chips (`+₹500`, `+₹1,000`, `+₹5,000`, `Custom`) on each Goal card + `"Save ₹X/mo"` pace hint; fix edit toast message.
  2. Add a 1-tap `"This Month"` reset button in `PeriodPicker` whenever the user is viewing a historical month, year, or custom range.

### P10. Clean Up Inert UI Controls, Auth Polish & Production-Safe Error Copy
- **Impact:** Medium (eliminates broken trust from dead buttons and developer error strings).
- **Files:** `ProfileScreen.tsx`, `GmailIntegrationCard.tsx`, `AuthForm.tsx`, `AnalyticsScreen.tsx`, `ErrorBoundary.tsx`, `src/constants/index.ts`.
- **Scope:**
  1. Fix or remove dead interactive affordances (`ProfileScreen` inert rows with chevrons; `AnalyticsScreen` Budget tab inert `Sort` button; `UserMenu` missing `Profile & Settings` link).
  2. Elevate `Continue with Google` + add `Show/Hide password` toggle and inline validation in `AuthForm`.
  3. Replace raw `.env.local` / `Vercel` / `firestore.rules` copy in user-facing UI with calm recovery guidance in production; add route-level `ErrorBoundary` inside `AppShell`.

---

## 5. Conceptual References & Guiding Principles

*(Conceptual inspiration only — all implementations must use Budgety's own **Budgety Clarity** token system, Stitch icons, and layout primitives without copying proprietary UI.)*

1. **Copilot Money — Pacing & Interactive Category Verification:**
   - *Principle:* A budget number (`₹18,000 spent of ₹25,000`) is meaningless without **time elapsed** (`Day 22 of 30`). Pacing ticks and 1-tap category-to-ledger drill-downs turn passive reports into immediate behavioral feedback.
2. **Monarch Money — Progressive First-Run Setup & Cash-Flow Honesty:**
   - *Principle:* Separate *Net Cash Flow* (Income − Expense for the period) from *Net Worth* (Assets − Liabilities), and guide new users with a non-blocking, dismissible setup checklist rather than an empty dashboard or mandatory wizard.
3. **YNAB (You Need A Budget) — Zero Illusion When Overcommitted:**
   - *Principle:* Never mask negative disposable money as `₹0.00`. When obligations + spending exceed income, surface the exact shortfall calmly and link directly to the levers that fix it (adjusting budgets or reviewing upcoming bills).
4. **Apple Human Interface Guidelines (Large iPhone Ergonomics — 6.7″ & 6.9″):**
   - *Principle:* Primary actions and sheet dismissals belong within single-thumb reach or support natural downward sheet gestures (`dvh`-aware, `44×44pt` minimum touch targets, `16px+` mobile inputs, Dynamic Island & Home Indicator safe-area respect).
5. **W3C WCAG 2.2 Level AA & GOV.UK Design System (Accessible Forms & Numbers):**
   - *Principle:* Tabular numerals (`tnum`), explicit `+`/`−` signifiers alongside semantic color (`≥4.5:1` text contrast, `≥3:1` graphical/focus contrast), visible focus indicators that are never obscured by sticky chrome (SC 2.4.11), single-pointer alternatives to drag/swipe (SC 2.5.7), minimum target spacing/sizing (SC 2.5.8), and inline recovery-oriented error messages.
