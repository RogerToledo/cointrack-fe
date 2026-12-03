# Requirements Document

## Introduction

Upgrade the CoinTrack mobile app from Expo SDK 52 to Expo SDK 54. This upgrade brings React Native 0.81, Expo Router v5, precompiled XCFrameworks for faster iOS builds, edge-to-edge enforcement on Android 16, and continued Expo Go compatibility. The upgrade must maintain full app functionality across all existing screens and navigation flows.

## Glossary

- **Upgrade_Tool**: The `npx expo install --fix` command and Expo upgrade tooling that resolves compatible dependency versions for a target SDK
- **Mobile_App**: The CoinTrack React Native mobile application located at `apps/mobile/` in the monorepo
- **Package_Manager**: The pnpm workspace package manager used to install and resolve dependencies in the monorepo
- **Build_System**: The Expo build toolchain including Metro bundler, Babel, and native compilation
- **Router**: The Expo Router file-based navigation system used for screen routing in the Mobile_App
- **Expo_Go**: The Expo Go development client app available on App Store and Play Store for rapid development testing
- **Edge_To_Edge**: Android 16 behavior where app content renders behind system bars (status bar, navigation bar) by default
- **Type_Checker**: The TypeScript compiler (`tsc --noEmit`) used to verify type correctness

## Requirements

### Requirement 1: Core SDK Package Upgrade

**User Story:** As a developer, I want to upgrade the Expo SDK from version 52 to version 54, so that the app uses the latest stable platform with improved performance and Expo Go compatibility.

#### Acceptance Criteria

1. WHEN the upgrade is complete, THE Mobile_App SHALL declare `expo` dependency version `~54.0.0` in package.json
2. WHEN the upgrade is complete, THE Mobile_App SHALL declare `react-native` dependency version `~0.81.0` in package.json
3. WHEN the upgrade is complete, THE Mobile_App SHALL declare `react` dependency version `18.3.1` in package.json
4. WHEN the upgrade is complete, THE Mobile_App SHALL declare `jest-expo` dependency version `~54.0.0` in devDependencies
5. WHEN the upgrade is complete, THE Mobile_App SHALL declare `"sdkVersion": "54.0.0"` in the `expo` section of `app.json`
6. WHEN the upgrade is complete, THE Build_System SHALL compile and bundle the Mobile_App without errors

### Requirement 2: Expo Package Compatibility

**User Story:** As a developer, I want all Expo ecosystem packages updated to SDK 54 compatible versions, so that there are no version mismatches causing runtime errors.

#### Acceptance Criteria

1. WHEN the upgrade is complete, THE Mobile_App SHALL declare `expo-router` dependency at version `~5.0.0` in package.json
2. WHEN the upgrade is complete, THE Mobile_App SHALL declare `expo-secure-store` dependency at the SDK 54 compatible version resolved by the Upgrade_Tool
3. WHEN the upgrade is complete, THE Mobile_App SHALL declare `expo-status-bar` dependency at the SDK 54 compatible version resolved by the Upgrade_Tool
4. WHEN the upgrade is complete, THE Upgrade_Tool SHALL resolve all Expo package versions with zero unmet peer dependency warnings related to the `expo` package
5. IF any Expo package declares a peer dependency that conflicts with another installed Expo package, THEN the Upgrade_Tool SHALL report the conflict and THE Mobile_App SHALL pin the version recommended by the Upgrade_Tool

### Requirement 3: React Native Community Package Upgrade

**User Story:** As a developer, I want all React Native community packages updated to versions compatible with React Native 0.81, so that native modules function correctly.

#### Acceptance Criteria

