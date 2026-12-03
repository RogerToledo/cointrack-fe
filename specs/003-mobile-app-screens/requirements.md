# Requirements Document

## Introduction

This feature replicates all web application screens into the mobile app (React Native / Expo Router). The mobile app currently only has a Dashboard screen and needs the full set of screens available on the web: authentication, financial CRUD operations, registration entities, family management, and user profile. The mobile app leverages shared monorepo packages (`@cointrack/services`, `@cointrack/types`, `@cointrack/utils`) and adapts UI/UX patterns for native mobile experiences.

## Glossary

- **Mobile_App**: The React Native application located at `apps/mobile`, built with Expo ~52.0.0 and expo-router ~4.0.0
- **Auth_Flow**: The set of screens handling user login, registration, password recovery, and session management
- **Navigation_Shell**: The root navigation structure combining bottom tabs, stack navigators, and auth guards
- **CRUD_Screen**: A screen providing Create, Read, Update, and Delete operations for a given entity
- **Entity_Form**: A modal or pushed screen containing form inputs for creating or editing an entity
- **Family_Selector**: A UI component allowing the user to switch between family contexts
- **Pull_To_Refresh**: A native gesture where dragging down on a scrollable list triggers a data reload
- **Swipe_Action**: A native gesture where swiping horizontally on a list item reveals contextual actions (edit, delete)
- **Shared_Services**: The `@cointrack/services` package providing `createApiClient`, `createAuthService`, `createDashboardService`, and `createCreditCardService`
- **Secure_Storage**: The `expo-secure-store` module used for persisting tokens and sensitive user data on device

## Requirements

### Requirement 1: Authentication Navigation Guard

**User Story:** As a user, I want the app to redirect me to the login screen when I am not authenticated, so that my financial data is protected.

#### Acceptance Criteria

1. WHEN the Mobile_App launches and no token exists in Secure_Storage or the stored token has exceeded its expiration timestamp, THE Navigation_Shell SHALL display the Auth_Flow screens instead of the main tab screens within 2 seconds of launch.
2. WHEN the user completes login successfully, THE Navigation_Shell SHALL navigate to the main tab screens and persist the token in Secure_Storage.
3. IF token persistence to Secure_Storage fails after successful login, THEN THE Mobile_App SHALL display an error message indicating the session could not be saved and prompt the user to retry login.
4. WHEN the API returns a 401 Unauthorized response, THE Mobile_App SHALL clear the token from Secure_Storage and redirect the user to the login screen within 1 second of receiving the response.
5. WHILE the user has a non-expired token in Secure_Storage, THE Navigation_Shell SHALL display the main tab screens without requiring re-authentication.
6. WHILE the Mobile_App is validating the token from Secure_Storage at launch, THE Navigation_Shell SHALL display a loading indicator and SHALL NOT display Auth_Flow or main tab screens.

### Requirement 2: Login Screen

**User Story:** As a user, I want to log in with my email and password on mobile, so that I can access my financial data.

#### Acceptance Criteria

1. THE Login_Screen SHALL display an email input field, a password input field with masked characters, a submit button (disabled by default), a link to the registration screen, and a link to the forgot password screen.
2. WHEN the user has entered a valid email format and a non-empty password, THE Login_Screen SHALL enable the submit button.
3. WHEN the user submits valid credentials, THE Login_Screen SHALL call `createAuthService.login` from Shared_Services and store the returned token in Secure_Storage.
4. IF the API returns an error response during login, THEN THE Login_Screen SHALL remain on the login screen, preserve the entered email value, and display an error message indicating the failure reason within 1 second of receiving the response.
5. WHILE a login request is in progress, THE Login_Screen SHALL display a loading indicator and disable the submit button to prevent duplicate submissions.
6. IF the user taps the submit button while the email field is empty or the password field is empty, THEN THE Login_Screen SHALL display an inline validation message below the respective empty field indicating the field is required.

### Requirement 3: Registration Screen

**User Story:** As a new user, I want to create an account from the mobile app, so that I can start tracking my finances.

#### Acceptance Criteria

