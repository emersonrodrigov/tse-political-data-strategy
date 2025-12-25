---
description: High-level overview of the project architecture and technology stack.
---

### 1. Technology Stack
- **Frontend**: React 18+, TypeScript, Vite.
- **Styling**: Tailwind CSS + Custom CSS (`src/index.css`).
- **Icons**: Lucide React.
- **Animations**: Framer Motion.
- **Backend & Database**: Firebase (Authentication, Firestore, Hosting, Functions).

### 2. Core Architecture
- **/src/modules**: Feature-based organization. Each module contains its main UI components.
- **/src/services**: Data access layer. Handles API/Firestore calls.
- **/src/components/ui**: Reusable UI components (Modals, Selectors, etc.).
- **/src/types**: Global TypeScript interfaces.

### 3. Key Data Entities
- **Politico**: Candidate data from TSE.
- **Strategy**: User-created campaign planning and comparison data.
- **Leadership**: Team members linked to zones or schools.

### 4. Development Workflow
- Follow the `/create-new-module` workflow for features.
- Adhere to `/ui-standards` for all frontend tasks.
- Use `/service-pattern` for database interactions.