1. WHEN the upgrade is complete, THE Mobile_App SHALL declare `react-native-gesture-handler` dependency at a version that lists `react-native` `>=0.81.0` in its peer dependency range
2. WHEN the upgrade is complete, THE Mobile_App SHALL declare `react-native-reanimated` dependency at a version that lists `react-native` `>=0.81.0` in its peer dependency range
3. WHEN the upgrade is complete, THE Mobile_App SHALL declare `react-native-safe-area-context` dependency at a version that lists `react-native` `>=0.81.0` in its peer dependency range
4. WHEN the upgrade is complete, THE Mobile_App SHALL declare `react-native-screens` dependency at a version that lists `react-native` `>=0.81.0` in its peer dependency range
5. WHEN the upgrade is complete, THE Build_System SHALL compile all native modules without linking errors on both iOS and Android targets

### Requirement 4: Expo Router v5 Migration

**User Story:** As a developer, I want to migrate from Expo Router v4 to v5, so that the app uses the navigation system matched to SDK 54.

#### Acceptance Criteria

1. WHEN the Router is upgraded to v5, THE Mobile_App SHALL maintain all existing file-based routes in `app/(auth)/` directory: `_layout.tsx`, `login.tsx`, `register.tsx`, `forgot-password.tsx`
2. WHEN the Router is upgraded to v5, THE Mobile_App SHALL maintain all existing file-based routes in `app/(tabs)/` directory including nested routes for earnings, expenses, purchases, and more
3. WHEN the Router is upgraded to v5, THE Mobile_App SHALL use the Stack component from `expo-router` in the root `_layout.tsx` for conditional navigation
4. IF Expo Router v5 renames or removes the `Stack`, `Tabs`, `Link`, `useRouter`, `useLocalSearchParams`, or `useSegments` exports, THEN THE Mobile_App SHALL update all imports to the replacement APIs
5. WHEN the Router is upgraded to v5, THE Mobile_App SHALL conditionally render `(auth)` or `(tabs)` Stack.Screen based on the `isAuthenticated` state from AuthContext

### Requirement 5: Android Edge-to-Edge Compatibility

**User Story:** As a developer, I want the app to handle Android 16 edge-to-edge enforcement, so that UI content does not render behind system bars.

#### Acceptance Criteria

1. WHEN the Mobile_App runs on Android 16 or later, THE Mobile_App SHALL wrap the root component tree with SafeAreaProvider so that all descendant screens receive safe area insets
2. WHEN the Mobile_App runs on Android 16 or later, THE Mobile_App SHALL render no interactive or readable content behind the status bar area
3. WHEN the Mobile_App runs on Android 16 or later, THE Mobile_App SHALL render no interactive or readable content behind the navigation bar area
4. WHEN the Mobile_App runs on Android 16 or later, THE Mobile_App SHALL apply safe area insets reported by `react-native-safe-area-context` as padding or margin so that all screen content remains within the visible area between system bars

### Requirement 6: Build Configuration Update

**User Story:** As a developer, I want the build configuration files updated for SDK 54 compatibility, so that the app compiles and bundles without errors.

#### Acceptance Criteria

1. WHEN the upgrade is complete, THE Build_System SHALL compile the Mobile_App with zero errors when running `tsc --noEmit` against the project's `tsconfig.json`
2. WHEN the upgrade is complete, THE Build_System SHALL bundle the Mobile_App using Metro bundler, exiting with code 0 and producing no build errors in stdout or stderr
3. IF `babel-preset-expo` requires configuration changes for SDK 54, THEN THE Build_System SHALL update `babel.config.js` so that the Babel compilation completes with zero errors and preserves existing plugin entries
4. WHEN the upgrade is complete, THE Mobile_App SHALL declare `"sdkVersion": "54.0.0"` in the `expo` section of `app.json` configuration
5. WHEN the upgrade is complete, THE Mobile_App SHALL declare the `expo` package dependency in `package.json` with version range `~54.0.0`, and all peer dependencies (`react`, `react-native`) SHALL match the versions required by Expo SDK 54

### Requirement 7: Expo Go Development Compatibility

**User Story:** As a developer, I want the upgraded app to run in Expo Go on both iOS and Android, so that I can develop and test without building native binaries.

