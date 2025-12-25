import { db } from '../firebase/config';
import { doc, getDoc, setDoc, collection, query, where, getDocs } from 'firebase/firestore';

export interface SchoolStrategy {
    schoolId: string;
    schoolName: string;
    bairro?: string;
    votosPrincipal: number;
    oponentVotes: Record<string, number>; // Map of sq_candidato -> votes
    meta?: number;
    percent?: number;
    leaders?: import('../leadership/leadershipService').Leadership[];
}

export interface ZoneStrategy {
    zona: string;
    municipio: string;
    votosPrincipal: number;
    oponentVotes: Record<string, number>; // Map of sq_candidato -> votes
    meta?: number;
    percent?: number;
    leaders?: import('../leadership/leadershipService').Leadership[];
    schools: SchoolStrategy[];
}

export interface CampaignStrategy {
    id?: string;
    userId: string;
    name: string;
    description?: string; // New field
    principalId: string;
    comparisonIds: string[];
    zones: ZoneStrategy[];
    updatedAt: number;
    type?: 'zone' | 'school';
}

const STRATEGY_COLLECTION = 'estrategias';
const VOTES_COLLECTION = 'tse-votos-detalhe'; // Updated to the correct collection

export const strategyService = {
    async saveStrategy(strategy: CampaignStrategy): Promise<string> {
        const id = strategy.id || `${strategy.userId}_${Date.now()}`;
        const docRef = doc(db, STRATEGY_COLLECTION, id);

        const dataToSave = {
            ...strategy,
            id,
            updatedAt: Date.now()
        };

        await setDoc(docRef, dataToSave);
        return id;
    },

    async getStrategy(id: string): Promise<CampaignStrategy | null> {
        const docRef = doc(db, STRATEGY_COLLECTION, id);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            return docSnap.data() as CampaignStrategy;
        }
        return null;
    },

    async listUserStrategies(userId: string): Promise<CampaignStrategy[]> {
        const q = query(collection(db, STRATEGY_COLLECTION), where('userId', '==', userId));
        const querySnapshot = await getDocs(q);

        const strategies: CampaignStrategy[] = [];
        querySnapshot.forEach((doc) => {
            strategies.push(doc.data() as CampaignStrategy);
        });

        return strategies;
    },

    async fetchVotesForPolitician(sq_candidato: string, ano?: number, uf?: string, nm_ue?: string): Promise<any[]> {
        if (!sq_candidato) return [];

        const votesRef = collection(db, VOTES_COLLECTION);
        const sqStr = String(sq_candidato);
        const sqNum = Number(sq_candidato);

        try {
            console.log(`[fetchVotesForPolitician] Buscando votos para: ${sq_candidato}, Ano: ${ano}, UF: ${uf}`);

            // Base query with politician ID
            let q = query(votesRef, where('sq_candidato', '==', sqStr));

            // Optional filters
            if (ano) {
                // Try both string and number for year
                q = query(q, where('ano_eleicao', 'in', [String(ano), Number(ano)]));
            }
            if (uf) {
                q = query(q, where('sg_uf', '==', uf.toUpperCase()));
            }
            if (nm_ue) {
                // Tenta filtrar por município (nm_ue ou NM_MUNICIPIO no TSE)
                q = query(q, where('nm_ue', '==', nm_ue.toUpperCase()));
            }

            let snap = await getDocs(q);
            let results = snap.docs.map(d => ({ id: d.id, ...d.data() } as any));

            // Fallback for different field naming (uppercase or numeric ID)
            if (results.length === 0) {
                // If first query fails, try numeric ID or uppercase field
                const secondaryQueries = [];

                if (!isNaN(sqNum)) {
                    let q2 = query(votesRef, where('sq_candidato', '==', sqNum));
                    if (ano) q2 = query(q2, where('ano_eleicao', 'in', [String(ano), Number(ano)]));
                    if (uf) q2 = query(q2, where('sg_uf', '==', uf.toUpperCase()));
                    secondaryQueries.push(getDocs(q2));
                }

                let q3 = query(votesRef, where('SQ_CANDIDATO', 'in', [sqStr, sqNum]));
                if (ano) q3 = query(q3, where('ANO_ELEICAO', 'in', [String(ano), Number(ano)]));
                if (uf) q3 = query(q3, where('SG_UF', '==', uf.toUpperCase()));
                secondaryQueries.push(getDocs(q3));

                const secondarySnaps = await Promise.all(secondaryQueries);
                secondarySnaps.forEach(s => {
                    s.forEach(doc => {
                        results.push({ id: doc.id, ...doc.data() });
                    });
                });
            }

            console.log(`[fetchVotesForPolitician] Resultados encontrados: ${results.length}`);
            return results;
        } catch (error) {
            console.error(`[fetchVotesForPolitician] Erro ao buscar votos:`, error);
            return [];
        }
    }
};
