# Budgety design system & full application redesign plan

**Status:** In progress — shell CTAs + page headers (Bills, Goals, Budgets, Split, Rules) aligned to `Section` / `PRIMARY_CTA_BTN_CLASS` (2026-12-19)  
**Date:** 2026-12-18  
**Constraint:** Do not edit the Gmail money sync plan file

---

## 1. Goals

- Establish a **formal design system** so every screen shares one visual language.
- Redesign the **dashboard first**, then migrate the rest of the app (transactions, import/review, budgets, bills, reports, settings, auth).
- Keep product behavior (Gmail sync, Review, streaming import) stable; this is a **UI/UX migration**, not a domain rewrite.
- Date picker: **modest, slightly modern** — **MUI Date / DateCalendar / DatePicker** is the chosen control for period selection (themed to tokens, not stock purple Material defaults).

---

## 2. Current baseline (audit)

| Area | Today |
|------|--------|
| Tokens | CSS variables in `src/app/globals.css` (“Luminous Precision” light / “Obsidian Flux” dark) + Tailwind |
| Font | Geist sans |
| Theme | Class-based `html.dark` via `ThemeProvider` |
| Components | Ad-hoc Tailwind compositions; limited shared primitives |
| Tables | Custom `<table>` + `ImportPreviewRow`, `TransactionListRow`; sort state local; domain data in **Redux Toolkit** |
| Charts | Recharts |
| Date/period | Custom view-period controls (not MUI yet) |

**Pain:** Visual drift between screens, inconsistent spacing/elevation, table/list patterns duplicated, date UX uneven.

---

## 3. Design direction (language)

**Name (working):** Budgety Clarity  

**Principles:**

1. **Calm finance** — clear numbers hierarchy; income/expense color only for meaning, not decoration.
2. **One surface language** — shared radius, elevation, border, and density; no one-off card chrome.
3. **Brand without purple-on-white cliché overload** — keep Budgety’s indigo/violet brand as **accent**, not full-page gradient wallpaper; prefer structured surfaces + restrained accent.
4. **Density by context** — dashboard: airy; transaction/import tables: compact but readable.
5. **Motion with purpose** — 2–3 patterns (page enter, sheet open, row select); no noise.

**Avoid:** Default AI-look stacks (cream+serif terracotta, broadsheet hairlines, glow-heavy dark glass everywhere).

---

## 4. Design tokens

Publish as CSS variables (source of truth) → Tailwind theme keys → optional TS `tokens.ts` for non-CSS consumers (Recharts, MUI theme).

### 4.1 Color

| Token group | Examples | Notes |
|-------------|----------|--------|
| Brand | `--color-primary`, `--color-primary-container`, `--color-on-primary` | Accent CTAs, focus |
| Surface | `--color-surface`, `-low`, `-container`, `-high`, `-highest`, `--color-card` | Page / panel / card |
| Content | `--color-on-surface`, `--color-on-surface-variant` | Text |
| Outline | `--color-outline`, `--color-outline-variant` | Borders, dividers |
| Semantic | `--color-income`, `--color-expense`, soft variants | Money meaning only |
| Feedback | success / warning / error / info | Toasts, badges |
| Scrim / glass | modal scrim, glass-nav | Use sparingly |

Light + dark pairs required for every token. Map MUI palette from these tokens (see §6).

### 4.2 Typography

| Role | Spec |
|------|------|
| Display | Rare; dashboard hero month label only |
| Title / headline | Screen titles, section headers |
| Body | Default UI copy |
| Label | Form labels, table headers (medium weight, tracking tight) |
| Numeric | Tabular nums for amounts (`font-variant-numeric: tabular-nums`) |
| Family | Keep **Geist** (or one expressive display + Geist body if brand needs lift — decide in phase 0 moodboard; default stay Geist) |

Scale: fluid or stepped rem sizes in tokens (`--text-xs` … `--text-2xl`), not ad-hoc Tailwind sizes in feature code.

### 4.3 Spacing & layout

- Base unit **4px**; scale 4/8/12/16/24/32/48/64.
- Page max width token for app shell content.
- Section gap vs card padding tokens (`--space-section`, `--space-card-padding`).

### 4.4 Elevation & radius

| Token | Use |
|-------|-----|
| `--radius-sm/md/lg/xl` | Inputs, cards, sheets |
| `--shadow-card` | Default resting card |
| `--shadow-elevated` | Popovers, dialogs |
| Flat + border | Dense tables (prefer border over heavy shadow) |

