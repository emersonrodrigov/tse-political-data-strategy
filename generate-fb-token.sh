#!/bin/bash

# Cores para o terminal
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${BLUE}🔑 Gerador de Token para GitHub Actions (Firebase CI)${NC}\n"

# 1. Verificar se o Firebase CLI está instalado
if ! command -v firebase &> /dev/null
then
    echo -e "${YELLOW}⚠️  Firebase CLI não encontrado. Instalando temporariamente...${NC}"
    npm install -g firebase-tools
fi

echo -e "${BLUE}ℹ️  Um navegador será aberto para você fazer login no Firebase.${NC}"
echo -e "${BLUE}ℹ️  Após o login, o token será exibido aqui no terminal.${NC}\n"

# 2. Executar o comando de login CI
# O comando firebase login:ci gera um token de longa duração para ambientes de automação
firebase login:ci

if [ $? -eq 0 ]; then
    echo -e "\n${GREEN}✅ Token gerado com sucesso!${NC}"
    echo -e "${YELLOW}👉 Agora, siga estes passos:${NC}"
    echo -e "1. Copie o token impresso acima (começa com 1//...)"
    echo -e "2. Vá para o seu repositório no GitHub"
    echo -e "3. Acesse Settings > Secrets and variables > Actions"
    echo -e "4. Clique em 'New repository secret'"
    echo -e "5. Nome: ${BLUE}FIREBASE_TOKEN${NC}"
    echo -e "6. Valor: ${BLUE}[Cole o token aqui]${NC}\n"
else
    echo -e "\n${RED}❌ Erro ao gerar o token. Verifique sua conexão ou se o Firebase CLI está funcionando.${NC}"
    exit 1
fi
