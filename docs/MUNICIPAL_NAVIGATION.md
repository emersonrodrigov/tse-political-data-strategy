# 🗺️ Sistema de Navegação Municipal para Estratégias Políticas Federais/Estaduais

## 📋 Visão Geral

Este sistema foi desenvolvido para atender às necessidades específicas de **estrategistas de campanha** que trabalham com políticos de âmbito **federal ou estadual**, onde há **múltiplas cidades** envolvidas na estratégia eleitoral.

## 🎯 Problema Resolvido

Quando um político concorre em eleições federais ou estaduais, ele recebe votos em **dezenas ou centenas de municípios**. Gerenciar essa complexidade usando apenas a visualização por zonas eleitorais torna-se impraticável e confuso.

### Antes:
- ❌ Visualização única por zonas eleitorais
- ❌ Difícil identificar municípios prioritários
- ❌ Impossível ter visão consolidada por cidade
- ❌ Gestão de equipe descentralizada e confusa

### Agora:
- ✅ Visualização inteligente por municípios
- ✅ Acesso rápido a qualquer cidade
- ✅ Estatísticas agregadas por município
- ✅ Gestão hierárquica de equipe (Coordenadores Municipais → Líderes de Zona → Líderes de Colégio)

## 🚀 Funcionalidades Principais

### 1. **Alternância de Visualização**
- **Modo Zonas**: Visualização tradicional por zonas eleitorais (ideal para campanhas municipais)
- **Modo Municípios**: Visualização agrupada por cidade (ideal para campanhas federais/estaduais)
- Botão de alternância aparece automaticamente quando há mais de 1 município nos dados

### 2. **Navegador Municipal**
Painel lateral com lista de todos os municípios, exibindo:
- Nome do município e UF
- Total de votos recebidos
- Número de zonas e colégios eleitorais
- Performance classificada (Excelente, Bom, Médio, Crítico)
- Ranking entre os municípios
- Progresso em relação à meta (se definida)
- Número de coordenadores atribuídos

**Recursos de Navegação:**
- 🔍 Busca por nome do município
- 📊 Ordenação por: votos, nome, zonas, performance
- 🎨 Filtro por nível de performance
- 📱 Visualização em grade ou lista
- 🎯 Indicadores visuais de performance

### 3. **Visualização Detalhada do Município**
Ao selecionar um município, você vê:

#### **Cabeçalho Municipal:**
- Nome da cidade e UF
- Ranking geral
- Total de votos
- Média de votos por zona
- Média de votos por colégio
- Número de coordenadores

#### **Comparação com Oponentes:**
- Votos de cada oponente no município
- Gap (diferença) de votos
- Percentual relativo

#### **Coordenação Municipal:**
- Lista de coordenadores municipais
- Botão para adicionar novos coordenadores
- Informações de contato

#### **Zonas Eleitorais:**
- Lista expansível de todas as zonas do município
- Para cada zona:
  - Número da zona
  - Quantidade de colégios
  - Total de votos
  - Lideranças atribuídas
  
#### **Colégios Eleitorais:**
- Detalhamento de cada colégio dentro da zona
- Nome da escola
- Bairro
- Votos recebidos
- Meta e percentual de crescimento
- Lideranças locais

### 4. **Sistema de Performance Automático**
O sistema calcula automaticamente a performance de cada município baseado em:
- **Votos por colégio** (40 pontos)
- **Estrutura de coordenação** (30 pontos)
- **Progresso de meta** (30 pontos)

**Classificações:**
- 🟢 **Excelente** (80-100 pontos): Município com ótima votação e estrutura
- 🔵 **Bom** (60-79 pontos): Município com bom desempenho
- 🟡 **Médio** (40-59 pontos): Município que precisa de atenção
- 🔴 **Crítico** (0-39 pontos): Município prioritário para ação

### 5. **Estatísticas Agregadas**
No topo do navegador municipal, você vê:
- **Total de Votos**: Soma de todos os municípios
- **Média por Cidade**: Votos médios por município
- **Melhor Cidade**: Município com mais votos
- **Cidades Críticas**: Quantidade de municípios com performance crítica

