# Design Document: Expo SDK Upgrade (52 → 54)

## Overview

This design covers the upgrade of the CoinTrack mobile app from Expo SDK 52 to Expo SDK 54. The upgrade spans React Native 0.76.9 → 0.81, Expo Router v4 → v5, and introduces mandatory edge-to-edge behavior on Android 16. The app lives at `apps/mobile/` within a pnpm monorepo that also contains shared workspace packages (`@cointrack/services`, `@cointrack/types`, `@cointrack/utils`).

The upgrade will follow a phased approach: core SDK packages first, then Expo ecosystem packages, then community native modules, then config/code migration, and finally verification. This order minimizes cascading failures and allows incremental validation at each step.

### Key Changes in SDK 54

- **React Native 0.81**: Precompiled XCFrameworks for faster iOS builds, new architecture improvements.
- **Expo Router v5**: Stability-focused release. The `Stack`, `Tabs`, `Link`, `useRouter`, `useLocalSearchParams`, and `useSegments` exports remain available from `expo-router`. No breaking import changes from v4 → v5 (those occur in v6/SDK 56).
- **Edge-to-Edge (Android)**: Always enabled on Android 16+. `react-native-edge-to-edge` is no longer a dependency of `expo` — the functionality is built into React Native itself.
- **SDK 54 is the final release supporting Legacy Architecture** — the app already uses New Architecture so this is not a concern.

## Architecture

### Upgrade Strategy (Order of Operations)

```mermaid
flowchart TD
    A[Phase 1: Core SDK Packages] --> B[Phase 2: Expo Ecosystem Packages]
    B --> C[Phase 3: RN Community Packages]
    C --> D[Phase 4: Config & Code Migration]
    D --> E[Phase 5: Build Verification]
    E --> F[Phase 6: Runtime Verification]
```

**Phase 1 — Core SDK Packages**
1. Update `expo` to `~54.0.0`
2. Update `react-native` to `~0.81.0`
3. Verify `react` remains at `18.3.1` (no change needed — SDK 54 still uses React 18.3)
4. Run `npx expo install --fix` to auto-resolve compatible versions

**Phase 2 — Expo Ecosystem Packages**
1. Update `expo-router` to `~5.0.0`
2. Update `expo-secure-store` via `npx expo install --fix`
3. Update `expo-status-bar` via `npx expo install --fix`
4. Update `@expo/vector-icons` via `npx expo install --fix`

**Phase 3 — RN Community Packages**
1. Update `react-native-gesture-handler` to SDK 54 compatible version
2. Update `react-native-reanimated` to SDK 54 compatible version
3. Update `react-native-safe-area-context` to SDK 54 compatible version
4. Update `react-native-screens` to SDK 54 compatible version

**Phase 4 — Config & Code Migration**
1. Add `"sdkVersion": "54.0.0"` to `app.json` → `expo` section
2. Update `jest-expo` to `~54.0.0` in devDependencies
3. Update `babel.config.js` if needed (likely no changes — `babel-preset-expo` and `react-native-reanimated/plugin` remain valid)
4. Verify Expo Router v5 API compatibility (no import changes needed for v4 → v5)
5. Verify edge-to-edge handling (SafeAreaProvider already in place)

**Phase 5 — Build Verification**
1. Run `pnpm install` to resolve workspace dependencies
2. Run `tsc --noEmit` for type checking
3. Run Metro bundler to verify bundle compilation

**Phase 6 — Runtime Verification**
1. Start with `npx expo start` and load in Expo Go
2. Verify navigation flows (auth → tabs)
3. Verify each tab screen renders correctly
4. Verify API calls through workspace packages

### Rationale

- Using `npx expo install --fix` as the primary upgrade mechanism ensures versions are resolved by Expo's own compatibility matrix, reducing manual version hunting.
- Upgrading core packages first establishes the foundation that ecosystem packages depend on.
- The phased approach allows isolating failures to specific dependency groups.

## Components and Interfaces

### Affected Files

