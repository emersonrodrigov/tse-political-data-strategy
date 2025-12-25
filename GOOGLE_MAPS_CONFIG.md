# Configuração da API do Google Maps

## Chave da API Configurada

A chave da API do Google Maps está configurada no arquivo:
- `src/config/googleMaps.ts`

**Chave atual:** `AIzaSyAYt0qgzX8of7VNETQZ6yHAE8KPwcFlJq4`

## Funcionalidades Implementadas

### 1. **Links para Google Maps** (PoliticoTable)
- Ao clicar no nome da cidade nos cards de políticos, abre o Google Maps
- Busca automática pela cidade e estado

### 2. **Mapa Eleitoral Interativo** (ElectionMap)
- Mapa completo do Google Maps integrado
- Filtros por Ano, Estado e Município
- Marcadores para locais de votação
- InfoWindow com detalhes de votos
- Busca por nome de local
- Estatísticas em tempo real
- Centralização automática no estado selecionado
- Controles de zoom, tipo de mapa e street view

## Segurança (Produção)

> **⚠️ IMPORTANTE**: Para ambientes de produção, mova a chave da API para variáveis de ambiente:

1. Crie um arquivo `.env.local` na raiz do projeto (ele será ignorado pelo git)
2. Adicione a linha:
   ```
   VITE_GOOGLE_MAPS_API_KEY=AIzaSyAYt0qgzX8of7VNETQZ6yHAE8KPwcFlJq4
   ```
3. Atualize `src/config/googleMaps.ts` para usar:
   ```typescript
   export const GOOGLE_MAPS_CONFIG = {
       apiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '',
       language: 'pt-BR',
       region: 'BR'
   };
   ```

## Restrições Recomendadas

Para maior segurança, configure restrições na chave da API no Google Cloud Console:

1. Acesse: https://console.cloud.google.com/google/maps-apis/credentials
2. Selecione sua chave
3. Configure:
   - **Restrições de aplicativo**: HTTP referrers (sites)
   - **Restrições de API**: Maps JavaScript API, Places API, Geocoding API

## Links Úteis

- [Google Maps Platform](https://console.cloud.google.com/google/maps-apis)
- [Documentação da API](https://developers.google.com/maps/documentation)
- [Práticas de Segurança](https://developers.google.com/maps/api-security-best-practices)
