# Implementation Plan: Mobile App Screens

## Overview

Replicate all web application screens into the React Native / Expo Router mobile app. The implementation proceeds from foundational layers (dependencies, storage, contexts) upward through reusable components, hooks, auth flow, and finally each CRUD/entity screen. All screens reuse shared monorepo packages (`@cointrack/services`, `@cointrack/types`, `@cointrack/utils`).

## Tasks

- [x] 1. Install dependencies and configure project
  - [x] 1.1 Install runtime and dev dependencies
    - Add `react-native-gesture-handler`, `react-native-reanimated`, and `@expo/vector-icons` to `apps/mobile/package.json`
    - Add `jest-expo`, `@testing-library/react-native`, `@testing-library/jest-native` as devDependencies
    - Update `babel.config.js` to include `react-native-reanimated/plugin`
    - _Requirements: 19.2 (Swipe_Action support), 18.1_

  - [x] 1.2 Create constants and configuration files
    - Create `apps/mobile/constants/config.ts` with `API_BASE_URL` and `TOKEN_EXPIRATION_TIME`
    - _Requirements: 18.1_

- [x] 2. Create utility modules
  - [x] 2.1 Create SecureStore storage adapter
    - Create `apps/mobile/utils/storage.ts` with `secureStorageAdapter` (getToken, removeToken, removeUser), `tokenStorage` (get/set/remove token and expiration), and `userStorage` (get/set/remove user)
    - Uses `expo-secure-store` for encrypted on-device persistence
    - _Requirements: 1.1, 1.2, 18.1_

  - [x] 2.2 Create form validation utilities
    - Create `apps/mobile/utils/validation.ts` with validation functions: `validateLoginForm`, `validateRegisterForm`, `validateForgotPasswordForm`, `validatePurchaseForm`, `validateExpenseForm`, `validateEarningForm`, `validateCreditCardForm`, `validatePurchaseTypeForm`, `validatePaymentTypeForm`, `validatePersonForm`, `validateProfileForm`, `validateInviteForm`
    - Each returns `FieldErrors` mapping field names to error strings
    - Enforces required fields, length limits, numeric ranges, email format, password matching
    - _Requirements: 2.2, 2.6, 3.2, 4.2, 7.9, 8.9, 9.9, 10.9, 11.6, 12.7, 14.4, 15.5, 16.3_

  - [x] 2.3 Create error message extraction utility
    - Create `apps/mobile/utils/errorMessage.ts` with `extractErrorMessage(error: unknown, fallback: string): string`
    - Handles AxiosError (response data message), network errors (no response), generic Error, and unknown types
    - _Requirements: 2.4, 3.5, 3.6, 4.5, 6.5, 7.6, 8.6, 9.6, 10.6, 19.5_

  - [x] 2.4 Write unit tests for validation and error utilities
    - Test each validation function with valid inputs, empty fields, boundary values, and format violations
    - Test `extractErrorMessage` with AxiosError, network error, generic Error, and unknown types
    - _Requirements: 7.9, 8.9, 9.9, 10.9, 3.2_

- [x] 3. Create API service singleton
  - [x] 3.1 Create API client instance
    - Create `apps/mobile/services/api.ts`
    - Configure `createApiClient` from `@cointrack/services` with `secureStorageAdapter` and `API_BASE_URL`
    - Export `apiClient`, `authService`, `dashboardService`, `creditCardService`
    - Implement `setOnUnauthorized` callback bridge for 401 handling
    - _Requirements: 18.1, 18.2, 18.5_

