---
description: Patterns and rules for testing the application components and logic.
---

### 1. Setup Recommendation
This project currently does not have a testing framework. It is recommended to use **Vitest** for a fast and compatible experience with Vite.

### 2. Testing Principles
- **What to test**: 
  - Complex business logic (algorithms for vote calculation, data merging).
  - Reusable UI components (Buttons, Inputs, Modals).
  - Integration with services (using mocks for Firestore).
- **File Naming**: Use the `.test.ts` or `.test.tsx` suffix. Place tests near the code they test (e.g., `ComparisonDashboard.test.tsx`).

### 3. Running Tests
- Once installed, the standard command should be: `npm run test`.
- For continuous testing during development: `npm run test:watch`.

### 4. Code Quality Rules
- No code should be merged if it breaks existing tests.
- Every new feature should ideally include a corresponding unit or integration test.
- Use mocks for Firebase services to avoid unnecessary network calls and state side-effects during testing.