### 4.5 Motion

| Token | Value guidance |
|-------|----------------|
| `--duration-fast/normal` | 120ms / 200ms |
| `--ease-standard` | Shared curve |
| Reduce motion | Honor `prefers-reduced-motion` |

---

## 5. Component standards

Shared library under e.g. `src/components/ui/` (plan name; exact path at implementation):

| Primitive | Standard |
|-----------|----------|
| Button | primary / secondary / ghost / danger; sizes sm/md |
| Input / Select / TextArea | Same height, label+hint+error slots |
| Chip / Badge | Mode (UPI/Card), near-dupe, status |
| Card / Panel | Tokenized padding; no nested card-in-card |
| Dialog / Sheet | Scrim tokens; focus trap |
| Toast | Existing react-toastify restyled to tokens |
| Empty / Error / Loading | One pattern per state |
| **DatePicker** | **MUI X DatePicker / DateCalendar** wrapped in `BudgetyDatePicker`; modest chrome; tokenized via MUI `ThemeProvider` sync’d to CSS vars; used for period/month/range on dashboard & lists |

**Rules:** No one-off hex in feature screens; no third card style; icons from one set; a11y contrast and focus rings from `--focus-ring`.

---

## 6. MUI integration (date picker only by default)

- Add `@mui/material`, `@mui/x-date-pickers`, adapter **dayjs** (already in app).
- Single MUI theme object generated from design tokens (primary, surface, typography).
- **Scope:** Date/period controls only in phase 1–2; do not rewrite whole app in MUI.
- Visual: compact variant, outlined or soft-filled, no oversized FAB-style picker; calendar popover matches `--radius-md` and `--shadow-elevated`.

---

## 7. Table architecture (solution architect decision)

### 7.1 Decision summary

| Concern | Choice | Rationale |
|---------|--------|-----------|
| **Server/domain state** | Keep **Redux Toolkit** (+ existing Firestore listeners) | Transactions, categories, budgets already live here; single source of truth; no duplicate caches |
| **Table UI behavior** | **TanStack Table (React Table) v8** | Headless: sorting, filtering, column defs, row selection, virtualization hooks — without owning data |
| **Virtualization (long lists)** | **TanStack Virtual** (with TanStack Table) | Transactions can be large; import preview can be 1500+; avoid rendering every DOM row |
| **Do not use** | Redux for column sort/filter UI state | Ephemeral UI; bloating the store hurts DX |
| **Do not use** | MUI DataGrid as default | Heavy, opinionated styling fights design system; MUI reserved for date picker |
| **Do not use** | AG Grid / commercial grids | Cost and style lock-in unnecessary |

**Pattern:** `useAppSelector` / props → row models → `useReactTable` → design-system `DataTable` shell (tokens for header/cell/row states).

### 7.2 Per-surface architecture

| Surface | Library | State | Notes |
|---------|---------|-------|-------|
| **Transactions list** | TanStack Table + Virtual | Rows from Redux; sort/filter/selection in table state; period filter from existing UI period (Redux or URL as today) | Shared `TransactionColumns` factory; amount column uses numeric tokens |
| **Import / Review preview** | TanStack Table (+ Virtual when row count > N) | Staging rows in component/session state (as today); selection + sort via table; patches call existing row updaters | Replace hand-rolled `<table>` + `ImportSortableHeader`; keep `ImportPreviewRow` editors inside cells |
| **Dashboard “recent transactions”** | TanStack Table **without** virtual (small N) **or** reuse `TransactionColumns` in compact density | Data from Redux selectors | Same row chrome as main list for uniformity |
| **Dashboard summaries** (totals, category breakdown) | **Not TanStack** — summary cards + **Recharts** | Selectors / hooks (`periodSelectors`, budget calcs) | Optional tiny key-value “stat table” = simple definition list styled by tokens, not a grid library |
| **Budgets / bills lists** | TanStack Table (non-virtual initially) | Redux entities | Same `DataTable` shell |
| **Reports breakdown tables** | TanStack Table | Derived from selectors | Export-friendly column meta later |
| **Admin / settings tables** (if any) | TanStack Table | Local or Redux | Same shell |

### 7.3 Design-system integration for tables