#### Acceptance Criteria

1. WHEN the Mobile_App is started with `expo start`, THE Expo_Go client SHALL load the app and render the initial screen without uncaught JavaScript exceptions or red-screen errors on iOS
2. WHEN the Mobile_App is started with `expo start`, THE Expo_Go client SHALL load the app and render the initial screen without uncaught JavaScript exceptions or red-screen errors on Android
3. THE Mobile_App SHALL use only SDK packages that are included in the Expo Go SDK 54 runtime bundle
4. WHEN the Mobile_App loads in Expo_Go, THE initial screen SHALL be rendered and interactive within 10 seconds of the bundle download completing

### Requirement 8: Monorepo Workspace Compatibility

**User Story:** As a developer, I want the upgraded mobile app to maintain compatibility with the monorepo workspace packages, so that shared code continues to work.

#### Acceptance Criteria

1. WHEN the upgrade is complete, THE Mobile_App SHALL resolve `@cointrack/services` workspace dependency without errors during both package installation and TypeScript compilation
2. WHEN the upgrade is complete, THE Mobile_App SHALL resolve `@cointrack/types` workspace dependency without errors during both package installation and TypeScript compilation
3. WHEN the upgrade is complete, THE Mobile_App SHALL resolve `@cointrack/utils` workspace dependency without errors during both package installation and TypeScript compilation
4. WHEN the upgrade is complete, THE Package_Manager SHALL install all dependencies with zero unresolved peer dependency warnings related to workspace packages
5. WHEN the upgrade is complete, THE Mobile_App SHALL successfully import and use modules from all workspace packages without type errors or runtime module resolution failures

### Requirement 9: TypeScript Compatibility

**User Story:** As a developer, I want TypeScript types to be correct after the upgrade, so that the type checker catches incompatibilities before runtime.

#### Acceptance Criteria

1. WHEN all SDK 54 dependencies have been installed, THE Type_Checker SHALL pass with zero errors on the Mobile_App codebase using the compiler options defined in the project's tsconfig.json
2. WHEN all SDK 54 dependencies have been installed, THE Mobile_App SHALL declare `@types/react` at a version within the `~18.3.0` range in its package.json
3. IF SDK 54 changes TypeScript base configuration in `expo/tsconfig.base`, THEN THE Mobile_App SHALL compile with zero type errors when extending the updated base configuration
4. IF the Mobile_App codebase contains usage of type APIs that were removed or renamed in the updated `@types/react` or Expo SDK 54 type declarations, THEN THE Mobile_App SHALL replace those usages with their updated equivalents so that criterion 1 is satisfied

### Requirement 10: Post-Upgrade Functional Verification

**User Story:** As a developer, I want to verify that all existing app functionality works after the upgrade, so that no regressions are introduced.

#### Acceptance Criteria

1. WHEN the upgrade is complete, THE Mobile_App SHALL start via `npx expo start` and load the root layout without JavaScript bundle errors or crash loops
2. WHEN the upgrade is complete, THE Mobile_App SHALL navigate to the Auth_Flow screens when no valid token exists in Secure_Storage, and navigate to the main tab screens when a non-expired token exists
3. WHEN the upgrade is complete, THE Mobile_App SHALL render each tab screen (Dashboard, Compras, Despesas, Ganhos, Mais) and display screen content without runtime errors or blank screens
4. WHILE the Mobile_App is resolving authentication state at launch, THE Mobile_App SHALL display the LoadingScreen component and SHALL NOT render Auth_Flow or tab screens until resolution completes
5. IF existing unit or integration tests exist, THEN THE Mobile_App SHALL pass all tests with zero failures using the updated `jest-expo` ~54.0.0 preset configuration
6. WHEN the upgrade is complete, THE Mobile_App SHALL successfully execute API calls through `@cointrack/services` and render fetched data on at least one data screen without network-layer or serialization errors
