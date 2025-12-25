import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    X,
    User,
    Calendar,
    GraduationCap,
    Briefcase,
    Users,
    DollarSign,
    TrendingUp,
    Heart,
    Dna,
    Info,
    ShieldCheck,
    Zap,
    Target,
    BarChart3,
    Sparkles,
    BrainCircuit,
    Loader2,
    Bot,
    CheckCircle2,
    Lightbulb,
    PieChart,
    CreditCard,
    Wallet,
    ReceiptCent
} from 'lucide-react';
import type { Politico } from '../../types/tse';
import { chatService } from '../../services/ia/chatService';

interface PoliticoDetailsModalProps {
    politico: Politico | null;
    isOpen: boolean;
    onClose: () => void;
}

export const PoliticoDetailsModal = ({ politico, isOpen, onClose }: PoliticoDetailsModalProps) => {
    const [isAiLoading, setIsAiLoading] = useState(false);
    const [aiInsight, setAiInsight] = useState<string | null>(null);
    const [showAiModal, setShowAiModal] = useState(false);

    if (!politico) return null;

    const handleGenerateAIInsight = async () => {
        setIsAiLoading(true);
        try {
            // Bloco de Contexto Estruturado V2.0
            const context = {
                bloco_1_perfil: {
                    nome_urna: politico.nm_urna_candidato,
                    partido: politico.sg_partido,
                    cargo: politico.ds_cargo,
                    municipio: politico.nm_ue,
                    uf: politico.sg_uf,
                    objetivo: "Insights estratégicos para consolidação de legado e planejamento de expansão"
                },
                bloco_2_tse: {
                    votos_totais: politico.votos_total || politico.total_votos || 0,
                    detalhe_zonas: politico.votos_zona?.map(z => ({ zona: z.zona_eleitoral, votos: z.qtd_votos })) || [],
                    patrimonio: politico.total_bens
                }
            };

            const prompt = `Analise o perfil estratégico do político ${politico.nm_urna_candidato}. Gere uma análise tática focada em performance por zona e recomendações de próximos passos em bullets diretos. Use tabelas HTML para o detalhamento de votos.`;

            const result = await chatService.generateInsight(prompt, context);
            setAiInsight(result);
            setShowAiModal(true);
        } catch (error) {
            console.error("AI Insight Error:", error);
        } finally {
            setIsAiLoading(false);
        }
    };

    const dataRows = [
        { label: 'Nome Completo', value: politico.nm_candidato, icon: User },
        { label: 'Data de Nascimento', value: politico.dt_nascimento, icon: Calendar },
        { label: 'Gênero', value: politico.ds_genero, icon: Heart },
        { label: 'Cor / Raça', value: politico.ds_cor_raca, icon: Dna },
        { label: 'Grau de Instrução', value: politico.ds_grau_instrucao, icon: GraduationCap },
        { label: 'Ocupação', value: politico.ds_ocupacao, icon: Briefcase },
        { label: 'Estado Civil', value: politico.ds_estado_civil, icon: Users },
        { label: 'Total em Bens', value: politico.total_bens ? `R$ ${politico.total_bens.toLocaleString('pt-BR')}` : 'R$ 0,00', icon: DollarSign },
    ];

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    {/* Darker Overlay with blur */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-[#020617]/80 backdrop-blur-md"
                    />

                    {/* AI Result Modal - Higher Z-index */}
                    <AnimatePresence>
                        {showAiModal && (
                            <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    onClick={() => setShowAiModal(false)}
                                    className="absolute inset-0 bg-[#020617]/60 backdrop-blur-xl"
                                />
                                <motion.div
                                    initial={{ scale: 0.9, opacity: 0, y: 20 }}
                                    animate={{ scale: 1, opacity: 1, y: 0 }}
                                    exit={{ scale: 0.9, opacity: 0, y: 20 }}
                                    className="relative w-full max-w-2xl bg-white rounded-[3rem] shadow-2xl overflow-hidden border border-slate-100"
                                >
                                    <div className="bg-gradient-to-br from-[#0A1628] to-[#1e293b] p-8 text-white relative">
                                        <div className="absolute top-0 right-0 p-8 opacity-10">
                                            <BrainCircuit size={120} />
                                        </div>
                                        <div className="flex items-center gap-4 mb-4">
                                            <div className="p-3 bg-blue-500/20 rounded-2xl border border-blue-500/30">
                                                <Bot size={28} className="text-blue-400" />
                                            </div>
                                            <div>
                                                <h3 className="text-2xl font-black tracking-tight">Análise Estratégica IA</h3>
                                                <p className="text-blue-200/60 font-medium text-sm">Powered by Gemini AI Engine</p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => setShowAiModal(false)}
                                            className="absolute top-8 right-8 p-2 hover:bg-white/10 rounded-xl transition-colors"
                                        >
                                            <X size={24} />
                                        </button>
                                    </div>

                                    <div className="p-8 max-h-[60vh] overflow-y-auto custom-scrollbar">
                                        <div className="flex items-start gap-4 mb-8 bg-blue-50/50 p-6 rounded-[2rem] border border-blue-100/50">
                                            <div className="p-2 bg-blue-100 rounded-lg text-blue-600 mt-1">
                                                <Lightbulb size={20} />
                                            </div>
                                            <div className="flex-1">
                                                <h4 className="font-black text-slate-800 uppercase text-xs tracking-widest mb-2">Visão do Analista</h4>
                                                <div className="text-slate-600 text-sm leading-relaxed font-medium whitespace-pre-line">
                                                    {aiInsight}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div className="p-5 bg-emerald-50 rounded-2xl border border-emerald-100">
                                                <div className="flex items-center gap-2 mb-2 text-emerald-700 font-bold text-xs uppercase tracking-wider">
                                                    <CheckCircle2 size={14} /> Recomendação Principal
                                                </div>
                                                <p className="text-slate-600 text-[11px] leading-relaxed">Focar no fortalecimento das bases onde a densidade eleitoral foi superior à média partidária.</p>
                                            </div>
                                            <div className="p-5 bg-amber-50 rounded-2xl border border-amber-100">
                                                <div className="flex items-center gap-2 mb-2 text-amber-700 font-bold text-xs uppercase tracking-wider">
                                                    <Target size={14} /> Próximo Passo
                                                </div>
                                                <p className="text-slate-600 text-[11px] leading-relaxed">Mapear as escolas com maior gap de votos na zona principal para ação tática imediata.</p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-center">
                                        <button
                                            onClick={() => setShowAiModal(false)}
                                            className="px-12 py-4 bg-slate-900 text-white rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-slate-800 transition-all shadow-lg shadow-slate-200"
                                        >
                                            Entendido, Estrategista
                                        </button>
                                    </div>
                                </motion.div>
                            </div>
                        )}
                    </AnimatePresence>

                    {/* Main Modal Content */}
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0, y: 40 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.9, opacity: 0, y: 40 }}
                        className="relative w-full max-w-5xl max-h-[90vh] flex flex-col bg-slate-50 rounded-[3rem] shadow-2xl overflow-hidden border border-white/20"
                    >
                        <div className="flex-1 overflow-y-auto custom-scrollbar">
                            {/* Header Section */}
                            <div className="sticky top-0 z-20 bg-slate-50/80 backdrop-blur-xl border-b border-slate-200/50 p-6 flex justify-between items-center">
                                <div className="flex items-center gap-4">
                                    <div className="p-3 bg-white rounded-2xl shadow-sm border border-slate-100">
                                        <User className="text-blue-600" size={24} />
                                    </div>
                                    <div>
                                        <h2 className="text-xl font-black text-slate-900 tracking-tight leading-none truncate max-w-[300px] md:max-w-md">
                                            {politico.nm_candidato}
                                        </h2>
                                        <div className="flex items-center gap-3 mt-1">
                                            <span className="text-[10px] font-black text-blue-600 uppercase bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
                                                {politico.sg_partido}
                                            </span>
                                            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                                                Nº {politico.nr_candidato}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <div className="hidden md:flex flex-col items-end mr-4">
                                        <span className={`text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest shadow-sm ${politico.ds_sit_tot_turno?.toUpperCase().startsWith('ELEITO')
                                            ? 'bg-emerald-500 text-white shadow-emerald-100'
                                            : 'bg-rose-500 text-white shadow-rose-100'
                                            }`} title={politico.info_complementares?.ds_detalhe_situacao_cand}>
                                            {politico.ds_sit_tot_turno?.toUpperCase().startsWith('ELEITO') ? 'REELEITO' : 'NÃO REELEITO'}
                                        </span>
                                    </div>
                                    <button
                                        onClick={onClose}
                                        className="p-3 hover:bg-white rounded-2xl text-slate-400 hover:text-slate-900 transition-all shadow-sm border border-transparent hover:border-slate-100"
                                    >
                                        <X size={24} />
                                    </button>
                                </div>
                            </div>

                            <div className="p-8 space-y-8 pb-12">
                                {/* Strategic Voting Section */}
                                <div className="relative group">
                                    <div className="flex items-end justify-between mb-4 px-2">
                                        <div>
                                            <div className="flex items-center gap-2 mb-1">
                                                <BarChart3 className="text-blue-600" size={20} />
                                                <h3 className="font-black text-slate-900 uppercase tracking-tighter text-lg">Resultado das Eleições</h3>
                                            </div>
                                            <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Desempenho detalhado do candidato</p>
                                        </div>

                                        <motion.button
                                            whileHover={{ scale: 1.02 }}
                                            whileTap={{ scale: 0.98 }}
                                            onClick={handleGenerateAIInsight}
                                            disabled={isAiLoading}
                                            className="relative p-[2px] rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-500 to-purple-500 group shadow-lg shadow-indigo-100 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            <div className="relative bg-white group-hover:bg-white/95 transition-colors px-5 py-2.5 rounded-[15px] flex items-center justify-center gap-3">
                                                <div className="p-1.5 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg text-white shadow-inner">
                                                    {isAiLoading ? (
                                                        <Loader2 size={18} className="animate-spin" />
                                                    ) : (
                                                        <BrainCircuit size={18} className="animate-pulse" />
                                                    )}
                                                </div>
                                                <span className="text-sm font-black bg-gradient-to-r from-blue-600/80 to-indigo-600/80 bg-clip-text text-transparent uppercase tracking-tight">
                                                    {isAiLoading ? 'Analisando...' : 'Insights Estratégicos IA'}
                                                </span>
                                                {!isAiLoading && <Sparkles size={14} className="text-amber-400 animate-bounce" />}
                                            </div>
                                        </motion.button>
                                    </div>

                                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                        {/* Total Votes Highlight */}
                                        <div className="lg:col-span-1 bg-gradient-to-br from-[#0A1628] to-[#1e293b] p-8 rounded-[2.5rem] text-white relative overflow-hidden flex flex-col items-center justify-center text-center shadow-xl border border-white/5">
                                            <div className="absolute -top-4 -right-4 w-24 h-24 bg-[#00D9FF]/20 rounded-full blur-2xl" />
                                            <div className="relative p-4 bg-white/10 rounded-3xl mb-4 border border-white/10 backdrop-blur-sm">
                                                <TrendingUp size={32} className="text-[#00D9FF]" />
                                            </div>
                                            <p className="relative text-[10px] font-black text-white/40 uppercase tracking-[0.2em] mb-2">Total de Votos</p>
                                            <p className="relative text-4xl font-black tracking-tighter mb-2 text-transparent bg-clip-text bg-gradient-to-b from-white to-white/60">
                                                {(politico.votos_total || politico.total_votos || 0).toLocaleString('pt-BR')}
                                            </p>
                                            <div className="relative flex items-center gap-2 text-[9px] font-black text-emerald-400 bg-emerald-400/10 px-4 py-1.5 rounded-full border border-emerald-400/20 backdrop-blur-md uppercase tracking-widest">
                                                <ShieldCheck size={12} />
                                                Votos Apurados
                                            </div>
                                        </div>

                                        {/* Votes by Zone Table */}
                                        <div className="lg:col-span-2 bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden flex flex-col border-b-4 border-b-indigo-50">
                                            <div className="p-6 border-b border-slate-50 bg-slate-50/50 flex items-center justify-between">
                                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Votação por Zona</p>
                                                <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100 uppercase">
                                                    {politico.votos_zona?.length || 0} Zonas
                                                </span>
                                            </div>
                                            <div className="flex-1 overflow-y-auto max-h-[240px] custom-scrollbar p-2">
                                                {politico.votos_zona && politico.votos_zona.length > 0 ? (
                                                    <table className="w-full text-left border-separate border-spacing-y-2">
                                                        <thead className="sticky top-0 bg-white/80 backdrop-blur-md z-10 text-[9px] font-black text-slate-400 uppercase tracking-widest">
                                                            <tr>
                                                                <th className="px-5 py-2">Zona</th>
                                                                <th className="px-5 py-2 text-right">Votos</th>
                                                                <th className="px-5 py-2 text-right">Participação</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {politico.votos_zona.map((zona, idx) => {
                                                                const total = politico.votos_total || politico.total_votos || 1;
                                                                const perc = ((zona.qtd_votos / total) * 100).toFixed(1);
                                                                return (
                                                                    <tr key={idx} className="hover:bg-indigo-50/50 transition-all group rounded-2xl">
                                                                        <td className="px-5 py-3 rounded-l-2xl">
                                                                            <div className="flex items-center gap-3">
                                                                                <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center text-[10px] font-black text-white group-hover:bg-indigo-600 transition-colors shadow-lg">
                                                                                    {zona.zona_eleitoral}
                                                                                </div>
                                                                                <span className="text-xs font-black text-slate-600 uppercase tracking-tight">Zona {zona.zona_eleitoral}</span>
                                                                            </div>
                                                                        </td>
                                                                        <td className="px-5 py-3 text-right">
                                                                            <span className="text-sm font-black text-slate-900">{zona.qtd_votos.toLocaleString('pt-BR')}</span>
                                                                        </td>
                                                                        <td className="px-5 py-3 text-right rounded-r-2xl">
                                                                            <div className="flex items-center justify-end gap-3">
                                                                                <span className="text-[10px] font-black text-indigo-500">{perc}%</span>
                                                                            </div>
                                                                        </td>
                                                                    </tr>
                                                                );
                                                            })}
                                                        </tbody>
                                                    </table>
                                                ) : (
                                                    <div className="flex flex-col items-center justify-center py-12 opacity-20">
                                                        <BarChart3 size={40} />
                                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2">Sem detalhes de zona</p>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Personal Info Grid */}
                                <section>
                                    <h3 className="text-lg font-black text-slate-900 mb-6 flex items-center gap-2">
                                        <Info size={20} className="text-blue-600" />
                                        Perfil do Candidato
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                        {dataRows.map((row, idx) => (
                                            <div key={idx} className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-all group">
                                                <div className="flex items-start gap-4">
                                                    <div className="p-2.5 bg-slate-50 rounded-xl text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
                                                        <row.icon size={18} />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1.5">{row.label}</p>
                                                        <p className="text-xs font-bold text-slate-700 truncate">{row.value || '-'}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </section>

                                {/* Financial Column Section */}
                                <section>
                                    <h3 className="text-lg font-black text-slate-900 mb-6 flex items-center gap-2">
                                        <PieChart size={20} className="text-indigo-600" />
                                        Finanças da Campanha
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-4">
                                            <div className="p-3 bg-blue-50 rounded-2xl text-blue-600">
                                                <CreditCard size={20} />
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Limite de Gastos</p>
                                                <p className="text-sm font-black text-slate-900">
                                                    {politico.info_complementares?.vr_despesa_max_campanha
                                                        ? `R$ ${politico.info_complementares.vr_despesa_max_campanha.toLocaleString('pt-BR')}`
                                                        : 'R$ 0,00'}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-4">
                                            <div className="p-3 bg-emerald-50 rounded-2xl text-emerald-600">
                                                <Wallet size={20} />
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Receitas Totais</p>
                                                <p className="text-sm font-black text-slate-900">
                                                    {politico.receitas_campanha
                                                        ? `R$ ${politico.receitas_campanha.toLocaleString('pt-BR')}`
                                                        : 'R$ 0,00'}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-4">
                                            <div className="p-3 bg-rose-50 rounded-2xl text-rose-600">
                                                <ReceiptCent size={20} />
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Despesas Contratadas</p>
                                                <p className="text-sm font-black text-slate-900">
                                                    {politico.gastos_campanha
                                                        ? `R$ ${politico.gastos_campanha.toLocaleString('pt-BR')}`
                                                        : 'R$ 0,00'}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-4">
                                            <div className="p-3 bg-indigo-50 rounded-2xl text-indigo-600">
                                                <DollarSign size={20} />
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Saldo Final</p>
                                                <p className={`text-sm font-black ${(politico.receitas_campanha || 0) - (politico.gastos_campanha || 0) >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                                                    R$ {((politico.receitas_campanha || 0) - (politico.gastos_campanha || 0)).toLocaleString('pt-BR')}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </section>

                                {/* Detailed Assets Section */}
                                {politico.bens && politico.bens.length > 0 && (
                                    <section>
                                        <h3 className="text-lg font-black text-slate-900 mb-6 flex items-center gap-2">
                                            <DollarSign size={20} className="text-emerald-600" />
                                            Patrimônio Declarado ({politico.bens.length})
                                        </h3>
                                        <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
                                            <table className="w-full text-left">
                                                <thead>
                                                    <tr className="bg-slate-50 border-b border-slate-100">
                                                        <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Tipo de Bem</th>
                                                        <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Descrição</th>
                                                        <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Valor</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-50">
                                                    {politico.bens.map((bem, bIdx) => (
                                                        <tr key={bIdx} className="hover:bg-slate-50/50 transition-colors">
                                                            <td className="px-6 py-4">
                                                                <span className="text-xs font-black text-slate-900 uppercase tracking-tight">{bem.tipo}</span>
                                                            </td>
                                                            <td className="px-6 py-4">
                                                                <p className="text-xs text-slate-500 font-medium line-clamp-1" title={bem.descricao}>{bem.descricao}</p>
                                                            </td>
                                                            <td className="px-6 py-4 text-right">
                                                                <span className="text-xs font-black text-slate-900">R$ {bem.valor.toLocaleString('pt-BR')}</span>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                                <tfoot className="bg-emerald-50/30">
                                                    <tr>
                                                        <td colSpan={2} className="px-6 py-4 text-[10px] font-black text-emerald-700 uppercase tracking-widest">Total Declarado</td>
                                                        <td className="px-6 py-4 text-right">
                                                            <span className="text-sm font-black text-emerald-700">R$ {politico.total_bens?.toLocaleString('pt-BR')}</span>
                                                        </td>
                                                    </tr>
                                                </tfoot>
                                            </table>
                                        </div>
                                    </section>
                                )}

                                {/* Complementary Info */}
                                {politico.info_complementares && (
                                    <section>
                                        <h3 className="text-lg font-black text-slate-900 mb-6 flex items-center gap-2">
                                            <Zap size={20} className="text-amber-500" />
                                            Dados Complementares
                                        </h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                            <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm">
                                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Nacionalidade / Naturalidade</p>
                                                <p className="text-xs font-bold text-slate-700">
                                                    {politico.info_complementares.ds_nacionalidade} - {politico.info_complementares.nm_municipio_nascimento}
                                                </p>
                                            </div>
                                            <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm">
                                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Idade na Eleição</p>
                                                <p className="text-xs font-bold text-slate-700">{politico.info_complementares.nr_idade_data_posse || '-'} anos</p>
                                            </div>
                                            <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm">
                                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Julgamento</p>
                                                <p className="text-xs font-bold text-slate-700 uppercase">{politico.info_complementares.ds_situacao_julgamento || 'Apurado'}</p>
                                            </div>
                                        </div>
                                    </section>
                                )}
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};
