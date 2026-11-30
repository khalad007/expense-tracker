# Expense Tracker

An offline-first expense tracker for Android and iOS. The initial setup includes a starter screen that verifies NativeWind styling.

## Tech stack

- Expo, Expo Router, and TypeScript
- NativeWind v4 and Tailwind CSS v3
- Planned for later steps: SQLite with Drizzle, TanStack Query, Zustand, and React Hook Form with Zod

## Run locally

```sh
npm ci
npx expo start
```

Scan the QR code with an Expo Go version that supports SDK 58, or open the app in a configured Android emulator or iOS simulator. Running an iOS simulator requires macOS.

Run `npm run lint` and `npm run typecheck` to check the project. Run `npm run format` to format it.

Before creating your own native builds, replace `mynickname` in both app identifiers in `app.json`.
