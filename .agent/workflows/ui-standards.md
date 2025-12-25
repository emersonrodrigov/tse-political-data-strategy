---
description: Unified rules for maintaining the "Premium" design aesthetic of the TSE Political Data Strategy app.
---

### 1. Typography
- **Font**: Always use `Outfit` (ensure it's imported in the root).
- **Headers**: Use `font-black` (800) or `font-extrabold` (700). Often paired with `uppercase tracking-tighter` or `tracking-tight`.
- **Subtitles**: Use `text-[10px]` or `text-xs`, `font-black`, `uppercase tracking-widest`, `text-slate-400`.
- **Paragraphs**: `text-slate-600` or `text-slate-500` for better readability.

### 2. Colors & Gradients
- **Primary**: `bg-blue-600` or `text-blue-600`.
- **Success/Secondary**: `bg-emerald-600` or `text-emerald-500`.
- **Accent/Danger**: `bg-rose-500` or `text-rose-500`.
- **Backgrounds**: Use `bg-slate-50/50` for pages and `bg-white` for cards.
- **Gradients**: Use `bg-gradient-to-br from-slate-900 to-blue-900` for sections that need to POP (like IA insights).

### 3. Feedback & Communication (Proibição de Alerts)
- **NUNCA usar `alert()`**: Mensagens nativas do browser são proibidas por quebrarem a estética premium.
- **Modais de Feedback**: Sempre use modais robustos com:
    - **Capa Visual**: Cabeçalho com cor temática (Azul para info, Esmeralda para sucesso, Rose para erro).
    - **Iconografia Lucide**: Ícones grandes e estilizados em containers com fundo semi-transparente.
    - **Texto Estruturado**: Título em `font-black` e descrição clara.
- **Toast Notifications**: Para notificações rápidas de sucesso/erro que não exigem bloqueio da tela.

### 4. Estados de Carregamento (Loading)
- **Loading Interativo**: Toda página ou módulo pesado deve ter um estado de carregamento visualmente rico.
- **Micro-Animações**: Use `Loader2` (lucide) com `animate-spin` ou esqueletos (skeleton screens) que pulsam.
- **Transições de Página**: Use `AnimatePresence` do `framer-motion` para suavizar a entrada e saída de estados de carregamento.

### 5. Layout Components
- **Main Container**: `p-6`, `flex flex-col gap-4`, `h-full`, `overflow-y-auto`.
- **Section Headers**: Use a card-like header with `p-5`, `rounded-[2.5rem]`, `border border-slate-100`, `shadow-xl shadow-slate-200/40`.
- **Cards**:
  - Base: `bg-white`, `p-6`, `rounded-[2.5rem]`, `border border-slate-100`, `shadow-lg shadow-slate-200/30`.
  - On Hover: Increase shadow or border color (`hover:shadow-2xl`, `transition-all`).
- **Icons**: Wrap icons in a background box: `p-3`, `bg-blue-50`, `rounded-2xl`, `text-blue-600`.

### 6. Animations (Framer Motion)
- Always wrap conditional content in `AnimatePresence`.
- Use `motion.div` for entry/exit:
  ```tsx
  initial={{ opacity: 0, y: 10 }}
  animate={{ opacity: 1, y: 0 }}
  exit={{ opacity: 0, scale: 0.95 }}
  ```

### 7. Interactive Elements
- **Buttons**: `rounded-2xl`, `font-black`, `text-[11px]`, `uppercase tracking-widest`, `transition-all`.
- **Inputs**: Use `vivid-input` class or `rounded-2xl`, `border-2`, `border-slate-100`.