- `DataTable` primitive owns: header cell, body cell, sticky header, selected row, hover, empty state, density (`comfortable` \| `compact`).
- All colors/borders/typography from tokens; zebra optional via token, default off for calm UI.
- Row actions use shared Button/IconButton; payment mode chips use shared Chip.
- Loading: skeleton rows matching column template (same for every table surface).

### 7.4 Rendering consistency rules

1. One `DataTable` + column helper API for all major grids.
2. Money columns always right-aligned tabular nums + income/expense semantic color only when signed meaning applies.
3. Date columns use one formatter hook (`useDateFormatter`).
4. Selection checkboxes match form control tokens (import + bulk actions).
5. Mobile: transactions may switch to **list variant** (existing `TransactionListRow` pattern) using the **same column field defs** for values, not a second data model.

---

## 8. Dashboard layout conventions

**First viewport (authenticated home):**

- App shell (nav) + **brand/product presence** appropriate for app home (not marketing landing rules).
- One primary question: “How am I doing this period?”
- Composition: period control (**MUI date/period**) + net/summary strip + spend chart + recent activity table (TanStack compact).
- Avoid packing bills, budgets, sync, and reports into the first fold — secondary sections below or via nav.

**Shell:** Persistent nav (current md:rail pattern refined); content max-width token; consistent page header (title + period + primary action).

---

## 9. Phased migration

| Phase | Scope | Exit criteria |
|-------|--------|----------------|
| **0 — Foundations** | Token doc, CSS var cleanup, `ui/` primitives, MUI theme bridge, `DataTable` + TanStack deps | Story-like demos or isolated preview route optional |
| **1 — Dashboard** | Redesign home with new tokens + period picker + summary + recent table | Visual QA light/dark; no behavior regressions |
| **2 — Transactions** | List/calendar chrome + TanStack list | Sort/filter/select parity |
| **3 — Import / Review** | Staging table → TanStack; unlock/Gmail panels restyled | Streaming import + dedupe UX unchanged |
| **4 — Budgets, bills, reports** | Screens + tables on system | Parity |
| **5 — Auth, settings, admin, polish** | Remaining surfaces; remove dead CSS | Full visual audit |

**Rule:** Feature flags or route-by-route migration acceptable; do not big-bang rewrite Gmail/import logic while restyling.

---

## 10. Out of scope (this plan)

- Implementing visuals or installing packages in this pass.
- Changing Gmail sync / category API behavior (see `docs/investigations/category-api-gmail-import-remediation.md`).
- Editing the Gmail money sync plan file.

---

## 11. Success metrics

- One token source; no stray hex in feature components after migration.
- Tables share one shell; dashboard and transactions feel like one product.
- Date picking is modest, modern, MUI-based, token-aligned.
- Light/dark parity on all migrated screens.

---

## 12. Shell & chrome follow-up (2026-12-18)

| Item | Status |
| --- | --- |
| `SHELL_LAYOUT.*` visibility helpers (`MOBILE_*` / `DESKTOP_*`) | Added — single source for `md` breakpoint classes |
| `ShellMobileNavProvider`, `MobileShellMenuButton`, `PageHeader` | Added — one `MobileNavDrawer`; drawer closes at `md+` |
| `.interactive-icon-btn:not(.hidden)` | CSS fix so Tailwind `hidden` wins over component display |
| `ThemeToggleIconButton` + `THEME_TOGGLE.ICON_BTN_CLASS` | TopBar day/night control stays **circular** (`rounded-full`) |
| `PAGE_LAYOUT.SCREEN_ROOT_CLASS` | Standard screen wrapper |
| **Remaining** | Roll `PageHeader` to all `SELF_HEADER_TABS` screens; bills sticky mobile header; bills TanStack lists |

### Mobile vs desktop component split (2026-12-19)

- Prefer **one shared component** when layout is simple (e.g. `PageSectionPrimaryAddActions` for single add CTAs).
- When breakpoints produce many `md:` / `xl:` branches or different interaction models (multi-CTA headers, toolbars), split into `*Mobile` + `*Desktop` (or `*MobileView` / `*DesktopView`) and compose with `MobileOnly` / `DesktopOnly` from `@ui`.
- Reuse shell primitives: `ShellPrimaryCtaButton`, `PageSectionPrimaryAddActions`, `SHELL_LAYOUT` tokens, Stitch icons from `@components/icons`.
- Examples: `BillsSectionHeaderActions`, `TransactionsScreenToolbar`, `AnalyticsSectionHeaderActions`.

Gmail money sync plan file remains **unchanged**.
