import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Users,
    Target,
    AlertCircle,
    Clock,
    Search,
    Filter,
    MessageCircle,
    ArrowUpRight,
    UserPlus,
    Activity,
    Radar,
    MapPin,
    Zap,
    ChevronRight,
    BrainCircuit,
    Sparkles,
    X
} from 'lucide-react';
import { useAuth } from '../../services/auth/AuthContext';
import { leadershipService, type Leadership } from '../../services/leadership/leadershipService';
import { LeadershipActionModal } from './LeadershipActionModal';
import { base44Service } from '../../services/base44/base44Service';
import { userService } from '../../services/user/userService';
import type { UserProfile } from '../../types/user';
import { chatService } from '../../services/ia/chatService';

export const LeadershipRadar = () => {
    const { user } = useAuth();
    const [leaders, setLeaders] = useState<Leadership[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterLevel, setFilterLevel] = useState<'all' | 'critical' | 'warning' | 'stable'>('all');
    const [profile, setProfile] = useState<UserProfile | null>(null);

    // Action Modal State
    const [selectedLeader, setSelectedLeader] = useState<Leadership | null>(null);
    const [isActionModalOpen, setIsActionModalOpen] = useState(false);
    const [initialModalTab, setInitialModalTab] = useState<'goals' | 'message' | 'engagement'>('goals');

    // AI States
    const [isAiLoading, setIsAiLoading] = useState(false);
    const [aiInsight, setAiInsight] = useState<string | null>(null);
    const [isAiModalOpen, setIsAiModalOpen] = useState(false);

    const loadData = async () => {
        if (!user) return;
        setLoading(true);
        try {
            const [data, userProfile] = await Promise.all([
                leadershipService.listUserLeaderships(user.uid),
                userService.getUserProfile(user.uid)
            ]);

            setProfile(userProfile);
            let enrichedLeaders = [...data];

            if (userProfile) {
                const { voterCounts, attendanceCounts, photoUrls, metas } = await base44Service.getBase44Summary(userProfile);

                enrichedLeaders = data.map(leader => {
                    const b44voters = voterCounts[leader.base44Id || ''] || voterCounts[leader.name.toLowerCase().trim()] || 0;
                    const b44attendance = attendanceCounts[leader.base44Id || ''] || attendanceCounts[leader.name.toLowerCase().trim()] || 0;
                    const b44Meta = metas[leader.base44Id || ''];

                    return {
                        ...leader,
                        photoUrl: leader.photoUrl || photoUrls[leader.base44Id || ''] || photoUrls[leader.name.toLowerCase().trim()],
                        stats: {
                            ...(leader.stats || { callsDone: 0, loyaltyScore: 0 }),
                            votersCaptured: b44voters,
                            visitsDone: b44attendance
                        },
                        goals: {
                            ...(leader.goals || { voterTarget: 0, visitTarget: 0, callTarget: 0 }),
                            voterTarget: b44Meta?.cadastros ?? leader.goals?.voterTarget ?? 0,
                            visitTarget: b44Meta?.atendimentos ?? leader.goals?.visitTarget ?? 0
                        }
                    };
                });
            }

            setLeaders(enrichedLeaders);
        } catch (error) {
            console.error('[LeadershipRadar] Error loading leaders:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, [user]);

    const stats = useMemo(() => {
        const total = leaders.length;
        const critical = leaders.filter(l => l.radarLevel === 'critical').length;
        const warning = leaders.filter(l => l.radarLevel === 'warning').length;
        const stable = leaders.filter(l => l.radarLevel === 'stable').length;
        const totalVoters = leaders.reduce((acc, curr) => acc + (curr.stats?.votersCaptured || 0), 0);
        const totalTarget = leaders.reduce((acc, curr) => acc + (curr.goals?.voterTarget || 0), 0);
        const globalProgress = totalTarget > 0 ? (totalVoters / totalTarget) * 100 : 0;

        return { total, critical, warning, stable, totalVoters, totalTarget, globalProgress };
    }, [leaders]);

    const filteredLeaders = useMemo(() => {
        return leaders
            .filter(l => {
                const matchesSearch = l.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    (l.neighborhood || '').toLowerCase().includes(searchTerm.toLowerCase());
                const matchesFilter = filterLevel === 'all' || l.radarLevel === filterLevel;
                return matchesSearch && matchesFilter;
            })
            .sort((a, b) => {
                const order = { critical: 0, warning: 1, stable: 2, undefined: 3 };
                const aVal = order[a.radarLevel || 'undefined'] as number;
                const bVal = order[b.radarLevel || 'undefined'] as number;
                return aVal - bVal;
            });
    }, [leaders, searchTerm, filterLevel]);

    const handleOpenAction = (leader: Leadership, tab: 'goals' | 'message' | 'engagement' = 'goals') => {
        setSelectedLeader(leader);
        setInitialModalTab(tab);
        setIsActionModalOpen(true);
    };
    const handleGenerateAiInsight = async () => {
        setIsAiLoading(true);
        setIsAiModalOpen(true);
        try {
            const context = {
                bloco_1_perfil: {
                    objetivo: "Análise de performance da rede de lideranças",
                    total_lideres: leaders.length
                },
                bloco_4_liderancas: {
                    ranking: leaders.slice(0, 10).map(l => ({
                        nome: l.name,
                        bairro: l.neighborhood,
                        votos_captados: l.stats?.votersCaptured || 0,
                        meta: l.goals?.voterTarget || 0,
                        atendimentos: l.stats?.visitsDone || 0
                    }))
                },
                bloco_historico: {
                    stats_globais: stats
                }
            };

            const prompt = `Analise a performance desta rede de lideranças. 
            Identifique quem são os 'Top Performers' e quem precisa de suporte urgente (Críticos). 
            Gere uma tabela HTML formatada e bullets com 3 ações práticas imediatas para o gestor.`;

            const insight = await chatService.generateInsight(prompt, context);
            setAiInsight(insight);
        } catch (error) {
            console.error('Error generating AI insight:', error);
            setAiInsight('Falha ao gerar inteligência. Tente novamente.');
        } finally {
            setIsAiLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex h-full items-center justify-center">
                <div className="flex flex-col items-center">
                    <motion.div
                        animate={{ rotate: [0, 180, 360], opacity: [0.5, 1, 0.5] }}
                        transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
                        className="w-12 h-12 border-2 border-blue-100 border-t-blue-600 rounded-full mb-6"
                    />
                    <p className="text-[10px] font-extrabold text-slate-900 uppercase tracking-[0.3em]">Sincronizando Radar</p>
                    <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-2">Hub Gabinete - IA</p>
                </div>
            </div>
        );
    }

    return (
        <div className="p-8 h-full overflow-y-auto space-y-12">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div className="space-y-1">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-slate-900 rounded-2xl text-blue-400 shadow-xl overflow-hidden relative group">
                            <motion.div
                                animate={{ rotate: 360 }}
                                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                                className="absolute inset-0 bg-gradient-to-br from-blue-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"
                            />
                            <Radar size={20} className="relative z-10" />
                        </div>
                        <h1 className="text-4xl font-black text-slate-900 uppercase tracking-tighter">Radar de Liderança</h1>
                    </div>
                    <div className="flex items-center gap-2 pl-1">
                        <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">IA Monitoring • Hub Gabinete - IA</p>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        onClick={() => {
                            base44Service.invalidateCache();
                            loadData();
                        }}
                        disabled={loading}
                        className="flex items-center gap-2 bg-indigo-50 border-2 border-indigo-100 px-6 py-3.5 rounded-2xl font-black text-[10px] uppercase tracking-widest text-indigo-600 hover:bg-indigo-100 transition-all active:scale-95 shadow-lg shadow-indigo-200/20 disabled:opacity-50"
                    >
                        <Zap size={14} className={loading ? 'animate-pulse' : ''} />
                        {loading ? 'Sincronizando...' : 'Sincronizar com Hub Gabinete - IA'}
                    </button>
                    <button className="flex items-center gap-2 bg-white border-2 border-slate-100 px-6 py-3.5 rounded-2xl font-black text-[10px] uppercase tracking-widest text-slate-600 hover:bg-slate-50 transition-all active:scale-95 shadow-lg shadow-slate-200/20">
                        <Filter size={14} /> Filtros Avançados
                    </button>
                    <button className="flex items-center gap-2 bg-blue-600 text-white px-8 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-blue-700 transition-all active:scale-95 shadow-xl shadow-blue-500/30">
                        <UserPlus size={16} /> Nova Liderança
                    </button>
                </div>
            </div>

            {/* KPI Section */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {[
                    { label: 'Total Lideranças', value: stats.total, icon: Users, color: 'blue' },
                    { label: 'Captação Global', value: stats.totalVoters.toLocaleString(), icon: Target, color: 'emerald', sub: `${stats.globalProgress.toFixed(1)}% da meta` },
                    { label: 'Atenção Máxima', value: stats.critical, icon: AlertCircle, color: 'rose' },
                    { label: 'Em Monitoramento', value: stats.warning, icon: Activity, color: 'amber' }
                ].map((kpi, i) => (
                    <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.1 }}
                        className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 relative overflow-hidden group"
                    >
                        <div className={`absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity text-${kpi.color}-600`}>
                            <kpi.icon size={80} />
                        </div>
                        <div className={`w-12 h-12 bg-${kpi.color}-50 rounded-2xl flex items-center justify-center text-${kpi.color}-600 mb-4`}>
                            <kpi.icon size={22} />
                        </div>
                        <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{kpi.label}</span>
                        <div className="flex items-baseline gap-2">
                            <span className="text-3xl font-black text-slate-900 tracking-tighter">{kpi.value}</span>
                            {kpi.sub && <span className={`text-[9px] font-bold text-${kpi.color}-600 uppercase`}>{kpi.sub}</span>}
                        </div>
                    </motion.div>
                ))}
            </div>

            {/* Main Radar Card */}
            <div className="bg-white rounded-[3rem] border border-slate-100 shadow-2xl shadow-slate-200/50 overflow-hidden">
                <div className="p-8 border-b border-slate-50 flex flex-col md:flex-row justify-between items-center gap-6">
                    <div className="flex items-center gap-6 overflow-x-auto pb-2 md:pb-0 w-full md:w-auto">
                        {[
                            { id: 'all', label: 'Todas', count: stats.total },
                            { id: 'critical', label: 'Crítico', count: stats.critical },
                            { id: 'warning', label: 'Atenção', count: stats.warning },
                            { id: 'stable', label: 'Estável', count: stats.stable }
                        ].map(tab => (
                            <button
                                key={tab.id}
                                onClick={() => setFilterLevel(tab.id as any)}
                                className={`flex items-center gap-3 px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${filterLevel === tab.id ? 'bg-slate-900 text-white shadow-xl scale-105' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'}`}
                            >
                                {tab.label}
                                <span className={`w-5 h-5 rounded-lg flex items-center justify-center text-[9px] ${filterLevel === tab.id ? 'bg-white/20' : 'bg-slate-100'}`}>
                                    {tab.count}
                                </span>
                            </button>
                        ))}
                    </div>

                    <div className="w-full md:w-80 relative group">
                        <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-blue-500 transition-colors" size={18} />
                        <input
                            type="text"
                            placeholder="Buscar por nome ou bairro..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full bg-slate-50 border-2 border-transparent focus:border-blue-100 focus:bg-white px-14 py-4 rounded-2xl outline-none text-xs font-bold text-slate-700 transition-all"
                        />
                    </div>
                </div>

                <div className="p-2 overflow-x-auto">
                    <table className="w-full border-collapse">
                        <thead>
                            <tr className="text-left border-b border-slate-50">
                                <th className="p-8 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Radar / Captação</th>
                                <th className="p-8 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Cadastro / Meta</th>
                                <th className="p-8 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Atendimento / Meta</th>
                                <th className="p-8 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Último Contato</th>
                                <th className="p-8 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Ações Estratégicas</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            <AnimatePresence mode="popLayout">
                                {filteredLeaders.map((leader, idx) => {
                                    const progress = leader.goals?.voterTarget ? Math.min(100, (leader.stats?.votersCaptured || 0) / leader.goals.voterTarget * 100) : 0;
                                    const visitProgress = leader.goals?.visitTarget ? Math.min(100, (leader.stats?.visitsDone || 0) / leader.goals.visitTarget * 100) : 0;

                                    return (
                                        <motion.tr
                                            layout
                                            initial={{ opacity: 0, x: -20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            exit={{ opacity: 0, scale: 0.95 }}
                                            transition={{ delay: idx * 0.05 }}
                                            key={leader.id}
                                            className="group hover:bg-slate-50/50 transition-colors"
                                        >
                                            <td className="p-8">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-14 h-14 rounded-2xl bg-white border border-slate-100 shadow-md group-hover:shadow-xl transition-all overflow-hidden flex items-center justify-center relative">
                                                        {leader.photoUrl ? (
                                                            <img src={leader.photoUrl} className="w-full h-full object-cover" />
                                                        ) : (
                                                            <div className="w-full h-full bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
                                                                <Users className="text-slate-300" size={20} />
                                                            </div>
                                                        )}
                                                        <div className={`absolute bottom-0 right-0 w-3.5 h-3.5 border-2 border-white rounded-full ${leader.radarLevel === 'critical' ? 'bg-rose-500' :
                                                            leader.radarLevel === 'warning' ? 'bg-amber-500' :
                                                                'bg-emerald-500'
                                                            }`} />
                                                    </div>
                                                    <div>
                                                        <h4 className="text-sm font-black text-slate-900 leading-tight mb-1">{leader.name}</h4>
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-[9px] font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md uppercase tracking-widest">{leader.role || 'LIDERANÇA'}</span>
                                                            <span className="text-[9px] font-bold text-slate-400 flex items-center gap-1 uppercase">
                                                                <MapPin size={8} /> {leader.neighborhood || 'Região não definida'}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="p-8">
                                                <div className="space-y-3 min-w-[180px]">
                                                    <div className="flex justify-between items-end">
                                                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                                                            {leader.stats?.votersCaptured || 0} / {leader.goals?.voterTarget || 0}
                                                        </span>
                                                        <span className="text-[10px] font-black text-slate-900">{Math.round(progress)}%</span>
                                                    </div>
                                                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                                                        <motion.div
                                                            initial={{ width: 0 }}
                                                            animate={{ width: `${progress}%` }}
                                                            className={`h-full rounded-full ${leader.radarLevel === 'critical' ? 'bg-rose-500' :
                                                                leader.radarLevel === 'warning' ? 'bg-amber-500' :
                                                                    'bg-emerald-500'
                                                                }`}
                                                        />
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="p-8">
                                                <div className="space-y-3 min-w-[180px]">
                                                    <div className="flex justify-between items-end">
                                                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                                                            {leader.stats?.visitsDone || 0} / {leader.goals?.visitTarget || 0}
                                                        </span>
                                                        <span className="text-[10px] font-black text-slate-900">{Math.round(visitProgress)}%</span>
                                                    </div>
                                                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                                                        <motion.div
                                                            initial={{ width: 0 }}
                                                            animate={{ width: `${visitProgress}%` }}
                                                            className="h-full bg-indigo-500 rounded-full"
                                                        />
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="p-8">
                                                <div className="flex items-center gap-4">
                                                    <div className="p-2.5 bg-slate-50 group-hover:bg-white rounded-xl text-slate-400 group-hover:text-blue-500 transition-all border border-transparent group-hover:border-slate-100 group-hover:shadow-sm">
                                                        <Clock size={16} />
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] font-black text-slate-900 uppercase tracking-tight">
                                                            {leader.lastEngagement ? new Date(leader.lastEngagement).toLocaleDateString() : 'Aguardando Contato'}
                                                        </p>
                                                        <p className="text-[9px] font-bold text-slate-400 uppercase mt-0.5">
                                                            {leader.lastEngagement ? 'Último Atendimento' : 'Sem interações recentes'}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="p-8">
                                                <div className="flex items-center gap-3">
                                                    <button
                                                        onClick={() => handleOpenAction(leader)}
                                                        className="flex items-center gap-2 bg-slate-900 text-white px-5 py-3 rounded-2xl font-black text-[9px] uppercase tracking-widest hover:bg-blue-600 transition-all shadow-lg shadow-slate-200 active:scale-95 group"
                                                    >
                                                        <Zap size={14} className="group-hover:text-yellow-400 transition-colors" /> Gestão Estratégica
                                                        <ChevronRight size={12} className="opacity-40" />
                                                    </button>
                                                    <div className="flex items-center gap-1 ml-2">
                                                        <button
                                                            onClick={() => handleOpenAction(leader, 'message')}
                                                            className={`p-3 rounded-xl transition-all active:scale-90 ${leader.phone ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white shadow-sm' : 'bg-slate-50 text-slate-300 opacity-50 cursor-not-allowed'}`}
                                                        >
                                                            <MessageCircle size={14} />
                                                        </button>
                                                    </div>
                                                </div>
                                            </td>
                                        </motion.tr>
                                    );
                                })}
                            </AnimatePresence>
                        </tbody>
                    </table>
                </div>

                <div className="p-8 bg-slate-900 text-white flex justify-between items-center">
                    <div className="flex items-center gap-6">
                        <div className="flex -space-x-3">
                            {leaders.slice(0, 5).map((l, i) => (
                                <div key={i} className="w-10 h-10 rounded-xl border-4 border-slate-900 bg-slate-800 flex items-center justify-center overflow-hidden">
                                    {l.photoUrl ? <img src={l.photoUrl} className="w-full h-full object-cover" /> : <Users size={14} className="text-slate-500" />}
                                </div>
                            ))}
                            {leaders.length > 5 && (
                                <div className="w-10 h-10 rounded-xl border-4 border-slate-900 bg-blue-600 flex items-center justify-center text-[10px] font-black">
                                    +{leaders.length - 5}
                                </div>
                            )}
                        </div>
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
                            Equipe monitorada <span className="text-blue-400">em tempo real</span> via Hub - Gabinete.IA
                        </p>
                    </div>

                    <button
                        onClick={handleGenerateAiInsight}
                        className="flex items-center gap-3 text-[10px] font-black uppercase tracking-[0.3em] text-blue-400 hover:text-blue-300 transition-colors group"
                    >
                        Gerar Insight de Performance <ArrowUpRight size={14} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                    </button>
                </div>
            </div>

            {/* AI Insights Bar */}
            <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-[2.5rem] p-8 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-2xl shadow-blue-500/40 border border-blue-400/20">
                <div className="flex items-center gap-6">
                    <motion.div
                        initial={{ scale: 0.8, rotate: -10 }}
                        animate={{ scale: 1, rotate: 0 }}
                        className="w-20 h-20 bg-white rounded-3xl flex items-center justify-center border-4 border-white/20 shadow-2xl shadow-blue-900/40 relative overflow-hidden p-2"
                    >
                        <img
                            src="/assets/gabinete_ia.png"
                            alt="Gabinete IA"
                            className="w-full h-full object-contain"
                        />
                        <motion.div
                            animate={{ opacity: [0, 1, 0] }}
                            transition={{ duration: 3, repeat: Infinity }}
                            className="absolute inset-0 bg-blue-400/20"
                        />
                    </motion.div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h3 className="text-xl font-black uppercase tracking-tight">Otimização IA Ativada</h3>
                            <span className="px-2 py-0.5 bg-blue-400/20 rounded-md text-[8px] font-black uppercase tracking-widest border border-white/10">Active Learning</span>
                        </div>
                        <p className="text-blue-100/60 text-xs font-bold uppercase tracking-widest mt-1">Sincronizado com Hub Gabinete - IA • IA Monitoring</p>
                    </div>
                </div>
                <div className="bg-white/10 backdrop-blur-xl px-10 py-6 rounded-[2rem] border border-white/10 flex items-center gap-8">
                    <div className="text-center">
                        <span className="block text-[10px] font-black text-blue-200 uppercase tracking-widest mb-1">Potencial de Votos</span>
                        <span className="text-2xl font-black">+{(stats.totalTarget * 1.15).toLocaleString()}</span>
                    </div>
                    <div className="w-px h-10 bg-white/10" />
                    <div className="text-center">
                        <span className="block text-[10px] font-black text-blue-200 uppercase tracking-widest mb-1">Índice Fidelidade</span>
                        <span className="text-2xl font-black">84.2%</span>
                    </div>
                    <button className="bg-white text-blue-600 px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-50 transition-all shadow-xl shadow-blue-900/20 active:scale-95 ml-4">
                        Ver Detalhes
                    </button>
                </div>
            </div>

            {/* IA Insight Modal */}
            <AnimatePresence>
                {isAiModalOpen && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 30 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 30 }}
                            className="bg-white w-full max-w-4xl max-h-[85vh] rounded-[3rem] shadow-2xl border border-slate-100 overflow-hidden flex flex-col"
                        >
                            <div className="p-8 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-500/30">
                                        <BrainCircuit size={24} />
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">Análise Estratégica da Rede</h3>
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mt-1">Sincronizado via Hub Gabinete - IA</p>
                                    </div>
                                </div>
                                <button onClick={() => setIsAiModalOpen(false)} className="p-3 hover:bg-white rounded-2xl text-slate-400 transition-all border border-transparent hover:border-slate-100">
                                    <X size={24} />
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto p-12 custom-scrollbar bg-white">
                                {isAiLoading ? (
                                    <div className="h-full flex flex-col items-center justify-center gap-6 py-20">
                                        <div className="relative">
                                            <div className="w-20 h-20 border-4 border-blue-100 border-t-blue-600 rounded-full animate-spin" />
                                            <div className="absolute inset-0 flex items-center justify-center">
                                                <Sparkles className="text-blue-600 animate-pulse" size={24} />
                                            </div>
                                        </div>
                                        <p className="text-sm font-black text-slate-400 uppercase tracking-[0.3em] animate-pulse">Processando Inteligência de Dados...</p>
                                    </div>
                                ) : (
                                    <div className="prose prose-slate max-w-none ai-content" dangerouslySetInnerHTML={{ __html: aiInsight || '' }} />
                                )}
                            </div>

                            <div className="p-8 border-t border-slate-50 bg-slate-50/50 flex justify-end gap-3">
                                <button
                                    onClick={() => setIsAiModalOpen(false)}
                                    className="px-8 py-4 bg-white border border-slate-200 rounded-2xl font-black text-[10px] uppercase tracking-widest text-slate-600 hover:bg-slate-50 transition-all"
                                >
                                    Fechar Análise
                                </button>
                                <button
                                    onClick={handleGenerateAiInsight}
                                    className="px-8 py-4 bg-blue-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/20 flex items-center gap-2"
                                >
                                    <Zap size={14} /> Recalcular Insight
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Action Modal */}
            <LeadershipActionModal
                isOpen={isActionModalOpen}
                onClose={() => setIsActionModalOpen(false)}
                leader={selectedLeader}
                onSuccess={loadData}
                profile={profile}
                initialTab={initialModalTab}
            />
        </div>
    );
};
