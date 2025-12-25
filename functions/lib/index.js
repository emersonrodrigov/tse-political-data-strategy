"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateStrategicInsights = void 0;
const https_1 = require("firebase-functions/v2/https");
const logger = __importStar(require("firebase-functions/logger"));
const app_1 = require("firebase-admin/app");
const firestore_1 = require("firebase-admin/firestore");
const generative_ai_1 = require("@google/generative-ai");
const cors_1 = __importDefault(require("cors"));
(0, app_1.initializeApp)();
const db = (0, firestore_1.getFirestore)();
const corsHandler = (0, cors_1.default)({ origin: true });
const getGeminiModel = () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        logger.error("GEMINI_API_KEY não configurada no ambiente.");
        throw new Error("GEMINI_API_KEY não configurada.");
    }
    const genAI = new generative_ai_1.GoogleGenerativeAI(apiKey);
    return genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
};
exports.generateStrategicInsights = (0, https_1.onRequest)({ cors: true }, async (req, res) => {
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
    }
    catch (error) {
        logger.error("Erro ao gerar insight:", error);
        res.status(500).json({ error: error.message });
    }
});
//# sourceMappingURL=index.js.map