- [x] 4. Create context providers
  - [x] 4.1 Create ToastContext
    - Create `apps/mobile/contexts/ToastContext.tsx`
    - Implement `ToastProvider` that renders a positioned `Animated.View` for toast messages
    - Support `success`, `error`, `info` variants with auto-dismiss after 3 seconds
    - Export `useToast()` hook returning `{ show(message, type) }`
    - _Requirements: 19.4, 19.5_

  - [x] 4.2 Create AuthContext
    - Create `apps/mobile/contexts/AuthContext.tsx`
    - Implement `AuthProvider` with state: `user`, `isAuthenticated`, `isLoading`
    - On mount: read token + expiration from `tokenStorage`, validate expiration, set auth state
    - Expose `login(token, user)` — persists token + expiration + user to SecureStore
    - Expose `logout()` — clears SecureStore, sets `isAuthenticated = false`
    - Expose `updateUser(user)` — updates persisted user
    - Connect `setOnUnauthorized` to `logout` for 401 auto-redirect
    - Show `LoadingScreen` while validating stored token
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.3_

  - [x] 4.3 Create FamilyContext
    - Create `apps/mobile/contexts/FamilyContext.tsx`
    - Implement `FamilyProvider` that fetches families from `/v1/me` after authentication
    - Persist `selectedFamilyId` in SecureStore
    - Expose `families`, `selectedFamily`, `setSelectedFamily`, `refreshFamilies`, `isLoading`
    - _Requirements: 17.1, 17.2, 17.3, 17.4, 17.5_

- [x] 5. Checkpoint - Contexts and foundation
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Create reusable components
  - [x] 6.1 Create LoadingScreen, ErrorState, and EmptyState components
    - Create `apps/mobile/components/LoadingScreen.tsx` — full-screen activity indicator
    - Create `apps/mobile/components/ErrorState.tsx` — error message with optional retry button
    - Create `apps/mobile/components/EmptyState.tsx` — centered message for empty lists
    - _Requirements: 1.6, 6.4, 6.5, 6.6, 10.7, 11.8, 12.8, 13.7, 15.3, 15.4_

  - [x] 6.2 Create Toast component
    - Create `apps/mobile/components/Toast.tsx`
    - Animated slide-in/out view positioned at top of screen
    - Color-coded by type (success=green, error=red, info=blue)
    - _Requirements: 19.4, 19.5_

  - [x] 6.3 Create ConfirmDialog component
    - Create `apps/mobile/components/ConfirmDialog.tsx`
    - React Native `Modal` with title, message, confirm/cancel buttons
    - Support `destructive` prop for red confirm button
    - _Requirements: 7.5, 8.5, 9.5, 10.5, 11.5, 12.5, 14.6, 15.8, 19.2_

  - [x] 6.4 Create FormInput component
    - Create `apps/mobile/components/FormInput.tsx`
    - Text input with label, error message display, placeholder, secure entry, keyboard type, and max length
    - Shows inline error message below the field when `error` prop is set
    - _Requirements: 2.1, 2.6, 3.1, 4.1, 19.7_

  - [x] 6.5 Create SwipeableRow component
    - Create `apps/mobile/components/SwipeableRow.tsx`
    - Uses `react-native-gesture-handler` `Swipeable` to reveal delete action on left-swipe
    - Triggers `ConfirmDialog` before executing `onDelete`
    - _Requirements: 7.4, 8.4, 9.4, 10.4, 11.4, 12.4, 15.7, 19.2_

  - [x] 6.6 Create PullToRefreshList component
    - Create `apps/mobile/components/PullToRefreshList.tsx`
    - Wraps `FlatList` with `RefreshControl`
    - Integrates `LoadingScreen` (when `loading`), `ErrorState` (when `error`), `EmptyState` (when data empty)
    - _Requirements: 6.3, 7.7, 8.7, 9.7, 19.1_

  - [x] 6.7 Create MonthNavigator component
    - Create `apps/mobile/components/MonthNavigator.tsx`
    - Horizontal row: left arrow button, month label (centered), right arrow button
    - Right arrow disabled when `canGoNext` is false
    - _Requirements: 6.2, 7.1, 8.1, 9.1_

  - [x] 6.8 Create FamilySelector component
    - Create `apps/mobile/components/FamilySelector.tsx`
    - Dropdown/bottom-sheet selector showing family list
    - Displays currently active family name truncated to 30 characters with ellipsis
    - Hidden when user has only one family
    - _Requirements: 17.1, 17.3, 17.4_

