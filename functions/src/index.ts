import { onRequest } from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { GoogleGenerativeAI } from "@google/generative-ai";
import cors from "cors";

initializeApp();
const db = getFirestore();

const corsHandler = cors({ origin: true });

const getGeminiModel = () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        logger.error("GEMINI_API_KEY não configurada no ambiente.");
        throw new Error("GEMINI_API_KEY não configurada.");
    }
    const genAI = new GoogleGenerativeAI(apiKey);
    return genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
};

export const generateStrategicInsights = onRequest({ cors: true }, async (req, res) => {
    if (req.method !== 'POST') {
        res.status(405).send('Method Not Allowed');
        return;
    }

    try {
        const { pergunta, contexto } = req.body;

        if (!pergunta) {
            res.status(400).send('Pergunta é obrigatória.');
            return;
        }

        let firestoreContext = "";

        if (contexto?.candidatoIds && Array.isArray(contexto.candidatoIds) && contexto.candidatoIds.length > 0) {
            const politicosSnap = await db.collection('politicos')
                .where('sq_candidato', 'in', contexto.candidatoIds)
                .get();

            firestoreContext += "Dados dos Políticos:\n";
            politicosSnap.forEach(doc => {
                firestoreContext += JSON.stringify(doc.data()) + "\n";
            });
        }

        const model = getGeminiModel();
        const prompt = `
      Você é um Assistente de Inteligência Política especializado em dados do TSE Brasil.
      Sua tarefa é analisar dados eleitorais e sugestões estratégicas.
      
      CONTEXTO DO SISTEMA:
      ${firestoreContext}
      
      PERGUNTA DO USUÁRIO:
      ${pergunta}
      
      Responda de forma profissional, analítica e estratégica em Português.
    `;

        const result = await model.generateContent(prompt);
        const response = result.response;
        const text = response.text();

        res.status(200).json({ insight: text });
    } catch (error: any) {
        logger.error("Erro ao gerar insight:", error);
        res.status(500).json({ error: error.message });
    }
});
