import { db } from '../firebase/config';
import { doc, setDoc, updateDoc, collection, getDocs, query, where } from 'firebase/firestore';
import type { Goal, GoalInsight } from '../../types/goals';

const GOALS_COLLECTION = 'metas_lideranca';

export const goalService = {
    async saveGoal(goal: Goal): Promise<string> {
        const goalRef = goal.id ? doc(db, GOALS_COLLECTION, goal.id) : doc(collection(db, GOALS_COLLECTION));
        const id = goalRef.id;

        const data = {
            ...goal,
            id,
            ultima_atualizacao: Date.now()
        };

        await setDoc(goalRef, data);
        return id;
    },

    async updateGoal(id: string, data: Partial<Goal>): Promise<void> {
        const docRef = doc(db, GOALS_COLLECTION, id);
        await updateDoc(docRef, {
            ...data,
            ultima_atualizacao: Date.now()
        });
    },

    async listUserGoals(userId: string): Promise<Goal[]> {
        const q = query(
            collection(db, GOALS_COLLECTION),
            where('userId', '==', userId)
        );
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => doc.data() as Goal);
    },

    async getGoalInsights(goals: Goal[]): Promise<GoalInsight> {
        const now = Date.now();
        const summary = {
            total: goals.length,
            concluded: 0,
            atRisk: 0,
            delayed: 0
        };

        const alerts: GoalInsight['alerts'] = [];
        const reminders: GoalInsight['reminders'] = [];

        goals.forEach(goal => {
            const progress = (goal.valor_atual / (goal.valor_alvo || 1)) * 100;
            const isOverdue = goal.fim < now;

            if (progress >= 100 || goal.status === 'concluida') {
                summary.concluded++;
            } else if (isOverdue) {
                summary.delayed++;
                alerts.push({
                    goalId: goal.id!,
                    leaderName: goal.lideranca_nome,
                    reason: `Prazo vencido (${Math.round(progress)}% concluído)`,
                    severity: 'high'
                });
            } else if (goal.status === 'em_risco') {
                summary.atRisk++;
                alerts.push({
                    goalId: goal.id!,
                    leaderName: goal.lideranca_nome,
                    reason: 'Ritmo abaixo do esperado para o prazo',
                    severity: 'medium'
                });
            }

            // Generate "Simulated" Reminders
            if (goal.status !== 'concluida') {
                if (goal.ultima_atualizacao < now - (1000 * 60 * 60 * 24 * 3)) { // 3 days without update
                    reminders.push({
                        when: 'Toda segunda 09:00',
                        who: goal.lideranca_nome,
                        message: `Olá ${goal.lideranca_nome}, sua meta "${goal.titulo}" não recebe atualizações há 3 dias. Como está o progresso?`,
                        motive: 'Sem atualização recente'
                    });
                }
            }
        });

        return { summary, alerts, reminders };
    }
};