- [x] 7. Create shared hooks
  - [x] 7.1 Create useMonthNavigation hook
    - Create `apps/mobile/hooks/useMonthNavigation.ts`
    - Returns `currentMonth` (YYYY-MM), `displayLabel` (localized month name + year), `goToPrevious`, `goToNext`, `canGoNext` (false if at current month)
    - _Requirements: 6.1, 6.2_

  - [x] 7.2 Create useCRUD generic hook
    - Create `apps/mobile/hooks/useCRUD.ts`
    - Generic hook accepting `fetchFn`, `deleteFn`, and `deps`
    - Returns `data`, `loading`, `error`, `refreshing`, `refresh()`, `remove(id)`
    - On successful delete: removes item from local state, shows success toast
    - On failed delete: shows error toast, returns false
    - _Requirements: 7.5, 7.6, 7.7, 8.5, 8.6, 8.7, 9.5, 9.6, 9.7, 10.5, 10.6, 19.1, 19.4, 19.5_

  - [x] 7.3 Write unit tests for useMonthNavigation and useCRUD hooks
    - Test `useMonthNavigation`: initial month is current, navigation boundaries, display label format
    - Test `useCRUD`: loading states, error handling, refresh behavior, delete success/failure
    - _Requirements: 6.1, 6.2, 7.5, 7.6_

- [x] 8. Implement Root Layout with auth guard
  - [x] 8.1 Rewrite root layout with providers and auth guard
    - Modify `apps/mobile/app/_layout.tsx`
    - Wrap app in `AuthProvider` → `FamilyProvider` → `ToastProvider`
    - Implement `RootNavigator` that conditionally renders `(auth)` or `(tabs)` route group based on `isAuthenticated`
    - Show `LoadingScreen` while `isLoading` from auth context
    - _Requirements: 1.1, 1.2, 1.4, 1.5, 1.6_

- [x] 9. Implement Auth screens
  - [x] 9.1 Create auth group layout
    - Create `apps/mobile/app/(auth)/_layout.tsx` — Stack navigator with no tab bar
    - _Requirements: 1.1_

  - [x] 9.2 Implement Login screen
    - Create `apps/mobile/app/(auth)/login.tsx`
    - Email input, masked password input, submit button (disabled until valid email + non-empty password)
    - Link to register screen, link to forgot-password screen
    - Calls `authService.login`, stores token via AuthContext `login()`
    - Loading state disables submit, preserves email on error
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_

  - [x] 9.3 Implement Register screen
    - Create `apps/mobile/app/(auth)/register.tsx`
    - Name, email, password, password confirmation fields with submit button
    - Client-side validation: password ≥ 6 chars, password matches confirmation
    - Calls `authService.register` then `authService.login`, navigates to tabs on success
    - Displays API errors, network errors, loading state
    - Back/login link navigates to Login screen
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8_

  - [x] 9.4 Implement Forgot Password screen
    - Create `apps/mobile/app/(auth)/forgot-password.tsx`
    - Email input with submit button
    - Validates email format before calling `authService.forgotPassword`
    - Shows success message on success, error message on failure, loading state during request
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

- [x] 10. Checkpoint - Auth flow complete
  - Ensure all tests pass, ask the user if questions arise.

- [x] 11. Implement Tab Layout and Bottom Navigation
  - [x] 11.1 Rewrite tab layout with all tabs configured
    - Modify `apps/mobile/app/(tabs)/_layout.tsx`
    - Configure 5 tabs: Dashboard (index), Compras (purchases), Despesas (expenses), Ganhos (earnings), Mais (more)
    - Tab icons using `@expo/vector-icons` — filled for active, outline for inactive
    - Add FamilySelector to `headerRight` when user has multiple families
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 17.1_

