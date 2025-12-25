---
description: Patterns for integrating the application with the Hub Gabinete - IA cabinet management system.
---

### 1. Integration Core
- All calls to Hub Gabinete - IA must use the `base44Service.ts`.
- The API key and App ID are retrieved dynamically from the `UserProfile` (`base44ApiKey` and `base44AppId`).
- Use the predefined types in `src/types/base44.ts` for all data handling.

### 2. Available Entities & Schemas

#### **Pessoa**
Used for Eleitores, Lideranças, Coordenadores, and Responsáveis.

**Schema Highlights:**
- `nome_completo`: Name (Required)
- `tipo`: one of `eleitor`, `lideranca`, `coordenador`, `responsavel` (Required)
- `lideranca_id`: Link between eleitor and liderança.
- `endereco`: Object with `cep`, `logradouro`, `numero`, `bairro`, etc.
- `permissions`: Detailed access control for `responsavel`.
- `segmentacao`: Groups, interests, and political profile tags.

**API Example:**
```javascript
// Reading Pessoa Entities
async function fetchPessoaEntities(appId, apiKey) {
    const response = await fetch(`https://app.base44.com/api/apps/${appId}/entities/Pessoa`, {
        headers: { 'api_key': apiKey, 'Content-Type': 'application/json' }
    });
    return await response.json();
}

// Updating a Pessoa
async function updatePessoaEntity(appId, apiKey, entityId, updateData) {
    const response = await fetch(`https://app.base44.com/api/apps/${appId}/entities/Pessoa/${entityId}`, {
        method: 'PUT',
        headers: { 'api_key': apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify(updateData)
    });
    return await response.json();
}
```

#### **Atendimento**
Used for tracking requests and service protocols.

**Schema Highlights:**
- `protocolo`: format `ATEND-AAAAMMDD-XXXX` (Required)
- `descricao`: Detailed description (Required)
- `eleitor_id`: Link to the Pessoa (eleitor).
- `status`: enum including `aberto`, `concluido`, `cancelado`, `transferido_sub_sistema`.
- `prioridade`: `baixa`, `media`, `alta`, `urgente`.
- `historico`: Array tracking status, responsible, or subsystem transfers.
- `arquivos`: Array of attachments (ofício, imagens, etc.).
- `avaliacao`: Satisfaction survey with "before/after" image support.

**API Example:**
```javascript
// List Atendimentos
async function fetchAtendimentos(appId, apiKey) {
    const response = await fetch(`https://app.base44.com/api/apps/${appId}/entities/Atendimento`, {
        headers: { 'api_key': apiKey, 'Content-Type': 'application/json' }
    });
    return await response.json();
}
```

### 3. Service Usage Pattern
Always pass the user's `profile` to the service methods in `base44Service.ts`:
```typescript
import { base44Service } from '@/services/base44/base44Service';

// Example: List people
const pessoas = await base44Service.listPessoas(profile);

// Example: Get summary (Cadastros, Atendimentos and Metas)
const summary = await base44Service.getBase44Summary(profile);
```

### 4. Leadership & Portal Metas (Hybrid Storage)
- **Hub Gabinete - IA as Source of Truth**: All leadership goals (`meta_cadastros`, `meta_atendimentos`) must be managed primarily in Hub Gabinete - IA via the `PortalLiderancaConfig` entity.
- **Reading Metas**: Always prioritize data from `PortalLiderancaConfig`. Hub Gabinete - IA values **must** override local values in the UI to ensure the dashboard reflects the official strategy.
- **Dual-Save Strategy**: When updating a goal in the UI, save to **BOTH** Hub Gabinete - IA and local Firestore.
  - **Hub Gabinete - IA**: For official tracking and multi-system consistency.
  - **Firestore**: For local performance, offline access, and historical analysis/reporting.
- **Manual Sync**: The UI provides an "Sincronizar com Hub Gabinete - IA" button. This button:
  1. Calls `base44Service.invalidateCache()`.
  2. Triggers a full `loadData()` to re-fetch and re-sync all metrics from Hub Gabinete - IA.
- **Automatic Invalidation**: Any write operation (create/update) in `base44Service` automatically invalidates the local cache.

### 5. Error Handling & Performance
- Always wrap service calls in `try/catch`.
- Use the built-in caching (default 2 minutes) for summaries, but support manual invalidation for real-time sync needs.
- Ensure `base44ApiKey` and `base44AppId` are verified before initiating calls.

### 6. General
- Toda funcionalidade que tiver integracao com o Hub Gabinete - IA, colocar o texto Hub - Gabinete.IA e o icone do gabinete.ia.
- Nunca Usar o nome de Base44 porque é o nome da plataforma, sempre usar o nome Hub Gabinete - IA.