1. THE Registration_Screen SHALL display name, email, password, and password confirmation input fields with a submit button.
2. IF the user submits the form with a password shorter than 6 characters or with mismatched password and confirmation fields, THEN THE Registration_Screen SHALL display an inline error message indicating the validation failure without calling the API.
3. WHEN the user submits valid registration data (non-empty name, valid email format, password of at least 6 characters, matching confirmation), THE Registration_Screen SHALL call `createAuthService.register` from Shared_Services.
4. WHEN registration succeeds, THE Mobile_App SHALL call `createAuthService.login`, store the returned token in Secure_Storage, and navigate to the main tab screens.
5. IF the API returns a validation error during registration, THEN THE Registration_Screen SHALL display the error message returned by the API next to the corresponding field or at the top of the form.
6. IF the API request fails due to a network error, THEN THE Registration_Screen SHALL display an error message indicating the connection failure.
7. WHILE a registration request is in progress, THE Registration_Screen SHALL display a loading indicator and disable the submit button to prevent duplicate submissions.
8. IF the user taps the back/login link, THEN THE Registration_Screen SHALL navigate to the Login_Screen.

### Requirement 4: Forgot Password Screen

**User Story:** As a user who forgot my password, I want to request a password reset from mobile, so that I can recover access to my account.

#### Acceptance Criteria

1. THE Forgot_Password_Screen SHALL display an email input field and a submit button.
2. IF the user submits the form with an empty or invalid email format, THEN THE Forgot_Password_Screen SHALL display an inline validation error and SHALL NOT call the API.
3. WHEN the user submits a valid email, THE Forgot_Password_Screen SHALL call `createAuthService.forgotPassword` from Shared_Services.
4. WHEN the request succeeds, THE Forgot_Password_Screen SHALL display a success message informing the user to check their email.
5. WHEN the API returns an error, THE Forgot_Password_Screen SHALL display the error message.
6. WHILE a forgot password request is in progress, THE Forgot_Password_Screen SHALL display a loading indicator and disable the submit button.

### Requirement 5: Bottom Tab Navigation

**User Story:** As a user, I want to navigate between main screens using bottom tabs, so that I can quickly access different sections of the app.

#### Acceptance Criteria

1. THE Navigation_Shell SHALL display a bottom tab bar with the following tabs in left-to-right order: Dashboard, Compras, Despesas, Ganhos, and Mais (More).
2. WHEN the app launches, THE Navigation_Shell SHALL display the Dashboard tab as the active tab by default.
3. WHEN the user taps a tab, THE Navigation_Shell SHALL display the corresponding screen content and update the active tab indicator to the tapped tab.
4. THE Navigation_Shell SHALL differentiate the active tab from inactive tabs by applying a distinct fill color and a filled icon variant to the active tab, while inactive tabs display an outline icon variant.
5. WHILE the user is on any main screen (Dashboard, Compras, Despesas, Ganhos, or Mais), THE Navigation_Shell SHALL keep the bottom tab bar visible.
6. WHEN the user taps the "Mais" tab, THE Navigation_Shell SHALL display a screen listing navigation options for the following secondary screens: Cartão de Crédito, Tipo de Compra, Tipo de Pagamento, Família, Pessoa, Fatura, and Perfil.
7. WHEN the user selects a secondary screen option from the Mais screen, THE Navigation_Shell SHALL navigate to the selected secondary screen.

### Requirement 6: Dashboard Screen Enhancement

**User Story:** As a user, I want to view my financial overview on mobile with month navigation, so that I can track my finances across different periods.

#### Acceptance Criteria

1. WHEN the Dashboard_Screen is loaded, THE Dashboard_Screen SHALL default the selected month to the current calendar month in YYYY-MM format and display the available balance, income total, expenses total, installments summary (active purchases count, total installments count, total amount), and categories breakdown for that month.
2. WHEN the user navigates to the previous or next month, THE Dashboard_Screen SHALL update the selected month value and fetch data for that period using `createDashboardService.getDashboard` with the month parameter in YYYY-MM format.
3. WHEN the user performs a Pull_To_Refresh gesture, THE Dashboard_Screen SHALL reload the data for the currently selected month by calling `createDashboardService.getDashboard` again with the same month parameter.
4. WHILE data is loading, THE Dashboard_Screen SHALL display an animated loading indicator and hide the previous data content until the new response is received.
5. IF the API request fails, THEN THE Dashboard_Screen SHALL display an error message indicating the failure reason and a retry button that, when activated, re-sends the same request for the currently selected month.
6. IF the categories breakdown for the selected month contains no entries, THEN THE Dashboard_Screen SHALL display a message indicating no category data is available for the period.