### 6. **Recomendações Estratégicas**
O sistema gera automaticamente recomendações baseadas nos dados:
- 🔴 **Alta Prioridade**: Municípios sem coordenadores, baixa votação
- 🟡 **Média Prioridade**: Municípios abaixo da meta
- 🟢 **Baixa Prioridade**: Oportunidades de expansão em municípios fortes

## 📊 Hierarquia Organizacional

```
Município
├── Coordenadores Municipais
│   └── Responsáveis pela estratégia geral da cidade
│
├── Zona Eleitoral 1
│   ├── Líderes de Zona
│   └── Colégios Eleitorais
│       ├── Colégio A
│       │   └── Líderes Locais
│       └── Colégio B
│           └── Líderes Locais
│
└── Zona Eleitoral 2
    └── ...
```

## 🎨 Interface Premium

O sistema mantém o padrão visual premium do aplicativo:
- Cores dinâmicas baseadas em performance
- Animações suaves e responsivas
- Indicadores visuais claros
- Design moderno e profissional

## 💡 Como Usar

### Para Campanhas Municipais:
1. Use o **Modo Zonas** (padrão)
2. Visualize e gerencie zonas e colégios diretamente

### Para Campanhas Federais/Estaduais:
1. Alterne para o **Modo Municípios** (botão no header)
2. Navegue pela lista de municípios
3. Selecione uma cidade para ver detalhes
4. Atribua coordenadores municipais
5. Gerencie zonas e colégios dentro de cada município
6. Monitore performance e ajuste estratégia

## 🔧 Arquivos Criados

1. **`src/types/strategy.ts`**
   - Tipos TypeScript para estratégia municipal
   - Interfaces para `MunicipalStrategy`, `CampaignStrategy`

2. **`src/modules/estrategia/MunicipalNavigator.tsx`**
   - Componente de navegação lateral
   - Filtros, busca e ordenação
   - Lista de municípios com estatísticas

3. **`src/modules/estrategia/MunicipalDetailView.tsx`**
   - Visualização detalhada do município
   - Gestão de coordenadores
   - Hierarquia de zonas e colégios

4. **`src/services/strategy/municipalStrategyService.ts`**
   - Lógica de agrupamento por município
   - Cálculo de performance
   - Geração de recomendações
   - Filtros e estatísticas

5. **`src/modules/estrategia/ComparisonDashboard.tsx`** (modificado)
   - Integração dos componentes municipais
   - Alternância entre modos de visualização
   - Processamento de dados municipais

## 📈 Benefícios para o Estrategista

1. **Organização Clara**: Visualize toda a campanha de forma hierárquica
2. **Priorização Inteligente**: Identifique rapidamente onde focar esforços
3. **Gestão de Equipe**: Estruture coordenadores por município
4. **Tomada de Decisão**: Dados agregados facilitam decisões estratégicas
5. **Escalabilidade**: Funciona para 1 ou 100+ municípios
6. **Flexibilidade**: Alterne entre visões conforme necessário

## 🎯 Casos de Uso

### Deputado Federal:
- Visualize todos os municípios do estado
- Identifique cidades com potencial de crescimento
- Distribua coordenadores estrategicamente
- Compare performance entre regiões

### Senador:
- Gerencie estratégia estadual completa
- Priorize municípios-chave
- Monitore gaps com oponentes por cidade
- Otimize alocação de recursos

### Governador:
- Visão consolidada de todo o estado
- Análise regional de performance
- Gestão de equipe descentralizada
- Planejamento de agenda por município

## 🚀 Próximos Passos Sugeridos

1. **Análise Regional**: Agrupar municípios por região geográfica
2. **Mapa Interativo**: Visualização geográfica dos municípios
3. **Comparação Temporal**: Evolução de performance ao longo do tempo
4. **Exportação de Relatórios**: PDFs personalizados por município
5. **Integração com Agenda**: Vincular eventos a municípios específicos

---

**Desenvolvido para estrategistas que pensam grande! 🚀**