| File | Change Type | Description |
|------|-------------|-------------|
| `apps/mobile/package.json` | Version bumps | All dependency version updates |
| `apps/mobile/app.json` | Config addition | Add `sdkVersion: "54.0.0"` |
| `apps/mobile/babel.config.js` | Verify only | Likely no changes needed |
| `apps/mobile/tsconfig.json` | Verify only | Extends `expo/tsconfig.base` — SDK 54 base should be compatible |
| `apps/mobile/app/_layout.tsx` | Verify only | SafeAreaProvider already wraps root — edge-to-edge handled |
| `apps/mobile/app/(tabs)/_layout.tsx` | Verify only | Tabs/Stack imports from `expo-router` unchanged in v5 |
| `apps/mobile/app/(auth)/_layout.tsx` | Verify only | Stack import from `expo-router` unchanged in v5 |
| `pnpm-lock.yaml` | Auto-generated | Regenerated after install |

### Package Version Targets

| Package | Current | Target | Source |
|---------|---------|--------|--------|
| `expo` | `~52.0.0` | `~54.0.0` | Required by SDK 54 |
| `react-native` | `0.76.9` | `~0.81.0` | Required by SDK 54 |
| `react` | `18.3.1` | `18.3.1` | No change |
| `expo-router` | `~4.0.0` | `~5.0.0` | SDK 54 ships Router v5 |
| `expo-secure-store` | `~14.0.0` | Resolved by `--fix` | SDK 54 compatible |
| `expo-status-bar` | `~2.0.0` | Resolved by `--fix` | SDK 54 compatible |
| `@expo/vector-icons` | `^14.0.0` | Resolved by `--fix` | SDK 54 compatible |
| `react-native-gesture-handler` | `~2.20.0` | Resolved by `--fix` | RN 0.81 compatible |
| `react-native-reanimated` | `~3.16.0` | Resolved by `--fix` | RN 0.81 compatible |
| `react-native-safe-area-context` | `~4.14.0` | Resolved by `--fix` | RN 0.81 compatible |
| `react-native-screens` | `~4.4.0` | Resolved by `--fix` | RN 0.81 compatible |
| `jest-expo` | `~52.0.0` | `~54.0.0` | Matches SDK version |
| `@types/react` | `~18.3.0` | `~18.3.0` | No change |

### Expo Router v4 → v5 Migration

**Key finding**: Expo Router v5 (SDK 54) does NOT introduce breaking API changes from v4. The breaking import migration (`@react-navigation/*` → `expo-router/*`) occurs in v6/SDK 56. For this upgrade:

- `Stack`, `Tabs`, `Link`, `useRouter`, `useLocalSearchParams`, `useSegments` — all remain exported from `expo-router` with identical APIs.
- File-based routing structure is unchanged.
- Conditional navigation pattern (auth vs tabs based on `isAuthenticated`) remains valid.

**What's new in Router v5 (optional adoption)**:
- Improved error logging with human-readable stack traces
- React Server Functions support (not needed for this app)
- API Routes (not needed for this app)

**Action**: No code changes required for the Router upgrade. Only the version bump in `package.json`.

### Android Edge-to-Edge Handling

**SDK 54 behavior**: Edge-to-edge is always enabled on Android 16+. The `react-native-edge-to-edge` package is no longer bundled with `expo` — the behavior is built into React Native 0.81 itself.

**Current app state**: The root `_layout.tsx` already wraps the entire component tree with `<SafeAreaProvider>` from `react-native-safe-area-context`. This means:

1. All descendant components have access to safe area insets via the context.
2. Expo Router's `Stack` and `Tabs` navigators use `react-native-safe-area-context` internally to apply proper insets to headers and tab bars.
3. Screen content within navigators already respects safe areas through the navigator's built-in behavior.

**Action**: No code changes required. The existing `SafeAreaProvider` wrapping is sufficient. If any custom screen uses absolute positioning or ignores navigator chrome, it should use `useSafeAreaInsets()` — but the current codebase already follows the standard pattern.

## Data Models

No data model changes are required for this upgrade. The app's data layer (through `@cointrack/services`, `@cointrack/types`, `@cointrack/utils` workspace packages) is decoupled from the SDK version and uses standard TypeScript interfaces that remain compatible.

### Configuration Model Changes

**`app.json` addition:**
```json
{
  "expo": {
    "sdkVersion": "54.0.0"
  }
}
```

This tells Expo Go which SDK version the app targets, ensuring the correct runtime bundle is loaded.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

> **Note:** This feature is an SDK version upgrade, not algorithmic logic. Traditional property-based testing (random input generation over pure functions) does not apply here. The properties below express configuration and build correctness invariants that are verified through smoke tests and integration checks rather than PBT libraries.

### Property 1: Version Constraint Integrity

