import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Target, AlertCircle } from 'lucide-react';
import { goalService } from '../../services/goals/goalService';
import type { Goal, GoalCategory, GoalPeriodicity, GoalStatus, GoalPriority, GoalUnit } from '../../types/goals';
import type { Leadership } from '../../services/leadership/leadershipService';

interface GoalFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    userId: string;
    leaders: Leadership[];
    initialData?: Partial<Goal>;
}

export const GoalFormModal = ({ isOpen, onClose, onSuccess, userId, leaders, initialData }: GoalFormModalProps) => {
    const [newGoal, setNewGoal] = useState<Partial<Goal>>({
        categoria: 'captação',
        periodicidade: 'semanal',
        status: 'planejada',
        prioridade: 'média',
        unidade: 'pessoas',
        valor_atual: 0,
        valor_alvo: 10,
        inicio: Date.now(),
        fim: Date.now() + 30 * 24 * 60 * 60 * 1000,
        ...initialData
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Helpers para converter timestamp para string de data do input e vice-versa
    const toInputDate = (ts?: number) => {
        if (!ts) return '';
        const date = new Date(ts);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    const fromInputDate = (val: string) => {
        if (!val) return Date.now();
        // Adicionando hora local para evitar problemas de timezone
        const [y, m, d] = val.split('-').map(Number);
        return new Date(y, m - 1, d).getTime();
    };

    const handleSaveGoal = async () => {
        setError(null);

        if (!userId) {
            setError("Sua sessão expirou. Recarregue a página.");
            return;
        }

        if (!newGoal.lideranca_id) {
            setError("Selecione um membro da equipe para esta meta.");
            return;
        }

        if (!newGoal.titulo || newGoal.titulo.trim().length < 3) {
            setError("O título da meta deve ter pelo menos 3 caracteres.");
            return;
        }

        setLoading(true);
        const selectedLeader = leaders.find(l => l.id === newGoal.lideranca_id);

        const goalData: Goal = {
            userId: userId,
            lideranca_id: newGoal.lideranca_id,
            lideranca_nome: selectedLeader?.name || newGoal.lideranca_nome || 'Liderança',
            titulo: newGoal.titulo.trim(),
            categoria: (newGoal.categoria as GoalCategory) || 'captação',
            periodicidade: (newGoal.periodicidade as GoalPeriodicity) || 'semanal',
            inicio: newGoal.inicio || Date.now(),
            fim: newGoal.fim || (Date.now() + 7 * 24 * 60 * 60 * 1000),
            valor_alvo: Number(newGoal.valor_alvo),
            valor_atual: Number(newGoal.valor_atual || 0),
            status: (newGoal.status as GoalStatus) || 'planejada',
            prioridade: (newGoal.prioridade as GoalPriority) || 'média',
            unidade: (newGoal.unidade as GoalUnit) || 'pessoas',
            responsavel: newGoal.responsavel || selectedLeader?.name || '',
            ultima_atualizacao: Date.now(),
            descricao: newGoal.descricao || '',
            regiao: newGoal.regiao || selectedLeader?.city || selectedLeader?.neighborhood || ''
        };

        try {
            await goalService.saveGoal(goalData);
            onSuccess();
            onClose();
        } catch (err: any) {
            console.error('[GoalFormModal] Error saving goal:', err);
            setError(err.message || "Erro de conexão com o banco de dados.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="bg-white w-full max-w-2xl rounded-[3rem] shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[90vh]"
                    >
                        <div className="p-8 border-b border-slate-50 bg-slate-50/50 flex justify-between items-center">
                            <div>
                                <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tight">Definir Nova Meta</h3>
                                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Vincule um objetivo a uma liderança</p>
                            </div>
                            <button onClick={onClose} className="p-3 hover:bg-white rounded-2xl transition-colors text-slate-400">
                                <X size={24} />
                            </button>
                        </div>

                        <div className="p-8 overflow-y-auto custom-scrollbar space-y-8">
                            {error && (
                                <motion.div
                                    initial={{ opacity: 0, y: -10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="p-4 bg-red-50 border-2 border-red-100 rounded-2xl text-red-600 text-[10px] font-black uppercase tracking-widest flex items-center gap-3"
                                >
                                    <AlertCircle size={18} />
                                    {error}
                                </motion.div>
                            )}

                            {/* Liderança Select */}
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Vincular a Liderança *</label>
                                <select
                                    value={newGoal.lideranca_id || ''}
                                    onChange={(e) => setNewGoal({ ...newGoal, lideranca_id: e.target.value })}
                                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-base font-bold text-slate-700 outline-none focus:bg-white focus:border-blue-400 transition-all shadow-inner appearance-none"
                                >
                                    <option value="">Selecione um Membro da Equipe</option>
                                    {leaders.map(l => (
                                        <option key={l.id} value={l.id}>{l.name} ({l.city || l.neighborhood || 'Região não definida'})</option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Título da Meta *</label>
                                    <input
                                        type="text"
                                        placeholder="Ex: 50 Cadastros na Vila Nova"
                                        value={newGoal.titulo || ''}
                                        onChange={(e) => setNewGoal({ ...newGoal, titulo: e.target.value })}
                                        className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-base font-bold text-slate-700 outline-none focus:bg-white focus:border-blue-400 transition-all shadow-inner"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Categoria *</label>
                                    <select
                                        value={newGoal.categoria}
                                        onChange={(e) => setNewGoal({ ...newGoal, categoria: e.target.value as GoalCategory })}
                                        className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-base font-bold text-slate-700 outline-none focus:bg-white focus:border-blue-400 transition-all shadow-inner appearance-none"
                                    >
                                        <option value="captação">Captação / Cadastro</option>
                                        <option value="atendimento">Atendimento</option>
                                        <option value="engajamento">Engajamento</option>
                                        <option value="eventos">Eventos</option>
                                        <option value="territorial">Territorial</option>
                                        <option value="comunicação">Comunicação</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Valor Alvo *</label>
                                    <input
                                        type="number"
                                        value={newGoal.valor_alvo || ''}
                                        onChange={(e) => setNewGoal({ ...newGoal, valor_alvo: Number(e.target.value) })}
                                        className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-base font-bold text-slate-700 outline-none focus:bg-white focus:border-blue-400 transition-all shadow-inner"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Unidade *</label>
                                    <select
                                        value={newGoal.unidade}
                                        onChange={(e) => setNewGoal({ ...newGoal, unidade: e.target.value as GoalUnit })}
                                        className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-base font-bold text-slate-700 outline-none focus:bg-white focus:border-blue-400 transition-all shadow-inner appearance-none"
                                    >
                                        <option value="pessoas">Pessoas / Cadastros</option>
                                        <option value="atendimentos">Atendimentos</option>
                                        <option value="eventos">Eventos</option>
                                        <option value="visitas">Visitas</option>
                                        <option value="%">% Percentual</option>
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Periodicidade *</label>
                                    <select
                                        value={newGoal.periodicidade}
                                        onChange={(e) => setNewGoal({ ...newGoal, periodicidade: e.target.value as GoalPeriodicity })}
                                        className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-base font-bold text-slate-700 outline-none focus:bg-white focus:border-blue-400 transition-all shadow-inner appearance-none"
                                    >
                                        <option value="semanal">Semanal</option>
                                        <option value="quinzenal">Quinzenal</option>
                                        <option value="mensal">Mensal</option>
                                        <option value="trimestral">Trimestral</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Data Início</label>
                                    <input
                                        type="date"
                                        value={toInputDate(newGoal.inicio)}
                                        onChange={(e) => setNewGoal({ ...newGoal, inicio: fromInputDate(e.target.value) })}
                                        className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-base font-bold text-slate-700 outline-none focus:bg-white focus:border-blue-400 transition-all shadow-inner"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Data Fim *</label>
                                    <input
                                        type="date"
                                        value={toInputDate(newGoal.fim)}
                                        onChange={(e) => setNewGoal({ ...newGoal, fim: fromInputDate(e.target.value) })}
                                        className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-base font-bold text-slate-700 outline-none focus:bg-white focus:border-blue-400 transition-all shadow-inner"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="p-8 border-t border-slate-50 bg-slate-50/50 flex justify-end">
                            <button
                                onClick={handleSaveGoal}
                                disabled={loading}
                                className="px-12 py-4 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/20 disabled:opacity-50 flex items-center gap-3"
                            >
                                {loading ? (
                                    <>
                                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                        Ativando Meta...
                                    </>
                                ) : (
                                    <>
                                        <Target size={16} />
                                        Confirmar e Ativar Meta
                                    </>
                                )}
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

