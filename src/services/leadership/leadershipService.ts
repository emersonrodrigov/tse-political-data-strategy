import { db } from '../firebase/config';
import { doc, setDoc, updateDoc, collection, getDocs, query, where, orderBy, deleteDoc } from 'firebase/firestore';

export interface LeadershipGoal {
    voterTarget: number;
    visitTarget: number;
    callTarget: number;
    deadline?: number;
}

export interface LeadershipStats {
    votersCaptured: number;
    visitsDone: number;
    callsDone: number;
    loyaltyScore: number; // 0-100
}

export interface Leadership {
    id?: string;
    userId: string;
    name: string;
    phone?: string;
    email?: string;
    birthDate?: string;
    cep?: string;
    address?: string;
    addressNumber?: string;
    neighborhood?: string;
    city?: string;
    state?: string;
    role?: string;
    type?: string;
    photoUrl?: string;
    notes?: string;
    coordinatorId?: string;
    base44Id?: string;

    // Novas métricas estratégicas
    goals?: LeadershipGoal;
    stats?: LeadershipStats;
    radarLevel?: 'critical' | 'warning' | 'stable';
    lastEngagement?: number; // Timestamp do último atendimento/contato

    createdAt: number;
    updatedAt?: number;
}

const LEADERSHIP_COLLECTION = 'liderancas';

export const leadershipService = {
    async createLeadership(leadership: Omit<Leadership, 'id' | 'createdAt'>): Promise<string> {
        const leadershipRef = doc(collection(db, LEADERSHIP_COLLECTION));
        const id = leadershipRef.id;

        const data = {
            ...leadership,
            id,
            createdAt: Date.now()
        };

        await setDoc(leadershipRef, data);
        return id;
    },

    async updateLeadership(id: string, leadership: Partial<Leadership>): Promise<void> {
        const docRef = doc(db, LEADERSHIP_COLLECTION, id);
        await updateDoc(docRef, {
            ...leadership,
            updatedAt: Date.now()
        });
    },

    async deleteLeadership(id: string): Promise<void> {
        const docRef = doc(db, LEADERSHIP_COLLECTION, id);
        await deleteDoc(docRef);
    },

    async listUserLeaderships(userId: string): Promise<Leadership[]> {
        const q = query(
            collection(db, LEADERSHIP_COLLECTION),
            where('userId', '==', userId),
            orderBy('name', 'asc')
        );
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => doc.data() as Leadership);
    }
};