### Requirement 7: Purchase CRUD Screen

**User Story:** As a user, I want to manage my purchases from mobile, so that I can add, view, edit, and delete purchase records on the go.

#### Acceptance Criteria

1. THE Purchase_Screen SHALL display a list of purchases for the selected month, sorted by date descending, showing description, amount, date, and purchase type for each item.
2. WHEN the user taps the add button, THE Purchase_Screen SHALL navigate to the Entity_Form for creating a new purchase.
3. WHEN the user taps a purchase item, THE Purchase_Screen SHALL navigate to the Entity_Form pre-filled with the purchase data for editing.
4. WHEN the user performs a Swipe_Action on a purchase item, THE Purchase_Screen SHALL reveal a delete action.
5. WHEN the user confirms a delete action, THE Purchase_Screen SHALL call the delete API and remove the item from the list.
6. IF the delete API call fails, THEN THE Purchase_Screen SHALL display an error message indicating the purchase was not deleted and keep the item in the list.
7. WHEN the user performs a Pull_To_Refresh gesture, THE Purchase_Screen SHALL reload the purchases list.
8. THE Purchase Entity_Form SHALL include fields for: description (required, maximum 200 characters), amount (required, numeric value between 0.01 and 999,999,999.99), date (required, defaults to today), purchase type (required, selectable from existing purchase types), payment type (required, selectable from existing payment types), credit card (conditional, required when payment type is credit card), and number of installments (conditional, required when payment type is credit card, integer between 1 and 48).
9. IF the user submits the Entity_Form with any required field empty or with values outside the allowed ranges, THEN THE Purchase Entity_Form SHALL display a validation error indicating the invalid field and prevent submission.

### Requirement 8: Expense CRUD Screen

**User Story:** As a user, I want to manage my expenses from mobile, so that I can record and track fixed and variable expenses.

#### Acceptance Criteria

1. THE Expense_Screen SHALL display a list of expenses for the selected month, sorted by date descending, showing description, amount, and date for each item.
2. WHEN the user taps the add button, THE Expense_Screen SHALL navigate to the Entity_Form for creating a new expense.
3. WHEN the user taps an expense item, THE Expense_Screen SHALL navigate to the Entity_Form pre-filled with the expense data for editing.
4. WHEN the user performs a Swipe_Action on an expense item, THE Expense_Screen SHALL reveal a delete action.
5. WHEN the user confirms a delete action, THE Expense_Screen SHALL call the delete API and remove the item from the list.
6. IF the delete API call fails, THEN THE Expense_Screen SHALL display an error message indicating the expense was not deleted and keep the item in the list.
7. WHEN the user performs a Pull_To_Refresh gesture, THE Expense_Screen SHALL reload the expenses list.
8. THE Expense Entity_Form SHALL include fields for: description (required, maximum 200 characters), amount (required, numeric value between 0.01 and 999,999,999.99), date (required, defaults to today), and payment type (required, selectable from existing payment types).
9. IF the user submits the Entity_Form with any required field empty or with values outside the allowed ranges, THEN THE Expense Entity_Form SHALL display a validation error indicating the invalid field and prevent submission.

### Requirement 9: Earning CRUD Screen

**User Story:** As a user, I want to manage my earnings from mobile, so that I can record income sources.

#### Acceptance Criteria

