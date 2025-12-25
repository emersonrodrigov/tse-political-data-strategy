---
description: Procedures for deploying the application and Cloud Functions to Firebase.
---

### 1. Full Deployment
To deploy everything (Hosting, Functions, Firestore Rules, and Indexes), use the standardized script:
// turbo
1. Run: `./deploy.sh`
   - This script handles `npm run build` and `firebase deploy` automatically.

### 2. Partial Deployment
If you only changed specific parts, use these targeted commands for speed:

- **Hosting Only**: `firebase deploy --only hosting`
- **Functions Only**: `firebase deploy --only functions`
- **Firestore Rules**: `firebase deploy --only firestore:rules`
- **Firestore Indexes**: `firebase deploy --only firestore:indexes`

### 3. Functions Deployment (Important)
- Ensure you are in the root directory, not inside the `functions` folder.
- If you add new dependencies to functions, remember to run `npm install` inside the `functions` directory before deploying.
- Check logs after deployment: `firebase functions:log`.

### 4. Post-Deployment Check
- Verify the site at the Firebase Hosting URL.
- Test main features (Login, Strategy Loading) to ensure everything is working in production.
- Check the "Functions" tab in the Firebase Console for any initialization errors.

### 5. Continuous Integration & Deployment (CI/CD)
The project is configured with GitHub Actions for automatic deployment.

**Workflow Path**: `.github/workflows/deploy.yml`
**Trigger**: Every push to the `main` branch.

**Required GitHub Secrets:**
Before the first deployment via CI can work, you must add these secrets in your repository settings:
- `FIREBASE_TOKEN`: Required for Firebase CLI. Generate with `firebase login:ci`.
- `VITE_GEMINI_API_KEY`: API Key for AI Strategy features.
- Env vars for Build: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`.
