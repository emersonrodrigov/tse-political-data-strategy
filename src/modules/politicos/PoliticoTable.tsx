import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Search,
    User,
    MapPin,
    ChevronRight,
    FileText,
    LayoutGrid,
    List,
    Instagram,
    Facebook,
    Youtube,
    Twitter,
    Linkedin,
    Globe,
    ExternalLink,
    MessageCircle,
    Repeat,
    PieChart,
    X,
    Heart
} from 'lucide-react';
import { useAuth } from '../../services/auth/AuthContext';
import type { Politico } from '../../types/tse';
import { userService, isFederalElection } from '../../services/user/userService';
import { PoliticoDetailsModal } from './PoliticoDetailsModal';
import { GOOGLE_MAPS_CONFIG } from '../../config/googleMaps';

const SOCIAL_ORDER = {
    'instagram': 1,
    'facebook': 2,
    'youtube': 3,
    'tiktok': 4,
    'twitter': 5,
    'linkedin': 6,
    'site': 7,
    'whatsapp': 8,
    'outro': 9
};

const sortSocialNetworks = (redes: any[]) => {
    return [...redes].sort((a, b) => {
        const orderA = SOCIAL_ORDER[a.tipo_rede as keyof typeof SOCIAL_ORDER] || 99;
        const orderB = SOCIAL_ORDER[b.tipo_rede as keyof typeof SOCIAL_ORDER] || 99;
        return orderA - orderB;
    });
};

const SocialIcon = ({ tipo, url, size = 18 }: { tipo: string, url: string, size?: number }) => {
    const sanitizeUrl = (rawUrl: string, type: string) => {
        if (!rawUrl || typeof rawUrl !== 'string') return '';

        // 1. Basic decode and cleanup
        let clean = rawUrl;
        try {
            clean = decodeURIComponent(rawUrl);
        } catch (e) {
            // If decode fails (e.g. single % characters), use raw string
            clean = rawUrl;
        }
        clean = clean.trim();
        clean = clean.replace(/\/+$/, '').trim();

        // 2. Strip protocol if it exists to analyze the core content
        let content = clean.replace(/^https?:\/\//i, '').trim();

        // 3. Handle service names at the beginning followed by separators (space, dash, colon)
        // Example: "facebook daniela freire" -> "daniela freire"
        const servicePattern = new RegExp(`^${type}([\\s\\-:]+)?`, 'i');
        if (servicePattern.test(content)) {
            content = content.replace(servicePattern, '').trim();
        }

        // 4. Handle remaining common separators like " - "
        if (content.includes(' - ')) {
            const parts = content.split(' - ');
            content = parts[1] || parts[0];
            content = content.trim();
        }

        // 5. If it's still an absolute URL and valid, return it
        if (content.startsWith('http') || (content.includes('.') && !content.includes(' '))) {
            return content.startsWith('http') ? content : `https://${content}`;
        }

        // 6. Otherwise, treat it as a handle/name and build the platform URL
        // We clean spaces for handles (e.g., "daniela freire" -> "danielafreire")
        const handle = content.replace(/\s+/g, '').replace('@', '');

        if (handle) {
            switch (type.toLowerCase()) {
                case 'instagram': return `https://instagram.com/${handle}`;
                case 'facebook': return `https://facebook.com/${handle}`;
                case 'twitter': return `https://twitter.com/${handle}`;
                case 'youtube': return `https://youtube.com/@${handle}`;
                case 'tiktok': return `https://tiktok.com/@${handle}`;
                case 'linkedin': return `https://linkedin.com/in/${handle}`;
                case 'whatsapp': return `https://wa.me/${handle.replace(/\D/g, '')}`;
            }
        }

        // Fallback to original decoded string with protocol
        return clean.startsWith('http') ? clean : `https://${clean}`;
    };

    const getIcon = () => {
        switch (tipo) {
            case 'instagram': return <Instagram size={size} />;
            case 'facebook': return <Facebook size={size} />;
            case 'youtube': return <Youtube size={size} />;
            case 'twitter': return <Twitter size={size} />;
            case 'linkedin': return <Linkedin size={size} />;
            case 'tiktok': return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
                </svg>
            );
            case 'site': return <Globe size={size} />;
            case 'whatsapp': return <MessageCircle size={size} />;
            default: return url.includes('wa.me') || url.includes('whatsapp.com') ? <MessageCircle size={size} /> : <ExternalLink size={size} />;
        }
    };

    const getStyle = () => {
        switch (tipo) {
            case 'instagram': return 'text-pink-600 bg-pink-50 border-pink-100 hover:bg-pink-100 hover:shadow-pink-200';
            case 'facebook': return 'text-blue-600 bg-blue-50 border-blue-100 hover:bg-blue-100 hover:shadow-blue-200';
            case 'youtube': return 'text-red-600 bg-red-50 border-red-100 hover:bg-red-100 hover:shadow-red-200';
            case 'twitter': return 'text-sky-500 bg-sky-50 border-sky-100 hover:bg-sky-100 hover:shadow-sky-200';
            case 'linkedin': return 'text-blue-700 bg-blue-50 border-blue-100 hover:bg-blue-100 hover:shadow-blue-200';
            case 'tiktok': return 'text-slate-900 bg-slate-100 border-slate-200 hover:bg-slate-200 hover:shadow-slate-300';
            case 'site': return 'text-emerald-600 bg-emerald-50 border-emerald-100 hover:bg-emerald-100 hover:shadow-emerald-200';
            case 'whatsapp': return 'text-green-600 bg-green-50 border-green-100 hover:bg-green-100 hover:shadow-green-200';
            default:
                const isZap = url.includes('wa.me') || url.includes('whatsapp.com');
                return isZap
                    ? 'text-green-600 bg-green-50 border-green-100 hover:bg-green-100 hover:shadow-green-200'
                    : 'text-blue-600 bg-blue-50 border-blue-100 hover:bg-blue-100 hover:shadow-blue-200';
        }
    };

    const formattedUrl = sanitizeUrl(url, tipo);

    return (
        <motion.a
            href={formattedUrl}
            target="_blank"
            rel="noopener noreferrer"
            whileHover={{ scale: 1.15, y: -3 }}
            whileTap={{ scale: 0.9 }}
            className={`p-1.5 rounded-xl border-2 transition-all duration-300 shadow-sm hover:shadow-md ${getStyle()}`}
            onClick={(e) => e.stopPropagation()}
            title={tipo.charAt(0).toUpperCase() + tipo.slice(1)}
        >
            {getIcon()}
        </motion.a>
    );
};

