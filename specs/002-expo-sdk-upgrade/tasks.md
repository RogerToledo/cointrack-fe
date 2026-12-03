# Implementation Plan: Expo SDK Upgrade (52 → 54)

## Overview

Upgrade the CoinTrack mobile app from Expo SDK 52 to SDK 54 following the phased approach defined in the design document. Each phase builds on the previous one, starting with core packages and progressing through ecosystem packages, community packages, configuration updates, and verification. The primary tool for version resolution is `npx expo install --fix`.

## Tasks

- [x] 1. Upgrade core SDK packages
  - [x] 1.1 Update `expo` to `~54.0.0` and `react-native` to `~0.81.0` in `apps/mobile/package.json`
    - Change `"expo": "~52.0.0"` to `"expo": "~54.0.0"`
    - Change `"react-native": "0.76.9"` to `"react-native": "~0.81.0"`
    - Verify `"react": "18.3.1"` remains unchanged (SDK 54 still uses React 18.3)
    - Run `npx expo install --fix` from `apps/mobile/` to auto-resolve compatible versions
    - _Requirements: 1.1, 1.2, 1.3_

- [x] 2. Upgrade Expo ecosystem packages
  - [x] 2.1 Update `expo-router` to `~5.0.0` in `apps/mobile/package.json`
    - Change `"expo-router": "~4.0.0"` to `"expo-router": "~5.0.0"`
    - _Requirements: 2.1, 4.1, 4.2, 4.3_

  - [x] 2.2 Update remaining Expo packages via `npx expo install --fix`
    - Run `npx expo install expo-secure-store expo-status-bar @expo/vector-icons --fix` from `apps/mobile/`
    - Verify resolved versions are SDK 54 compatible with zero peer dependency warnings
    - _Requirements: 2.2, 2.3, 2.4, 2.5_

- [x] 3. Upgrade React Native community packages
  - [x] 3.1 Update community native modules to RN 0.81 compatible versions
    - Run `npx expo install react-native-gesture-handler react-native-reanimated react-native-safe-area-context react-native-screens --fix` from `apps/mobile/`
    - Verify all resolved versions list `react-native >=0.81.0` in their peer dependency ranges
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

- [x] 4. Checkpoint - Verify dependency resolution
  - Ensure all tests pass, ask the user if questions arise.
  - Run `pnpm install` from the monorepo root and confirm zero unresolved peer dependency warnings related to `expo` or `react-native`
  - _Requirements: 2.4, 8.1, 8.2, 8.3, 8.4_

- [x] 5. Update build configuration files
  - [x] 5.1 Add `sdkVersion` to `app.json` and update `jest-expo`
    - Add `"sdkVersion": "54.0.0"` to the `expo` section in `apps/mobile/app.json`
    - Update `"jest-expo": "~52.0.0"` to `"jest-expo": "~54.0.0"` in devDependencies
    - _Requirements: 1.4, 1.5, 6.4, 6.5_

  - [x] 5.2 Verify `babel.config.js` and `tsconfig.json` compatibility
    - Confirm `babel-preset-expo` and `react-native-reanimated/plugin` require no changes for SDK 54
    - Confirm `tsconfig.json` extends `expo/tsconfig.base` without issues
    - If any changes are needed, update the config files accordingly
    - _Requirements: 6.3, 9.3_

- [x] 6. Verify Expo Router v5 API compatibility
  - [x] 6.1 Confirm no code changes needed for Router v4 → v5 migration
    - Verify `Stack`, `Tabs`, `Link`, `useRouter`, `useLocalSearchParams`, `useSegments` are still exported from `expo-router` with identical APIs
    - Verify file-based routes in `app/(auth)/` and `app/(tabs)/` remain valid
    - Verify conditional navigation pattern in root `_layout.tsx` (auth vs tabs based on `isAuthenticated`) still works
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

  - [x] 6.2 Verify edge-to-edge handling requires no code changes
    - Confirm `SafeAreaProvider` wraps root component tree in `app/_layout.tsx`
    - Confirm all descendant screens receive safe area insets through the provider
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

- [x] 7. Checkpoint - Run build verification
  - Ensure all tests pass, ask the user if questions arise.

- [x] 8. Build verification
  - [x] 8.1 Run TypeScript type checking
    - Run `pnpm --filter @cointrack/mobile typecheck` (or `tsc --noEmit` from `apps/mobile/`)
    - Fix any type errors that arise from SDK 54 type declaration changes
    - _Requirements: 6.1, 9.1, 9.2, 9.4_

  - [x] 8.2 Verify Metro bundler compiles successfully
    - Run `npx expo export --platform ios --output-dir /tmp/expo-sdk54-test` from `apps/mobile/`
    - Run `npx expo export --platform android --output-dir /tmp/expo-sdk54-test` from `apps/mobile/`
    - Both commands must exit with code 0 and produce no build errors
    - _Requirements: 1.6, 6.2_

  - [x] 8.3 Verify workspace package compatibility
    - Confirm `@cointrack/services`, `@cointrack/types`, and `@cointrack/utils` resolve and import correctly
    - Run type checking to ensure workspace imports have no type errors
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

  - [x] 8.4 Run existing unit tests with updated jest-expo preset
    - Run `jest --config jest.config.js` from `apps/mobile/` (if test configuration exists)
    - All existing tests must pass with `jest-expo` ~54.0.0
    - _Requirements: 10.5_

- [x] 9. Final checkpoint - Runtime verification guidance
  - Ensure all tests pass, ask the user if questions arise.
  - Provide the user with manual verification steps:
    1. Run `npx expo start` from `apps/mobile/`
    2. Scan QR code with Expo Go on iOS — verify app loads without red screen
    3. Scan QR code with Expo Go on Android — verify app loads without red screen
    4. Navigate through all tabs (Dashboard, Compras, Despesas, Ganhos, Mais)
    5. Test login/logout flow
    6. On Android 16+ emulator, confirm no content renders behind system bars
    7. Verify at least one data screen fetches and renders API data
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 10.1, 10.2, 10.3, 10.4, 10.6_

## Notes

- Tasks marked with `*` are optional and can be skipped if no test infrastructure exists
- The primary upgrade tool is `npx expo install --fix` which resolves SDK-compatible versions automatically
- No code changes are needed for Expo Router v4 → v5 (breaking changes are in v6/SDK 56)
- No code changes are needed for Android edge-to-edge (SafeAreaProvider is already in place)
- Runtime verification (Expo Go testing) is manual — the user should run these steps in their terminal
- All automated verification (tsc, Metro export) can be run by the coding agent
- If any phase fails, consult the error handling section in the design document for mitigation strategies

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["2.1", "2.2"] },
    { "id": 2, "tasks": ["3.1"] },
    { "id": 3, "tasks": ["5.1", "5.2"] },
    { "id": 4, "tasks": ["6.1", "6.2"] },
    { "id": 5, "tasks": ["8.1"] },
    { "id": 6, "tasks": ["8.2", "8.3"] },
    { "id": 7, "tasks": ["8.4"] }
  ]
}
```
