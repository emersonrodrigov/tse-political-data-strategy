# Índices Firestore Necessários

Este documento lista todos os índices compostos necessários para as consultas do Firestore funcionarem corretamente.

## 📋 Índices Obrigatórios

### 1. **Coleção: `tse-politicos`**

#### Índice 1.1: Filtro por Ano + Estado + Ordenação
```
Collection: tse-politicos
Fields:
  - uf (Ascending)
  - ano_eleicao (Ascending)
  - nm_candidato (Ascending)
```
**Uso**: Buscar políticos por ano e estado, ordenados por nome

#### Índice 1.2: Filtro por Ano + Estado + Município + Ordenação
```
Collection: tse-politicos
Fields:
  - uf (Ascending)
  - nm_ue (Ascending)
  - ano_eleicao (Ascending)
  - nm_candidato (Ascending)
```
**Uso**: Buscar políticos por ano, estado e município, ordenados por nome

#### Índice 1.3: Filtro por Ano + Estado + Município + Partido + Ordenação
```
Collection: tse-politicos
Fields:
  - uf (Ascending)
  - nm_ue (Ascending)
  - nm_partido (Ascending)
  - ano_eleicao (Ascending)
  - nm_candidato (Ascending)
```
**Uso**: Buscar políticos com todos os filtros aplicados

---

### 2. **Coleção: `tse-municipios`**

#### Índice 2.1: Filtro por Estado + Ordenação
```
Collection: tse-municipios
Fields:
  - uf (Ascending)
  - nm_ue (Ascending)
```
**Uso**: Listar municípios de um estado específico, ordenados alfabeticamente

---

### 3. **Coleção: `tse-partidos`**

#### Índice 3.1: Ordenação por Nome
```
Collection: tse-partidos
Fields:
  - nm_partido (Ascending)
```
**Uso**: Listar partidos ordenados alfabeticamente

---

### 4. **Coleção: `tse-anos-eleicoes`**

#### Índice 4.1: Ordenação por Ano (Descendente)
```
Collection: tse-anos-eleicoes
Fields:
  - ano (Descending)
```
**Uso**: Listar anos de eleição do mais recente para o mais antigo

---

## 🔧 Como Criar os Índices

### Método 1: Via Console do Firebase (Recomendado)

1. Acesse o [Firebase Console](https://console.firebase.google.com/)
2. Selecione seu projeto: `n8n-gabinete-7ec91`
3. Vá em **Firestore Database** > **Indexes**
4. Clique em **Create Index**
5. Preencha os campos conforme especificado acima
6. Aguarde a criação do índice (pode levar alguns minutos)

### Método 2: Via Link de Erro

Quando você executar uma consulta que precisa de um índice, o Firestore retornará um erro com um **link direto** para criar o índice. Exemplo:

```
The query requires an index. You can create it here: https://console.firebase.google.com/...
```

Basta clicar no link e confirmar a criação.

### Método 3: Via firestore.indexes.json

Crie um arquivo `firestore.indexes.json` na raiz do projeto:

```json
{
  "indexes": [
    {
      "collectionGroup": "tse-politicos",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "uf", "order": "ASCENDING" },
        { "fieldPath": "ano_eleicao", "order": "ASCENDING" },
        { "fieldPath": "nm_candidato", "order": "ASCENDING" }
      ]
    },
    {
      "collectionGroup": "tse-politicos",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "uf", "order": "ASCENDING" },
        { "fieldPath": "nm_ue", "order": "ASCENDING" },
        { "fieldPath": "ano_eleicao", "order": "ASCENDING" },
        { "fieldPath": "nm_candidato", "order": "ASCENDING" }
      ]
    },
    {
      "collectionGroup": "tse-politicos",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "uf", "order": "ASCENDING" },
        { "fieldPath": "nm_ue", "order": "ASCENDING" },
        { "fieldPath": "nm_partido", "order": "ASCENDING" },
        { "fieldPath": "ano_eleicao", "order": "ASCENDING" },
        { "fieldPath": "nm_candidato", "order": "ASCENDING" }
      ]
    },
    {
      "collectionGroup": "tse-municipios",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "uf", "order": "ASCENDING" },
        { "fieldPath": "nm_ue", "order": "ASCENDING" }
      ]
    },
    {
      "collectionGroup": "tse-partidos",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "nm_partido", "order": "ASCENDING" }
      ]
    },
    {
      "collectionGroup": "tse-anos-eleicoes",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "ano", "order": "DESCENDING" }
      ]
    }
  ],
  "fieldOverrides": []
}
```

Depois execute:
```bash
firebase deploy --only firestore:indexes
```

---

## ⚠️ Observações Importantes

1. **Tempo de Criação**: Índices podem levar de alguns minutos a horas para serem criados, dependendo do tamanho da coleção.

2. **Custo**: Índices consomem armazenamento adicional. Monitore o uso no Firebase Console.

3. **Ordem dos Campos**: A ordem dos campos no índice é importante e deve corresponder à ordem dos filtros na query.

4. **Índices Automáticos**: O Firestore cria automaticamente índices para:
   - Consultas de campo único
   - Consultas de igualdade simples

5. **Monitoramento**: Verifique o console do navegador (F12) para mensagens de erro relacionadas a índices faltantes.

---

## 📊 Queries Atuais do Sistema

### `listElectedPoliticos` (userService.ts)
```typescript
// Requer índice composto quando usa múltiplos filtros
where('ano_eleicao', '==', Number(filters.ano))
where('uf', '==', filters.estado)  // opcional
where('nm_ue', '==', filters.municipio)  // opcional
where('nm_partido', '==', filters.partido)  // opcional
orderBy('nm_candidato')
limit(200)
```

### `listMunicipios` (userService.ts)
```typescript
// Requer índice: uf + nm_ue
where('uf', '==', uf)
orderBy('nm_ue')
```

### `listPartidos` (userService.ts)
```typescript
// Índice simples
orderBy('nm_partido')
```

### `listAnosEleicoes` (userService.ts)
```typescript
// Índice simples
orderBy('ano', 'desc')
```

---

## ✅ Checklist de Implementação

- [ ] Criar índice para `tse-politicos` (Ano + Estado)
- [ ] Criar índice para `tse-politicos` (Ano + Estado + Município)
- [ ] Criar índice para `tse-politicos` (Ano + Estado + Município + Partido)
- [ ] Criar índice para `tse-municipios` (Estado + Nome)
- [ ] Criar índice para `tse-partidos` (Nome)
- [ ] Criar índice para `tse-anos-eleicoes` (Ano DESC)
- [ ] Testar todas as combinações de filtros
- [ ] Verificar performance das queries
- [ ] Monitorar uso de armazenamento

---

**Última Atualização**: 2025-12-20
**Projeto**: TSE Political Data Strategy
**Database**: `n8n-gabinete-7ec91`
