---
description: Patterns for debugging and fixing issues in the application.
---

1. **Bug Identification**
   - Gather as much information as possible: user actions, error messages, and screenshots.
   - Check the Browser Console (F12) for frontend errors.
   - Check Firebase Functions logs if the issue is server-side: `firebase functions:log`.

2. **Reproduction**
   - Attempt to reproduce the bug in the development environment (`npm run dev`).
   - If it involves data, check the Firestore Emulator or the production database to see if the state is consistent.

3. **Analysis & Fixing**
   - Use `console.log` with descriptive prefixes (e.g., `[DEBUG-BUGFIX]`).
   - Check for common issues:
     - Missing optional chaining (`?.`) on Firestore data.
     - Race conditions in `useEffect`.
     - Incorrect environment variables in `.env`.
   - **Fix Rule**: Always verify if the fix affects other components (Regression Check).

4. **Verification**
   - Test the fix in multiple scenarios.
   - Run `npm run lint` to ensure no new linting errors were introduced.
   - If a test suite exists, run it to ensure no regressions.