*For all* Expo SDK packages declared in `apps/mobile/package.json`, their resolved versions must fall within the SDK 54 compatibility matrix as defined by `npx expo install --fix`.

**Validates: Requirements 1.1, 1.2**

### Property 2: Build Determinism

*For any* given `package.json` and `pnpm-lock.yaml` state, the Metro bundler shall produce a JavaScript bundle that loads in Expo Go without JavaScript exceptions on both iOS and Android platforms.

**Validates: Requirements 2.1, 2.2**

### Property 3: Safe Area Invariant

*For all* Android API levels ≥ 36 (Android 16+), no interactive content shall be occluded by system bars (status bar or navigation bar) when the app is running in edge-to-edge mode.

**Validates: Requirements 3.1**

### Property 4: Workspace Isolation

*For any* dependency version change within `apps/mobile/package.json`, the version constraints declared in the root workspace `package.json` shall remain unmodified.

**Validates: Requirements 4.1**

## Error Handling

### Upgrade Failure Scenarios

| Scenario | Detection | Mitigation |
|----------|-----------|------------|
| Peer dependency conflicts | `pnpm install` warnings | Run `npx expo install --fix` again, pin conflicting versions |
| TypeScript errors after upgrade | `tsc --noEmit` failures | Update type imports/usages per error messages |
| Metro bundle failure | Non-zero exit code from bundler | Check for removed/renamed imports, resolve module issues |
| Expo Go red screen at launch | Visual in Expo Go | Check JS console for specific error, likely missing native module |
| Workspace package incompatibility | Import/compile errors | Verify workspace packages don't depend on RN-specific APIs that changed |
| Reanimated plugin mismatch | Build error or runtime crash | Ensure `react-native-reanimated/plugin` version matches reanimated package |

### Rollback Strategy

Since this is a dependency upgrade with no data migrations:
1. Git branch the upgrade work
2. If verification fails and cannot be resolved, revert to the commit before upgrade
3. `pnpm install` to restore previous lock file state

## Testing Strategy

### Why Property-Based Testing Does Not Apply

This feature is an SDK version upgrade — it involves updating dependency versions, configuration files, and verifying build/runtime compatibility. There are no pure functions, data transformations, or algorithmic logic being introduced or modified. The acceptance criteria are entirely about:

- Correct version declarations (configuration validation)
- Successful compilation (smoke test)
- Runtime behavior in Expo Go (integration/manual test)
- Type checking passes (smoke test)

These are best validated through smoke tests, build verification, and manual integration testing.

### Verification Approach

**Automated Verification (CI-safe):**

1. **Dependency Resolution**
   - `pnpm install` exits with code 0
   - No unresolved peer dependency warnings for `expo` or `react-native`

2. **Type Checking**
   - `tsc --noEmit` in `apps/mobile/` passes with zero errors

3. **Metro Bundle**
   - `npx expo export --platform ios --output-dir /tmp/expo-test` exits successfully
   - `npx expo export --platform android --output-dir /tmp/expo-test` exits successfully

4. **Unit Tests** (if existing)
   - `jest --config jest.config.js` passes with `jest-expo` ~54.0.0 preset

**Manual Verification (Developer):**

5. **Expo Go — iOS**
   - `npx expo start` → scan QR in Expo Go iOS
   - App loads without red screen
   - Navigate through all tabs (Dashboard, Compras, Despesas, Ganhos, Mais)
   - Login/logout flow works

6. **Expo Go — Android**
   - Same as iOS verification
   - Additionally confirm content does not render behind status/navigation bars on Android 16 emulator

7. **Workspace Integration**
   - At least one data screen fetches and renders API data through `@cointrack/services`

### Verification Checklist

- [ ] `package.json` declares `expo: ~54.0.0`
- [ ] `package.json` declares `react-native: ~0.81.0`
- [ ] `package.json` declares `expo-router: ~5.0.0`
- [ ] `package.json` declares `jest-expo: ~54.0.0` in devDependencies
- [ ] `app.json` contains `"sdkVersion": "54.0.0"`
- [ ] `pnpm install` succeeds with no expo-related peer warnings
- [ ] `tsc --noEmit` passes
- [ ] Metro bundle compiles for both platforms
- [ ] App loads in Expo Go (iOS)
- [ ] App loads in Expo Go (Android)
- [ ] All tab screens render
- [ ] Auth flow works
- [ ] No content behind system bars on Android 16
