import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Target, TrendingUp, AlertTriangle, Clock, Plus, Search, Filter, MessageCircle, Send, ChevronRight, MapPin, User, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../services/auth/AuthContext';
import { goalService } from '../../services/goals/goalService';
import { leadershipService, type Leadership } from '../../services/leadership/leadershipService';
import { FeedbackModal } from '../../components/permissions/ui/FeedbackModal';
import type { Goal, GoalInsight } from '../../types/goals';
import { GoalFormModal } from './GoalFormModal';

export const GoalManager = () => {
    const { user } = useAuth();
    const [goals, setGoals] = useState<Goal[]>([]);
    const [leaders, setLeaders] = useState<Leadership[]>([]);
    const [loading, setLoading] = useState(true);
    const [isAddingGoal, setIsAddingGoal] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [feedback, setFeedback] = useState<{ isOpen: boolean; type: 'success' | 'error'; title: string; message: string } | null>(null);
    const [insight, setInsight] = useState<GoalInsight | null>(null);

    useEffect(() => {
        if (!user) return;
        const loadData = async () => {
            try {
                const [userGoals, userLeaders] = await Promise.all([
                    goalService.listUserGoals(user.uid),
                    leadershipService.listUserLeaderships(user.uid)
                ]);
                setGoals(userGoals);
                setLeaders(userLeaders);

                const insights = await goalService.getGoalInsights(userGoals);
                setInsight(insights);
            } catch (error) {
                console.error('[GoalManager] Error loading data:', error);
            } finally {
                setLoading(false);
            }
        };
        loadData();
    }, [user]);



    const filteredGoals = useMemo(() => {
        return goals
            .filter(g =>
                g.titulo.toLowerCase().includes(searchTerm.toLowerCase()) ||
                g.lideranca_nome.toLowerCase().includes(searchTerm.toLowerCase())
            )
            .sort((a, b) => b.ultima_atualizacao - a.ultima_atualizacao);
    }, [goals, searchTerm]);

    if (loading) {
        return (
            <div className="flex items-center justify-center p-20">
                <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}>
                    <TrendingUp className="text-blue-600" size={40} />
                </motion.div>
            </div>
        );
    }

    return (
        <div className="p-8 space-y-12">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 uppercase tracking-tight">Metas das Lideranças</h1>
                    <p className="text-sm font-bold text-slate-400 uppercase tracking-widest mt-1">Acompanhamento e Performance da Equipe</p>
                </div>
                <button
                    onClick={() => setIsAddingGoal(true)}
                    className="flex items-center gap-3 bg-blue-600 text-white px-8 py-4 rounded-[1.5rem] font-black text-xs uppercase tracking-widest hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/30 active:scale-95"
                >
                    <Plus size={18} />
                    Nova Meta por Liderança
                </button>
            </div>

            {/* Resumo Executivo */}
            {insight && (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40">
                        <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 mb-4">
                            <Target size={24} />
                        </div>
                        <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Metas Totais</span>
                        <span className="text-3xl font-black text-slate-900 tracking-tighter">{insight.summary.total}</span>
                    </div>
                    <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40">
                        <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 mb-4">
                            <CheckCircle2 size={24} />
                        </div>
                        <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Concluídas</span>
                        <span className="text-3xl font-black text-emerald-600 tracking-tighter">{insight.summary.concluded}</span>
                    </div>
                    <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40">
                        <div className="w-12 h-12 bg-orange-50 rounded-2xl flex items-center justify-center text-orange-600 mb-4">
                            <AlertTriangle size={24} />
                        </div>
                        <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Em Risco</span>
                        <span className="text-3xl font-black text-orange-600 tracking-tighter">{insight.summary.atRisk}</span>
                    </div>
                    <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40">
                        <div className="w-12 h-12 bg-rose-50 rounded-2xl flex items-center justify-center text-rose-600 mb-4">
                            <Clock size={24} />
                        </div>
                        <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Atrasadas</span>
                        <span className="text-3xl font-black text-rose-600 tracking-tighter">{insight.summary.delayed}</span>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                {/* Main List */}
                <div className="lg:col-span-8 space-y-8">
                    {/* Search & Filter */}
                    <div className="flex gap-4">
                        <div className="flex-1 flex items-center gap-3 bg-white border border-slate-100 px-6 py-4 rounded-[1.5rem] shadow-md focus-within:ring-4 focus-within:ring-blue-100 transition-all">
                            <Search size={20} className="text-slate-400" />
                            <input
                                type="text"
                                placeholder="Buscar meta ou liderança..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="bg-transparent border-none outline-none w-full text-slate-700 font-bold"
                            />
                        </div>
                        <button className="p-4 bg-slate-50 border border-slate-100 rounded-[1.5rem] text-slate-400 hover:bg-white hover:text-blue-600 transition-all">
                            <Filter size={20} />
                        </button>
                    </div>

                    {/* Goals Grid */}
                    <div className="grid grid-cols-1 gap-4">
                        {filteredGoals.length === 0 ? (
                            <div className="py-20 bg-white rounded-[2.5rem] border border-dashed border-slate-200 flex flex-col items-center justify-center text-center">
                                <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-4 text-slate-300">
                                    <Target size={40} />
                                </div>
                                <h4 className="text-slate-900 font-black uppercase tracking-tight">Nenhuma meta encontrada</h4>
                                <p className="text-slate-400 text-sm mt-2 max-w-xs">
                                    Comece definindo objetivos para suas lideranças para acompanhar a performance.
                                </p>
                            </div>
                        ) : filteredGoals.map(goal => {
                            const prog = Math.min(100, Math.round((goal.valor_atual / goal.valor_alvo) * 100));
                            return (
                                <motion.div
                                    layout
                                    key={goal.id}
                                    className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-xl hover:shadow-slate-200/60 transition-all group"
                                >
                                    <div className="flex justify-between items-start mb-6">
                                        <div className="flex items-center gap-4">
                                            <div className={`p-3 rounded-2xl ${goal.status === 'atrasada' ? 'bg-rose-50 text-rose-600' :
                                                goal.status === 'em_risco' ? 'bg-orange-50 text-orange-600' :
                                                    goal.status === 'concluida' ? 'bg-emerald-50 text-emerald-600' :
                                                        'bg-blue-50 text-blue-600'
                                                }`}>
                                                <Target size={20} />
                                            </div>
                                            <div>
                                                <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight">{goal.titulo}</h3>
                                                <div className="flex items-center gap-3 mt-1">
                                                    <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest flex items-center gap-1">
                                                        <User size={10} /> {goal.lideranca_nome}
                                                    </span>
                                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
                                                        <MapPin size={10} /> {goal.regiao}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className={`text-[9px] font-black px-3 py-1.5 rounded-xl uppercase tracking-widest border ${goal.prioridade === 'alta' ? 'bg-rose-50 text-rose-600 border-rose-100' :
                                                goal.prioridade === 'média' ? 'bg-orange-50 text-orange-600 border-orange-100' :
                                                    'bg-slate-50 text-slate-600 border-slate-100'
                                                }`}>
                                                {goal.prioridade}
                                            </span>
                                            <span className={`text-[9px] font-black px-3 py-1.5 rounded-xl uppercase tracking-widest ${goal.status === 'atrasada' ? 'bg-rose-600 text-white' :
                                                goal.status === 'em_risco' ? 'bg-orange-500 text-white' :
                                                    goal.status === 'concluida' ? 'bg-emerald-600 text-white' :
                                                        'bg-blue-600 text-white'
                                                }`}>
                                                {goal.status.replace('_', ' ')}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <div className="flex justify-between items-end">
                                            <div>
                                                <span className="text-2xl font-black text-slate-900">{goal.valor_atual}</span>
                                                <span className="text-sm font-bold text-slate-400 ml-1">/ {goal.valor_alvo} {goal.unidade}</span>
                                            </div>
                                            <span className="text-[11px] font-black text-slate-900 uppercase tracking-widest">{prog}%</span>
                                        </div>
                                        <div className="h-3 bg-slate-50 rounded-full overflow-hidden border border-slate-100">
                                            <motion.div
                                                initial={{ width: 0 }}
                                                animate={{ width: `${prog}%` }}
                                                className={`h-full rounded-full ${goal.status === 'atrasada' ? 'bg-rose-500' :
                                                    goal.status === 'em_risco' ? 'bg-orange-500' :
                                                        goal.status === 'concluida' ? 'bg-emerald-500' :
                                                            'bg-blue-500'
                                                    }`}
                                            />
                                        </div>
                                    </div>

                                    <div className="mt-6 pt-6 border-t border-slate-50 flex justify-between items-center">
                                        <div className="flex items-center gap-4">
                                            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                                                Periodicidade: <span className="text-slate-900 font-black">{goal.periodicidade}</span>
                                            </div>
                                            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                                                Fim: <span className="text-slate-900 font-black">{new Date(goal.fim).toLocaleDateString()}</span>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <button className="p-2 hover:bg-blue-50 text-blue-600 rounded-xl transition-colors">
                                                <MessageCircle size={18} />
                                            </button>
                                            <button className="p-2 hover:bg-blue-50 text-blue-600 rounded-xl transition-colors">
                                                <ChevronRight size={18} />
                                            </button>
                                        </div>
                                    </div>
                                </motion.div>
                            );
                        })}
                    </div>
                </div>

                {/* Sidebar: Alerts & Reminders */}
                <div className="lg:col-span-4 space-y-8">
                    {/* Alertas Imediatos */}
                    <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white shadow-2xl relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-8 opacity-10">
                            <AlertTriangle size={120} />
                        </div>
                        <div className="relative z-10">
                            <div className="flex items-center gap-3 mb-8">
                                <div className="p-2 bg-rose-500/20 rounded-xl text-rose-400">
                                    <AlertTriangle size={20} />
                                </div>
                                <h3 className="text-lg font-black uppercase tracking-tight text-white">Top 5 Alertas</h3>
                            </div>
                            <div className="space-y-4">
                                {insight?.alerts.slice(0, 5).map((alert, i) => (
                                    <div key={i} className="bg-white/5 border border-white/10 p-4 rounded-2xl hover:bg-white/10 transition-all cursor-pointer">
                                        <p className="text-[10px] font-black text-rose-400 uppercase tracking-[0.2em] mb-1">{alert.leaderName}</p>
                                        <p className="text-xs font-bold text-slate-300 leading-relaxed">{alert.reason}</p>
                                    </div>
                                ))}
                                {insight?.alerts.length === 0 && (
                                    <p className="text-xs text-slate-500 italic">Nenhum alerta crítico no momento.</p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Pacote de Avisos Recorrentes */}
                    <div className="bg-white rounded-[2.5rem] p-8 border border-slate-100 shadow-xl shadow-slate-200/40">
                        <div className="flex items-center gap-3 mb-8">
                            <div className="p-2 bg-blue-50 rounded-xl text-blue-600">
                                <MessageCircle size={20} />
                            </div>
                            <h3 className="text-lg font-black uppercase tracking-tight text-slate-900">Avisos Recorrentes</h3>
                        </div>
                        <div className="space-y-6">
                            {insight?.reminders.map((rem, i) => (
                                <div key={i} className="relative pl-6 border-l-2 border-blue-50 space-y-2">
                                    <div className="absolute -left-[5px] top-0 w-2 h-2 rounded-full bg-blue-400" />
                                    <div className="flex justify-between items-start">
                                        <span className="text-[9px] font-black text-blue-600 uppercase tracking-widest">{rem.when}</span>
                                        <span className="text-[9px] font-black text-slate-400 bg-slate-50 px-2 py-0.5 rounded-lg uppercase">{rem.motive}</span>
                                    </div>
                                    <p className="text-xs font-bold text-slate-900 leading-relaxed">
                                        Para <span className="text-blue-600">{rem.who}</span>: "{rem.message}"
                                    </p>
                                    <button className="flex items-center gap-2 text-[9px] font-black text-blue-600 uppercase tracking-[0.2em] hover:translate-x-1 transition-transform">
                                        <Send size={10} /> Agendar Agora
                                    </button>
                                </div>
                            ))}
                            {insight?.reminders.length === 0 && (
                                <p className="text-xs text-slate-400 italic">Nenhum aviso pendente.</p>
                            )}
                        </div>
                        <div className="mt-8 p-4 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                            <p className="text-[10px] font-bold text-slate-400 text-center uppercase tracking-widest leading-relaxed">
                                Próxima sincronização automática via <br /><span className="text-blue-600">Cloud Functions</span> em 12h
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Modal de Criação */}
            <GoalFormModal
                isOpen={isAddingGoal}
                onClose={() => setIsAddingGoal(false)}
                onSuccess={async () => {
                    if (user) {
                        const updatedGoals = await goalService.listUserGoals(user.uid);
                        setGoals(updatedGoals);
                        setInsight(await goalService.getGoalInsights(updatedGoals));
                        setFeedback({
                            isOpen: true,
                            type: 'success',
                            title: 'Meta registrada!',
                            message: 'A meta foi salva e já está disponível para acompanhamento.'
                        });
                    }
                }}
                userId={user?.uid || ''}
                leaders={leaders}
            />

            {feedback && (
                <FeedbackModal
                    isOpen={feedback.isOpen}
                    onClose={() => setFeedback(null)}
                    type={feedback.type}
                    title={feedback.title}
                    message={feedback.message}
                />
            )}
        </div>
    );
};
