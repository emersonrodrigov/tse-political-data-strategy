export type GoalCategory = 'captação' | 'engajamento' | 'eventos' | 'territorial' | 'atendimento' | 'comunicação' | 'outro';
export type GoalPeriodicity = 'semanal' | 'quinzenal' | 'mensal' | 'trimestral';
export type GoalStatus = 'planejada' | 'em_andamento' | 'em_risco' | 'atrasada' | 'concluida';
export type GoalPriority = 'baixa' | 'média' | 'alta';
export type GoalUnit = 'pessoas' | 'eventos' | 'atendimentos' | 'visitas' | '%' | 'outro';

export interface Goal {
    id?: string;
    userId: string;
    lideranca_id: string;
    lideranca_nome: string;
    regiao?: string; // cidade/bairro/zona
    titulo: string;
    descricao?: string;
    categoria: GoalCategory;
    periodicidade: GoalPeriodicity;
    inicio: number; // timestamp
    fim: number; // timestamp
    valor_alvo: number;
    unidade: GoalUnit;
    valor_atual: number;
    status: GoalStatus;
    prioridade: GoalPriority;
    responsavel: string;
    ultima_atualizacao: number;
    observacoes?: string;
}

export interface GoalInsight {
    summary: {
        total: number;
        concluded: number;
        atRisk: number;
        delayed: number;
    };
    alerts: Array<{
        goalId: string;
        leaderName: string;
        reason: string;
        severity: 'high' | 'medium' | 'low';
    }>;
    reminders: Array<{
        when: string;
        who: string;
        message: string;
        motive: string;
    }>;
}
