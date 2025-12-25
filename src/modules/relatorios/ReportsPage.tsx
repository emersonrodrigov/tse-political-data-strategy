import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
    BarChart3,
    TrendingDown,
    MapPin,
    School,
    AlertCircle,
    Award,
    Download,
    Filter,
    ChevronDown,
    ChevronUp,
    ExternalLink,
    UserPlus
} from 'lucide-react';
import { useAuth } from '../../services/auth/AuthContext';
import { PoliticoSelectorModal } from '../../components/permissions/ui/PoliticoSelectorModal';
import type { Politico } from '../../types/tse';

interface ZoneReport {
    zona: string;
    municipio: string;
    votos: number;
    escolas: number;
    lideranças: number;
    percentual: number;
}

interface SchoolReport {
    escola: string;
    zona: string;
    bairro: string;
    votos: number;
    lider?: string;
    status: 'high' | 'medium' | 'low' | 'zero';
}

interface ComparisonData {
    candidato: string;
    totalVotos: number;
    zonas: number;
    escolas: number;
    media: number;
}

export default function ReportsPage() {
    const { user } = useAuth();
    const [loading, setLoading] = useState(true);
    const [selectedPolitico, setSelectedPolitico] = useState<Politico | null>(null);
    const [comparisonPolitico, setComparisonPolitico] = useState<Politico | null>(null);
    const [isSelectorOpen, setIsSelectorOpen] = useState(false);
    const [isComparisonSelectorOpen, setIsComparisonSelectorOpen] = useState(false);
    const [expandedSection, setExpandedSection] = useState<string | null>('zones');

    // Mock data - será substituído por dados reais
    const zoneReports: ZoneReport[] = useMemo(() => [
        { zona: '001', municipio: 'São Paulo', votos: 1250, escolas: 12, lideranças: 3, percentual: 15.2 },
        { zona: '002', municipio: 'São Paulo', votos: 980, escolas: 8, lideranças: 2, percentual: 12.1 },
        { zona: '003', municipio: 'São Paulo', votos: 750, escolas: 10, lideranças: 2, percentual: 9.3 },
    ], []);

    const schoolReports: SchoolReport[] = useMemo(() => [
        { escola: 'E.M. João Silva', zona: '001', bairro: 'Centro', votos: 320, lider: 'Maria Santos', status: 'high' },
        { escola: 'Colégio Estadual', zona: '001', bairro: 'Jardins', votos: 280, lider: 'João Pedro', status: 'high' },
        { escola: 'E.M. Santos Dumont', zona: '002', bairro: 'Vila Nova', votos: 0, status: 'zero' },
    ], []);

    const comparisonData: ComparisonData[] = useMemo(() => [
        { candidato: selectedPolitico?.nm_urna_candidato || 'Principal', totalVotos: 12340, zonas: 45, escolas: 230, media: 53.7 },
        { candidato: comparisonPolitico?.nm_urna_candidato || 'Comparação', totalVotos: 8900, zonas: 45, escolas: 210, media: 42.4 },
    ], [selectedPolitico, comparisonPolitico]);

    useEffect(() => {
        loadUserData();
    }, [user]);

    const loadUserData = async () => {
        if (!user) return;

        try {
            setLoading(true);
            // Carregar político do perfil do usuário
            // const userProfile = await userService.getUserProfile(user.uid);
            // if (userProfile?.linkedPolitician) {
            //     setSelectedPolitico(userProfile.linkedPolitician);
            // }

            // Carregar estratégia ativa
            // const strategies = await strategyService.getUserStrategies(user.uid);
            // const active = strategies.find(s => s.isActive);
            // setActiveStrategy(active);
        } catch (error) {
            console.error('Error loading data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSelectPolitico = (politicos: Politico[]) => {
        if (politicos.length > 0) {
            setSelectedPolitico(politicos[0]);
        }
        setIsSelectorOpen(false);
    };

    const handleSelectComparison = (politicos: Politico[]) => {
        if (politicos.length > 0) {
            setComparisonPolitico(politicos[0]);
        }
        setIsComparisonSelectorOpen(false);
    };

    const exportToCSV = () => {
        // Implementar exportação
        console.log('Exporting to CSV...');
    };

    const toggleSection = (section: string) => {
        setExpandedSection(expandedSection === section ? null : section);
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-8">
            {/* Header */}
            <div className="mb-8">
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <h1 className="text-4xl font-black text-slate-900 tracking-tight">
                            Relatórios & Cenários
                        </h1>
                        <p className="text-sm text-slate-600 font-medium mt-2">
                            Análise comparativa e visualização de dados eleitorais
                        </p>
                    </div>
                    <button
                        onClick={exportToCSV}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-2xl font-black text-sm uppercase tracking-widest transition-all flex items-center gap-2 shadow-lg"
                    >
                        <Download size={16} />
                        Exportar CSV
                    </button>
                </div>

                {/* Seleção de Políticos */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-white p-6 rounded-2xl shadow-lg border-2 border-blue-200">
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-xs font-black text-blue-600 uppercase tracking-widest">Político Principal</span>
                            <button
                                onClick={() => setIsSelectorOpen(true)}
                                className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
                            >
                                <Filter size={14} />
                                Alterar
                            </button>
                        </div>
                        {selectedPolitico ? (
                            <div>
                                <p className="text-lg font-black text-slate-900">{selectedPolitico.nm_urna_candidato}</p>
                                <p className="text-sm text-slate-600">{selectedPolitico.sg_partido} - {selectedPolitico.nm_ue}</p>
                            </div>
                        ) : (
                            <button
                                onClick={() => setIsSelectorOpen(true)}
                                className="text-sm text-slate-500 hover:text-blue-600 font-medium"
                            >
                                Selecionar político...
                            </button>
                        )}
                    </div>

                    <div className="bg-white p-6 rounded-2xl shadow-lg border-2 border-red-200">
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-xs font-black text-red-600 uppercase tracking-widest">Comparar com</span>
                            <button
                                onClick={() => setIsComparisonSelectorOpen(true)}
                                className="text-xs font-bold text-red-600 hover:text-red-700 flex items-center gap-1"
                            >
                                <Filter size={14} />
                                {comparisonPolitico ? 'Alterar' : 'Adicionar'}
                            </button>
                        </div>
                        {comparisonPolitico ? (
                            <div>
                                <p className="text-lg font-black text-slate-900">{comparisonPolitico.nm_urna_candidato}</p>
                                <p className="text-sm text-slate-600">{comparisonPolitico.sg_partido} - {comparisonPolitico.nm_ue}</p>
                            </div>
                        ) : (
                            <button
                                onClick={() => setIsComparisonSelectorOpen(true)}
                                className="text-sm text-slate-500 hover:text-red-600 font-medium"
                            >
                                Selecionar oponente...
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Comparação Geral */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-[2rem] shadow-xl p-8 mb-6"
            >
                <h2 className="text-2xl font-black text-slate-900 mb-6 flex items-center gap-3">
                    <BarChart3 className="text-blue-600" size={28} />
                    Comparação Geral
                </h2>
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b-2 border-slate-200">
                                <th className="text-left py-4 px-4 text-xs font-black text-slate-600 uppercase tracking-widest">Candidato</th>
                                <th className="text-right py-4 px-4 text-xs font-black text-slate-600 uppercase tracking-widest">Total Votos</th>
                                <th className="text-right py-4 px-4 text-xs font-black text-slate-600 uppercase tracking-widest">Zonas</th>
                                <th className="text-right py-4 px-4 text-xs font-black text-slate-600 uppercase tracking-widest">Escolas</th>
                                <th className="text-right py-4 px-4 text-xs font-black text-slate-600 uppercase tracking-widest">Média/Escola</th>
                            </tr>
                        </thead>
                        <tbody>
                            {comparisonData.map((data, idx) => (
                                <tr key={idx} className={`border-b border-slate-100 ${idx === 0 ? 'bg-blue-50' : 'bg-red-50'}`}>
                                    <td className="py-4 px-4 font-black text-slate-900">{data.candidato}</td>
                                    <td className="py-4 px-4 text-right font-black text-slate-900">{data.totalVotos.toLocaleString()}</td>
                                    <td className="py-4 px-4 text-right font-bold text-slate-700">{data.zonas}</td>
                                    <td className="py-4 px-4 text-right font-bold text-slate-700">{data.escolas}</td>
                                    <td className="py-4 px-4 text-right font-bold text-slate-700">{data.media.toFixed(1)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </motion.div>

            {/* Votação por Zona */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-white rounded-[2rem] shadow-xl mb-6 overflow-hidden"
            >
                <button
                    onClick={() => toggleSection('zones')}
                    className="w-full p-8 flex items-center justify-between hover:bg-slate-50 transition-colors"
                >
                    <h2 className="text-2xl font-black text-slate-900 flex items-center gap-3">
                        <MapPin className="text-emerald-600" size={28} />
                        Votação por Zona Eleitoral
                    </h2>
                    {expandedSection === 'zones' ? <ChevronUp size={24} /> : <ChevronDown size={24} />}
                </button>

                {expandedSection === 'zones' && (
                    <div className="px-8 pb-8">
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b-2 border-slate-200">
                                        <th className="text-left py-4 px-4 text-xs font-black text-slate-600 uppercase tracking-widest">Zona</th>
                                        <th className="text-left py-4 px-4 text-xs font-black text-slate-600 uppercase tracking-widest">Município</th>
                                        <th className="text-right py-4 px-4 text-xs font-black text-slate-600 uppercase tracking-widest">Votos</th>
                                        <th className="text-right py-4 px-4 text-xs font-black text-slate-600 uppercase tracking-widest">Escolas</th>
                                        <th className="text-right py-4 px-4 text-xs font-black text-slate-600 uppercase tracking-widest">Lideranças</th>
                                        <th className="text-right py-4 px-4 text-xs font-black text-slate-600 uppercase tracking-widest">%</th>
                                        <th className="text-center py-4 px-4 text-xs font-black text-slate-600 uppercase tracking-widest">Ações</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {zoneReports.map((zone, idx) => (
                                        <tr key={idx} className="border-b border-slate-100 hover:bg-slate-50">
                                            <td className="py-4 px-4 font-black text-slate-900">{zone.zona}</td>
                                            <td className="py-4 px-4 font-bold text-slate-700">{zone.municipio}</td>
                                            <td className="py-4 px-4 text-right font-black text-blue-600">{zone.votos.toLocaleString()}</td>
                                            <td className="py-4 px-4 text-right font-bold text-slate-700">{zone.escolas}</td>
                                            <td className="py-4 px-4 text-right font-bold text-slate-700">{zone.lideranças}</td>
                                            <td className="py-4 px-4 text-right font-bold text-emerald-600">{zone.percentual}%</td>
                                            <td className="py-4 px-4">
                                                <div className="flex items-center justify-center gap-2">
                                                    <button
                                                        className="p-2 hover:bg-blue-100 rounded-lg text-blue-600 transition-colors"
                                                        title="Ver detalhes"
                                                    >
                                                        <ExternalLink size={16} />
                                                    </button>
                                                    <button
                                                        className="p-2 hover:bg-emerald-100 rounded-lg text-emerald-600 transition-colors"
                                                        title="Vincular liderança"
                                                    >
                                                        <UserPlus size={16} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </motion.div>

            {/* Colégios Eleitorais */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-white rounded-[2rem] shadow-xl mb-6 overflow-hidden"
            >
                <button
                    onClick={() => toggleSection('schools')}
                    className="w-full p-8 flex items-center justify-between hover:bg-slate-50 transition-colors"
                >
                    <h2 className="text-2xl font-black text-slate-900 flex items-center gap-3">
                        <School className="text-purple-600" size={28} />
                        Colégios Eleitorais
                    </h2>
                    {expandedSection === 'schools' ? <ChevronUp size={24} /> : <ChevronDown size={24} />}
                </button>

                {expandedSection === 'schools' && (
                    <div className="px-8 pb-8">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                            <div className="bg-emerald-50 p-6 rounded-2xl border-2 border-emerald-200">
                                <div className="flex items-center gap-3 mb-2">
                                    <Award className="text-emerald-600" size={24} />
                                    <span className="text-xs font-black text-emerald-700 uppercase tracking-widest">Top Performers</span>
                                </div>
                                <p className="text-3xl font-black text-emerald-900">15</p>
                                <p className="text-sm text-emerald-700 font-medium">Acima de 200 votos</p>
                            </div>

                            <div className="bg-amber-50 p-6 rounded-2xl border-2 border-amber-200">
                                <div className="flex items-center gap-3 mb-2">
                                    <TrendingDown className="text-amber-600" size={24} />
                                    <span className="text-xs font-black text-amber-700 uppercase tracking-widest">Baixo Desempenho</span>
                                </div>
                                <p className="text-3xl font-black text-amber-900">8</p>
                                <p className="text-sm text-amber-700 font-medium">Menos de 50 votos</p>
                            </div>

                            <div className="bg-red-50 p-6 rounded-2xl border-2 border-red-200">
                                <div className="flex items-center gap-3 mb-2">
                                    <AlertCircle className="text-red-600" size={24} />
                                    <span className="text-xs font-black text-red-700 uppercase tracking-widest">Zero Votos</span>
                                </div>
                                <p className="text-3xl font-black text-red-900">3</p>
                                <p className="text-sm text-red-700 font-medium">Ação urgente necessária</p>
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b-2 border-slate-200">
                                        <th className="text-left py-4 px-4 text-xs font-black text-slate-600 uppercase tracking-widest">Escola</th>
                                        <th className="text-left py-4 px-4 text-xs font-black text-slate-600 uppercase tracking-widest">Zona</th>
                                        <th className="text-left py-4 px-4 text-xs font-black text-slate-600 uppercase tracking-widest">Bairro</th>
                                        <th className="text-right py-4 px-4 text-xs font-black text-slate-600 uppercase tracking-widest">Votos</th>
                                        <th className="text-left py-4 px-4 text-xs font-black text-slate-600 uppercase tracking-widest">Líder</th>
                                        <th className="text-center py-4 px-4 text-xs font-black text-slate-600 uppercase tracking-widest">Status</th>
                                        <th className="text-center py-4 px-4 text-xs font-black text-slate-600 uppercase tracking-widest">Ações</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {schoolReports.map((school, idx) => (
                                        <tr key={idx} className="border-b border-slate-100 hover:bg-slate-50">
                                            <td className="py-4 px-4 font-black text-slate-900">{school.escola}</td>
                                            <td className="py-4 px-4 font-bold text-slate-700">{school.zona}</td>
                                            <td className="py-4 px-4 font-medium text-slate-600">{school.bairro}</td>
                                            <td className="py-4 px-4 text-right font-black text-blue-600">{school.votos.toLocaleString()}</td>
                                            <td className="py-4 px-4 font-medium text-slate-700">{school.lider || '-'}</td>
                                            <td className="py-4 px-4">
                                                <div className="flex justify-center">
                                                    <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${school.status === 'high' ? 'bg-emerald-100 text-emerald-700' :
                                                        school.status === 'medium' ? 'bg-blue-100 text-blue-700' :
                                                            school.status === 'low' ? 'bg-amber-100 text-amber-700' :
                                                                'bg-red-100 text-red-700'
                                                        }`}>
                                                        {school.status === 'high' ? 'Alto' :
                                                            school.status === 'medium' ? 'Médio' :
                                                                school.status === 'low' ? 'Baixo' :
                                                                    'Zero'}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="py-4 px-4">
                                                <div className="flex items-center justify-center gap-2">
                                                    <button
                                                        className="p-2 hover:bg-blue-100 rounded-lg text-blue-600 transition-colors"
                                                        title="Ver detalhes"
                                                    >
                                                        <ExternalLink size={16} />
                                                    </button>
                                                    {!school.lider && (
                                                        <button
                                                            className="p-2 hover:bg-emerald-100 rounded-lg text-emerald-600 transition-colors"
                                                            title="Vincular liderança"
                                                        >
                                                            <UserPlus size={16} />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </motion.div>

            {/* Modals */}
            <PoliticoSelectorModal
                isOpen={isSelectorOpen}
                onClose={() => setIsSelectorOpen(false)}
                onSelect={handleSelectPolitico}
                multiple={false}
            />

            <PoliticoSelectorModal
                isOpen={isComparisonSelectorOpen}
                onClose={() => setIsComparisonSelectorOpen(false)}
                onSelect={handleSelectComparison}
                multiple={false}
            />
        </div>
    );
}
