# Design Document: Mobile App Screens

## Overview

This design covers the full mobile app implementation for CoinTrack, replicating all web application screens into a React Native / Expo Router mobile experience. The mobile app uses the existing shared monorepo packages (`@cointrack/services`, `@cointrack/types`, `@cointrack/utils`) and adapts the web's patterns for native mobile UX.

The architecture centers on:
- **expo-router ~4.0.0** file-based routing with route groups for auth/main separation
- **React Context** for authentication state and family selection (mirroring the web's `AuthContext`/`FamilyContext` pattern)
- **Custom hooks** as the data layer between shared services and screen components
- **Reusable native components** for swipeable rows, pull-to-refresh lists, form inputs, and toast notifications

### Key Design Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Routing | expo-router file-based with route groups | Matches Expo 52 conventions; `(auth)` and `(tabs)` groups enable auth guards at the layout level |
| State management | React Context + local state | The web app uses the same pattern; no need for Redux given the data flow is service → hook → screen |
| Token storage | expo-secure-store | Already in use; provides encrypted on-device storage for auth tokens |
| Form validation | Local validation functions (no library) | Forms are simple; avoids adding react-hook-form/formik dependency for straightforward required/format checks |
| Swipe actions | react-native-gesture-handler + react-native-reanimated | Standard approach for native-feeling swipe interactions in React Native |
| Toast notifications | Custom lightweight Toast context | Avoids external dependency; simple show/hide pattern with timeout |

---

## Architecture

### High-Level System Diagram

```mermaid
graph TD
    subgraph "Mobile App (apps/mobile)"
        RootLayout["_layout.tsx (Root)"]
        AuthProvider["AuthProvider Context"]
        FamilyProvider["FamilyProvider Context"]
        ToastProvider["ToastProvider Context"]
        
        subgraph "Route Groups"
            AuthGroup["(auth) group"]
            TabsGroup["(tabs) group"]
            MoreStack["(more) stack"]
        end
        
        subgraph "Shared Hooks"
            useAuth["useAuth()"]
            useFamily["useFamily()"]
            useCRUD["useCRUD<T>()"]
            useMonthNav["useMonthNavigation()"]
        end
        
        subgraph "Reusable Components"
            SwipeableRow["SwipeableRow"]
            PullRefreshList["PullToRefreshList"]
            FormInput["FormInput"]
            MonthPicker["MonthNavigator"]
            Toast["Toast"]
        end
    end
    
    subgraph "Shared Packages"
        Services["@cointrack/services"]
        Types["@cointrack/types"]
        Utils["@cointrack/utils"]
    end
    
    subgraph "Device Storage"
        SecureStore["expo-secure-store"]
    end
    
    subgraph "Backend API"
        API["REST API :8180"]
    end
    
    RootLayout --> AuthProvider
    AuthProvider --> FamilyProvider
    FamilyProvider --> ToastProvider
    ToastProvider --> AuthGroup
    ToastProvider --> TabsGroup
    
    TabsGroup --> MoreStack
    
    useAuth --> Services
    useFamily --> Services
    useCRUD --> Services
    
    Services --> API
    AuthProvider --> SecureStore
```

### Navigation Architecture

```mermaid
graph TD
    Root["_layout.tsx"]
    
    Root -->|"!isAuthenticated"| AuthStack["(auth)/_layout.tsx"]
    Root -->|"isAuthenticated"| MainTabs["(tabs)/_layout.tsx"]
    
    AuthStack --> Login["login.tsx"]
    AuthStack --> Register["register.tsx"]
    AuthStack --> ForgotPwd["forgot-password.tsx"]
    
    MainTabs --> Dashboard["index.tsx (Dashboard)"]
    MainTabs --> Purchases["purchases.tsx (Compras)"]
    MainTabs --> Expenses["expenses.tsx (Despesas)"]
    MainTabs --> Earnings["earnings.tsx (Ganhos)"]
    MainTabs --> More["more/index.tsx (Mais)"]
    
    More --> CreditCards["more/credit-cards.tsx"]
    More --> PurchaseTypes["more/purchase-types.tsx"]
    More --> PaymentTypes["more/payment-types.tsx"]
    More --> Family["more/family.tsx"]
    More --> Persons["more/persons.tsx"]
    More --> Invoices["more/invoices.tsx"]
    More --> Profile["more/profile.tsx"]
```

### Data Flow Pattern

```mermaid
sequenceDiagram
    participant Screen
    participant Hook
    participant Service
    participant API
    participant SecureStore
    
    Screen->>Hook: call hook (e.g., usePurchases(month))
    Hook->>Service: service.getAll(params)
    Service->>SecureStore: getToken()
    SecureStore-->>Service: token
    Service->>API: GET /v1/purchases?month=...
    API-->>Service: response
    Service-->>Hook: typed data
    Hook-->>Screen: { data, loading, error, refresh }
```

---

## Components and Interfaces

### File/Folder Structure

```
apps/mobile/
├── app/
│   ├── _layout.tsx                 # Root layout: providers + auth guard
│   ├── (auth)/
│   │   ├── _layout.tsx             # Auth stack layout (no tabs)
│   │   ├── login.tsx
│   │   ├── register.tsx
│   │   └── forgot-password.tsx
│   ├── (tabs)/
│   │   ├── _layout.tsx             # Bottom tab bar configuration
│   │   ├── index.tsx               # Dashboard screen
│   │   ├── purchases.tsx           # Purchases list screen
│   │   ├── expenses.tsx            # Expenses list screen
│   │   ├── earnings.tsx            # Earnings list screen
│   │   └── more/
│   │       ├── _layout.tsx         # Stack navigator for "More" section
│   │       ├── index.tsx           # More menu screen
│   │       ├── credit-cards.tsx
│   │       ├── purchase-types.tsx
│   │       ├── payment-types.tsx
│   │       ├── family.tsx
│   │       ├── persons.tsx
│   │       ├── invoices.tsx
│   │       └── profile.tsx
│   └── (tabs)/[entity]/
│       └── form.tsx                # Shared entity form (pushed modal)
├── components/
│   ├── SwipeableRow.tsx
│   ├── PullToRefreshList.tsx
│   ├── FormInput.tsx
│   ├── MonthNavigator.tsx
│   ├── FamilySelector.tsx
│   ├── Toast.tsx
│   ├── LoadingScreen.tsx
│   ├── ErrorState.tsx
│   ├── EmptyState.tsx
│   └── ConfirmDialog.tsx
├── contexts/
│   ├── AuthContext.tsx
│   ├── FamilyContext.tsx
│   └── ToastContext.tsx
├── hooks/
│   ├── useAuth.ts
│   ├── useFamily.ts
│   ├── useCRUD.ts
│   ├── useMonthNavigation.ts
│   ├── usePurchases.ts
│   ├── useExpenses.ts
│   ├── useEarnings.ts
│   ├── useCreditCards.ts
│   ├── usePurchaseTypes.ts
│   ├── usePaymentTypes.ts
│   ├── usePersons.ts
│   ├── useInvoices.ts
│   └── useProfile.ts
├── services/
│   └── api.ts                      # Shared API client instance setup
├── utils/
│   ├── validation.ts               # Form validation helpers
│   └── storage.ts                  # SecureStore adapter for @cointrack/services
├── constants/
│   └── config.ts                   # API_BASE_URL, TOKEN_EXPIRATION_TIME, etc.
├── app.json
├── babel.config.js
├── package.json
└── tsconfig.json
```

### Core Interfaces

#### Storage Adapter (`utils/storage.ts`)

```typescript
import * as SecureStore from 'expo-secure-store';

export const secureStorageAdapter = {
    getToken: () => SecureStore.getItemAsync('token'),
    removeToken: () => SecureStore.deleteItemAsync('token'),
    removeUser: () => SecureStore.deleteItemAsync('user'),
};

export const tokenStorage = {
    getToken: () => SecureStore.getItemAsync('token'),
    setToken: (token: string) => SecureStore.setItemAsync('token', token),
    removeToken: () => SecureStore.deleteItemAsync('token'),
    getExpiration: () => SecureStore.getItemAsync('tokenExpiration'),
    setExpiration: (timestamp: string) => SecureStore.setItemAsync('tokenExpiration', timestamp),
    removeExpiration: () => SecureStore.deleteItemAsync('tokenExpiration'),
};

export const userStorage = {
    getUser: async () => {
        const data = await SecureStore.getItemAsync('user');
        return data ? JSON.parse(data) : null;
    },
    setUser: (user: object) => SecureStore.setItemAsync('user', JSON.stringify(user)),
    removeUser: () => SecureStore.deleteItemAsync('user'),
};
```

#### API Client Singleton (`services/api.ts`)

```typescript
import { createApiClient, createAuthService, createDashboardService, createCreditCardService } from '@cointrack/services';
import { secureStorageAdapter } from '../utils/storage';
import { API_BASE_URL } from '../constants/config';

let onUnauthorizedCallback: (() => void) | null = null;

export function setOnUnauthorized(callback: () => void) {
    onUnauthorizedCallback = callback;
}

export const apiClient = createApiClient({
    baseURL: API_BASE_URL,
    storage: secureStorageAdapter,
    onUnauthorized: () => onUnauthorizedCallback?.(),
});

export const authService = createAuthService(apiClient);
export const dashboardService = createDashboardService(apiClient);
export const creditCardService = createCreditCardService(apiClient);
```

#### Auth Context Interface (`contexts/AuthContext.tsx`)

```typescript
interface User {
    id: string;
    name: string;
    email: string;
}

interface AuthContextType {
    user: User | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    login: (token: string, userData: User) => Promise<void>;
    logout: () => Promise<void>;
    updateUser: (userData: User) => Promise<void>;
}
```

#### Family Context Interface (`contexts/FamilyContext.tsx`)

```typescript
interface Family {
    id: string;
    name: string;
    created_by: string;
    members?: FamilyMember[];
}

interface FamilyContextType {
    families: Family[];
    selectedFamily: Family | null;
    isLoading: boolean;
    setSelectedFamily: (family: Family) => Promise<void>;
    refreshFamilies: () => Promise<void>;
}
```

#### Toast Context Interface (`contexts/ToastContext.tsx`)

```typescript
type ToastType = 'success' | 'error' | 'info';

interface ToastContextType {
    show: (message: string, type?: ToastType) => void;
}
```

#### Generic CRUD Hook (`hooks/useCRUD.ts`)

```typescript
interface CRUDState<T> {
    data: T[];
    loading: boolean;
    error: string | null;
    refreshing: boolean;
}

interface CRUDActions<T> {
    refresh: () => Promise<void>;
    remove: (id: string) => Promise<boolean>;
}

type UseCRUDReturn<T> = CRUDState<T> & CRUDActions<T>;

function useCRUD<T extends { id: string }>(options: {
    fetchFn: () => Promise<{ message: T[]; statusCode: number }>;
    deleteFn: (id: string) => Promise<unknown>;
    deps?: unknown[];
}): UseCRUDReturn<T>;
```

#### Month Navigation Hook (`hooks/useMonthNavigation.ts`)

```typescript
interface MonthNavigationReturn {
    currentMonth: string;       // "YYYY-MM"
    displayLabel: string;       // "Janeiro 2025"
    goToPrevious: () => void;
    goToNext: () => void;
    canGoNext: boolean;         // false if already at current month
}
```

### Reusable Components

#### SwipeableRow

```typescript
interface SwipeableRowProps {
    onDelete: () => void;
    children: React.ReactNode;
}
```

Uses `react-native-gesture-handler` `Swipeable` to reveal a red delete button on left-swipe. Triggers `ConfirmDialog` before executing `onDelete`.

#### PullToRefreshList

```typescript
interface PullToRefreshListProps<T> {
    data: T[];
    renderItem: (item: T, index: number) => React.ReactNode;
    onRefresh: () => Promise<void>;
    refreshing: boolean;
    loading: boolean;
    error: string | null;
    emptyMessage?: string;
    onRetry?: () => void;
    keyExtractor: (item: T) => string;
}
```

Wraps `FlatList` with `RefreshControl`, plus integrated `LoadingScreen`, `ErrorState`, and `EmptyState` rendering.

#### FormInput

```typescript
interface FormInputProps {
    label: string;
    value: string;
    onChangeText: (text: string) => void;
    error?: string;
    placeholder?: string;
    secureTextEntry?: boolean;
    keyboardType?: KeyboardTypeOptions;
    maxLength?: number;
    editable?: boolean;
}
```

#### MonthNavigator

```typescript
interface MonthNavigatorProps {
    label: string;
    onPrevious: () => void;
    onNext: () => void;
    canGoNext: boolean;
}
```

Horizontal row with left arrow, month label, and right arrow (disabled when `canGoNext` is false).

#### FamilySelector

```typescript
interface FamilySelectorProps {
    families: Family[];
    selectedFamily: Family | null;
    onSelect: (family: Family) => void;
}
```

Dropdown or bottom-sheet selector shown in the header when the user belongs to multiple families.

#### ConfirmDialog

```typescript
interface ConfirmDialogProps {
    visible: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    onCancel: () => void;
    confirmLabel?: string;
    destructive?: boolean;
}
```

Uses React Native `Modal` for platform-consistent confirmation dialogs.

---

## Data Models

### Entity Types (from `@cointrack/types` + web services)

The mobile app reuses types from `@cointrack/types` for `DashboardData`, `CreditCard`, `AuthResponse`, `LoginCredentials`, `RegisterData`, and `UserResponse`.

For entities not yet in the shared types package, the mobile app defines local types matching the web's service interfaces:

```typescript
// Purchase (mirrors src/services/purchase.tsx)
interface Purchase {
    id: string;
    description: string;
    amount: number;
    date: string;
    installment_number: number;
    place: string;
    paid: boolean;
    payment_type_id: string;
    credit_card_id: string;
    purchase_type_id: string;
    person_id: string;
    payment_type: string;
    credit_card: string;
    purchase_type: string;
    person: string;
}

// Expense (mirrors src/services/expense.tsx)
interface Expense {
    id: string;
    description: string;
    frequency: string;
    amount: number;
    estimated_amount: number;
    due_date: string;
    payment_date: string;
    payment_type_id: string;
    credit_card_id: string;
    active: boolean;
    paid: boolean;
}

// Earning (mirrors src/services/earning.tsx)
interface Earning {
    id: string;
    description: string;
    amount: number;
    date: string;
    active: boolean;
    is_monthly: boolean;
    person_id: string;
    person_name: string;
    net_salary: number;
}

// PurchaseType
interface PurchaseType {
    id: string;
    name: string;
}

// PaymentType
interface PaymentType {
    id: string;
    name: string;
    spot_payment: number;
}

// Person
interface Person {
    id: string;
    name: string;
}

// Invoice
interface InvoicePurchase {
    id: string;
    description: string;
    amount: number;
    date: string;
    installment_number: number;
    installment_value: number;
    place: string;
    paid: boolean;
    person: string;
    credit_card: string;
    purchase_type: string;
}

// Family / FamilyMember
interface Family {
    id: string;
    name: string;
    created_by: string;
    created_at: string;
    members?: FamilyMember[];
}

interface FamilyMember {
    id: string;
    family_id: string;
    person_id: string;
    role: string;
    status: string;
    invited_at: string;
    joined_at?: string;
    person_name: string;
    person_email: string;
    family_name: string;
}
```

### API Endpoints Used

| Endpoint | Method | Used By |
|----------|--------|---------|
| `/v1/auth/login` | POST | Login screen |
| `/v1/auth/register` | POST | Registration screen |
| `/v1/auth/forgot-password` | POST | Forgot password screen |
| `/v1/auth/profile` | GET | Profile screen |
| `/v1/auth/profile` | PUT | Profile screen |
| `/v1/auth/password` | PUT | Profile screen (password change) |
| `/v1/me` | GET | Family context loading |
| `/v1/summary?month=` | GET | Dashboard screen |
| `/v1/purchases` | GET/POST/PUT | Purchases CRUD |
| `/v1/purchases/:id` | DELETE | Purchase deletion |
| `/v1/expenses` | GET/POST/PUT | Expenses CRUD |
| `/v1/expenses/:id` | DELETE | Expense deletion |
| `/v1/earnings` | GET/POST/PUT | Earnings CRUD |
| `/v1/earnings/:id` | DELETE | Earning deletion |
| `/v1/creditCards` | GET/POST/PUT | Credit cards CRUD |
| `/v1/creditCards/:id` | GET/DELETE | Credit card detail/deletion |
| `/v1/creditCards/physical` | GET | Physical cards for selector |
| `/v1/purchaseTypes` | GET/POST/PUT | Purchase types CRUD |
| `/v1/purchaseTypes/:id` | DELETE | Purchase type deletion |
| `/v1/paymentTypes` | GET/POST/PUT | Payment types CRUD |
| `/v1/paymentTypes/:id` | DELETE | Payment type deletion |
| `/v1/person` | POST/PUT | Person create/update |
| `/v1/person/:id` | GET/DELETE | Person detail/deletion |
| `/v1/invoices?month=&credit_card_id=` | GET | Invoice screen |
| `/v1/families` | GET | Family list |
| `/v1/families/:id/members` | GET | Family members |
| `/v1/families/:id/invite` | POST | Send invitation |

---

## Error Handling

### Error Handling Strategy

The app uses a layered error handling approach:

1. **Network layer** (`createApiClient` interceptors):
   - 401 responses trigger automatic token removal and navigation to login (via `onUnauthorized` callback)
   - All other errors propagate as `AxiosError` to the calling hook

2. **Hook layer** (custom hooks):
   - Catches errors from service calls
   - Extracts user-friendly messages from `error.response?.data?.message` or falls back to generic messages
   - Sets `error` state for the screen to display
   - Returns `boolean` success indicators from mutation operations

3. **Screen layer** (UI components):
   - Displays error messages via `ErrorState` component or inline error text
   - Provides retry mechanisms (retry button, pull-to-refresh)
   - Shows toast notifications for operation success/failure

### Error Message Extraction

```typescript
function extractErrorMessage(error: unknown, fallback: string): string {
    if (axios.isAxiosError(error)) {
        if (error.response?.data?.message) {
            return typeof error.response.data.message === 'string'
                ? error.response.data.message
                : fallback;
        }
        if (!error.response) {
            return 'Sem conexão com o servidor. Verifique sua internet.';
        }
    }
    if (error instanceof Error) {
        return error.message;
    }
    return fallback;
}
```

### Form Validation Errors

Validation runs client-side before API calls. Each form field tracks its own error state:

```typescript
interface FieldErrors {
    [fieldName: string]: string | undefined;
}

function validatePurchaseForm(values: PurchaseFormValues): FieldErrors {
    const errors: FieldErrors = {};
    if (!values.description.trim()) errors.description = 'Descrição é obrigatória';
    if (values.description.length > 200) errors.description = 'Máximo 200 caracteres';
    if (!values.amount || values.amount < 0.01) errors.amount = 'Valor deve ser maior que zero';
    if (values.amount > 999999999.99) errors.amount = 'Valor excede o limite';
    if (!values.date) errors.date = 'Data é obrigatória';
    if (!values.purchase_type_id) errors.purchase_type_id = 'Tipo de compra é obrigatório';
    if (!values.payment_type_id) errors.payment_type_id = 'Tipo de pagamento é obrigatório';
    // Conditional: credit card required when payment is credit card
    // Conditional: installments required when payment is credit card
    return errors;
}
```

---

## Correctness Properties

While formal property-based testing is not applicable to this feature (UI screens, CRUD operations, and service wiring lack the pure-function characteristics needed for PBT), the following invariants define correctness guarantees that must hold across the application:

### Property 1: Auth Guard Invariant

If no valid token exists in SecureStore, the app MUST render auth screens and MUST NOT render tab screens. If a valid token exists, the app MUST render tab screens and MUST NOT render auth screens.

**Validates:** Requirements 1.1, 1.5, 1.6

### Property 2: Token Lifecycle Invariant

After a 401 response, the token MUST be removed from SecureStore and the navigation MUST transition to auth screens within 1 second.

**Validates:** Requirements 1.4

### Property 3: CRUD List Consistency

After a successful delete API call, the deleted item MUST NOT appear in the list data state. After a failed delete API call, the item MUST remain in the list data state unchanged.

**Validates:** Requirements 7.5, 7.6, 8.5, 8.6, 9.5, 9.6, 10.5, 10.6, 11.5, 11.7, 12.5, 12.6, 15.9, 15.10

### Property 4: Form Validation Completeness

No form SHALL submit an API request if any required field is empty or any value is outside its declared valid range.

**Validates:** Requirements 7.9, 8.9, 9.9, 10.9, 3.2

### Property 5: Family Context Isolation

When the selected family changes, all screens that depend on family context MUST reload their data for the new family, and MUST NOT display stale data from the previous family.

**Validates:** Requirements 17.2, 17.5

---

## Testing Strategy

### Why Property-Based Testing Does Not Apply

This feature is primarily:
- **UI screens** — React Native component rendering, navigation, and user interactions
- **CRUD operations** — straightforward API calls with no complex data transformations
- **Form validation** — simple required/format/range checks
- **Service wiring** — connecting shared packages to screen components

There are no pure functions with complex input/output behavior, no parsers/serializers, and no algorithmic logic that would benefit from universal property verification across random inputs.

### Testing Approach

#### Unit Tests (Jest + React Native Testing Library)

Focus areas:
- **Validation functions**: Test each validation rule with specific examples and edge cases (empty strings, boundary values, special characters)
- **Hook behavior**: Test custom hooks in isolation using `renderHook` (loading states, error states, refresh behavior)
- **Error message extraction**: Test the `extractErrorMessage` utility with various error shapes
- **Storage adapter**: Test `tokenStorage` and `userStorage` wrappers

Example test cases:
- `validatePurchaseForm` returns errors for empty required fields
- `validatePurchaseForm` accepts boundary values (0.01, 999999999.99)
- `useMonthNavigation` does not allow navigating past current month
- `extractErrorMessage` handles AxiosError, generic Error, and unknown errors

#### Integration Tests (Jest + React Native Testing Library)

Focus areas:
- **Auth flow**: Login → token stored → navigated to tabs; 401 → cleared → navigated to auth
- **CRUD screens**: Render list → tap add → navigate to form → submit → list updated
- **Form submission**: Fill form → submit → loading state shown → success toast OR error displayed
- **Pull-to-refresh**: Pull gesture → loading indicator → data reloaded
- **Family selector**: Switch family → data reloaded for new family context

#### Manual Testing

- Swipe gestures (device-specific behavior)
- Keyboard-aware scrolling on various device sizes
- Safe area insets on different devices (notch, home indicator)
- Secure store behavior on physical devices (not available in Expo Go on all platforms)

### Test Configuration

```json
{
    "preset": "jest-expo",
    "transformIgnorePatterns": [
        "node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*)"
    ],
    "setupFilesAfterFramework": ["@testing-library/jest-native/extend-expect"]
}
```

### Dependencies to Add for Testing

- `jest-expo` — Jest preset for Expo projects
- `@testing-library/react-native` — Rendering and querying components in tests
- `@testing-library/jest-native` — Custom matchers for React Native

### Dependencies to Add for Features

- `react-native-gesture-handler` — Required for swipeable row gestures
- `react-native-reanimated` — Required for gesture handler animations
- `@expo/vector-icons` — Tab bar icons and UI iconography

---

## Detailed Component Design

### Root Layout — Auth Guard Pattern

The root `_layout.tsx` wraps the app in providers and conditionally renders route groups based on auth state:

```typescript
// app/_layout.tsx
export default function RootLayout() {
    return (
        <AuthProvider>
            <FamilyProvider>
                <ToastProvider>
                    <RootNavigator />
                </ToastProvider>
            </FamilyProvider>
        </AuthProvider>
    );
}

function RootNavigator() {
    const { isAuthenticated, isLoading } = useAuth();
    
    if (isLoading) return <LoadingScreen />;
    
    return (
        <Stack screenOptions={{ headerShown: false }}>
            {isAuthenticated ? (
                <Stack.Screen name="(tabs)" />
            ) : (
                <Stack.Screen name="(auth)" />
            )}
        </Stack>
    );
}
```

### Tab Layout

```typescript
// app/(tabs)/_layout.tsx
export default function TabLayout() {
    const { families } = useFamily();
    
    return (
        <Tabs screenOptions={{
            headerRight: families.length > 1 ? () => <FamilySelector /> : undefined,
        }}>
            <Tabs.Screen name="index" options={{ title: 'Dashboard', tabBarIcon: DashboardIcon }} />
            <Tabs.Screen name="purchases" options={{ title: 'Compras', tabBarIcon: PurchasesIcon }} />
            <Tabs.Screen name="expenses" options={{ title: 'Despesas', tabBarIcon: ExpensesIcon }} />
            <Tabs.Screen name="earnings" options={{ title: 'Ganhos', tabBarIcon: EarningsIcon }} />
            <Tabs.Screen name="more" options={{ title: 'Mais', tabBarIcon: MoreIcon }} />
        </Tabs>
    );
}
```

### Generic CRUD Hook Implementation Pattern

```typescript
// hooks/useCRUD.ts
function useCRUD<T extends { id: string }>(options: {
    fetchFn: () => Promise<{ message: T[]; statusCode: number }>;
    deleteFn: (id: string) => Promise<unknown>;
    deps?: unknown[];
}): UseCRUDReturn<T> {
    const [data, setData] = useState<T[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [refreshing, setRefreshing] = useState(false);
    const toast = useToast();
    
    const fetch = async (isRefresh = false) => {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);
        setError(null);
        
        try {
            const response = await options.fetchFn();
            setData(response.message);
        } catch (err) {
            setError(extractErrorMessage(err, 'Erro ao carregar dados'));
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };
    
    useEffect(() => { fetch(); }, options.deps ?? []);
    
    const refresh = () => fetch(true);
    
    const remove = async (id: string): Promise<boolean> => {
        try {
            await options.deleteFn(id);
            setData(prev => prev.filter(item => item.id !== id));
            toast.show('Item removido com sucesso', 'success');
            return true;
        } catch (err) {
            toast.show(extractErrorMessage(err, 'Erro ao remover item'), 'error');
            return false;
        }
    };
    
    return { data, loading, error, refreshing, refresh, remove };
}
```

### Screen Component Pattern (List Screen)

Each CRUD list screen follows a consistent pattern:

```typescript
// app/(tabs)/purchases.tsx
export default function PurchasesScreen() {
    const { currentMonth, displayLabel, goToPrevious, goToNext, canGoNext } = useMonthNavigation();
    const { data, loading, error, refreshing, refresh, remove } = usePurchases(currentMonth);
    const router = useRouter();
    
    return (
        <View style={styles.container}>
            <MonthNavigator
                label={displayLabel}
                onPrevious={goToPrevious}
                onNext={goToNext}
                canGoNext={canGoNext}
            />
            <PullToRefreshList
                data={data}
                loading={loading}
                error={error}
                refreshing={refreshing}
                onRefresh={refresh}
                emptyMessage="Nenhuma compra encontrada para este período"
                keyExtractor={(item) => item.id}
                renderItem={(item) => (
                    <SwipeableRow onDelete={() => handleDelete(item.id)}>
                        <PurchaseListItem
                            purchase={item}
                            onPress={() => router.push(`/purchases/form?id=${item.id}`)}
                        />
                    </SwipeableRow>
                )}
            />
            <FAB onPress={() => router.push('/purchases/form')} />
        </View>
    );
}
```

### Entity Form Pattern

Forms are pushed as stack screens. They receive an optional `id` query param to determine create vs edit mode:

```typescript
// Pattern for form screens
export default function PurchaseFormScreen() {
    const { id } = useLocalSearchParams<{ id?: string }>();
    const isEditing = !!id;
    const [values, setValues] = useState<PurchaseFormValues>(defaultValues);
    const [errors, setErrors] = useState<FieldErrors>({});
    const [submitting, setSubmitting] = useState(false);
    const toast = useToast();
    const router = useRouter();
    
    // Load existing data if editing
    useEffect(() => {
        if (id) loadPurchase(id);
    }, [id]);
    
    const handleSubmit = async () => {
        const fieldErrors = validatePurchaseForm(values);
        if (Object.keys(fieldErrors).length > 0) {
            setErrors(fieldErrors);
            return;
        }
        
        setSubmitting(true);
        try {
            if (isEditing) await updatePurchase(id, values);
            else await createPurchase(values);
            toast.show(isEditing ? 'Compra atualizada' : 'Compra criada', 'success');
            router.back();
        } catch (err) {
            toast.show(extractErrorMessage(err, 'Erro ao salvar'), 'error');
        } finally {
            setSubmitting(false);
        }
    };
    
    return (
        <KeyboardAwareScrollView>
            <FormInput label="Descrição" value={values.description} error={errors.description} ... />
            <FormInput label="Valor" value={values.amount} keyboardType="decimal-pad" error={errors.amount} ... />
            {/* Additional fields */}
            <Button title={isEditing ? 'Salvar' : 'Criar'} onPress={handleSubmit} disabled={submitting} loading={submitting} />
        </KeyboardAwareScrollView>
    );
}
```

### AuthContext Implementation Highlights

The mobile AuthContext mirrors the web's pattern but uses `expo-secure-store` instead of `localStorage`:

- **Token expiration**: Stores `tokenExpiration` timestamp in SecureStore (24h default)
- **Auto-logout**: Periodic interval checks expiration every 60 seconds
- **onUnauthorized bridge**: Connects the API client's 401 handler to `logout()` via `setOnUnauthorized`
- **Loading state**: Shows `LoadingScreen` while validating stored token at launch

### FamilyContext Implementation Highlights

- Calls `/v1/me` to load families on mount (after authentication)
- Persists `selectedFamilyId` in SecureStore (instead of localStorage)
- Exposes `setSelectedFamily` which triggers data refresh in dependent screens
- Hidden when user has only one family

### Toast Implementation

- Context-based: `ToastProvider` renders a positioned `Animated.View` at screen top
- Auto-dismiss after 3 seconds
- Supports `success`, `error`, and `info` variants with distinct colors
- Uses `react-native-reanimated` for slide-in/out animation