import { SearchableSelect } from '../../components/SearchableSelect';

export const PoliticoTable = () => {
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
    const [searchTerm, setSearchTerm] = useState('');
    const [politicos, setPoliticos] = useState<Politico[]>([]);
    const [loading, setLoading] = useState(false); // Start as false because year is mandatory
    const [error, setError] = useState<string | null>(null);
    const [selectedPolitico, setSelectedPolitico] = useState<Politico | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const { user, profile, refreshProfile } = useAuth();
    const [favoritingId, setFavoritingId] = useState<string | null>(null);

    // Filter states
    const [anos, setAnos] = useState<number[]>([]);
    const [estados, setEstados] = useState<{ sg_uf: string, nm_estado: string }[]>([]);
    const [municipios, setMunicipios] = useState<string[]>([]);
    const [partidos, setPartidos] = useState<string[]>([]);
    const [isPartyStatsModalOpen, setIsPartyStatsModalOpen] = useState(false);

    const [selectedAno, setSelectedAno] = useState<string>('');
    const [selectedEstado, setSelectedEstado] = useState<string>('');
    const [selectedMunicipio, setSelectedMunicipio] = useState<string>('');
    const [selectedPartido, setSelectedPartido] = useState<string>('');
    const [selectedCargo, setSelectedCargo] = useState<string>(isFederalElection(selectedAno) ? 'DEPUTADO ESTADUAL' : 'VEREADOR');
    const [selectedStatus, setSelectedStatus] = useState<string>('');

    useEffect(() => {
        const loadInitialFilters = async () => {
            const anosList = await userService.listAnosEleicoes();
            setAnos(anosList);
        };
        loadInitialFilters();
    }, []);

    useEffect(() => {
        if (selectedAno) {
            const isFederal = isFederalElection(selectedAno);
            // Default cargo adjustment based on election type
            if (isFederal) {
                setSelectedCargo('DEPUTADO ESTADUAL');
            } else {
                setSelectedCargo('VEREADOR');
            }

            const loadDependentFilters = async () => {
                const [estadosList, partidosList] = await Promise.all([
                    userService.listEstados(),
                    userService.listPartidos(Number(selectedAno))
                ]);
                setEstados(estadosList);
                setPartidos(partidosList);
            };
            loadDependentFilters();
        } else {
            setEstados([]);
            setPartidos([]);
            setMunicipios([]);
            setSelectedEstado('');
            setSelectedMunicipio('');
            setSelectedPartido('');
        }
    }, [selectedAno]);

    useEffect(() => {
        setSelectedMunicipio(''); // Reset municipio when estado changes
        if (selectedEstado && selectedAno) {
            const loadMunicipios = async () => {
                const list = await userService.listMunicipios(selectedEstado, Number(selectedAno));
                setMunicipios(list);
            };
            loadMunicipios();
        } else {
            setMunicipios([]);
        }
    }, [selectedEstado, selectedAno]);

    useEffect(() => {
        const isFederal = isFederalElection(selectedAno);
        if (selectedAno && selectedEstado && (isFederal || selectedMunicipio)) {
            fetchPoliticos();
        } else {
            setPoliticos([]);
        }
    }, [selectedAno, selectedEstado, selectedMunicipio, selectedPartido]);

    const fetchPoliticos = async (forceRefresh = false) => {
        if (!selectedAno) return;

        const cacheKey = `politicos_${selectedAno}_${selectedEstado}_${selectedMunicipio}_${selectedPartido}`;

        if (!forceRefresh) {
            try {
                const cached = sessionStorage.getItem(cacheKey);
                if (cached) {
                    setPoliticos(JSON.parse(cached));
                    setLoading(false);
                    return;
                }
            } catch (e) {
                console.warn("[Cache] Erro ao ler do cache:", e);
            }
        }

        setLoading(true);
        setError(null);
        try {
            const data = await userService.listElectedPoliticos({
                ano: selectedAno,
                estado: selectedEstado,
                municipio: isFederalElection(selectedAno) ? '' : selectedMunicipio,
                partido: selectedPartido,
                searchTerm
            });

            // Safe Cache Storage with Quota Management
            try {
                sessionStorage.setItem(cacheKey, JSON.stringify(data));
            } catch (e: any) {
                if (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED') {
                    console.info("[Cache] Limite atingido. Limpando cache de políticos antigo...");
                    // Clear all political data cache to free space
                    Object.keys(sessionStorage).forEach(key => {
                        if (key.startsWith('politicos_')) {
                            sessionStorage.removeItem(key);
                        }
                    });
                    // Try one more time
                    try {
                        sessionStorage.setItem(cacheKey, JSON.stringify(data));
                    } catch (retryErr) {
                        console.warn("[Cache] Falha persistente ao salvar cache. Prosseguindo sem cache para esta consulta.");
                    }
                }
            }

            setPoliticos(data);
        } catch (err: any) {
            console.error(err);
            setError(err.message || "Erro ao carregar dados dos políticos.");
        } finally {
            setLoading(false);
        }
    };

    const handleToggleFavorite = async (e: React.MouseEvent, politicoId: string) => {
        e.stopPropagation();
        if (!user) return;

        setFavoritingId(politicoId);
        try {
            await userService.toggleFavoritePolitico(user.uid, politicoId);
            await refreshProfile();
        } catch (err) {
            console.error("Erro ao favoritar:", err);
        } finally {
            setFavoritingId(null);
        }
    };

    const filteredPoliticos = politicos.filter((p: Politico) => {
        const matchesSearch = searchTerm
            ? (p.nm_candidato.toLowerCase().includes(searchTerm.toLowerCase()) ||
                p.nm_urna_candidato.toLowerCase().includes(searchTerm.toLowerCase()) ||
                p.nr_candidato.includes(searchTerm))
            : true;

        const matchesStatus = selectedStatus
            ? (selectedStatus === 'Eleito'
                ? p.ds_sit_tot_turno?.toUpperCase().startsWith('ELEITO')
                : !p.ds_sit_tot_turno?.toUpperCase().startsWith('ELEITO'))
            : true;

        const matchesCargo = selectedCargo
            ? p.ds_cargo?.toUpperCase().includes(selectedCargo.toUpperCase())
            : true;

        return matchesSearch && matchesStatus && matchesCargo;
    });

    // Sort: Eleitos first, then Suplentes
    const sortedPoliticos = [...filteredPoliticos].sort((a: Politico, b: Politico) => {
        const aIsEleito = a.ds_sit_tot_turno?.toUpperCase().startsWith('ELEITO') ? 1 : 0;
        const bIsEleito = b.ds_sit_tot_turno?.toUpperCase().startsWith('ELEITO') ? 1 : 0;

        // 1. Eleitos first
        if (aIsEleito !== bIsEleito) {
            return bIsEleito - aIsEleito;
        }

        // 2. Within same status, sort by votes (descending)
        const aVotos = a.votos_total || a.total_votos || 0;
        const bVotos = b.votos_total || b.total_votos || 0;

        if (aVotos !== bVotos) {
            return bVotos - aVotos;
        }

        // 3. Tertiary sort by name if votes are equal
        return a.nm_urna_candidato.localeCompare(b.nm_urna_candidato);
    });

    // Party Statistics calculation
    const getPartyStats = () => {
        const stats: Record<string, { total: number, eleitos: number, naoEleitos: number }> = {};
        politicos.forEach((p: Politico) => {
            if (!stats[p.sg_partido]) {
                stats[p.sg_partido] = { total: 0, eleitos: 0, naoEleitos: 0 };
            }
            stats[p.sg_partido].total++;
            if (p.ds_sit_tot_turno?.toUpperCase().startsWith('ELEITO')) {
                stats[p.sg_partido].eleitos++;
            } else {
                stats[p.sg_partido].naoEleitos++;
            }
        });
        return Object.entries(stats)
            .map(([partido, data]) => ({ partido, ...data }))
            .sort((a, b) => b.total - a.total);
    };

    const partyStats = getPartyStats();

    return (
        <div className="space-y-6">
            {/* Upper Stats bar */}
            <motion.div
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => setIsPartyStatsModalOpen(true)}
                className="bg-white border-2 border-slate-100 rounded-2xl p-5 flex items-center justify-between shadow-sm cursor-pointer hover:border-blue-200 transition-all group"
            >
                <div className="flex items-center gap-4 text-slate-800 font-black px-2 uppercase tracking-tight">
                    <div className="p-3 bg-blue-50 rounded-2xl text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-all">
                        <PieChart size={24} />
                    </div>
                    <div>
                        <p className="text-lg leading-none">Estatísticas por Partido</p>
                        <p className="text-[10px] text-slate-400 font-bold mt-1">Visão geral da base carregada</p>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <span className="bg-blue-600 text-white px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest shadow-lg shadow-blue-100">
                        {partyStats.length} partidos
                    </span>
                    <div className="p-2 bg-slate-50 rounded-xl text-slate-300 group-hover:text-blue-600 group-hover:bg-blue-50 transition-all">
                        <ChevronRight size={20} />
                    </div>
                </div>
            </motion.div>

            {/* Compact Filter Section */}
            <div className="bg-white border-2 border-slate-100 rounded-[2rem] p-4 shadow-sm relative">
                <div className="flex flex-wrap items-center gap-3">
                    <SearchableSelect
                        label="Ano"
                        value={selectedAno}
                        onChange={setSelectedAno}
                        options={Array.from(new Set(anos)).sort((a, b) => b - a).map(a => ({ value: a.toString(), label: a.toString() }))}
                    />

                    <SearchableSelect
                        label="Estado"
                        value={selectedEstado}
                        onChange={setSelectedEstado}
                        disabled={!selectedAno}
                        options={Array.from(new Map(estados.map(e => [e.sg_uf, e])).values())
                            .sort((a, b) => a.nm_estado.localeCompare(b.nm_estado))
                            .map(e => ({ value: e.sg_uf, label: e.nm_estado }))}
                    />

                    {!isFederalElection(selectedAno) && (
                        <SearchableSelect
                            label="Município"
                            value={selectedMunicipio}
                            onChange={setSelectedMunicipio}
                            disabled={!selectedEstado}
                            options={['', ...Array.from(new Set(municipios.filter(m => m && m.trim() !== '')))].map(m => ({ value: m, label: m || 'Todos' }))}
                        />
                    )}

                    <SearchableSelect
                        label="Partido"
                        value={selectedPartido}
                        onChange={setSelectedPartido}
                        disabled={!selectedAno}
                        options={['', ...Array.from(new Set(partidos.filter(p => p && p.trim() !== '')))].map(p => ({ value: p, label: p || 'Todos' }))}
                    />

                    <SearchableSelect
                        label="Cargo"
                        value={selectedCargo}
                        onChange={setSelectedCargo}
                        options={[
                            { value: '', label: 'Todos' },
                            { value: 'VEREADOR', label: 'VEREADOR' },
                            { value: 'PREFEITO', label: 'PREFEITO' },
                            { value: 'DEPUTADO ESTADUAL', label: 'DEPUTADO ESTADUAL' },
                            { value: 'DEPUTADO FEDERAL', label: 'DEPUTADO FEDERAL' },
                            { value: 'SENADOR', label: 'SENADOR' },
                            { value: 'GOVERNADOR', label: 'GOVERNADOR' },
                            { value: 'PRESIDENTE', label: 'PRESIDENTE' }
                        ]}
                    />
                </div>

                {/* Filter Summary Tags */}
                <div className="flex flex-wrap items-center gap-2 mt-4 pt-4 border-t border-slate-50">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mr-2">Filtros Ativos:</span>
                    <AnimatePresence>
                        {selectedAno && (
                            <motion.span key="badge-ano" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
                                className="px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-[10px] font-black flex items-center gap-2 border border-blue-100">
                                {selectedAno} <X size={10} className="cursor-pointer hover:text-blue-800" onClick={() => setSelectedAno('')} />
                            </motion.span>
                        )}
                        {selectedEstado && (
                            <motion.span key="badge-estado" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
                                className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full text-[10px] font-black flex items-center gap-2 border border-emerald-100">
                                {selectedEstado} <X size={10} className="cursor-pointer hover:text-emerald-800" onClick={() => setSelectedEstado('')} />
                            </motion.span>
                        )}
                        {selectedMunicipio && (
                            <motion.span key="badge-municipio" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
                                className="px-3 py-1 bg-amber-50 text-amber-600 rounded-full text-[10px] font-black flex items-center gap-2 border border-amber-100">
                                {selectedMunicipio} <X size={10} className="cursor-pointer hover:text-amber-800" onClick={() => setSelectedMunicipio('')} />
                            </motion.span>
                        )}
                    </AnimatePresence>
                    {!loading && sortedPoliticos.length > 0 && (
                        <span className="ml-auto text-[10px] font-black text-slate-400 uppercase tracking-widest bg-slate-50 px-3 py-1 rounded-full">
                            {sortedPoliticos.length} Encontrados
                        </span>
                    )}
                </div>
            </div>

            {/* Secondary Search bar */}
            <div className="bg-white border-2 border-slate-100 rounded-[1.5rem] p-3 flex items-center gap-3 shadow-sm">
                <div className="relative flex-1 group">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors" size={18} />
                    <input
                        type="text"
                        placeholder="Buscar por nome ou número..."
                        className="w-full bg-slate-50 border-2 border-transparent rounded-xl py-3 pl-12 pr-4 text-xs outline-none focus:bg-white focus:border-blue-500 transition-all font-bold placeholder:text-slate-300 shadow-inner"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                <div className="w-48">
                    <select
                        value={selectedStatus}
                        onChange={(e) => setSelectedStatus(e.target.value)}
                        className="w-full bg-white border-2 border-slate-100 rounded-xl py-3 px-4 text-[11px] font-black text-slate-700 outline-none cursor-pointer focus:border-blue-500 transition-all appearance-none"
                    >
                        <option value="">Status: Todos</option>
                        <option value="Eleito">Status: Eleito</option>
                        <option value="Suplente">Status: Suplente</option>
                    </select>
                </div>

                <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
                    <button
                        onClick={() => setViewMode('grid')}
                        className={`p-2 rounded-lg transition-all ${viewMode === 'grid' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-400 hover:text-slate-600'}`}
                    >
                        <LayoutGrid size={16} />
                    </button>
                    <button
                        onClick={() => setViewMode('list')}
                        className={`p-2 rounded-lg transition-all ${viewMode === 'list' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-400 hover:text-slate-600'}`}
                    >
                        <List size={16} />
                    </button>
                </div>
            </div>

            {/* Cards Grid */}
            {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                        <div key={i} className="bg-white rounded-[2.5rem] p-6 border-2 border-slate-50 animate-pulse">
                            <div className="flex justify-center mb-6">
                                <div className="w-32 h-32 rounded-[2.5rem] bg-slate-100" />
                            </div>
                            <div className="space-y-3">
                                <div className="h-4 bg-slate-100 rounded-full w-3/4 mx-auto" />
                                <div className="h-3 bg-slate-50 rounded-full w-1/2 mx-auto" />
                                <div className="flex gap-2 justify-center mt-4">
                                    <div className="w-8 h-8 rounded-xl bg-slate-50" />
                                    <div className="w-8 h-8 rounded-xl bg-slate-50" />
                                    <div className="w-8 h-8 rounded-xl bg-slate-50" />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : error ? (
                <div className="p-12 text-center bg-rose-50 border-2 border-rose-100 rounded-[2.5rem] text-rose-600">
                    <p className="font-black text-xl mb-2">Ops! Ocorreu um erro.</p>
                    <p className="font-medium">{error}</p>
                    <button
                        onClick={() => fetchPoliticos(true)}
                        className="mt-6 px-8 py-3 bg-rose-600 text-white rounded-2xl font-black uppercase tracking-widest hover:bg-rose-700 transition-all"
                    >
                        Tentar Novamente
                    </button>
                </div>
            ) : !selectedAno || !selectedEstado || (!isFederalElection(selectedAno) && !selectedMunicipio) ? (
                <div className="p-20 text-center bg-white border-2 border-blue-50 rounded-[2.5rem] text-slate-400">
                    <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-6">
                        <MapPin size={40} className="text-blue-500" />
                    </div>
                    <p className="text-xl font-black text-slate-900 mb-2 uppercase italic tracking-tighter">Seleção obrigatória</p>
                    <p className="font-bold">
                        Informe o Ano e Estado {isFederalElection(selectedAno) ? '' : 'e Município'} para carregar a inteligência política.
                    </p>
                </div>
            ) : sortedPoliticos.length === 0 ? (
                <div className="p-20 text-center bg-white border-2 border-amber-100 rounded-[2.5rem] text-slate-400">
                    <div className="w-20 h-20 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-6">
                        <Search size={40} className="text-amber-500" />
                    </div>
                    <p className="font-black text-xl text-slate-900 mb-2 uppercase italic tracking-tighter">Nenhum dado encontrado</p>
                    <p className="font-bold text-slate-600">Não foram encontrados políticos para os filtros selecionados.</p>
                    <p className="text-sm mt-2">Tente ajustar o ano, estado ou município.</p>
                </div>
            ) : (
                viewMode === 'grid' ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {sortedPoliticos.map((p) => {
                            const rawStatus = p.ds_sit_tot_turno || 'Eleito';
                            const isEleito = rawStatus.toUpperCase().startsWith('ELEITO');
                            const displayStatus = isEleito ? 'ELEITO' : 'SUPLENTE';

                            return (
                                <motion.div
                                    key={p.sq_candidato}
                                    initial={{ opacity: 0, y: 15 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className={`bg-white rounded-[2.5rem] p-6 shadow-sm hover:shadow-xl transition-all duration-500 group relative border-2 overflow-hidden ${isEleito ? 'border-emerald-500/10 hover:border-emerald-500/30' : 'border-slate-100 hover:border-blue-500/30'}`}
                                >
                                    {/* Shine Effect for Elected */}
                                    {isEleito && (
                                        <motion.div
                                            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent"
                                            initial={{ x: '-100%' }}
                                            animate={{ x: '200%' }}
                                            transition={{
                                                duration: 3,
                                                repeat: Infinity,
                                                repeatDelay: 5,
                                                ease: "easeInOut"
                                            }}
                                        />
                                    )}

                                    {/* Pulsing Glow for Elected */}
                                    {isEleito && (
                                        <motion.div
                                            className="absolute inset-0 rounded-[2.5rem] bg-emerald-500/5"
                                            animate={{
                                                opacity: [0, 0.3, 0]
                                            }}
                                            transition={{
                                                duration: 2,
                                                repeat: Infinity,
                                                ease: "easeInOut"
                                            }}
                                        />
                                    )}

                                    {/* Floating Sparkles for Elected */}
                                    {isEleito && (
                                        <>
                                            {[...Array(3)].map((_, i) => (
                                                <motion.div
                                                    key={i}
                                                    className="absolute w-1 h-1 bg-emerald-400 rounded-full"
                                                    style={{
                                                        top: `${20 + i * 30}%`,
                                                        right: `${10 + i * 5}%`
                                                    }}
                                                    animate={{
                                                        y: [-10, -20, -10],
                                                        opacity: [0, 1, 0],
                                                        scale: [0, 1, 0]
                                                    }}
                                                    transition={{
                                                        duration: 2,
                                                        repeat: Infinity,
                                                        delay: i * 0.4,
                                                        ease: "easeInOut"
                                                    }}
                                                />
                                            ))}
                                        </>
                                    )}

                                    {/* Favorite Button */}
                                    <button
                                        onClick={(e) => handleToggleFavorite(e, p.sq_candidato)}
                                        className="absolute top-6 left-6 z-20 p-2.5 bg-white/80 backdrop-blur-md rounded-2xl shadow-sm hover:shadow-md transition-all group/fav"
                                    >
                                        <Heart
                                            size={20}
                                            className={`${profile?.favoritePoliticos?.includes(p.sq_candidato)
                                                ? 'fill-rose-500 text-rose-500'
                                                : 'text-slate-300 group-hover/fav:text-rose-300'
                                                } transition-colors ${favoritingId === p.sq_candidato ? 'animate-pulse' : ''}`}
                                        />
                                    </button>

                                    <div className="flex flex-col items-center relative z-10">
                                        {/* Profile Photo */}
                                        <div className="relative mb-6">
                                            <div className={`w-32 h-32 rounded-[2.5rem] overflow-hidden border-4 ${isEleito ? 'border-emerald-100' : 'border-slate-100'} shadow-2xl group-hover:scale-105 transition-transform duration-700 bg-slate-50`}>
                                                {p.foto_url ? (
                                                    <img src={p.foto_url} alt={p.nm_urna_candidato} className={`w-full h-full object-cover ${!isEleito ? 'grayscale contrast-125 brightness-90' : ''}`} />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center text-slate-200">
                                                        <User size={48} />
                                                    </div>
                                                )}
                                            </div>

                                            {/* Trophy Icon for Elected */}
                                            {isEleito && (
                                                <motion.div
                                                    className="absolute -top-2 -right-2 w-8 h-8 bg-gradient-to-br from-amber-400 to-amber-600 rounded-full flex items-center justify-center shadow-lg"
                                                    initial={{ scale: 0, rotate: -180 }}
                                                    animate={{
                                                        scale: 1,
                                                        rotate: 0,
                                                        y: [0, -3, 0]
                                                    }}
                                                    transition={{
                                                        scale: { duration: 0.5, delay: 0.2 },
                                                        rotate: { duration: 0.5, delay: 0.2 },
                                                        y: { duration: 1.5, repeat: Infinity, ease: "easeInOut" }
                                                    }}
                                                >
                                                    <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                                                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                                    </svg>
                                                </motion.div>
                                            )}

                                            {/* Re-election Badge */}
                                            {p.info_complementares?.st_reeleicao === 'S' && (
                                                <motion.div
                                                    className={`absolute -top-2 -left-2 w-10 h-10 bg-gradient-to-br ${isEleito ? 'from-emerald-500 via-emerald-600 to-emerald-800' : 'from-rose-500 via-rose-600 to-rose-800'} rounded-full flex items-center justify-center shadow-xl border-2 border-white z-20`}
                                                    initial={{ scale: 0, rotate: -90 }}
                                                    animate={{
                                                        scale: 1,
                                                        rotate: 0,
                                                        boxShadow: [
                                                            `0 0 0 0px ${isEleito ? 'rgba(16, 185, 129, 0)' : 'rgba(244, 63, 94, 0)'}`,
                                                            `0 0 0 8px ${isEleito ? 'rgba(16, 185, 129, 0.2)' : 'rgba(244, 63, 94, 0.2)'}`,
                                                            `0 0 0 0px ${isEleito ? 'rgba(16, 185, 129, 0)' : 'rgba(244, 63, 94, 0)'}`
                                                        ]
                                                    }}
                                                    transition={{
                                                        scale: { type: 'spring', damping: 12 },
                                                        boxShadow: { duration: 2, repeat: Infinity }
                                                    }}
                                                    title={isEleito ? "Reeleito" : "Não Reeleito"}
                                                >
                                                    <Repeat size={16} className="text-white" />
                                                </motion.div>
                                            )}

                                            <div className={`absolute -bottom-3 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl whitespace-nowrap z-10 ${isEleito ? 'bg-emerald-500 text-white' : 'bg-slate-800 text-white'}`}>
                                                {displayStatus}
                                            </div>
                                        </div>

                                        {/* Status and Re-election Info */}
                                        <div className="flex flex-col items-center gap-2 mb-4">


                                            {p.info_complementares?.st_reeleicao === 'S' && (
                                                <span className={`text-[10px] font-black ${isEleito ? 'text-emerald-600 bg-emerald-50' : 'text-rose-600 bg-rose-50'} px-3 py-1 rounded-full uppercase tracking-tighter flex items-center gap-1`}>
                                                    <Repeat size={10} />
                                                    {isEleito ? 'Reeleito' : 'Não Reeleito'}
                                                </span>
                                            )}
                                        </div>

                                        {/* Info */}
                                        <div className="text-center w-full space-y-1">
                                            <h3 className="text-lg font-black text-slate-900 truncate leading-tight">
                                                {p.nm_urna_candidato}
                                            </h3>
                                            <div className="flex items-center justify-center gap-2">
                                                <span className="text-blue-600 text-[11px] font-black tracking-tighter uppercase">{p.sg_partido}</span>
                                                <span className="w-1 h-1 bg-slate-300 rounded-full" />
                                                <span className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">{p.ds_cargo}</span>
                                            </div>
                                            <div className="pt-2 flex items-center justify-center gap-1.5 text-slate-400">
                                                <MapPin size={12} className="text-rose-500" />
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        const cityName = p.nm_municipio || p.nm_ue;
                                                        const state = p.sg_uf;
                                                        const searchQuery = encodeURIComponent(`${cityName}, ${state}, Brasil`);
                                                        window.open(`https://www.google.com/maps/search/?api=1&query=${searchQuery}&key=${GOOGLE_MAPS_CONFIG.apiKey}`, '_blank');
                                                    }}
                                                    className="text-[10px] font-black uppercase truncate max-w-[120px] hover:text-rose-600 hover:underline transition-colors cursor-pointer"
                                                >
                                                    {p.nm_municipio || p.nm_ue}
                                                </button>
                                            </div>

                                            {/* Social Media Row - Fixed height to maintain card alignment */}
                                            <div className="flex items-center justify-center gap-2 mt-3 h-8">
                                                {Array.isArray(p.redes_sociais) && p.redes_sociais.length > 0 ? (
                                                    sortSocialNetworks(p.redes_sociais).map((rede, idx) => (
                                                        <SocialIcon key={idx} tipo={rede.tipo_rede} url={rede.url} />
                                                    ))
                                                ) : (
                                                    <div className="h-full w-full opacity-0 pointer-events-none" />
                                                )}
                                            </div>
                                        </div>

                                        {/* Votes Badge */}
                                        <div className="mt-6 w-full bg-slate-50 rounded-3xl p-4 border border-slate-100/50 group-hover:bg-blue-50 group-hover:border-blue-100 transition-colors relative h-[88px] flex items-center justify-center">
                                            <div className="flex flex-col items-center">
                                                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Total de Votos</span>
                                                <span className="text-2xl font-black text-slate-900 tracking-tighter">
                                                    {p.votos_total?.toLocaleString('pt-BR') || p.total_votos?.toLocaleString('pt-BR') || (p as any).qtd_votos?.toLocaleString('pt-BR') || '0'}
                                                </span>
                                            </div>

                                            {/* Analyze on Map Floating Button */}
                                            <motion.button
                                                whileHover={{ scale: 1.1 }}
                                                whileTap={{ scale: 0.9 }}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    window.dispatchEvent(new CustomEvent('switchTab', { detail: { tab: 'map', politico: p } }));
                                                }}
                                                className="absolute right-4 p-2 bg-white rounded-xl text-blue-600 shadow-sm border border-blue-50 opacity-0 group-hover:opacity-100 transition-all hover:bg-blue-600 hover:text-white"
                                                title="Analisar no Mapa"
                                            >
                                                <MapPin size={16} />
                                            </motion.button>
                                        </div>

                                        {/* Ver Detalhes Button */}
                                        <button
                                            onClick={() => {
                                                setSelectedPolitico(p);
                                                setIsModalOpen(true);
                                            }}
                                            className="mt-4 w-full bg-blue-600 hover:bg-blue-700 text-white font-black text-xs uppercase tracking-widest py-3 px-6 rounded-2xl transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
                                        >
                                            <FileText size={16} />
                                            Ver Detalhes
                                        </button>
                                    </div>
                                </motion.div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="bg-white border-2 border-slate-100 rounded-[2.5rem] overflow-hidden shadow-sm">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-slate-50 border-b-2 border-slate-100">
                                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Candidato</th>
                                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Partido</th>
                                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Município</th>
                                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Votos</th>
                                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                                    <th className="px-8 py-5"></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {sortedPoliticos.map((p) => {
                                    const isEleito = p.ds_sit_tot_turno?.toUpperCase().startsWith('ELEITO');
                                    return (
                                        <tr key={p.sq_candidato} className="hover:bg-slate-50/50 transition-colors group">
                                            <td className="px-8 py-4">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-12 h-12 rounded-2xl overflow-hidden bg-slate-100 border-2 border-white shadow-sm shrink-0">
                                                        {p.foto_url ? (
                                                            <img src={p.foto_url} alt={p.nm_urna_candidato} className={`w-full h-full object-cover ${!isEleito ? 'grayscale opacity-70' : ''}`} />
                                                        ) : (
                                                            <div className="w-full h-full flex items-center justify-center text-slate-300">
                                                                <User size={20} />
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div>
                                                        <p className="font-black text-slate-900 uppercase tracking-tight leading-none">{p.nm_urna_candidato}</p>
                                                        <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase">
                                                            {p.ds_cargo}
                                                            {p.info_complementares?.st_reeleicao === 'S' && (
                                                                <span className={`ml-2 ${isEleito ? 'text-emerald-600' : 'text-rose-600'} font-black`}>
                                                                    • {isEleito ? 'REELEITO' : 'NÃO REELEITO'}
                                                                </span>
                                                            )}
                                                        </p>
                                                        {Array.isArray(p.redes_sociais) && p.redes_sociais.length > 0 && (
                                                            <div className="flex items-center gap-1.5 mt-2">
                                                                {sortSocialNetworks(p.redes_sociais).map((rede, idx) => (
                                                                    <SocialIcon key={idx} tipo={rede.tipo_rede} url={rede.url} size={14} />
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-8 py-4">
                                                <span className="bg-blue-50 text-blue-600 px-3 py-1 rounded-full text-[10px] font-black uppercase">{p.sg_partido}</span>
                                            </td>
                                            <td className="px-8 py-4">
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        const cityName = p.nm_municipio || p.nm_ue;
                                                        const state = p.sg_uf;
                                                        const searchQuery = encodeURIComponent(`${cityName}, ${state}, Brasil`);
                                                        window.open(`https://www.google.com/maps/search/?api=1&query=${searchQuery}&key=${GOOGLE_MAPS_CONFIG.apiKey}`, '_blank');
                                                    }}
                                                    className="flex items-center gap-2 text-slate-600 hover:text-rose-600 font-bold text-xs transition-colors hover:underline"
                                                >
                                                    <MapPin size={14} className="text-rose-500" />
                                                    {p.nm_municipio || p.nm_ue}
                                                </button>
                                            </td>
                                            <td className="px-8 py-4 text-right">
                                                <span className="font-black text-slate-900">
                                                    {p.votos_total?.toLocaleString('pt-BR') || p.total_votos?.toLocaleString('pt-BR') || '0'}
                                                </span>
                                            </td>
                                            <td className="px-8 py-4">
                                                <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${isEleito ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-600'}`}>
                                                    {isEleito ? 'ELEITO' : 'SUPLENTE'}
                                                </span>
                                            </td>
                                            <td className="px-8 py-4 text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <button
                                                        onClick={(e) => handleToggleFavorite(e, p.sq_candidato)}
                                                        className="p-2 hover:bg-rose-50 rounded-xl transition-all"
                                                        title="Favoritar"
                                                    >
                                                        <Heart
                                                            size={18}
                                                            className={`${profile?.favoritePoliticos?.includes(p.sq_candidato)
                                                                ? 'fill-rose-500 text-rose-500'
                                                                : 'text-slate-300'
                                                                } ${favoritingId === p.sq_candidato ? 'animate-pulse' : ''}`}
                                                        />
                                                    </button>
                                                    <button
                                                        onClick={() => {
                                                            setSelectedPolitico(p);
                                                            setIsModalOpen(true);
                                                        }}
                                                        className="p-2 hover:bg-blue-50 rounded-xl text-slate-400 hover:text-blue-600 transition-all opacity-0 group-hover:opacity-100"
                                                    >
                                                        <FileText size={20} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )
            )}

            <PoliticoDetailsModal
                politico={selectedPolitico}
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
            />

            {/* Party Statistics Modal */}
            <AnimatePresence>
                {isPartyStatsModalOpen && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsPartyStatsModalOpen(false)}
                            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            className="relative w-full max-w-lg bg-white rounded-[2.5rem] shadow-2xl overflow-hidden"
                        >
                            <div className="p-8 border-b border-slate-50 bg-slate-50/50 flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <div className="p-3 bg-blue-600 rounded-2xl text-white shadow-lg shadow-blue-100">
                                        <PieChart size={24} />
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-black text-slate-900 leading-none">Estatísticas por Partido</h3>
                                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Base: {politicos.length} políticos</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setIsPartyStatsModalOpen(false)}
                                    className="p-2 hover:bg-slate-100 rounded-xl text-slate-400 transition-colors"
                                >
                                    <X size={24} />
                                </button>
                            </div>

                            <div className="p-6 max-h-[60vh] overflow-y-auto custom-scrollbar">
                                <div className="space-y-3">
                                    {partyStats.map((stat, idx) => {
                                        const percentage = ((stat.total / politicos.length) * 100).toFixed(1);
                                        return (
                                            <motion.div
                                                key={stat.partido}
                                                initial={{ opacity: 0, x: -20 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                transition={{ delay: idx * 0.05 }}
                                                className="group p-4 bg-slate-50 hover:bg-blue-50 rounded-[1.5rem] border border-transparent hover:border-blue-100 transition-all"
                                            >
                                                <div className="flex items-center justify-between mb-2">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center text-xs font-black text-white group-hover:bg-blue-600 transition-colors">
                                                            {stat.partido.substring(0, 3)}
                                                        </div>
                                                        <div>
                                                            <span className="font-black text-slate-800 uppercase tracking-tight block">{stat.partido}</span>
                                                            <div className="flex gap-2 mt-0.5">
                                                                <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100 uppercase">
                                                                    {stat.eleitos} Eleitos
                                                                </span>
                                                                <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200 uppercase">
                                                                    {stat.naoEleitos} Não Eleitos
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="text-right">
                                                        <span className="text-lg font-black text-slate-900 leading-none">{stat.total}</span>
                                                        <p className="text-[10px] text-slate-400 font-bold uppercase">Total ({percentage}%)</p>
                                                    </div>
                                                </div>
                                                <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                                                    <motion.div
                                                        initial={{ width: 0 }}
                                                        animate={{ width: `${percentage}%` }}
                                                        className="h-full bg-blue-600 rounded-full"
                                                    />
                                                </div>
                                            </motion.div>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="p-8 bg-slate-50 border-t border-slate-100">
                                <button
                                    onClick={() => setIsPartyStatsModalOpen(false)}
                                    className="w-full bg-slate-900 text-white py-4 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-slate-800 transition-all shadow-lg shadow-slate-200"
                                >
                                    Fechar Estatísticas
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

