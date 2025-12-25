#!/bin/bash

# Cores para o terminal
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}🚀 Iniciando processo de deploy para Produção...${NC}\n"

# 1. Verificar se o Firebase CLI está instalado
if ! command -v firebase &> /dev/null
then
    echo -e "${RED}❌ Erro: Firebase CLI não encontrado. Instale com: npm install -g firebase-tools${NC}"
    exit 1
fi

# 2. Verificar se o usuário está logado
echo -e "${BLUE}🔐 Verificando autenticação no Firebase...${NC}"
firebase login

# 3. Rodar Lint (Opcional, mas recomendado)
# echo -e "\n${BLUE}🔎 Executando Lint...${NC}"
# npm run lint

# 4. Gerar Build de Produção
echo -e "\n${BLUE}📦 Gerando Build de Produção com Vite...${NC}"
npm run build

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Build gerado com sucesso!${NC}"
else
    echo -e "${RED}❌ Erro ao gerar build. Abortando deploy.${NC}"
    exit 1
fi

# 5. Deploy para o Firebase
echo -e "\n${BLUE}📤 Enviando para o Firebase (Hosting + Firestore Rules + Indexes + Functions)...${NC}"
firebase deploy

if [ $? -eq 0 ]; then
    echo -e "\n${GREEN}🎉 DEPLOY CONCLUÍDO COM SUCESSO!${NC}"
    echo -e "${GREEN}Sua aplicação está online!${NC}"
else
    echo -e "${RED}❌ Ocorreu um erro durante o comando 'firebase deploy'.${NC}"
    exit 1
fi
