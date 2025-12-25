import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Plus,
    Search,
    ChevronRight,
    MapIcon,
    Target,
    History,
    X,
    LayoutGrid,
    CheckCircle2,
    Calendar,
    ArrowRight
} from 'lucide-react';

interface StrategyOnboardingModalProps {
    isOpen: boolean;
    onClose: () => void;
    onNewStrategy: (level: 'zone' | 'school') => void;
    onLoadStrategy: (strategy: any) => void;
    savedStrategies: any[];
}

export const StrategyOnboardingModal = ({
    isOpen,
    onClose,
    onNewStrategy,
    onLoadStrategy,
    savedStrategies
}: StrategyOnboardingModalProps) => {
    const [step, setStep] = useState<'initial' | 'new-selection' | 'load-existing'>('initial');
    const [searchTerm, setSearchTerm] = useState('');

    const filteredStrategies = (savedStrategies || []).filter(s =>
        (s.name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
        (s.description?.toLowerCase() || '').includes(searchTerm.toLowerCase())
    ).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

    const containerVariants = {
        hidden: { opacity: 0, scale: 0.95, y: 20 },
        visible: {
            opacity: 1,
            scale: 1,
            y: 0,
            transition: {
                type: "spring" as const,
                duration: 0.5,
                bounce: 0.3
            }
        },
        exit: { opacity: 0, scale: 0.95, y: 20 }
    };

    const itemVariants = {
        hidden: { opacity: 0, x: -20 },
        visible: (i: number) => ({
            opacity: 1,
            x: 0,
            transition: { delay: i * 0.1 }
        })
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
                onClick={onClose}
            />

            <motion.div
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="relative w-full max-w-2xl bg-white rounded-[3rem] shadow-2xl overflow-hidden border border-slate-200"
            >
                {/* Header Decoration */}
                <div className="absolute top-0 left-0 right-0 h-24 bg-gradient-to-r from-blue-600 to-indigo-600 opacity-5" />

                <div className="p-8 relative">
                    <div className="flex justify-between items-start mb-10">
                        <div className="flex items-center gap-4">
                            <div className="w-14 h-14 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-500/30">
                                <Target size={32} />
                            </div>
                            <div>
                                <h2 className="text-3xl font-black text-slate-900 tracking-tight">Gestão Estratégica</h2>
                                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Estrategista de Dados Políticos</p>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-3 hover:bg-slate-100 rounded-2xl text-slate-400 hover:text-slate-600 transition-all"
                        >
                            <X size={24} />
                        </button>
                    </div>

                    <AnimatePresence mode="wait">
                        {step === 'initial' && (
                            <motion.div
                                key="initial"
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                className="grid grid-cols-2 gap-6"
                            >
                                {/* Create New Card */}
                                <button
                                    onClick={() => setStep('new-selection')}
                                    className="group relative flex flex-col items-center p-10 bg-slate-50 border-2 border-transparent hover:border-blue-500 hover:bg-white rounded-[2.5rem] transition-all duration-300 hover:shadow-2xl hover:shadow-blue-500/10"
                                >
                                    <div className="w-20 h-20 bg-white rounded-3xl flex items-center justify-center text-blue-600 shadow-xl group-hover:scale-110 transition-transform mb-6">
                                        <Plus size={40} />
                                    </div>
                                    <h3 className="text-xl font-black text-slate-900 mb-2">Criar Nova</h3>
                                    <p className="text-sm font-bold text-slate-400 text-center uppercase tracking-tight">Iniciar planejamento do zero</p>
                                    <div className="mt-8 p-2 bg-blue-50 rounded-full text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <ArrowRight size={20} />
                                    </div>
                                </button>

                                {/* Load Existing Card */}
                                <button
                                    onClick={() => setStep('load-existing')}
                                    className="group relative flex flex-col items-center p-10 bg-slate-50 border-2 border-transparent hover:border-emerald-500 hover:bg-white rounded-[2.5rem] transition-all duration-300 hover:shadow-2xl hover:shadow-emerald-500/10"
                                >
                                    <div className="w-20 h-20 bg-white rounded-3xl flex items-center justify-center text-emerald-600 shadow-xl group-hover:scale-110 transition-transform mb-6">
                                        <History size={40} />
                                    </div>
                                    <h3 className="text-xl font-black text-slate-900 mb-2">Abrir Salva</h3>
                                    <p className="text-sm font-bold text-slate-400 text-center uppercase tracking-tight">{savedStrategies.length} Estratégias salvas</p>
                                    <div className="mt-8 p-2 bg-emerald-50 rounded-full text-emerald-600 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <ArrowRight size={20} />
                                    </div>
                                </button>
                            </motion.div>
                        )}

                        {step === 'new-selection' && (
                            <motion.div
                                key="new-selection"
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                className="space-y-6"
                            >
                                <div className="flex items-center gap-3 mb-4">
                                    <button
                                        onClick={() => setStep('initial')}
                                        className="text-xs font-black text-blue-600 uppercase tracking-widest hover:underline"
                                    >
                                        Voltar
                                    </button>
                                    <div className="w-1 h-1 rounded-full bg-slate-300" />
                                    <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Nível de Planejamento</span>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <button
                                        onClick={() => onNewStrategy('zone')}
                                        className="group p-8 bg-slate-50 hover:bg-white border-2 border-transparent hover:border-blue-500 rounded-3xl text-left transition-all hover:shadow-xl"
                                    >
                                        <div className="p-3 bg-white rounded-2xl inline-block shadow-md text-blue-600 mb-6 group-hover:scale-110 transition-transform">
                                            <LayoutGrid size={32} />
                                        </div>
                                        <h4 className="text-lg font-black text-slate-900 mb-2">Zona Eleitoral</h4>
                                        <p className="text-xs font-bold text-slate-500 leading-relaxed">
                                            Visão macro agrupada por Zonas. Ideal para coordenação geral de regiões.
                                        </p>
                                    </button>

                                    <button
                                        onClick={() => onNewStrategy('school')}
                                        className="group p-8 bg-slate-50 hover:bg-white border-2 border-transparent hover:border-blue-500 rounded-3xl text-left transition-all hover:shadow-xl"
                                    >
                                        <div className="p-3 bg-white rounded-2xl inline-block shadow-md text-blue-600 mb-6 group-hover:scale-110 transition-transform">
                                            <MapIcon size={32} />
                                        </div>
                                        <h4 className="text-lg font-black text-slate-900 mb-2">Colégio Eleitoral</h4>
                                        <p className="text-xs font-bold text-slate-500 leading-relaxed">
                                            Visão detalhada por local de votação. Estratégia tática para mobilização local.
                                        </p>
                                    </button>
                                </div>
                            </motion.div>
                        )}

                        {step === 'load-existing' && (
                            <motion.div
                                key="load-existing"
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                className="flex flex-col h-[400px]"
                            >
                                <div className="flex items-center justify-between mb-6">
                                    <div className="flex items-center gap-3">
                                        <button
                                            onClick={() => setStep('initial')}
                                            className="text-xs font-black text-blue-600 uppercase tracking-widest hover:underline"
                                        >
                                            Voltar
                                        </button>
                                        <div className="w-1 h-1 rounded-full bg-slate-300" />
                                        <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Suas Estratégias</span>
                                    </div>
                                    <div className="relative">
                                        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                        <input
                                            type="text"
                                            placeholder="Buscar estratégia..."
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                            className="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 w-48"
                                        />
                                    </div>
                                </div>

                                <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar">
                                    {filteredStrategies.length === 0 ? (
                                        <div className="flex flex-col items-center justify-center h-full text-slate-300">
                                            <History size={48} className="mb-4 opacity-20" />
                                            <p className="text-sm font-black uppercase tracking-widest">Nenhuma estratégia encontrada</p>
                                        </div>
                                    ) : (
                                        filteredStrategies.map((s, i) => (
                                            <motion.button
                                                key={s.id || `strat-${i}`}
                                                custom={i}
                                                variants={itemVariants}
                                                initial="hidden"
                                                animate="visible"
                                                onClick={() => onLoadStrategy(s)}
                                                className="w-full flex items-center justify-between p-5 bg-slate-50 hover:bg-blue-50 border border-slate-100 hover:border-blue-200 rounded-2xl transition-all group"
                                            >
                                                <div className="flex items-center gap-4">
                                                    <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-blue-600 shadow-sm group-hover:bg-blue-600 group-hover:text-white transition-all">
                                                        {s.type === 'zone' ? <LayoutGrid size={24} /> : <MapIcon size={24} />}
                                                    </div>
                                                    <div className="text-left">
                                                        <h5 className="text-sm font-black text-slate-800 uppercase tracking-tight">{s.name}</h5>
                                                        <div className="flex items-center gap-3 mt-1">
                                                            <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400">
                                                                <Calendar size={12} />
                                                                {new Date(s.updatedAt).toLocaleDateString()}
                                                            </div>
                                                            <div className="w-1 h-1 rounded-full bg-slate-300" />
                                                            <div className="text-[10px] font-black text-blue-500 uppercase tracking-widest">
                                                                {s.zones?.length || 0} Zonas • {s.type === 'zone' ? 'Agrupado' : 'Detalhado'}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="p-2 rounded-xl group-hover:bg-blue-600 group-hover:text-white transition-all text-slate-300">
                                                    <ChevronRight size={20} />
                                                </div>
                                            </motion.button>
                                        ))
                                    )}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Footer Info */}
                <div className="px-8 py-6 bg-slate-50 border-t border-slate-100 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                        <CheckCircle2 size={14} className="text-emerald-500" />
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Dados Sincronizados com TSE</span>
                    </div>

                    <button
                        onClick={onClose}
                        className="px-6 py-2 bg-white border border-slate-200 hover:border-slate-300 text-slate-600 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all hover:bg-slate-100"
                    >
                        Fechar
                    </button>
                </div>
            </motion.div>
        </div>
    );
};