- [x] 12. Enhance Dashboard screen
  - [x] 12.1 Create useDashboard hook
    - Create `apps/mobile/hooks/useDashboard.ts`
    - Calls `dashboardService.getDashboard(month)` with month parameter
    - Returns `data` (DashboardData), `loading`, `error`, `refreshing`, `refresh()`
    - _Requirements: 6.1, 6.5_

  - [x] 12.2 Rewrite Dashboard screen with month navigation and pull-to-refresh
    - Modify `apps/mobile/app/(tabs)/index.tsx`
    - Display `MonthNavigator` at top
    - Show available balance, income total, expenses total, installments summary, categories breakdown
    - Integrate `PullToRefreshList` for pull-to-refresh
    - Show loading indicator while fetching, error state with retry on failure, empty state for no categories
    - Use `formatBRL` from `@cointrack/utils` for currency display
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 18.4, 19.1_

- [x] 13. Implement CRUD screens — Purchases, Expenses, Earnings
  - [x] 13.1 Create entity-specific hooks
    - Create `apps/mobile/hooks/usePurchases.ts` — wraps `useCRUD` with purchase service calls, accepts `month` param
    - Create `apps/mobile/hooks/useExpenses.ts` — wraps `useCRUD` with expense service calls, accepts `month` param
    - Create `apps/mobile/hooks/useEarnings.ts` — wraps `useCRUD` with earning service calls, accepts `month` param
    - _Requirements: 7.1, 8.1, 9.1_

  - [x] 13.2 Implement Purchases list screen
    - Create `apps/mobile/app/(tabs)/purchases.tsx`
    - MonthNavigator + PullToRefreshList + SwipeableRow pattern
    - Each item shows description, amount (formatBRL), date, purchase type
    - FAB for add, tap item to edit, swipe to delete with confirmation
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 18.4, 19.1, 19.2_

  - [x] 13.3 Implement Purchase form screen
    - Create `apps/mobile/app/(tabs)/purchases/form.tsx` (stack-pushed screen)
    - Fields: description (max 200), amount (0.01–999999999.99), date (default today), purchase type selector, payment type selector, credit card (conditional), installments (conditional, 1–48)
    - Create vs edit mode based on `id` query param
    - Client-side validation before API call, loading state on submit
    - _Requirements: 7.2, 7.3, 7.8, 7.9, 19.3_

  - [x] 13.4 Implement Expenses list screen
    - Create `apps/mobile/app/(tabs)/expenses.tsx`
    - Same pattern as Purchases: MonthNavigator + PullToRefreshList + SwipeableRow
    - Each item shows description, amount, date
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 19.1, 19.2_

  - [x] 13.5 Implement Expense form screen
    - Create `apps/mobile/app/(tabs)/expenses/form.tsx`
    - Fields: description (max 200), amount (0.01–999999999.99), date (default today), payment type selector
    - Create vs edit mode, validation, loading state
    - _Requirements: 8.2, 8.3, 8.8, 8.9, 19.3_

  - [x] 13.6 Implement Earnings list screen
    - Create `apps/mobile/app/(tabs)/earnings.tsx`
    - Same CRUD list pattern: MonthNavigator + PullToRefreshList + SwipeableRow
    - Each item shows description, amount, date
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 19.1, 19.2_

  - [x] 13.7 Implement Earning form screen
    - Create `apps/mobile/app/(tabs)/earnings/form.tsx`
    - Fields: description (max 100), amount (0.01–999999999.99), date (default today)
    - Create vs edit mode, validation, loading state
    - _Requirements: 9.2, 9.3, 9.8, 9.9, 19.3_

- [x] 14. Checkpoint - Main CRUD screens complete
  - Ensure all tests pass, ask the user if questions arise.

