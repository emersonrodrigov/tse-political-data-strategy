# Hub Gabinete - IA | TSE Political Data Strategy

Sistema avançado de análise tática e estratégia política baseado em dados do TSE e integração em tempo real com o ecossistema Hub Gabinete.

## 🚀 Tecnologias

- **Frontend**: React (v18) + TypeScript + Vite
- **Styling**: TailwindCSS + Framer Motion (Animações Premium)
- **Backend**: Firebase (Hosting, Firestore, Cloud Functions)
- **IA**: Google Gemini Pro (Estrategista Político Sênior)
- **Integração**: Hub Gabinete - IA (Base44) para gestão de lideranças e metas.

## 🛠️ Instalação e Desenvolvimento

1. **Clonar o repositório**:
   ```bash
   git clone https://github.com/Gabinete-IA/tse-political-data-strategy.git
   cd tse-political-data-strategy
   ```

2. **Instalar dependências**:
   ```bash
   npm install
   ```

3. **Configurar Variáveis de Ambiente**:
   Crie um arquivo `.env` baseado no `.env.example` com suas chaves do Firebase e Gemini.

4. **Executar em modo dev**:
   ```bash
   npm run dev
   ```

## 📦 Deploy

### Automático (CI/CD)
O projeto está configurado com **GitHub Actions**. Qualquer push para a branch `main` dispara o deploy automático para o Firebase.

**Requisito**: Configurar as `Secrets` no GitHub conforme detalhado no arquivo [deploy.md](.agent/workflows/deploy.md).

### Manual
Utilize o script de deploy padronizado:
```bash
./deploy.sh
```

## 🔑 Utilitários

### Geração de Token para CI
Para configurar o `FIREBASE_TOKEN` no GitHub Actions, utilize nosso script facilitador:
```bash
./generate-fb-token.sh
```

## 📄 Estrutura de Documentação (Agent Workflows)

O projeto utiliza fluxos de trabalho especializados localizados em `.agent/workflows/`:
- `deploy.md`: Procedimentos detalhados de deploy e segredos.
- `base44-integration.md`: Guia de integração com o Hub Gabinete.
- `ui-standards.md`: Padrões estéticos e de experiência do usuário.
- `ai-strategy-prompt.md`: Engenharia de prompt para o estrategista IA.

---
© 2024 Hub Gabinete - IA. Todos os direitos reservados.
