# Budgety 💰

Personal budget management on the web: income and expenses, budgets, bills, goals, bank-statement import, and optional Gmail statement sync—all scoped to your Firebase account.

**Live demo:** [budgety-woad.vercel.app](https://budgety-woad.vercel.app/)

## Features

### Dashboard & analytics

- Financial overview, category breakdown, and trends (Recharts)
- View period and filters driven by shared DS layouts

### Transactions

- Income/expense entry with categories and payment modes
- List and calendar views, search and filters
- CSV/Excel and PDF bank-statement import with AI-assisted parsing and category suggestions
- Optional **Gmail sync** for statement attachments (OAuth; see `.env.example`)

### Budgets, bills & goals

- Category budgets with progress and warnings
- Bills and recurring transactions with due-date awareness
- Savings goals with progress tracking

### More

- **Analytics / reports** — spending patterns, budget vs actual
- **Debt, split expenses, rules** — secondary routes from profile / navigation
- **Admin** — user management when configured with Firebase Admin credentials

## Tech stack

| Area | Choice |
|------|--------|
| Framework | **Next.js 16** (App Router, Turbopack dev) |
| UI runtime | **React 19** |
| Styling | **Tailwind CSS 4** + **MUI 9** (`@mui/material`, MUI X Date Pickers) — tokens in `src/app/globals.css`, MUI theme synced to CSS variables |
| Design system | Primitives in [`src/components/ui/`](src/components/ui/) (`@ui`); compose screens with `PageShell`, `Section`, `Stack`, `SurfaceCard`, `DsGrid`, `Text`, etc. |
| App shell | [`src/components/shell/`](src/components/shell/) — `AppShell`, `Sidebar` (desktop), `TopBar`, `BottomNav` + FAB (mobile) |
| State | **Redux Toolkit** (`src/store/`) for domain data; React context where appropriate |
| Backend | **Firebase Authentication** + **Cloud Firestore** (Spark-friendly; see [docs/DATA_ARCHITECTURE.md](docs/DATA_ARCHITECTURE.md)) |
| API routes | Next.js `/api/*` — statement parse, Gmail OAuth/sync, category AI, admin |
| Charts / dates | Recharts, Day.js, `BudgetyDatePicker` (MUI X) |
| Quality | TypeScript, ESLint, Vitest, Playwright |

Planning and redesign status: [docs/plans/budgety-design-system-redesign.md](docs/plans/budgety-design-system-redesign.md).

## Getting started

### Prerequisites

- **Node.js** `^22.12.0` or `24` / `26` (see `package.json` `engines`)
- npm

### Install and run

```bash
git clone https://github.com/farukh1x95/Budgety.git
cd Budgety
npm install
cp .env.example .env.local   # then fill Firebase (and optional API) keys — see below
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Production build

```bash
npm run build
npm start
```

### Firebase Auth emulator (optional)

```bash
npm run emulators
```

Set `NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099` in `.env.local` while the emulator runs (see `.env.example`).

## Scripts

| Script | Purpose |
|--------|---------|
| `npm run dev` | Dev server with Turbopack |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` / `npm run lint:fix` | ESLint on `src` |
| `npm run typecheck` | TypeScript check |
| `npm test` / `npm run test:watch` | Vitest unit tests |
| `npm run test:e2e` | Playwright E2E |
| `npm run test:e2e:chrome` | E2E using system Chrome channel |
| `npm run emulators` | Firebase Auth emulator only |

## Project structure

```
Budgety/
├── src/
│   ├── app/                    # Next.js App Router (routes, layouts, API routes)
│   ├── components/
│   │   ├── ui/                 # Design-system primitives (@ui)
│   │   ├── shell/              # AppShell, Sidebar, TopBar, BottomNav
│   │   ├── screens/            # Screen-level compositions
│   │   ├── features/           # Domain UI (transactions, Gmail, import, …)
│   │   └── common/             # Shared helpers (@common)
│   ├── store/                  # Redux Toolkit slices
│   ├── hooks/                  # Custom hooks (formatters, breakpoints, …)
│   ├── constants/              # Centralized constants (@constants)
│   ├── lib/                    # Firebase, theme, clients
│   └── utils/
├── docs/                       # Architecture, auth, env, design plans
├── firestore.rules             # Firestore security rules
├── .env.example                # Env template (no secrets)
└── package.json
```

### Path aliases

`@/`, `@components`, `@ui`, `@common`, `@hooks`, `@constants`, `@utils`, `@store`, `@context` — see `tsconfig.json`.

## Design system (MUI + Tailwind)

- **Tokens:** CSS variables in `src/app/globals.css` (Luminous Precision light / Obsidian Flux dark); Geist sans; class-based `html.dark` via `ThemeProvider`.
- **Primitives:** Import from `@ui` — buttons, fields, tables (`DataTable`), dialogs, toasts, layout (`PageShell`, `Section`, `Stack`), responsive gates (`MobileOnly` / `DesktopOnly`).
- **Guidelines:** Prefer DS composition over one-off page chrome; semantic colors for income/expense only. Stitch-aligned shell patterns are documented in `.cursor/rules/design-system.mdc` and the redesign plan above.

## Configuration

Copy [`.env.example`](.env.example) to `.env.local`. Required for a working app:

- All `NEXT_PUBLIC_FIREBASE_*` client keys — [docs/AUTH_SETUP.md](docs/AUTH_SETUP.md)
- Server-only keys as needed: statement AI (`GOOGLE_GENERATIVE_AI_API_KEY` / optional OpenAI), Gmail OAuth, Firebase Admin for `/api/admin/*` — details in `.env.example` and [docs/VERCEL_ENV.md](docs/VERCEL_ENV.md)

Do not commit `.env.local` or real secrets.

## Contributing

Contributions are welcome.

1. Fork the repo, create a branch, and open a PR.
2. Run `npm run typecheck` and `npm run lint` on touched code.
3. **UI changes:** Verify in the **same localhost Chrome session** you already use for Budgety (not a separate headless or agent-only browser). See `.cursor/rules/browser-verification-policy.mdc`.

## Browser support

Current Chrome, Firefox, Safari, and Edge.

## License

This project is private and proprietary.

## Author

**Farukh Saifi** — [GitHub @FarukhSaifi](https://github.com/FarukhSaifi)

---

Made with care using Next.js, Firebase, and the Budgety design system.