- [x] 15. Implement More menu and registration entity screens
  - [x] 15.1 Create More section layout and menu screen
    - Create `apps/mobile/app/(tabs)/more/_layout.tsx` — Stack navigator for More section
    - Create `apps/mobile/app/(tabs)/more/index.tsx` — Menu list linking to: Cartão de Crédito, Tipo de Compra, Tipo de Pagamento, Família, Pessoa, Fatura, Perfil
    - Include FamilySelector in the menu screen
    - _Requirements: 5.6, 5.7, 17.1_

  - [x] 15.2 Create hooks for registration entities
    - Create `apps/mobile/hooks/useCreditCards.ts` — wraps `useCRUD` with `creditCardService`
    - Create `apps/mobile/hooks/usePurchaseTypes.ts` — wraps `useCRUD` with purchase type service
    - Create `apps/mobile/hooks/usePaymentTypes.ts` — wraps `useCRUD` with payment type service
    - Create `apps/mobile/hooks/usePersons.ts` — wraps `useCRUD` with person service
    - _Requirements: 10.1, 11.1, 12.1, 15.1_

  - [x] 15.3 Implement Credit Card list and form screens
    - Create `apps/mobile/app/(tabs)/more/credit-cards.tsx` — list showing card name, owner, last 4 digits; PullToRefreshList + SwipeableRow; error with retry
    - Create `apps/mobile/app/(tabs)/more/credit-cards/form.tsx` — form with owner (person selector), last 4 digits (4 numeric chars), card type, invoice closing day (1–31), due date (1–31), card name (optional, max 50), physical card selector
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 10.8, 10.9, 19.1, 19.2, 19.3_

  - [x] 15.4 Implement Purchase Type list and form screens
    - Create `apps/mobile/app/(tabs)/more/purchase-types.tsx` — alphabetically sorted list with name; PullToRefreshList + SwipeableRow
    - Create `apps/mobile/app/(tabs)/more/purchase-types/form.tsx` — form with name field (max 50 chars)
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7, 11.8, 19.1, 19.2, 19.3_

  - [x] 15.5 Implement Payment Type list and form screens
    - Create `apps/mobile/app/(tabs)/more/payment-types.tsx` — list with name; PullToRefreshList + SwipeableRow; error with retry
    - Create `apps/mobile/app/(tabs)/more/payment-types/form.tsx` — form with name field (max 50 chars)
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7, 12.8, 19.1, 19.2, 19.3_

- [x] 16. Implement social and profile screens
  - [x] 16.1 Implement Family Management screen
    - Create `apps/mobile/app/(tabs)/more/family.tsx`
    - Display family name and members list (name, email, role)
    - Invite form with email validation (max 254 chars)
    - Tap member to view details (name, email, role, join date)
    - Owner can remove members with confirmation
    - Error handling for failed invite/removal operations
    - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5, 14.6, 14.7_

  - [x] 16.2 Implement Person Management screen
    - Create `apps/mobile/hooks/usePersons.ts` (if not yet created, extend)
    - Create `apps/mobile/app/(tabs)/more/persons.tsx` — list with name; loading state, error state, empty state; PullToRefreshList + SwipeableRow
    - Create `apps/mobile/app/(tabs)/more/persons/form.tsx` — form with name field
    - Swipe to delete with confirmation prompt
    - _Requirements: 15.1, 15.2, 15.3, 15.4, 15.5, 15.6, 15.7, 15.8, 15.9, 15.10_

  - [x] 16.3 Implement Profile screen
    - Create `apps/mobile/hooks/useProfile.ts` — calls `authService.getProfile`, `authService.updateProfile`, `authService.updatePassword`
    - Create `apps/mobile/app/(tabs)/more/profile.tsx`
    - Display name and email with edit capability
    - Password change section (current password, new password, confirmation)
    - Logout button clears token and navigates to login
    - Loading state while fetching, error preservation on failed update
    - _Requirements: 16.1, 16.2, 16.3, 16.4, 16.5, 16.6, 16.7_

