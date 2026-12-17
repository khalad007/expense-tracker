# Expense Tracker handover

## Start here

Steps 1–8 are implemented. The next planned feature is **Step 9, budgets**. Budget requirements have not been supplied yet. Use the user's Step 9 brief as the source of truth when it arrives. Step 10 is planned for settings such as currency preferences, dark mode controls, and export. The current Settings tab provides management routes for categories and accounts.

Workspace on the original machine is `D:\my own\expense-tracker`. On 2026-12-17 the working tree was clean before this handover was added. The checked-out commit was `ca467b0`, the Stats implementation. Preserve subsequent user changes and check `git status --short` before editing. Read `AGENTS.md` for repository instructions.

## What shipped

| Step | Delivered |
| --- | --- |
| 1 | Expo Router and strict TypeScript scaffold, NativeWind v4 with Tailwind CSS v3, Expo ESLint, Prettier, and the `@/` alias for `src/`. |
| 2 | Home, Transactions, Stats, and Settings tabs, system light/dark theming, shared UI primitives, and the Add Transaction modal route. |
| 3 | Local Expo SQLite with Drizzle, generated migration, seed data, repositories, TanStack Query, and money helpers. An empty database seeds one Cash account in USD and 11 categories. The app gates navigation on successful startup migration and seeding. |
| 4 | Add and edit transactions, confirmed deletion, type-specific categories, account selection, native/web date input, note field, and React Hook Form + Zod validation. The edit route is `/add-transaction?id=<transactionId>`. |
| 5 | Virtualized date-grouped Transactions list, debounced SQL search, type/date/category/account filters, per-currency totals, and swipe actions. Swipe right to edit, left to reveal Delete. |
| 6 | Settings → Manage → Categories / Accounts. CRUD, case-insensitive name uniqueness, SQL usage counts and account balances, and atomic reassignment before deletion. Default categories and the last account are protected. Used categories lock type and used accounts lock currency. Reassignment requires matching category type or account currency. |
| 7 | Home dashboard with all-time balances, month navigation persisted across tabs, selected-month income/expense, net, daily average, and transaction count, top categories, and five recent transactions. The temporary DB OK check was removed. |
| 8 | Stats with category donut and legend selection, grouped monthly income/expense bars, daily trend with longer-range buckets, summary, biggest-expense editing, currency selection, and preset/custom ranges. Small donut slices are grouped under Other, with a cap of eight slices. |

Recent commits for orientation. `ca467b0` Stats, `5768d5e` Home, `cb08935` management, `fed4974` Transactions list, `478ee95` transaction forms, and `1ab8f30` database layer.

## Code map

| Area | Where to start |
| --- | --- |
| Router and providers | `src/app/_layout.tsx`, `src/app/(tabs)/_layout.tsx`. Root wires startup, TanStack Query, theme, gesture root, and the transaction modal. |
| Screens | `src/app/(tabs)/index.tsx` is Home. The other tabs are `transactions.tsx`, `stats.tsx`, and `settings.tsx`. Management list/edit routes live under `src/app/manage/`. |
| Database | `src/db/schema.ts`, `src/db/client.ts`, `src/db/seed.ts`, `drizzle.config.ts`, and generated `drizzle/`. Expo migrations use `@/migrations`, SQL inlining in Babel, and the SQL source extension in Metro. Generate schema changes with `npx drizzle-kit generate`. |
| Data APIs | `src/features/{transactions,accounts,categories}/repository.ts` and corresponding `hooks.ts`. Reuse the repositories for SQL. `src/lib/queryKeys.ts` and `src/hooks/useInvalidateLedger.ts` define cache keys and invalidation across account, category, and transaction prefixes. |
| Domain helpers | `src/lib/money.ts` for minor units and formatting, `src/lib/amountSchema.ts` for decimal input, `src/lib/dates.ts` for local calendar boundaries, and `src/features/dashboard/currency.ts` for currency selection and grouping. |
| Feature logic | `src/features/transactions/{TransactionForm,grouping}`, `src/features/dashboard/{insights,components}`, `src/features/stats/{chartData,components}`, and `src/store/{dashboardStore,statsStore}.ts`. |
| Shared UI | `src/components/ui/index.ts` exports the themed primitives. Theme palettes are in `src/constants/theme.ts` and the hook is `src/hooks/useTheme.ts`. |

## Conventions to preserve

- Expo SDK 58 and Expo Router. Confirm installed versions in `package.json`. Per `AGENTS.md`, consult matching Expo docs before using Expo or React Native APIs and use `npx expo install` for dependencies. The repo uses npm.
- Keep TypeScript strict, use `@/` imports, and keep database rules in repositories or pure helpers. Keep money in integer minor units until display. Some aggregate results are `bigint` to preserve precision. Keep currency totals separate, with no exchange-rate conversion.
- Dashboard and Stats prefer the currency of the single account with the most transactions. Ties use alphabetical currency codes. Stats allows an explicit currency choice. Existing `3 months` and `6 months` presets include the current calendar month. `This year` is year to date. Use local date helpers instead of adding fixed 24-hour intervals.
- Reuse the existing transaction and account/category mutation invalidation. If Step 9 adds its own query keys, check both directions so budget changes update their consumers and ledger mutations refresh spending against budgets.
- Web uses Expo SQLite with WASM and cross-origin isolation configured in Metro. Expo's Babel preset handles Reanimated/Worklets and the existing config also handles NativeWind and migration SQL. Stats uses Gifted Charts with Expo SVG and linear gradient dependencies, plus `tslib` required by its published runtime.

## Verification and open checks

- At Step 8 completion, `npm run typecheck`, `npm run lint`, and all **64 Jest tests** passed. Android and iOS JavaScript bundles exported successfully with `npx expo export --platform android --platform ios`.
- The Expo dev server and browser checks covered transaction CRUD and persisted SQLite data, transaction filters and swipe actions, management CRUD and reassignment, dashboard refresh and month switching, and Stats totals, presets, custom dates, slice selection, currency switching, single-point trends, and dark mode. SQL smoke checks also covered mixed currencies, local period boundaries, category shares, and biggest expenses. The optional scripts and export outputs under `.expo/` are local scratch artifacts and may be absent in a new checkout.
- Physical-device interaction remains unverified. Check native pull-to-refresh, date pickers, and chart gestures on Android/iOS. Rebuild a custom development client made before Step 8 to include SVG and gradient support.
- Transactions search uses SQLite's built-in `lower()`, so case-insensitive matching covers ASCII letters. A rapid sequence of browser reloads previously hit an OPFS SQLite file lock. Restart persistence passed with time for the previous page to close.

## New-session prompt

> Read `HANDOVER.md` and `AGENTS.md`. This repo is the Expense Tracker app, with Steps 1–8 complete. Start with the files named in the handover and inspect only the code relevant to my next brief. The next planned step is Step 9 (budgets). Use my Step 9 requirements before implementing it. Preserve existing behavior and run typecheck, lint, and Jest after changes.
