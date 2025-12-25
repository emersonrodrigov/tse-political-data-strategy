import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    TrendingUp,
    Users,
    Award,
    MapPin,
    ChevronDown,
    Trophy,
    BarChart3,
    Loader2,
    Target,
    BrainCircuit,
    Sparkles,
    Lightbulb,
    Bot,
    Target as TargetIcon,
    X
} from 'lucide-react';
import type { Politico } from '../../types/tse';
import { userService, isFederalElection } from '../../services/user/userService';
import { SearchableSelect } from '../../components/SearchableSelect';
import { chatService } from '../../services/ia/chatService';

interface StateMetrics {
    estado: string;
    sg_uf: string;
    totalVereadores: number;
    totalVotos: number;
    partidoMaisVotos: string;
    topVereadores: Politico[];
    topPolitician?: Politico;
}

interface MunicipalityMetrics {
    municipio: string;
    totalVereadores: number;
    totalVotos: number;
    topVereadores: Politico[];
}

export const MetricsDashboard = () => {
    const [loading, setLoading] = useState(false);
    const [selectedYear, setSelectedYear] = useState<string>('');
    const [selectedState, setSelectedState] = useState<string>('');
    const [selectedMunicipality, setSelectedMunicipality] = useState<string>('');
    const [anos, setAnos] = useState<number[]>([]);
    const [estados, setEstados] = useState<{ sg_uf: string, nm_estado: string }[]>([]);
    const [municipios, setMunicipios] = useState<string[]>([]);
    const [stateMetrics, setStateMetrics] = useState<StateMetrics[]>([]);
    const [municipalityMetrics, setMunicipalityMetrics] = useState<MunicipalityMetrics[]>([]);
    const [expandedState, setExpandedState] = useState<string | null>(null);

    // AI States
    const [isAiLoading, setIsAiLoading] = useState(false);
    const [aiInsight, setAiInsight] = useState<string | null>(null);
    const [showAiModal, setShowAiModal] = useState(false);

    // Load initial filters
    useEffect(() => {
        const loadFilters = async () => {
            const anosList = await userService.listAnosEleicoes();
            setAnos(anosList);
            if (anosList.length > 0) {
                setSelectedYear(anosList[0].toString());
            }
        };
        loadFilters();
    }, []);

    // Load estados when year changes
    useEffect(() => {
        if (selectedYear) {
            const loadEstados = async () => {
                const estadosList = await userService.listEstados();
                setEstados(estadosList);
            };
            loadEstados();
        }
    }, [selectedYear]);

    // Load municipios when state changes
    useEffect(() => {
        setSelectedMunicipality('');
        const isFederal = isFederalElection(selectedYear);

        if (selectedState && !isFederal) {
            const loadMunicipios = async () => {
                const list = await userService.listMunicipios(selectedState, Number(selectedYear));
                setMunicipios(list);
            };
            loadMunicipios();
        } else {
            setMunicipios([]);
        }
    }, [selectedState, selectedYear]);

    // Load metrics when filters change
    useEffect(() => {
        if (selectedYear && selectedState) {
            if (selectedMunicipality) {
                loadMunicipalityMetrics();
            } else {
                loadStateMetrics();
            }
        }
    }, [selectedYear, selectedState, selectedMunicipality]);

    const loadStateMetrics = async () => {
        if (!selectedYear || !selectedState) return;

        setLoading(true);
        try {
            const politicos = await userService.listElectedPoliticos({
                ano: selectedYear,
                estado: selectedState
            });

            const vereadores = politicos.filter(p =>
                p.ds_cargo?.toUpperCase().includes('VEREADOR')
            );

            const byMunicipality = vereadores.reduce((acc, p) => {
                const city = p.nm_municipio || p.nm_ue || 'Desconhecido';
                if (!acc[city]) {
                    acc[city] = [];
                }
                acc[city].push(p);
                return acc;
            }, {} as Record<string, Politico[]>);

            const metrics: StateMetrics[] = Object.entries(byMunicipality).map(([city, pols]) => {
                const totalVotos = pols.reduce((sum, p) => sum + (p.total_votos || 0), 0);

                const partyVotes = pols.reduce((acc, p) => {
                    const party = p.sg_partido;
                    acc[party] = (acc[party] || 0) + (p.total_votos || 0);
                    return acc;
                }, {} as Record<string, number>);

                const partidoMaisVotos = Object.entries(partyVotes)
                    .sort(([, a], [, b]) => b - a)[0]?.[0] || 'N/A';

                const topVereadores = [...pols]
                    .sort((a, b) => (b.total_votos || 0) - (a.total_votos || 0))
                    .slice(0, 10);

                return {
                    estado: city,
                    sg_uf: selectedState,
                    totalVereadores: pols.length,
                    totalVotos,
                    partidoMaisVotos,
                    topVereadores,
                    topPolitician: topVereadores[0]
                };
            });

            metrics.sort((a, b) => b.totalVotos - a.totalVotos);
            setStateMetrics(metrics);
        } catch (error) {
            console.error('Error loading state metrics:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadMunicipalityMetrics = async () => {
        if (!selectedYear || !selectedState || !selectedMunicipality) return;

        setLoading(true);
        try {
            const politicos = await userService.listElectedPoliticos({
                ano: selectedYear,
                estado: selectedState,
                municipio: selectedMunicipality
            });

            const vereadores = politicos.filter(p =>
                p.ds_cargo?.toUpperCase().includes('VEREADOR')
            );

            const totalVotos = vereadores.reduce((sum, p) => sum + (p.total_votos || 0), 0);
            const topVereadores = [...vereadores]
                .sort((a, b) => (b.total_votos || 0) - (a.total_votos || 0))
                .slice(0, 10);

            setMunicipalityMetrics([{
                municipio: selectedMunicipality,
                totalVereadores: vereadores.length,
                totalVotos,
                topVereadores
            }]);
        } catch (error) {
            console.error('Error loading municipality metrics:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleGenerateAiInsight = async () => {
        setIsAiLoading(true);
        try {
            const rawData = selectedMunicipality ? municipalityMetrics[0] : {
                totalVotos: stateMetrics.reduce((sum, m) => sum + m.totalVotos, 0),
                totalVereadores: stateMetrics.reduce((sum, m) => sum + m.totalVereadores, 0),
                municipios: stateMetrics.length,
                topPartidos: [...new Set(stateMetrics.map(m => m.partidoMaisVotos).filter(p => p !== 'N/A'))].slice(0, 5)
            };

            // Bloco de Contexto Estruturado V2.0
            const context = {
                bloco_1_perfil: {
                    uf: selectedState,
                    municipio: selectedMunicipality || 'Todos do estado',
                    ano: selectedYear,
                    objetivo: "Análise de performance regional e identificação de polos de influência"
                },
                bloco_2_tse: {
                    votos_totais: rawData.totalVotos,
                    vereadores_eleitos: rawData.totalVereadores,
                    densidade_eleitoral: selectedMunicipality ? "Foco Municipal" : "Visão Estadual"
                },
                bloco_5_geografia: {
                    top_municipios: !selectedMunicipality ? stateMetrics.slice(0, 5).map(m => ({
                        nome: m.estado,
                        votos: m.totalVotos,
                        partido: m.partidoMaisVotos
                    })) : [selectedMunicipality]
                }
            };

            const prompt = `Analise os dados eleitorais fornecidos. Gere uma tabela HTML comparativa e bullets estratégicos para consolidação de base em ${selectedMunicipality || selectedState}.`;

            const insight = await chatService.generateInsight(prompt, context);
            setAiInsight(insight);
            setShowAiModal(true);
        } catch (error) {
            console.error("AI Dashboard Insight Error:", error);
        } finally {
            setIsAiLoading(false);
        }
    };

    return (
        <div className="space-y-6 pb-20">
            {/* AI Result Modal */}
            <AnimatePresence>
                {showAiModal && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setShowAiModal(false)}
                            className="absolute inset-0 bg-[#020617]/80 backdrop-blur-xl"
                        />
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 20 }}
                            className="relative w-full max-w-3xl bg-white rounded-[3rem] shadow-2xl overflow-hidden border border-slate-100"
                        >
                            <div className="bg-gradient-to-br from-[#0A1628] to-[#1e293b] p-10 text-white relative">
                                <div className="absolute top-0 right-0 p-10 opacity-10">
                                    <BrainCircuit size={140} />
                                </div>
                                <div className="flex items-center gap-6 mb-4">
                                    <div className="p-4 bg-blue-500/20 rounded-2xl border border-blue-500/30">
                                        <Bot size={32} className="text-blue-400" />
                                    </div>
                                    <div>
                                        <h3 className="text-3xl font-black tracking-tight uppercase">Análise Estratégica Regional</h3>
                                        <p className="text-blue-200/60 font-medium text-sm tracking-widest uppercase">Intelligence Engine v2.0</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setShowAiModal(false)}
                                    className="absolute top-10 right-10 p-2 hover:bg-white/10 rounded-xl transition-colors"
                                >
                                    <X size={28} />
                                </button>
                            </div>

                            <div className="p-10 max-h-[60vh] overflow-y-auto custom-scrollbar">
                                <div className="flex items-start gap-5 mb-10 bg-blue-50/50 p-8 rounded-[2.5rem] border border-blue-100/50">
                                    <div className="p-3 bg-blue-100 rounded-xl text-blue-600 mt-1">
                                        <Lightbulb size={24} />
                                    </div>
                                    <div className="flex-1">
                                        <h4 className="font-black text-slate-800 uppercase text-xs tracking-[0.2em] mb-4">Relatório do Analista</h4>
                                        <div className="text-slate-600 text-sm leading-relaxed font-bold whitespace-pre-line space-y-4">
                                            {aiInsight}
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
                                        <div className="flex items-center gap-2 mb-3 text-slate-700 font-black text-[10px] uppercase tracking-widest">
                                            <TargetIcon size={16} className="text-blue-500" /> Foco de Atuação
                                        </div>
                                        <p className="text-slate-500 font-bold text-xs leading-relaxed">Priorizar municípios com alta fragmentação partidária para expansão de influência.</p>
                                    </div>
                                    <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
                                        <div className="flex items-center gap-2 mb-3 text-slate-700 font-black text-[10px] uppercase tracking-widest">
                                            <TrendingUp size={16} className="text-emerald-500" /> Tendência Regional
                                        </div>
                                        <p className="text-slate-500 font-bold text-xs leading-relaxed">O crescimento de votos em legendas menores indica abertura para novas lideranças locais.</p>
                                    </div>
                                </div>
                            </div>

                            <div className="p-8 bg-slate-50 border-t border-slate-100 flex justify-center">
                                <button
                                    onClick={() => setShowAiModal(false)}
                                    className="px-16 py-5 bg-slate-900 text-white rounded-2xl font-black uppercase text-xs tracking-[0.2em] hover:bg-slate-800 transition-all shadow-xl shadow-slate-200 active:scale-95"
                                >
                                    Consolidar Estratégia
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Header */}
            <div className="bg-white border-2 border-slate-100 rounded-[2.5rem] p-8 shadow-sm">
                <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="flex items-center gap-5">
                        <div className="p-4 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-3xl text-white shadow-lg shadow-blue-100">
                            <BarChart3 size={32} />
                        </div>
                        <div>
                            <h1 className="text-3xl font-black text-slate-900 uppercase tracking-tight leading-none mb-2">
                                Dashboard de Inteligência
                            </h1>
                            <div className="flex items-center gap-2">
                                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                                <p className="text-xs font-black text-slate-400 uppercase tracking-widest">
                                    Monitoramento de Votos e Eleitos em Tempo Real
                                </p>
                            </div>
                        </div>
                    </div>

                    <motion.button
                        whileHover={{ scale: 1.02, y: -2 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleGenerateAiInsight}
                        disabled={isAiLoading || !selectedYear || !selectedState}
                        className="relative group p-[2px] rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 shadow-xl shadow-indigo-100 disabled:opacity-40 disabled:cursor-not-allowed disabled:grayscale"
                    >
                        <div className="relative bg-white group-hover:bg-white/95 transition-all px-8 py-4 rounded-[14px] flex items-center justify-center gap-4">
                            <div className="p-2 bg-blue-50 rounded-xl text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-all">
                                {isAiLoading ? <Loader2 size={24} className="animate-spin" /> : <BrainCircuit size={24} className="animate-pulse" />}
                            </div>
                            <div className="text-left">
                                <span className="block text-sm font-black bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent uppercase tracking-tight">
                                    {isAiLoading ? 'Processando Dados...' : 'Análise com IA'}
                                </span>
                                <span className="block text-[9px] font-black text-slate-300 uppercase tracking-widest leading-none mt-0.5">Visão Estratégica</span>
                            </div>
                            {!isAiLoading && <Sparkles size={18} className="text-amber-400 animate-bounce ml-2" />}
                        </div>
                    </motion.button>
                </div>
            </div>

            {/* Modern Filters */}
            <div className="bg-white border-2 border-slate-100 rounded-[2.5rem] p-6 shadow-sm relative z-40">
                <div className="flex flex-wrap items-center gap-4">
                    <SearchableSelect
                        label="Ano da Eleição"
                        value={selectedYear}
                        onChange={(val: string) => {
                            setSelectedYear(val);
                            setSelectedState('');
                            setSelectedMunicipality('');
                        }}
                        options={anos.map(a => ({ value: a.toString(), label: a.toString() }))}
                    />

                    <SearchableSelect
                        label="Estado"
                        value={selectedState}
                        onChange={(val: string) => {
                            setSelectedState(val);
                            setSelectedMunicipality('');
                        }}
                        disabled={!selectedYear}
                        options={estados.map(e => ({ value: e.sg_uf, label: e.nm_estado }))}
                    />

                    {!isFederalElection(selectedYear) && (
                        <SearchableSelect
                            label="Município (Opcional)"
                            value={selectedMunicipality}
                            onChange={setSelectedMunicipality}
                            disabled={!selectedState}
                            options={['', ...municipios].map(m => ({ value: m, label: m || 'Todos os municípios' }))}
                        />
                    )}
                </div>
            </div>

            {/* Dynamic Content */}
            <div className="relative min-h-[400px]">
                <AnimatePresence mode="wait">
                    {loading ? (
                        <motion.div
                            key="loading"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="flex flex-col items-center justify-center py-40 border-2 border-slate-100/50 rounded-[3rem] bg-white/50"
                        >
                            <div className="relative mb-8">
                                <motion.div
                                    animate={{ rotate: 360 }}
                                    transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                                    className="w-12 h-12 border-2 border-blue-100 border-t-blue-600 rounded-full"
                                />
                            </div>
                            <h3 className="text-slate-900 font-extrabold uppercase tracking-[0.3em] text-[10px]">Analisando Big Data</h3>
                            <p className="text-slate-400 text-[8px] font-bold uppercase tracking-widest mt-2 px-10 text-center">Cruzando milhões de registros eleitorais...</p>
                        </motion.div>
                    ) : !selectedYear || !selectedState ? (
                        <motion.div
                            key="empty"
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="p-32 text-center bg-white border-4 border-slate-50 rounded-[3rem] relative overflow-hidden"
                        >
                            <div className="absolute -top-20 -right-20 w-80 h-80 bg-blue-50/50 rounded-full blur-3xl" />
                            <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-indigo-50/50 rounded-full blur-3xl" />

                            <div className="relative">
                                <div className="w-24 h-24 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-[2.5rem] flex items-center justify-center mx-auto mb-8 shadow-inner border border-white">
                                    <Target size={48} className="text-blue-500" />
                                </div>
                                <h2 className="text-3xl font-black text-slate-900 mb-3 uppercase tracking-tight">Defina a sua Frente</h2>
                                <p className="font-bold text-slate-400 uppercase tracking-widest text-sm max-w-md mx-auto leading-relaxed">
                                    Selecione o ano e estado para que a inteligência artificial processe as métricas de campo.
                                </p>
                            </div>
                        </motion.div>
                    ) : (
                        <motion.div
                            key="content"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="space-y-6"
                        >
                            {/* State/Municipality Summary */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div className="bg-white border-2 border-blue-50 rounded-[2.5rem] p-8 shadow-sm hover:shadow-xl hover:shadow-blue-500/5 transition-all group">
                                    <div className="flex items-center gap-4 mb-4">
                                        <div className="p-3 bg-blue-50 rounded-2xl text-blue-600 group-hover:scale-110 transition-transform">
                                            <MapPin size={28} />
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{selectedMunicipality ? 'Município' : 'Abrangência'}</p>
                                            <p className="text-xl font-black text-slate-900 uppercase truncate max-w-[150px]">
                                                {selectedMunicipality || `${stateMetrics.length} Municípios`}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between pt-4 border-t border-slate-50">
                                        <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Base de Dados</span>
                                        <span className="text-xs font-black text-blue-600">TSE Oficial</span>
                                    </div>
                                </div>

                                <div className="bg-white border-2 border-emerald-50 rounded-[2.5rem] p-8 shadow-sm hover:shadow-xl hover:shadow-emerald-500/5 transition-all group">
                                    <div className="flex items-center gap-4 mb-4">
                                        <div className="p-3 bg-emerald-50 rounded-2xl text-emerald-600 group-hover:scale-110 transition-transform">
                                            <Users size={28} />
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Cadeiras de Vereador</p>
                                            <p className="text-3xl font-black text-slate-900">
                                                {selectedMunicipality
                                                    ? municipalityMetrics[0]?.totalVereadores
                                                    : stateMetrics.reduce((sum, m) => sum + m.totalVereadores, 0)}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between pt-4 border-t border-slate-50">
                                        <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Apurados</span>
                                        <span className="text-xs font-black text-emerald-600">100.0%</span>
                                    </div>
                                </div>

                                <div className="bg-white border-2 border-indigo-50 rounded-[2.5rem] p-8 shadow-sm hover:shadow-xl hover:shadow-indigo-500/5 transition-all group">
                                    <div className="flex items-center gap-4 mb-4">
                                        <div className="p-3 bg-indigo-50 rounded-2xl text-indigo-600 group-hover:scale-110 transition-transform">
                                            <Award size={28} />
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Massa Votante</p>
                                            <p className="text-3xl font-black text-slate-900">
                                                {(selectedMunicipality
                                                    ? municipalityMetrics[0]?.totalVotos
                                                    : stateMetrics.reduce((sum, m) => sum + m.totalVotos, 0)).toLocaleString('pt-BR')}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between pt-4 border-t border-slate-50">
                                        <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Participação</span>
                                        <span className="text-xs font-black text-indigo-600">Votos Válidos</span>
                                    </div>
                                </div>
                            </div>

                            {/* Ranking Lists */}
                            {selectedMunicipality ? (
                                <div className="bg-white border-2 border-slate-100 rounded-[3rem] p-8 shadow-sm">
                                    <div className="flex items-center justify-between mb-8">
                                        <div>
                                            <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tighter">Ranking dos Titulares</h3>
                                            <p className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em] mt-1">Os vereadores mais votados em {selectedMunicipality}</p>
                                        </div>
                                        <div className="p-3 bg-amber-50 rounded-2xl border border-amber-100">
                                            <Trophy className="text-amber-500" size={24} />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                                        {municipalityMetrics[0].topVereadores.map((v, idx) => (
                                            <motion.div
                                                key={v.sq_candidato}
                                                initial={{ opacity: 0, y: 10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                transition={{ delay: idx * 0.05 }}
                                                className="bg-slate-50 border border-transparent hover:border-blue-100 hover:bg-white hover:shadow-xl hover:shadow-blue-500/5 p-6 rounded-[2rem] transition-all group"
                                            >
                                                <div className="flex justify-between items-start mb-4">
                                                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm ${idx === 0 ? 'bg-amber-100 text-amber-600' :
                                                        idx === 1 ? 'bg-slate-200 text-slate-600' :
                                                            idx === 2 ? 'bg-orange-100 text-orange-600' :
                                                                'bg-white text-slate-400 shadow-sm border border-slate-100'
                                                        }`}>
                                                        {idx + 1}º
                                                    </div>
                                                    <span className="text-[9px] font-black text-blue-600 bg-blue-50 px-2 py-1 rounded-lg uppercase">{v.sg_partido}</span>
                                                </div>
                                                <p className="font-black text-slate-900 uppercase text-xs mb-1 line-clamp-1 group-hover:text-blue-600 transition-colors">{v.nm_urna_candidato}</p>
                                                <div className="mt-4 pt-4 border-t border-slate-200/50">
                                                    <p className="text-xl font-black text-slate-900">{(v.total_votos || 0).toLocaleString('pt-BR')}</p>
                                                    <p className="text-[8px] font-black text-slate-300 uppercase tracking-widest mt-1">votos Nominais</p>
                                                </div>
                                            </motion.div>
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                <div className="bg-white border-2 border-slate-100 rounded-[3rem] overflow-hidden shadow-sm">
                                    <div className="p-8 border-b-2 border-slate-50 bg-slate-50/50 flex items-center justify-between">
                                        <div className="flex items-center gap-4">
                                            <div className="p-3 bg-white rounded-2xl shadow-sm border border-slate-100">
                                                <MapPin className="text-blue-600" size={24} />
                                            </div>
                                            <div>
                                                <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">Rank Regional de Votação</h3>
                                                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-0.5">Mapa de Consolidação por Município</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <div className="px-3 py-1 bg-blue-50 text-blue-600 rounded-lg text-[10px] font-black uppercase tracking-widest border border-blue-100">
                                                {stateMetrics.length} Cidades
                                            </div>
                                        </div>
                                    </div>
                                    <div className="divide-y divide-slate-50">
                                        {stateMetrics.map((metric, idx) => {
                                            const maxVotes = stateMetrics[0].totalVotos;
                                            const intensity = (metric.totalVotos / maxVotes) * 100;

                                            return (
                                                <div key={metric.estado} className="group">
                                                    <button
                                                        onClick={() => setExpandedState(expandedState === metric.estado ? null : metric.estado)}
                                                        className="w-full p-8 flex items-center gap-6 text-left hover:bg-slate-50 transition-all relative overflow-hidden"
                                                    >
                                                        {/* Heat Map Side Indicator */}
                                                        <div
                                                            className="absolute left-0 top-0 bottom-0 w-1.5 bg-blue-500 transition-all duration-500"
                                                            style={{ opacity: intensity / 100 }}
                                                        />

                                                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black text-lg ${idx === 0 ? 'bg-amber-100 text-amber-600 shadow-lg shadow-amber-500/10' :
                                                            idx === 1 ? 'bg-slate-200 text-slate-600 shadow-lg shadow-slate-500/10' :
                                                                idx === 2 ? 'bg-orange-100 text-orange-600 shadow-lg shadow-orange-500/10' :
                                                                    'bg-white text-slate-400 border border-slate-100'
                                                            }`}>
                                                            {idx + 1}º
                                                        </div>

                                                        <div className="flex-1">
                                                            <div className="flex items-center gap-3 mb-1">
                                                                <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight group-hover:text-blue-600 transition-colors">{metric.estado}</h3>
                                                                <span className="text-[9px] font-black text-slate-300 bg-slate-100 px-2 py-0.5 rounded uppercase">{metric.sg_uf}</span>
                                                            </div>

                                                            <div className="flex items-center gap-6 text-[10px] font-black uppercase tracking-widest">
                                                                <div className="flex items-center gap-2">
                                                                    <div className="w-6 h-6 rounded-lg bg-blue-50 flex items-center justify-center">
                                                                        <Award size={12} className="text-blue-500" />
                                                                    </div>
                                                                    <span className="text-slate-400">Vencedor: <span className="text-slate-900">{metric.topPolitician?.nm_urna_candidato || 'N/A'}</span></span>
                                                                </div>
                                                                <div className="flex items-center gap-2">
                                                                    <div className="w-6 h-6 rounded-lg bg-emerald-50 flex items-center justify-center">
                                                                        <Users size={12} className="text-emerald-500" />
                                                                    </div>
                                                                    <span className="text-slate-400">{metric.totalVereadores} Eleitos</span>
                                                                </div>
                                                            </div>
                                                        </div>

                                                        <div className="w-48 flex items-center gap-8">
                                                            <div className="flex-1">
                                                                <div className="flex justify-between items-end mb-2">
                                                                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Densidade</span>
                                                                    <span className="text-sm font-black text-slate-900">{metric.totalVotos.toLocaleString('pt-BR')}</span>
                                                                </div>
                                                                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                                                                    <motion.div
                                                                        initial={{ width: 0 }}
                                                                        animate={{ width: `${intensity}%` }}
                                                                        className="h-full bg-gradient-to-r from-blue-400 to-blue-600 rounded-full"
                                                                    />
                                                                </div>
                                                            </div>
                                                            <ChevronDown
                                                                size={24}
                                                                className={`text-slate-300 transition-all duration-300 group-hover:text-blue-500 ${expandedState === metric.estado ? 'rotate-180 text-blue-600' : ''}`}
                                                            />
                                                        </div>
                                                    </button>

                                                    <AnimatePresence>
                                                        {expandedState === metric.estado && (
                                                            <motion.div
                                                                initial={{ height: 0, opacity: 0 }}
                                                                animate={{ height: 'auto', opacity: 1 }}
                                                                exit={{ height: 0, opacity: 0 }}
                                                                className="overflow-hidden bg-slate-50/50"
                                                            >
                                                                <div className="px-8 pb-10 space-y-3">
                                                                    <div className="flex items-center justify-between mb-6 pt-4 border-t border-slate-100">
                                                                        <div className="flex items-center gap-3">
                                                                            <div className="p-2 bg-amber-100 rounded-lg text-amber-600">
                                                                                <Trophy size={14} />
                                                                            </div>
                                                                            <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-[0.2em]">Consolidado de Votos por Político em {metric.estado}</h4>
                                                                        </div>
                                                                        <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Top 5 Representantes</div>
                                                                    </div>
                                                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                                                                        {metric.topVereadores.map((v, vIdx) => (
                                                                            <div
                                                                                key={v.sq_candidato}
                                                                                className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm hover:border-blue-200 hover:shadow-lg hover:shadow-blue-500/5 transition-all group/card"
                                                                            >
                                                                                <div className="flex justify-between items-center mb-3">
                                                                                    <span className="w-6 h-6 bg-slate-900 rounded-lg flex items-center justify-center text-[10px] font-black text-white group-hover/card:bg-blue-600 transition-colors">{vIdx + 1}</span>
                                                                                    <span className="text-[8px] font-black text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded-md uppercase">{v.sg_partido}</span>
                                                                                </div>
                                                                                <p className="font-black text-slate-900 text-[11px] uppercase truncate mb-1 group-hover/card:text-blue-600 transition-colors">{v.nm_urna_candidato}</p>
                                                                                <div className="flex items-baseline gap-1">
                                                                                    <p className="text-lg font-black text-indigo-600">{(v.total_votos || 0).toLocaleString('pt-BR')}</p>
                                                                                    <p className="text-[7px] font-black text-slate-300 uppercase tracking-tight">votos</p>
                                                                                </div>
                                                                                <div className="mt-2 h-1 bg-slate-50 rounded-full overflow-hidden">
                                                                                    <div
                                                                                        className="h-full bg-blue-100 group-hover/card:bg-blue-400 transition-all"
                                                                                        style={{ width: `${((v.total_votos || 0) / metric.totalVotos) * 100}%` }}
                                                                                    />
                                                                                </div>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                </div>
                                                            </motion.div>
                                                        )}
                                                    </AnimatePresence>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};