- [x] 17. Implement Invoice screen
  - [x] 17.1 Create useInvoices hook
    - Create `apps/mobile/hooks/useInvoices.ts`
    - Accepts `month` and `creditCardId` params
    - Fetches invoice data from `/v1/invoices?month=&credit_card_id=`
    - Returns `data`, `loading`, `error`, `refresh()`
    - _Requirements: 13.1, 13.2, 13.3_

  - [x] 17.2 Implement Invoice screen
    - Create `apps/mobile/app/(tabs)/more/invoices.tsx`
    - Credit card selector and month picker at top
    - Defaults to current month and first available card
    - Display total invoice amount at top
    - List items showing: person, description, place, amount (installment value if applicable), installment count, date, credit card name, paid status
    - Loading state disables selectors, error state with retry, empty state for no charges
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5, 13.6, 13.7, 18.4_

- [x] 18. Implement Family Selector integration
  - [x] 18.1 Wire FamilySelector into navigation and data reloading
    - Ensure `FamilySelector` appears in tab header when user has >1 family (already in tab layout)
    - Ensure `FamilySelector` appears in More menu screen
    - On family switch: show loading indicator, reload current screen data, handle errors (retain previous family on failure)
    - Truncate family name to 30 chars with ellipsis
    - _Requirements: 17.1, 17.2, 17.3, 17.4, 17.5_

- [x] 19. Final integration and safe area handling
  - [x] 19.1 Ensure safe area insets and keyboard-aware scrolling
    - Wrap form screens in `KeyboardAvoidingView` or equivalent for keyboard-aware scrolling
    - Ensure all screens use `react-native-safe-area-context` `SafeAreaView` where appropriate to avoid notch/system bar overlap
    - _Requirements: 19.6, 19.7_

  - [x] 19.2 Write integration tests for auth flow and CRUD operations
    - Test: login → token stored → navigated to tabs
    - Test: 401 response → token cleared → navigated to auth
    - Test: CRUD list renders → pull-to-refresh → data reloaded
    - Test: form submit → loading state → success toast
    - _Requirements: 1.1, 1.4, 2.3, 7.5, 19.1, 19.3, 19.4_

- [x] 20. Final checkpoint - All screens complete
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- All screens reuse shared monorepo packages — no duplicated API logic (Requirement 18.5)
- All currency values displayed with `formatBRL` from `@cointrack/utils` (Requirement 18.4)
- The design explicitly states PBT is not applicable for this feature (UI/CRUD screens); unit and integration tests are used instead
- Form validation is client-side only (no external library) per design decision

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2"] },
    { "id": 1, "tasks": ["2.1", "2.2", "2.3"] },
    { "id": 2, "tasks": ["2.4", "3.1"] },
    { "id": 3, "tasks": ["4.1", "4.2"] },
    { "id": 4, "tasks": ["4.3"] },
    { "id": 5, "tasks": ["6.1", "6.2", "6.3", "6.4", "6.7", "6.8"] },
    { "id": 6, "tasks": ["6.5", "6.6", "7.1", "7.2"] },
    { "id": 7, "tasks": ["7.3", "8.1"] },
    { "id": 8, "tasks": ["9.1", "11.1"] },
    { "id": 9, "tasks": ["9.2", "9.3", "9.4"] },
    { "id": 10, "tasks": ["12.1", "13.1"] },
    { "id": 11, "tasks": ["12.2", "13.2", "13.4", "13.6"] },
    { "id": 12, "tasks": ["13.3", "13.5", "13.7"] },
    { "id": 13, "tasks": ["15.1", "15.2"] },
    { "id": 14, "tasks": ["15.3", "15.4", "15.5"] },
    { "id": 15, "tasks": ["16.1", "16.2", "16.3", "17.1"] },
    { "id": 16, "tasks": ["17.2", "18.1"] },
    { "id": 17, "tasks": ["19.1", "19.2"] }
  ]
}
```
