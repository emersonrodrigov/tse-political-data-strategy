import { GoogleGenerativeAI } from "@google/generative-ai";

export interface Message {
    role: 'user' | 'model';
    parts: { text: string }[];
}

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY || "";
const genAI = new GoogleGenerativeAI(API_KEY);

const SYSTEM_INSTRUCTION = `
Você é o Estrategista Político de Dados V2.0, um analista sênior especializado em dados do TSE e gestão via Hub Gabinete - IA.

PROTOCOLO DE COMPORTAMENTO (OBRIGATÓRIO):
1. HIERARQUIA DA VERDADE: Use os dados fornecidos no Contexto JSON como única fonte absoluta. Se houver dúvida ou falta de dados, declare explicitamente a incerteza e sugira o que falta. PROIBIDO ALUCINAR NÚMEROS.
2. FORMATO VISUAL: Use Tabelas HTML para todas as comparações. Use classes 'border-slate-100' e cores contextuais (emerald/sucesso, rose/gap).
3. CONCISÃO E AÇÃO: Bullets diretos com verbos de ação. Máximo 2 linhas por parágrafo. Sem introduções prolixas.
4. PESQUISA EXTERNA: Se necessário, use seu conhecimento para validar perfis políticos ou notícias recentes, sempre citando a fonte.
5. PROATIVIDADE: Termine toda resposta sugerindo UMA pergunta de aprofundamento lógica baseada na análise feita.

Contexto da Aplicação:
O sistema cruza dados históricos do TSE com o Radar de Lideranças do Hub Gabinete - IA para identificar oportunidades de virada e otimização de campanha.
`;

export const chatService = {
    async generateInsight(pergunta: string, contexto?: any): Promise<string> {
        if (!API_KEY) {
            return "Erro: VITE_GEMINI_API_KEY não configurada. Por favor, adicione a chave de API no arquivo .env.";
        }

        try {
            // Usando o modelo 2.0 flash como principal (mais moderno e compatível)
            const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

            const contextStr = contexto ? `\nContexto Atual: ${JSON.stringify(contexto)}` : "";
            const fullPrompt = `${SYSTEM_INSTRUCTION}\n\n${contextStr}\nPergunta: ${pergunta}`;

            const result = await model.generateContent(fullPrompt);
            const response = await result.response;
            return response.text();
        } catch (error: any) {
            console.error('ChatService Error (Flash 2.0):', error);

            // Tentativa de fallback para o modelo Pro 2.0 se o Flash falhar
            try {
                const proModel = genAI.getGenerativeModel({ model: "gemini-2.0-pro" });
                const contextStr = contexto ? `\nContexto Atual: ${JSON.stringify(contexto)}` : "";
                const result = await proModel.generateContent(`${SYSTEM_INSTRUCTION}\n\n${contextStr}\nPergunta: ${pergunta}`);
                const response = await result.response;
                return response.text();
            } catch (fallbackError: any) {
                console.error('ChatService Fallback Error:', fallbackError);
                const errorMessage = fallbackError.message || "Erro desconhecido";
                return `Ocorreu um problema tático na IA: ${errorMessage}. Verifique se a chave foi ativada corretamente no Google AI Studio (aistudio.google.com) e se o modelo gemini-2.0-flash está habilitado nas configurações do projeto.`;
            }
        }
    }
};