1. THE Earning_Screen SHALL display a list of earnings for the selected month, sorted by date descending, showing description, amount, and date for each item.
2. WHEN the user taps the add button, THE Earning_Screen SHALL navigate to the Entity_Form for creating a new earning.
3. WHEN the user taps an earning item, THE Earning_Screen SHALL navigate to the Entity_Form pre-filled with the earning data for editing.
4. WHEN the user performs a Swipe_Action on an earning item, THE Earning_Screen SHALL reveal a delete action.
5. WHEN the user confirms a delete action, THE Earning_Screen SHALL call the delete API and remove the item from the list.
6. IF the delete API call fails, THEN THE Earning_Screen SHALL display an error message indicating the earning was not deleted and keep the item in the list.
7. WHEN the user performs a Pull_To_Refresh gesture, THE Earning_Screen SHALL reload the earnings list.
8. THE Earning Entity_Form SHALL include fields for: description (required, maximum 100 characters), amount (required, numeric value between 0.01 and 999,999,999.99), and date (required, defaults to today).
9. IF the user submits the Entity_Form with any required field empty or with values outside the allowed ranges, THEN THE Earning Entity_Form SHALL display a validation error indicating the invalid field and prevent submission.

### Requirement 10: Credit Card CRUD Screen

**User Story:** As a user, I want to manage my credit cards from mobile, so that I can register and update card information.

#### Acceptance Criteria

1. THE Credit_Card_Screen SHALL display a list of all registered credit cards using `createCreditCardService.getAll`, showing the card name (or card type), owner name, and last 4 digits for each item.
2. WHEN the user taps the add button, THE Credit_Card_Screen SHALL navigate to the Entity_Form for creating a new credit card.
3. WHEN the user taps a credit card item, THE Credit_Card_Screen SHALL navigate to the Entity_Form pre-filled with the card data for editing.
4. WHEN the user performs a Swipe_Action on a credit card item, THE Credit_Card_Screen SHALL reveal a delete action.
5. WHEN the user confirms a delete action, THE Credit_Card_Screen SHALL call `createCreditCardService.delete` and remove the item from the list.
6. IF the delete request fails, THEN THE Credit_Card_Screen SHALL display an error message indicating the deletion was unsuccessful and keep the item in the list.
7. IF the `createCreditCardService.getAll` request fails, THEN THE Credit_Card_Screen SHALL display an error message with a retry option.
8. THE Credit_Card Entity_Form SHALL include fields for: owner (person selector), last 4 digits (exactly 4 numeric characters), card type, invoice closing day (integer from 1 to 31), due date (integer from 1 to 31), card name (optional, maximum 50 characters), and physical card (optional, selectable from existing physical cards).
9. WHEN the user submits the Entity_Form with invalid field values, THE Credit_Card_Screen SHALL display validation errors next to the corresponding fields and prevent submission.

### Requirement 11: Purchase Type CRUD Screen

**User Story:** As a user, I want to manage purchase type categories from mobile, so that I can classify my purchases.

#### Acceptance Criteria

1. THE Purchase_Type_Screen SHALL display a list of all purchase type categories sorted alphabetically by name, showing the name of each category.
2. WHEN the user taps the add button, THE Purchase_Type_Screen SHALL navigate to the Entity_Form for creating a new purchase type.
3. WHEN the user taps a purchase type item, THE Purchase_Type_Screen SHALL navigate to the Entity_Form pre-filled with the purchase type name for editing.
4. WHEN the user performs a Swipe_Action on a purchase type item, THE Purchase_Type_Screen SHALL reveal a delete action.
5. WHEN the user confirms a delete action, THE Purchase_Type_Screen SHALL call the delete API and remove the item from the list.
6. THE Purchase_Type Entity_Form SHALL include a field for: name (required, maximum 50 characters).
7. IF the delete API returns an error, THEN THE Purchase_Type_Screen SHALL display an error message indicating the reason for failure and retain the item in the list.
8. IF the list retrieval API fails, THEN THE Purchase_Type_Screen SHALL display an error message indicating the data could not be loaded.

### Requirement 12: Payment Type CRUD Screen

**User Story:** As a user, I want to manage payment types from mobile, so that I can define how purchases and expenses are paid.

#### Acceptance Criteria

