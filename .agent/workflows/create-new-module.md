---
description: Create a new frontend module following the project's premium design patterns.
---

1. **Plan the Module Structure**
   - Identify if it needs a new folder in `src/modules`.
   - Determine if a new service is needed in `src/services`.
   - Define the main view component.

2. **Create the Service (if needed)**
   - Use the `strategyService.ts` or `userService.ts` as a template.
   - Implement Firestore interaction using standardized patterns (e.g., `listUserX`, `saveX`, `getXById`).

3. **Create the Main Component**
   - Use `src/modules/estrategia/ComparisonDashboard.tsx` as a reference for layout and styling.
   - **Imports**: Include `framer-motion` for animations and `lucide-react` for icons.
   - **Pattern**: 
     - Use `useState` for UI state.
     - Use `useEffect` for data loading.
     - Use the "Premium UI" patterns (see `ui-standards` workflow).

4. **Register the Module**
   - Add the new route or component to `src/App.tsx`.

5. **Polish**
   - Add entry/exit animations with `AnimatePresence` and `motion`.
   - Use `vivid-card` class for main containers.
   - Ensure all text uses `Outfit` font (default) and proper weights (700/800 for headers).
