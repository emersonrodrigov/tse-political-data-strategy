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