1. THE Payment_Type_Screen SHALL display a list of all payment types showing each item's name.
2. WHEN the user taps the add button, THE Payment_Type_Screen SHALL navigate to the Entity_Form for creating a new payment type.
3. WHEN the user taps a payment type item, THE Payment_Type_Screen SHALL navigate to the Entity_Form pre-filled with the data for editing.
4. WHEN the user performs a Swipe_Action on a payment type item, THE Payment_Type_Screen SHALL reveal a delete action.
5. WHEN the user confirms a delete action, THE Payment_Type_Screen SHALL call the delete API and remove the item from the list.
6. IF the delete API call fails, THEN THE Payment_Type_Screen SHALL display an error message and keep the item in the list.
7. THE Payment_Type Entity_Form SHALL include a field for: name (required, maximum 50 characters).
8. IF the list loading API call fails, THEN THE Payment_Type_Screen SHALL display an error message with a retry option.

### Requirement 13: Invoice Screen

**User Story:** As a user, I want to view credit card invoices on mobile, so that I can see detailed breakdowns of credit card charges.

#### Acceptance Criteria

1. THE Invoice_Screen SHALL display a list of invoice items for the selected credit card and month, showing for each item: person, description, place, amount (using installment value when available), installment count, date, credit card name, and paid status.
2. WHEN the Invoice_Screen loads for the first time, THE Invoice_Screen SHALL select the current month and the first available credit card as defaults and fetch the corresponding invoice data.
3. WHEN the user selects a different credit card or month, THE Invoice_Screen SHALL fetch and display the corresponding invoice data within 3 seconds.
4. THE Invoice_Screen SHALL display the total invoice amount (sum of each item's installment value, or full amount when no installment applies) at the top of the list.
5. WHILE the Invoice_Screen is fetching invoice data, THE Invoice_Screen SHALL display a loading indicator and disable month and card selection.
6. IF the invoice data fetch fails, THEN THE Invoice_Screen SHALL display an error message indicating the failure reason and allow the user to retry.
7. IF no purchases exist for the selected credit card and month, THEN THE Invoice_Screen SHALL display an empty state message indicating no charges were found for the selected period.

### Requirement 14: Family Management Screen

**User Story:** As a user, I want to manage my family group from mobile, so that I can share financial data with family members.

#### Acceptance Criteria

1. THE Family_Screen SHALL display the current family group name and a list of family members showing each member's name, email, and role.
2. WHEN the user taps the invite button, THE Family_Screen SHALL present a form containing an email input field (maximum 254 characters) and a submit button.
3. WHEN the user submits the invite form with a valid email address, THE Family_Screen SHALL send the invitation and display a success confirmation message.
4. IF the user submits the invite form with an invalid or empty email address, THEN THE Family_Screen SHALL display an error message indicating the email is invalid and SHALL retain the entered text in the form.
5. WHEN the user taps a family member, THE Family_Screen SHALL display the member's name, email, role, and join date.
6. IF the user is the family owner and confirms the removal prompt, THEN THE Family_Screen SHALL remove the selected member from the family and update the member list.
7. IF a member removal or invitation request fails, THEN THE Family_Screen SHALL display an error message indicating the operation failed and SHALL preserve the current family list unchanged.

### Requirement 15: Person Management Screen

**User Story:** As a user, I want to manage persons associated with my family, so that I can assign purchases and expenses to specific people.

#### Acceptance Criteria

1. WHEN the Person_Screen is opened, THE Person_Screen SHALL fetch and display a list of persons belonging to the current family, showing each person's name.
2. WHILE the Person_Screen is loading person data, THE Person_Screen SHALL display a loading indicator.
3. IF the person list fetch fails, THEN THE Person_Screen SHALL display an error message indicating the data could not be loaded.
4. IF the person list is empty, THEN THE Person_Screen SHALL display a message indicating no persons have been added.
5. WHEN the user taps the add button, THE Person_Screen SHALL navigate to the Entity_Form for creating a new person.
6. WHEN the user taps a person item, THE Person_Screen SHALL navigate to the Entity_Form pre-filled with the person's name for editing.
7. WHEN the user performs a Swipe_Action on a person item, THE Person_Screen SHALL reveal a delete action.
8. WHEN the user taps the delete action, THE Person_Screen SHALL display a confirmation prompt before proceeding with deletion.
9. WHEN the user confirms the deletion, THE Person_Screen SHALL call the delete API and remove the person from the displayed list.
10. IF the delete API call fails, THEN THE Person_Screen SHALL display an error message indicating the deletion failed and retain the person in the list.

### Requirement 16: Profile Screen

**User Story:** As a user, I want to view and edit my profile on mobile, so that I can update my personal information and password.

#### Acceptance Criteria

1. THE Profile_Screen SHALL display the user's name and email using `createAuthService.getProfile`.
2. WHILE the profile data is being fetched, THE Profile_Screen SHALL display a loading indicator.
3. WHEN the user edits the name or email and taps save, THE Profile_Screen SHALL validate that the name is not empty and the email is a valid format, then call `createAuthService.updateProfile`.
4. WHEN the user submits a password change, THE Profile_Screen SHALL call `createAuthService.updatePassword` with the current password, new password, and new password confirmation.
5. WHEN the user taps the logout button, THE Profile_Screen SHALL clear the token from Secure_Storage and navigate to the Login_Screen.
6. IF the profile update fails, THEN THE Profile_Screen SHALL display the error message without discarding the user's input.
7. IF the password change fails, THEN THE Profile_Screen SHALL display the error message without clearing the password fields.

### Requirement 17: Family Selector

**User Story:** As a user belonging to multiple families, I want to switch between family contexts on mobile, so that I can view data for different family groups.

#### Acceptance Criteria

1. WHILE the user belongs to more than one family, THE Navigation_Shell SHALL display a Family_Selector in the navigation header and in the "Mais" screen, showing the list of all families the user belongs to.
2. WHEN the user selects a different family from the Family_Selector, THE Mobile_App SHALL display a loading indicator, reload the current screen data for the selected family within 3 seconds, and present the refreshed data upon completion.
3. THE Family_Selector SHALL display the currently active family name, truncated to 30 characters with an ellipsis if the name exceeds that length.
4. IF the user belongs to exactly one family, THEN THE Navigation_Shell SHALL hide the Family_Selector.
5. IF the family switch fails due to a network or server error, THEN THE Mobile_App SHALL display an error message indicating the switch was unsuccessful, retain the previously active family context, and keep the previously loaded data visible.

### Requirement 18: Shared Services Integration

**User Story:** As a developer, I want the mobile app to reuse shared monorepo packages, so that API logic and types are consistent between web and mobile.

#### Acceptance Criteria

1. THE Mobile_App SHALL use `createApiClient` from `@cointrack/services` configured with `expo-secure-store` for `getToken`, `removeToken`, and `removeUser` storage operations.
2. THE Mobile_App SHALL use `createAuthService`, `createDashboardService`, and `createCreditCardService` from `@cointrack/services` for all API calls.
3. THE Mobile_App SHALL use type definitions from `@cointrack/types` for all API response handling, including `DashboardData`, `CreditCard`, and `ApiResponse` types.
4. THE Mobile_App SHALL use `formatBRL` from `@cointrack/utils` for all currency value displays.
5. THE Mobile_App SHALL NOT duplicate API call logic that already exists in `@cointrack/services`.

### Requirement 19: Native Mobile UX Patterns

**User Story:** As a user, I want the mobile app to feel native and responsive, so that the experience matches platform conventions.

#### Acceptance Criteria

1. THE Mobile_App SHALL implement Pull_To_Refresh on all list and data screens, triggering a data reload that completes or times out within 10 seconds.
2. THE Mobile_App SHALL implement Swipe_Action on list items for quick delete access, requiring a confirmation prompt before executing the delete.
3. WHILE a form is being submitted, THE Mobile_App SHALL display a loading indicator and disable the submit button to prevent duplicate submissions.
4. WHEN a CRUD operation succeeds, THE Mobile_App SHALL display a success toast message visible for 3 seconds.
5. IF a CRUD operation fails, THEN THE Mobile_App SHALL display an error message indicating the failure reason.
6. THE Mobile_App SHALL use React Native safe area insets to avoid content overlapping with device notches and system bars.
7. THE Mobile_App SHALL support keyboard-aware scrolling so that form inputs are not hidden behind the on-screen keyboard.
