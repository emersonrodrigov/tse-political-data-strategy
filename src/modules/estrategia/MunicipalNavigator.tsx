import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, Search, Users, ChevronRight, SortAsc, SortDesc, Grid, List } from 'lucide-react';
import type { MunicipalStrategy } from '../../types/strategy';

interface MunicipalNavigatorProps {
    municipalities: MunicipalStrategy[];
    onSelectMunicipality: (municipio: string) => void;
    selectedMunicipality?: string;
}

type SortField = 'name' | 'votes' | 'zones' | 'performance';
type SortOrder = 'asc' | 'desc';
type ViewMode = 'grid' | 'list';

export const MunicipalNavigator = ({
    municipalities,
    onSelectMunicipality,
    selectedMunicipality,
}: MunicipalNavigatorProps) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [sortField, setSortField] = useState<SortField>('votes');
    const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
    const [viewMode, setViewMode] = useState<ViewMode>('grid');
    const [performanceFilter, setPerformanceFilter] = useState<string>('all');

    // Filtrar e ordenar municípios
    const filteredMunicipalities = useMemo(() => {
        let filtered = municipalities.filter(m =>
            m.municipio.toLowerCase().includes(searchTerm.toLowerCase())
        );

        // Filtro por performance
        if (performanceFilter !== 'all') {
            filtered = filtered.filter(m => m.performance === performanceFilter);
        }

        // Ordenação
        filtered.sort((a, b) => {
            let comparison = 0;
            switch (sortField) {
                case 'name':
                    comparison = a.municipio.localeCompare(b.municipio);
                    break;
                case 'votes':
                    comparison = a.votosPrincipal - b.votosPrincipal;
                    break;
                case 'zones':
                    comparison = a.totalZones - b.totalZones;
                    break;
                case 'performance':
                    const perfOrder: Record<string, number> = { excellent: 4, good: 3, average: 2, critical: 1 };
                    comparison = (perfOrder[a.performance || 'average'] || 0) - (perfOrder[b.performance || 'average'] || 0);
                    break;
            }
            return sortOrder === 'asc' ? comparison : -comparison;
        });

        return filtered;
    }, [municipalities, searchTerm, sortField, sortOrder, performanceFilter]);

    // Estatísticas gerais
    const stats = useMemo(() => {
        const total = municipalities.reduce((acc, m) => acc + m.votosPrincipal, 0);
        const avgPerCity = total / (municipalities.length || 1);
        const topCity = [...municipalities].sort((a, b) => b.votosPrincipal - a.votosPrincipal)[0];
        const criticalCities = municipalities.filter(m => m.performance === 'critical').length;

        return { total, avgPerCity, topCity, criticalCities };
    }, [municipalities]);

    const getPerformanceColor = (performance?: string) => {
        switch (performance) {
            case 'excellent': return 'emerald';
            case 'good': return 'blue';
            case 'average': return 'amber';
            case 'critical': return 'rose';
            default: return 'slate';
        }
    };

    const getPerformanceLabel = (performance?: string) => {
        switch (performance) {
            case 'excellent': return 'Excelente';
            case 'good': return 'Bom';
            case 'average': return 'Médio';
            case 'critical': return 'Crítico';
            default: return 'N/A';
        }
    };

    const toggleSort = (field: SortField) => {
        if (sortField === field) {
            setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
        } else {
            setSortField(field);
            setSortOrder('desc');
        }
    };

    return (
        <div className="flex flex-col h-full bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 overflow-hidden">
            {/* Header com Estatísticas */}
            <div className="bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-700 p-6 text-white">
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-white/10 backdrop-blur-sm rounded-2xl">
                            <MapPin size={28} />
                        </div>
                        <div>
                            <h2 className="text-2xl font-black uppercase tracking-tight">Navegação Municipal</h2>
                            <p className="text-xs text-blue-100 font-bold uppercase tracking-widest mt-1">
                                {municipalities.length} Municípios • {stats.total.toLocaleString('pt-BR')} Votos
                            </p>
                        </div>
                    </div>

                    {/* View Mode Toggle */}
                    <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-xl p-1">
                        <button
                            onClick={() => setViewMode('grid')}
                            className={`p-2 rounded-lg transition-all ${viewMode === 'grid' ? 'bg-white/20 text-white' : 'text-blue-200 hover:text-white'}`}
                            title="Visualização em Grade"
                        >
                            <Grid size={18} />
                        </button>
                        <button
                            onClick={() => setViewMode('list')}
                            className={`p-2 rounded-lg transition-all ${viewMode === 'list' ? 'bg-white/20 text-white' : 'text-blue-200 hover:text-white'}`}
                            title="Visualização em Lista"
                        >
                            <List size={18} />
                        </button>
                    </div>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-4 gap-3">
                    <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3">
                        <div className="text-[10px] font-black uppercase tracking-widest text-blue-100 mb-1">Total de Votos</div>
                        <div className="text-2xl font-black">{stats.total.toLocaleString('pt-BR')}</div>
                    </div>
                    <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3">
                        <div className="text-[10px] font-black uppercase tracking-widest text-blue-100 mb-1">Média por Cidade</div>
                        <div className="text-2xl font-black">{Math.round(stats.avgPerCity).toLocaleString('pt-BR')}</div>
                    </div>
                    <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3">
                        <div className="text-[10px] font-black uppercase tracking-widest text-blue-100 mb-1">Melhor Cidade</div>
                        <div className="text-sm font-black truncate">{stats.topCity?.municipio || 'N/A'}</div>
                        <div className="text-xs text-blue-100">{stats.topCity?.votosPrincipal.toLocaleString('pt-BR')} votos</div>
                    </div>
                    <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3">
                        <div className="text-[10px] font-black uppercase tracking-widest text-blue-100 mb-1">Cidades Críticas</div>
                        <div className="text-2xl font-black text-rose-300">{stats.criticalCities}</div>
                    </div>
                </div>
            </div>

            {/* Filtros e Busca */}
            <div className="p-4 border-b border-slate-100 bg-slate-50/50">
                <div className="flex items-center gap-3">
                    {/* Search */}
                    <div className="flex-1 relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input
                            type="text"
                            placeholder="Buscar município..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-11 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                        />
                    </div>

                    {/* Performance Filter */}
                    <select
                        value={performanceFilter}
                        onChange={(e) => setPerformanceFilter(e.target.value)}
                        className="px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                    >
                        <option value="all">Todas Performances</option>
                        <option value="excellent">Excelente</option>
                        <option value="good">Bom</option>
                        <option value="average">Médio</option>
                        <option value="critical">Crítico</option>
                    </select>

                    {/* Sort Buttons */}
                    <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl p-1">
                        <button
                            onClick={() => toggleSort('votes')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase transition-all ${sortField === 'votes' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                        >
                            Votos {sortField === 'votes' && (sortOrder === 'asc' ? <SortAsc size={12} className="inline ml-1" /> : <SortDesc size={12} className="inline ml-1" />)}
                        </button>
                        <button
                            onClick={() => toggleSort('name')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase transition-all ${sortField === 'name' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                        >
                            Nome
                        </button>
                    </div>
                </div>
            </div>

            {/* Lista de Municípios */}
            <div className="flex-1 overflow-y-auto p-4">
                {filteredMunicipalities.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-slate-400">
                        <MapPin size={48} className="mb-3 opacity-20" />
                        <p className="text-sm font-bold">Nenhum município encontrado</p>
                    </div>
                ) : (
                    <div className={viewMode === 'grid' ? 'grid grid-cols-2 gap-3' : 'flex flex-col gap-2'}>
                        <AnimatePresence mode="popLayout">
                            {filteredMunicipalities.map((municipality, index) => {
                                const isSelected = selectedMunicipality === municipality.municipio;
                                const perfColor = getPerformanceColor(municipality.performance);

                                return (
                                    <motion.button
                                        key={municipality.municipio}
                                        layout
                                        initial={{ opacity: 0, scale: 0.9 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.9 }}
                                        transition={{ delay: index * 0.02 }}
                                        onClick={() => onSelectMunicipality(municipality.municipio)}
                                        className={`
                                            relative overflow-hidden rounded-2xl border-2 transition-all text-left
                                            ${isSelected
                                                ? `border-${perfColor}-500 bg-${perfColor}-50 shadow-lg shadow-${perfColor}-200/50`
                                                : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-md'
                                            }
                                            ${viewMode === 'grid' ? 'p-4' : 'p-3 flex items-center justify-between'}
                                        `}
                                    >
                                        {/* Performance Indicator */}
                                        <div className={`absolute top-0 right-0 w-16 h-16 bg-${perfColor}-500/10 rounded-bl-full`} />

                                        <div className={viewMode === 'grid' ? '' : 'flex-1'}>
                                            {/* Header */}
                                            <div className="flex items-start justify-between mb-3">
                                                <div className="flex-1">
                                                    <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight mb-1 line-clamp-1">
                                                        {municipality.municipio}
                                                    </h3>
                                                    <div className={`inline-flex items-center gap-1 px-2 py-0.5 bg-${perfColor}-100 rounded-lg`}>
                                                        <div className={`w-1.5 h-1.5 rounded-full bg-${perfColor}-500`} />
                                                        <span className={`text-[9px] font-black uppercase tracking-wider text-${perfColor}-700`}>
                                                            {getPerformanceLabel(municipality.performance)}
                                                        </span>
                                                    </div>
                                                </div>
                                                {municipality.ranking && (
                                                    <div className="flex items-center justify-center w-8 h-8 bg-slate-900 rounded-xl text-white font-black text-xs">
                                                        #{municipality.ranking}
                                                    </div>
                                                )}
                                            </div>

                                            {/* Stats */}
                                            <div className={viewMode === 'grid' ? 'space-y-2' : 'flex items-center gap-4'}>
                                                <div>
                                                    <div className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-0.5">Votos</div>
                                                    <div className="text-lg font-black text-slate-900">{municipality.votosPrincipal.toLocaleString('pt-BR')}</div>
                                                </div>
                                                <div>
                                                    <div className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-0.5">Zonas</div>
                                                    <div className="text-sm font-black text-slate-700">{municipality.totalZones}</div>
                                                </div>
                                                <div>
                                                    <div className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-0.5">Colégios</div>
                                                    <div className="text-sm font-black text-slate-700">{municipality.totalSchools}</div>
                                                </div>
                                                {municipality.coordinators && municipality.coordinators.length > 0 && (
                                                    <div>
                                                        <div className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-0.5">Equipe</div>
                                                        <div className="flex items-center gap-1 text-emerald-600">
                                                            <Users size={12} />
                                                            <span className="text-sm font-black">{municipality.coordinators.length}</span>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Meta Progress */}
                                            {municipality.meta && (
                                                <div className="mt-3 pt-3 border-t border-slate-100">
                                                    <div className="flex items-center justify-between mb-1">
                                                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">Meta</span>
                                                        <span className="text-xs font-black text-slate-700">
                                                            {municipality.meta.toLocaleString('pt-BR')}
                                                        </span>
                                                    </div>
                                                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                                        <div
                                                            className={`h-full bg-${perfColor}-500 rounded-full transition-all`}
                                                            style={{ width: `${Math.min((municipality.votosPrincipal / municipality.meta) * 100, 100)}%` }}
                                                        />
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        {viewMode === 'list' && (
                                            <ChevronRight className={`ml-3 transition-transform ${isSelected ? 'rotate-90' : ''}`} size={20} />
                                        )}
                                    </motion.button>
                                );
                            })}
                        </AnimatePresence>
                    </div>
                )}
            </div>
        </div>
    );
};
