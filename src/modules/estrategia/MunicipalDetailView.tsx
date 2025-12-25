import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, ChevronDown, ChevronUp, Building2, UserPlus, MapPin, Database, ShieldCheck } from 'lucide-react';
import type { MunicipalStrategy } from '../../types/strategy';

interface MunicipalDetailViewProps {
    municipality: MunicipalStrategy;
    comparisonCandidates?: any[];
    onAssignCoordinator?: (municipio: string) => void;
    onAssignSchoolLeader?: (zona: string, schoolId: string) => void;
}

export const MunicipalDetailView = ({
    municipality,
    comparisonCandidates = [],
    onAssignCoordinator,
    onAssignSchoolLeader,
}: MunicipalDetailViewProps) => {
    const [expandedZones, setExpandedZones] = useState<Set<string>>(new Set());

    const toggleZone = (zona: string) => {
        setExpandedZones(prev => {
            const newSet = new Set(prev);
            if (newSet.has(zona)) {
                newSet.delete(zona);
            } else {
                newSet.add(zona);
            }
            return newSet;
        });
    };

    const getPerformanceStyles = (performance?: string) => {
        switch (performance) {
            case 'excellent': return {
                bg: 'bg-emerald-600',
                from: 'from-emerald-600',
                via: 'via-emerald-700',
                to: 'to-emerald-800',
                text: 'text-emerald-50',
                light: 'bg-emerald-50',
                border: 'border-emerald-200'
            };
            case 'good': return {
                bg: 'bg-blue-600',
                from: 'from-blue-600',
                via: 'via-blue-700',
                to: 'to-blue-800',
                text: 'text-blue-50',
                light: 'bg-blue-50',
                border: 'border-blue-200'
            };
            case 'average': return {
                bg: 'bg-amber-500',
                from: 'from-amber-500',
                via: 'via-amber-600',
                to: 'to-amber-700',
                text: 'text-amber-50',
                light: 'bg-amber-50',
                border: 'border-amber-200'
            };
            case 'critical': return {
                bg: 'bg-rose-600',
                from: 'from-rose-600',
                via: 'via-rose-700',
                to: 'to-rose-800',
                text: 'text-rose-50',
                light: 'bg-rose-50',
                border: 'border-rose-200'
            };
            default: return {
                bg: 'bg-slate-600',
                from: 'from-slate-600',
                via: 'via-slate-700',
                to: 'to-slate-800',
                text: 'text-slate-50',
                light: 'bg-slate-50',
                border: 'border-slate-200'
            };
        }
    };

    const styles = getPerformanceStyles(municipality.performance);

    // Calcular estatísticas de oponentes
    const opponentStats = comparisonCandidates.map(candidate => {
        const totalVotes = municipality.oponentVotes[candidate.sq_candidato] || 0;
        const gap = municipality.votosPrincipal - totalVotes;
        return {
            candidate,
            votes: totalVotes,
            gap,
            percentage: municipality.votosPrincipal > 0 ? (totalVotes / municipality.votosPrincipal) * 100 : 0
        };
    });

    return (
        <div className="flex flex-col h-full bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 overflow-hidden">
            {/* Header Municipal */}
            <div className={`bg-gradient-to-br ${styles.from} ${styles.via} ${styles.to} p-8 text-white relative`}>
                {/* Decorative Pattern */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-20 -mt-20 blur-3xl pointer-events-none" />

                <div className="relative z-10">
                    <div className="flex items-start justify-between mb-8">
                        <div className="flex items-center gap-5">
                            <div className="p-5 bg-white/10 backdrop-blur-md rounded-[2rem] border border-white/20 shadow-2xl">
                                <Building2 size={40} className="text-white" />
                            </div>
                            <div>
                                <h1 className="text-4xl font-black uppercase tracking-tighter mb-2 leading-none">{municipality.municipio}</h1>
                                <div className="flex items-center gap-3">
                                    <span className="px-3 py-1 bg-white/10 backdrop-blur-sm rounded-lg text-xs font-black uppercase tracking-widest">{municipality.uf}</span>
                                    <span className="w-1.5 h-1.5 bg-white/30 rounded-full" />
                                    <span className="text-sm font-bold text-white/80">{municipality.totalZones} Zonas Ativas</span>
                                    <span className="w-1.5 h-1.5 bg-white/30 rounded-full" />
                                    <span className="text-sm font-bold text-white/80">{municipality.totalSchools} Colégios Eleitorais</span>
                                </div>
                            </div>
                        </div>

                        {municipality.ranking && (
                            <div className="flex flex-col items-center justify-center p-4 bg-white/10 backdrop-blur-md rounded-3xl border border-white/20 shadow-xl min-w-[80px]">
                                <div className="text-[10px] font-black uppercase tracking-[0.2em] text-white/60 mb-1">Ranking</div>
                                <div className="text-3xl font-black">#{municipality.ranking}</div>
                            </div>
                        )}
                    </div>

                    {/* Main Stats Grid */}
                    <div className="grid grid-cols-4 gap-4">
                        {[
                            { label: 'Total de Votos', value: municipality.votosPrincipal.toLocaleString('pt-BR'), icon: Users, detail: municipality.meta ? `Meta: ${municipality.meta.toLocaleString('pt-BR')}` : null },
                            { label: 'Média por Zona', value: Math.round(municipality.avgVotesPerZone).toLocaleString('pt-BR'), icon: MapPin },
                            { label: 'Votos por Colégio', value: Math.round(municipality.avgVotesPerSchool).toLocaleString('pt-BR'), icon: Database },
                            { label: 'Equipe Ativa', value: municipality.coordinators?.length || 0, icon: ShieldCheck }
                        ].map((stat, i) => (
                            <div key={i} className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-4 hover:bg-white/15 transition-all group">
                                <div className="flex items-center justify-between mb-3">
                                    <div className="text-[10px] font-black uppercase tracking-widest text-white/70">{stat.label}</div>
                                    <stat.icon size={16} className="text-white/40 group-hover:text-white/80 transition-colors" />
                                </div>
                                <div className="text-3xl font-black mb-1">{stat.value}</div>
                                {stat.detail && <div className="text-[10px] font-bold text-white/50 uppercase tracking-wider">{stat.detail}</div>}
                            </div>
                        ))}
                    </div>

                    {/* Opponent Comparison Inline */}
                    {opponentStats.length > 0 && (
                        <div className="mt-8 pt-6 border-t border-white/10">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-1.5 h-1.5 bg-rose-400 rounded-full animate-pulse" />
                                <div className="text-[10px] font-black uppercase tracking-[0.2em] text-white/60">Análise de Competitividade</div>
                            </div>
                            <div className="grid grid-cols-3 gap-4">
                                {opponentStats.map(({ candidate, votes, gap }) => (
                                    <div key={candidate.sq_candidato} className="bg-black/10 backdrop-blur-sm rounded-2xl p-4 border border-white/5 hover:bg-black/20 transition-all">
                                        <div className="flex items-center justify-between mb-2">
                                            <div className="text-xs font-black text-white/90 uppercase tracking-tight truncate pr-4">{candidate.nm_urna_candidato}</div>
                                            <div className={`text-[10px] font-black px-2 py-0.5 rounded-lg ${gap > 0 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>
                                                {gap > 0 ? 'Liderando' : 'Atrás'}
                                            </div>
                                        </div>
                                        <div className="flex items-baseline gap-3">
                                            <div className="text-2xl font-black">{votes.toLocaleString('pt-BR')}</div>
                                            <div className={`text-xs font-black ${gap > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                                {gap > 0 ? '+' : ''}{gap.toLocaleString('pt-BR')}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Coordenadores Municipais */}
            <div className="p-4 border-b border-slate-100 bg-slate-50/50">
                <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-black uppercase tracking-tight text-slate-900">Coordenação Municipal</h3>
                    <button
                        onClick={() => onAssignCoordinator && onAssignCoordinator(municipality.municipio)}
                        className="flex items-center gap-2 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black uppercase transition-all"
                    >
                        <UserPlus size={14} />
                        Adicionar
                    </button>
                </div>

                {municipality.coordinators && municipality.coordinators.length > 0 ? (
                    <div className="grid grid-cols-3 gap-2">
                        {municipality.coordinators.map(coordinator => (
                            <div key={coordinator.id} className="flex items-center gap-2 p-2 bg-white rounded-xl border border-slate-200">
                                <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600">
                                    <Users size={18} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="text-xs font-black text-slate-900 truncate">{coordinator.name}</div>
                                    <div className="text-[10px] text-slate-500 truncate">{coordinator.phone}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-4 text-slate-400 text-sm">
                        Nenhum coordenador atribuído
                    </div>
                )}
            </div>

            {/* Zonas Eleitorais */}
            <div className="flex-1 overflow-y-auto p-4">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-black uppercase tracking-tight text-slate-900">Zonas Eleitorais</h3>
                    <button
                        onClick={() => {
                            if (expandedZones.size === municipality.zones.length) {
                                setExpandedZones(new Set());
                            } else {
                                setExpandedZones(new Set(municipality.zones.map(z => z.zona)));
                            }
                        }}
                        className="text-xs font-black uppercase text-blue-600 hover:text-blue-700 transition-colors"
                    >
                        {expandedZones.size === municipality.zones.length ? 'Recolher Todas' : 'Expandir Todas'}
                    </button>
                </div>

                <div className="space-y-2">
                    {municipality.zones.map((zone) => {
                        const isExpanded = expandedZones.has(zone.zona);
                        const hasLeaders = zone.leaders && zone.leaders.length > 0;

                        return (
                            <div key={zone.zona} className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                                {/* Zone Header */}
                                <button
                                    onClick={() => toggleZone(zone.zona)}
                                    className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="flex items-center justify-center w-10 h-10 bg-blue-100 rounded-xl text-blue-600 font-black">
                                            {zone.zona}
                                        </div>
                                        <div className="text-left">
                                            <div className="text-sm font-black text-slate-900">Zona {zone.zona}</div>
                                            <div className="text-xs text-slate-500">{zone.schools.length} colégios eleitorais</div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-4">
                                        <div className="text-right">
                                            <div className="text-xs text-slate-400 font-bold uppercase tracking-wider">Votos</div>
                                            <div className="text-lg font-black text-slate-900">{zone.votosPrincipal.toLocaleString('pt-BR')}</div>
                                        </div>

                                        {hasLeaders && (
                                            <div className="flex items-center gap-1 px-2 py-1 bg-emerald-100 rounded-lg">
                                                <Users size={12} className="text-emerald-600" />
                                                <span className="text-xs font-black text-emerald-700">{zone.leaders!.length}</span>
                                            </div>
                                        )}

                                        {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                                    </div>
                                </button>

                                {/* Zone Details */}
                                <AnimatePresence>
                                    {isExpanded && (
                                        <motion.div
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: 'auto', opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            transition={{ duration: 0.2 }}
                                            className="border-t border-slate-100"
                                        >
                                            <div className="p-4 bg-slate-50/50 space-y-2">
                                                {zone.schools.map((school) => (
                                                    <div key={school.schoolId} className="bg-white rounded-xl border border-slate-200 p-3">
                                                        <div className="flex items-start justify-between">
                                                            <div className="flex-1">
                                                                <div className="text-sm font-black text-slate-900 mb-1">{school.schoolName}</div>
                                                                <div className="text-xs text-slate-500">{school.bairro}</div>
                                                            </div>

                                                            <div className="flex items-center gap-3">
                                                                <div className="text-right">
                                                                    <div className="text-xs text-slate-400 font-bold uppercase tracking-wider">Votos</div>
                                                                    <div className="text-base font-black text-slate-900">{school.votosPrincipal.toLocaleString('pt-BR')}</div>
                                                                </div>

                                                                {school.leaders && school.leaders.length > 0 ? (
                                                                    <div className="flex items-center gap-1 px-2 py-1 bg-emerald-100 rounded-lg">
                                                                        <Users size={12} className="text-emerald-600" />
                                                                        <span className="text-xs font-black text-emerald-700">{school.leaders.length}</span>
                                                                    </div>
                                                                ) : (
                                                                    <button
                                                                        onClick={() => onAssignSchoolLeader && onAssignSchoolLeader(zone.zona, school.schoolId)}
                                                                        className="p-2 rounded-lg border border-dashed border-emerald-200 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-all"
                                                                        title="Atribuir Liderança"
                                                                    >
                                                                        <UserPlus size={14} />
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </div>

                                                        {/* School Meta Progress */}
                                                        {school.meta && (
                                                            <div className="mt-3 pt-3 border-t border-slate-100">
                                                                <div className="flex items-center justify-between mb-1">
                                                                    <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">Meta</span>
                                                                    <span className="text-xs font-black text-slate-700">
                                                                        {school.meta.toLocaleString('pt-BR')} ({school.percent?.toFixed(1)}%)
                                                                    </span>
                                                                </div>
                                                                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                                                    <div
                                                                        className="h-full bg-blue-500 rounded-full transition-all"
                                                                        style={{ width: `${Math.min((school.votosPrincipal / school.meta) * 100, 100)}%` }}
                                                                    />
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};
