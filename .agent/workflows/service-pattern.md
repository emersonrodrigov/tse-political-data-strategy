---
description: Patterns for creating services that interact with Firestore.
---

1. **Service Location**
   - Place new services in `src/services/[serviceName]/[serviceName]Service.ts`.

2. **Standard Methods**
   - **Fetch Single**: `getById(id: string): Promise<T | null>`
   - **List for User**: `listByUserId(userId: string): Promise<T[]>`
   - **Save (Upsert)**: `save(data: T): Promise<void>`
   - **Delete**: `delete(id: string): Promise<void>`

3. **Data Integrity**
   - Always include `updatedAt: Date.now()` on saves.
   - Use TypeScript types defined in `src/types`.
   - Add detailed logging using `console.log` with a prefix like `[ServiceName]`.

4. **Integration with Firebase**
   - Use `db` from `@/config/firebase` (or equivalent current config).
   - Use `doc`, `collection`, `setDoc`, `getDocs`, `query`, `where` from `firebase/firestore`.

5. **Error Handling**
   - Try-catch blocks in all async methods.
   - Return clean errors or log them clearly for the UI to handle.
