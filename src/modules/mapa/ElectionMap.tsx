import { useState, useEffect, useMemo } from 'react';
import { APIProvider, Map, AdvancedMarker, Pin, InfoWindow } from '@vis.gl/react-google-maps';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, MapPin, Calendar, Building2, Users, Loader2, Plus, X, User, BarChart3, TrendingUp, Info, Zap } from 'lucide-react';
import { GOOGLE_MAPS_CONFIG } from '../../config/googleMaps';
import { userService, isFederalElection } from '../../services/user/userService';
import { strategyService } from '../../services/strategy/strategyService';
import { useAuth } from '../../services/auth/AuthContext';
import type { Politico } from '../../types/tse';
import { leadershipService, type Leadership } from '../../services/leadership/leadershipService';
import { LeadershipActionModal } from '../liderancas/LeadershipActionModal';
import { PoliticoSelectorModal } from '../../components/permissions/ui/PoliticoSelectorModal';

const API_KEY = GOOGLE_MAPS_CONFIG.apiKey;

const CANDIDATE_COLORS = [
    '#3b82f6', // blue (Principal)
    '#ef4444', // red
    '#10b981', // emerald
    '#f59e0b', // amber
    '#8b5cf6', // violet
    '#ec4899', // pink
];

const CAPITAL_COORDS: Record<string, { lat: number; lng: number }> = {
    'SP': { lat: -23.5505, lng: -46.6333 },
    'RJ': { lat: -22.9068, lng: -43.1729 },
    'MG': { lat: -19.9167, lng: -43.9345 },
    'BA': { lat: -12.9714, lng: -38.5014 },
    'PR': { lat: -25.4284, lng: -49.2733 },
    'RS': { lat: -30.0346, lng: -51.2177 },
    'PE': { lat: -8.0476, lng: -34.8770 },
    'CE': { lat: -3.7172, lng: -38.5433 },
    'PA': { lat: -1.4558, lng: -48.5044 },
    'SC': { lat: -27.5954, lng: -48.5480 },
    'GO': { lat: -16.6869, lng: -49.2648 },
    'MA': { lat: -2.5387, lng: -44.2825 },
    'ES': { lat: -20.3155, lng: -40.3128 },
    'PB': { lat: -7.1195, lng: -34.8450 },
    'RN': { lat: -5.7945, lng: -35.2110 },
    'AL': { lat: -9.6658, lng: -35.7350 },
    'MT': { lat: -15.6014, lng: -56.0979 },
    'PI': { lat: -5.0892, lng: -42.8016 },
    'DF': { lat: -15.7801, lng: -47.9292 },
    'MS': { lat: -20.4697, lng: -54.6201 },
    'SE': { lat: -10.9472, lng: -37.0731 },
    'RO': { lat: -8.7619, lng: -63.9039 },
    'TO': { lat: -10.1753, lng: -48.2982 },
    'AC': { lat: -9.9754, lng: -67.8243 },
    'AM': { lat: -3.1190, lng: -60.0217 },
    'RR': { lat: 2.8235, lng: -60.6758 },
    'AP': { lat: 0.0389, lng: -51.0664 }
};

export const ElectionMap = () => {
    // UI State
    const [selectedSchool, setSelectedSchool] = useState<any | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeRegion, setActiveRegion] = useState<string | null>(null);
    const [isSelectorOpen, setIsSelectorOpen] = useState(false);
    const [loading, setLoading] = useState(false);

    // Filter State
    const [anos, setAnos] = useState<number[]>([]);
    const [estados, setEstados] = useState<{ sg_uf: string, nm_estado: string }[]>([]);
    const [municipios, setMunicipios] = useState<string[]>([]);
    const [selectedAno, setSelectedAno] = useState<string>('');
    const [selectedEstado, setSelectedEstado] = useState<string>('');
    const [selectedMunicipio, setSelectedMunicipio] = useState<string>('');
    const [selectedPoliticos, setSelectedPoliticos] = useState<Politico[]>([]);
    const [politicoYears, setPoliticoYears] = useState<Record<string, number>>({});

    // Map State
    const [mapCenter, setMapCenter] = useState({ lat: -15.7801, lng: -47.9292 });
    const [mapZoom, setMapZoom] = useState(4);
    const [viewLevel, setViewLevel] = useState<'escola' | 'zona' | 'bairro'>('zona');
    const [votacoes, setVotacoes] = useState<any[]>([]);
    const [plottedPoliticoIds, setPlottedPoliticoIds] = useState<string[]>([]);
    const [allLeaders, setAllLeaders] = useState<Leadership[]>([]);
    const [selectedLeader, setSelectedLeader] = useState<Leadership | null>(null);
    const [isActionModalOpen, setIsActionModalOpen] = useState(false);

    const { profile } = useAuth();

    // 1. Initial Load
    useEffect(() => {
        const loadInitialFilters = async () => {
            const currentYear = new Date().getFullYear();
            const anosList = await userService.listAnosEleicoes();
            // Somente anos que já ocorreram
            const pastAnos = anosList.filter(a => a <= currentYear);
            setAnos(pastAnos);
            if (pastAnos.length > 0) setSelectedAno(String(pastAnos[0]));
        };
        loadInitialFilters();
    }, []);

    // 2. Link User Politician & Leaders & Listen for External Requests
    useEffect(() => {
        if (profile?.linkedPoliticoId && profile?.linkedPoliticoData && selectedPoliticos.length === 0) {
            const p = profile.linkedPoliticoData as Politico;
            setSelectedPoliticos([p]);
            setPoliticoYears({ [p.sq_candidato]: p.ano_eleicao });
            setPlottedPoliticoIds([p.sq_candidato]);
        }

        if (profile?.uid) {
            leadershipService.listUserLeaderships(profile.uid).then(setAllLeaders);
        }

        // Listen for requests to view a specific politico on the map
        const handleExternalSelection = (e: any) => {
            const { politico } = e.detail;
            if (politico) {
                setSelectedPoliticos(prev => {
                    const exists = prev.find(p => String(p.sq_candidato) === String(politico.sq_candidato));
                    if (exists) return prev;
                    return [...prev, politico];
                });
                setPlottedPoliticoIds(prev => {
                    const pId = String(politico.sq_candidato);
                    if (prev.includes(pId)) return prev;
                    return [...prev, pId];
                });
                setPoliticoYears(prev => ({
                    ...prev,
                    [politico.sq_candidato]: politico.ano_eleicao
                }));

                // Switch focus
                if (politico.sg_uf) {
                    setSelectedEstado(politico.sg_uf.toUpperCase());
                }
                if (politico.nm_municipio || politico.nm_ue) {
                    setSelectedMunicipio(politico.nm_municipio || politico.nm_ue);
                }
            }
        };

        window.addEventListener('switchTab', handleExternalSelection);
        return () => window.removeEventListener('switchTab', handleExternalSelection);
    }, [profile]);

    // Ensure all selected politicos have a year in politicoYears
    useEffect(() => {
        if (selectedPoliticos.length > 0) {
            const newYears = { ...politicoYears };
            let changed = false;
            selectedPoliticos.forEach(p => {
                if (!newYears[p.sq_candidato]) {
                    newYears[p.sq_candidato] = p.ano_eleicao;
                    changed = true;
                }
            });
            if (changed) setPoliticoYears(newYears);
        }
    }, [selectedPoliticos]);

    // 3. Load States & Auto-select
    useEffect(() => {
        if (selectedAno) {
            const loadStates = async () => {
                const list = await userService.listEstados();
                setEstados(list);

                if (!selectedEstado && selectedPoliticos.length > 0) {
                    const firstP = selectedPoliticos[0];
                    if (firstP.sg_uf) {
                        setSelectedEstado(firstP.sg_uf.toUpperCase());
                    }
                }
            };
            loadStates();
        }
    }, [selectedAno, selectedPoliticos, selectedEstado]);

    // 4. Load Municipios & Zoom to State
    useEffect(() => {
        setSelectedMunicipio('');
        const isFederal = isFederalElection(selectedAno);
        if (selectedEstado && selectedAno) {
            const loadMunicipios = async () => {
                if (!isFederal) {
                    const list = await userService.listMunicipios(selectedEstado, Number(selectedAno));
                    setMunicipios(list);
                } else {
                    setMunicipios([]);
                }
                const coords = CAPITAL_COORDS[selectedEstado];
                if (coords) {
                    setMapCenter(coords);
                    setMapZoom(isFederal ? 7 : 9);
                }
            };
            loadMunicipios();
            // Default to Zone level when looking at state to be "performant"
            setViewLevel('zona');
        }
    }, [selectedEstado, selectedAno]);

    // 5. Switch to School level when Municipio is selected
    useEffect(() => {
        if (selectedMunicipio) {
            setViewLevel('escola');
        }
    }, [selectedMunicipio]);

    const getMockCoords = (seed: string, base: { lat: number, lng: number }, pIndex: number = 0) => {
        const hash = seed.split('').reduce((acc, char) => char.charCodeAt(0) + acc, 0);
        const offset = pIndex * 0.00015;
        return {
            lat: base.lat + (hash % 100 / 1000) - 0.05 + offset,
            lng: base.lng + (hash % 100 / 1000) - 0.05 + offset
        };
    };

    // 6. Data Fetching Logic (Optimized for Zone/Municipio)
    useEffect(() => {
        const loadDetailedVotes = async () => {
            if (selectedPoliticos.length === 0 || !selectedEstado || !selectedAno) {
                setVotacoes([]);
                return;
            }
            setLoading(true);
            try {
                const baseCoords = CAPITAL_COORDS[selectedEstado] || { lat: -15.7801, lng: -47.9292 };

                // Fetch all in parallel for speed and reliability
                const fetchPromises = selectedPoliticos.map(async (p: Politico, i: number) => {
                    const color = CANDIDATE_COLORS[i % CANDIDATE_COLORS.length];
                    const pYear = politicoYears[p.sq_candidato] || Number(selectedAno);

                    const votes = await strategyService.fetchVotesForPolitician(
                        String(p.sq_candidato),
                        pYear,
                        selectedEstado,
                        selectedMunicipio || undefined
                    );

                    return votes.flatMap((doc: any) => {
                        if (doc.escolas && Array.isArray(doc.escolas)) {
                            return doc.escolas.map((esc: any) => {
                                const hasCoords = esc.latitude && esc.longitude;
                                const coords = hasCoords ? { lat: Number(esc.latitude), lng: Number(esc.longitude) } : getMockCoords(esc.nome_escola || String(Math.random()), baseCoords, i);
                                return {
                                    ...esc,
                                    politicoId: String(p.sq_candidato),
                                    color,
                                    nm_votavel: p.nm_urna_candidato,
                                    qt_votos: Number(esc.votos || esc.qt_votos || esc.TOTAL_VOTOS || 0),
                                    nm_local_votacao: esc.nome_escola || esc.nm_local_votacao || 'Local s/ nome',
                                    nm_bairro: esc.bairro || esc.nm_bairro || '',
                                    nr_zona: String(doc.nr_zona || doc.NR_ZONA || esc.zona || esc.nr_zona || ''),
                                    ds_local_votacao_endereco: esc.endereco || esc.ds_local_votacao_endereco || '',
                                    lat: coords.lat,
                                    lng: coords.lng,
                                    nm_municipio: doc.NM_UE || doc.NM_MUNICIPIO || doc.nm_municipio || esc.nm_municipio || ''
                                };
                            });
                        } else {
                            const hasCoords = (doc.latitude || doc.LATITUDE) && (doc.longitude || doc.LONGITUDE);
                            const locName = doc.nm_local_votacao || doc.NM_LOCAL_VOTACAO || doc.nome_escola || 'Local s/ nome';
                            const coords = hasCoords ? {
                                lat: Number(doc.latitude || doc.LATITUDE),
                                lng: Number(doc.longitude || doc.LONGITUDE)
                            } : getMockCoords(locName, baseCoords, i);

                            return {
                                ...doc,
                                politicoId: String(p.sq_candidato),
                                color,
                                nm_votavel: doc.nm_votavel || doc.NM_VOTAVEL || p.nm_urna_candidato,
                                qt_votos: Number(doc.qt_votos || doc.TOTAL_VOTOS || doc.votos || 0),
                                nm_local_votacao: locName,
                                nm_bairro: doc.nm_bairro || doc.NM_BAIRRO || doc.bairro || '',
                                nr_zona: String(doc.nr_zona || doc.NR_ZONA || doc.zona || ''),
                                ds_local_votacao_endereco: doc.ds_local_votacao_endereco || doc.endereco || '',
                                lat: coords.lat,
                                lng: coords.lng,
                                nm_municipio: doc.nm_municipio || doc.NM_MUNICIPIO || doc.NM_UE || ''
                            };
                        }
                    });
                });

                const allResults = await Promise.all(fetchPromises);
                const flatVotes = allResults.flat();
                setVotacoes(flatVotes);

                if (flatVotes.length > 0 && selectedMunicipio) {
                    setMapCenter({ lat: flatVotes[0].lat, lng: flatVotes[0].lng });
                    setMapZoom(12);
                }
            } catch (error) {
                console.error("Error loading map votes:", error);
            } finally {
                setLoading(false);
            }
        };
        loadDetailedVotes();
    }, [selectedEstado, selectedAno, selectedPoliticos, selectedMunicipio, politicoYears]);

    // 7. Memoized Clustering & Filtering Performance
    const displayItems = useMemo(() => {
        const filtered = votacoes.filter(v => {
            const isPlotted = plottedPoliticoIds.includes(String(v.politicoId));
            if (!isPlotted) return false;
            if (!searchTerm) return true;
            const term = searchTerm.toLowerCase();
            return v.nm_local_votacao?.toLowerCase().includes(term) || v.nm_bairro?.toLowerCase().includes(term);
        });

        if (viewLevel === 'zona') {
            const aggregated = filtered.reduce((acc: Record<string, any>, curr) => {
                const k = `${curr.politicoId}-${curr.nr_zona}`;
                if (!acc[k]) {
                    acc[k] = {
                        ...curr,
                        qt_votos: 0,
                        count: 0,
                        sumL: 0,
                        sumG: 0,
                        isCluster: true,
                        isZone: true,
                        nm_local_votacao: `ZONA ELEITORAL ${curr.nr_zona}`
                    };
                }
                acc[k].qt_votos += curr.qt_votos;
                acc[k].count++;
                acc[k].sumL += curr.lat;
                acc[k].sumG += curr.lng;
                return acc;
            }, {} as Record<string, any>);

            return Object.values(aggregated).map((z: any) => ({
                ...z,
                lat: z.sumL / z.count,
                lng: z.sumG / z.count
            }));
        }

        if (viewLevel === 'bairro') {
            const aggregated = filtered.reduce((acc: Record<string, any>, curr) => {
                const bName = curr.nm_bairro || 'Sem Bairro';
                const k = `${curr.politicoId}-${bName}`;
                if (!acc[k]) {
                    acc[k] = {
                        ...curr,
                        qt_votos: 0,
                        count: 0,
                        sumL: 0,
                        sumG: 0,
                        isCluster: true,
                        nm_local_votacao: `BAIRRO: ${bName.toUpperCase()}`
                    };
                }
                acc[k].qt_votos += curr.qt_votos;
                acc[k].count++;
                acc[k].sumL += curr.lat;
                acc[k].sumG += curr.lng;
                return acc;
            }, {} as Record<string, any>);

            return Object.values(aggregated).map((b: any) => ({
                ...b,
                lat: b.sumL / b.count,
                lng: b.sumG / b.count
            }));
        }

        return filtered;
    }, [votacoes, viewLevel, searchTerm, plottedPoliticoIds]);

    if (!API_KEY) {
        return (
            <div className="h-full flex items-center justify-center bg-slate-100 rounded-[2.5rem] border-2 border-dashed border-slate-300 p-12 text-center">
                <div>
                    <MapPin size={48} className="text-slate-300 mx-auto mb-4" />
                    <h3 className="text-xl font-bold text-slate-600">Google Maps não configurado</h3>
                </div>
            </div>
        );
    }

    return (
        <APIProvider apiKey={API_KEY}>
            <div className="h-full flex flex-col gap-6">
                {/* Header Section */}
                <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tight">Mapa Eleitoral</h2>
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Análise geoespacial de performance</p>
                        </div>
                        {loading && (
                            <div className="flex items-center gap-2 text-blue-600 font-bold text-[10px] uppercase tracking-widest bg-blue-50 px-4 py-2 rounded-xl border border-blue-100 animate-pulse">
                                <Loader2 size={14} className="animate-spin" /> Atualizando Mapa...
                            </div>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <div className="flex-1 min-w-[200px] grid grid-cols-2 lg:grid-cols-4 gap-3">
                            <div className="bg-white border-2 border-slate-100 rounded-2xl px-4 py-2 hover:border-blue-400 transition-colors">
                                <label className="text-[8px] font-black text-slate-400 uppercase mb-0.5 flex gap-1"><Calendar size={10} /> Ano</label>
                                <select value={selectedAno} onChange={(e) => setSelectedAno(e.target.value)} className="w-full bg-transparent text-xs font-bold text-slate-700 outline-none">
                                    <option value="">Anual...</option>
                                    {anos.map(a => <option key={a} value={a}>{a}</option>)}
                                </select>
                            </div>
                            <div className="bg-white border-2 border-slate-100 rounded-2xl px-4 py-2 hover:border-blue-400 transition-colors">
                                <label className="text-[8px] font-black text-slate-400 uppercase mb-0.5 flex gap-1"><MapPin size={10} /> Estado</label>
                                <select value={selectedEstado} onChange={(e) => setSelectedEstado(e.target.value)} disabled={!selectedAno} className="w-full bg-transparent text-xs font-bold text-slate-700 outline-none">
                                    <option value="">Filtrar UF</option>
                                    {estados.map(e => <option key={e.sg_uf} value={e.sg_uf}>{e.nm_estado}</option>)}
                                </select>
                            </div>
                            {!isFederalElection(selectedAno) && (
                                <div className="bg-white border-2 border-slate-100 rounded-2xl px-4 py-2 hover:border-blue-400 transition-colors">
                                    <label className="text-[8px] font-black text-slate-400 uppercase mb-0.5 flex gap-1"><Building2 size={10} /> Município</label>
                                    <select value={selectedMunicipio} onChange={(e) => setSelectedMunicipio(e.target.value)} disabled={!selectedEstado} className="w-full bg-transparent text-xs font-bold text-slate-700 outline-none">
                                        <option value="">Todos</option>
                                        {municipios.map(m => <option key={m} value={m}>{m}</option>)}
                                    </select>
                                </div>
                            )}
                            <div className="bg-white border-2 border-slate-100 rounded-2xl px-4 py-2 flex items-center gap-2">
                                <Search size={14} className="text-slate-400" />
                                <input type="text" placeholder="Escola ou Bairro..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="flex-1 bg-transparent text-xs font-bold text-slate-700 outline-none placeholder:text-slate-300" />
                            </div>
                        </div>

                        <div className="bg-slate-100 p-1.5 rounded-2xl flex gap-1 border border-slate-100">
                            {[
                                { id: 'zona', icon: Users, label: 'Zona' },
                                { id: 'bairro', icon: Building2, label: 'Bairro' },
                                { id: 'escola', icon: MapPin, label: 'Escola' }
                            ].map((level) => (
                                <button
                                    key={level.id}
                                    onClick={() => setViewLevel(level.id as any)}
                                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-black uppercase transition-all ${viewLevel === level.id ? 'bg-white text-blue-600 shadow-sm border border-slate-100' : 'text-slate-400 hover:text-slate-600'}`}
                                >
                                    <level.icon size={12} /> {level.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="flex items-center gap-4 bg-white/50 backdrop-blur-sm p-3 rounded-2xl border-2 border-slate-100 overflow-x-auto">
                        <button onClick={() => setIsSelectorOpen(true)} className="shrink-0 w-10 h-10 rounded-xl border-2 border-dashed border-slate-200 text-slate-400 flex items-center justify-center hover:border-blue-400 hover:bg-blue-50 transition-all">
                            <Plus size={20} />
                        </button>
                        <div className="flex items-center gap-3">
                            <AnimatePresence>
                                {selectedPoliticos.map((p, idx) => {
                                    const isPlotted = plottedPoliticoIds.includes(p.sq_candidato);
                                    return (
                                        <motion.div
                                            initial={{ opacity: 0, x: -10 }}
                                            animate={{ opacity: isPlotted ? 1 : 0.6, x: 0, scale: isPlotted ? 1 : 0.95 }}
                                            exit={{ opacity: 0, scale: 0.8 }}
                                            key={p.sq_candidato}
                                            className={`flex items-center gap-4 pl-1 pr-3 py-1 rounded-2xl border-2 transition-all cursor-pointer min-w-[240px] ${isPlotted ? 'bg-white border-slate-100 shadow-sm' : 'bg-slate-50 border-transparent text-slate-400'}`}
                                            onClick={() => {
                                                setPlottedPoliticoIds(prev =>
                                                    isPlotted ? prev.filter(id => id !== p.sq_candidato) : [...prev, p.sq_candidato]
                                                );
                                            }}
                                        >
                                            <div className="w-9 h-9 rounded-lg overflow-hidden border-2 shrink-0 bg-slate-50 flex items-center justify-center transition-all" style={{ borderColor: isPlotted ? CANDIDATE_COLORS[idx % CANDIDATE_COLORS.length] : '#cbd5e1' }}>
                                                {p.foto_url ? <img src={p.foto_url} className="w-full h-full object-cover" /> : <User size={14} className="text-slate-300" />}
                                            </div>
                                            <div className="flex flex-col flex-1 min-w-0">
                                                <span className={`text-[10px] font-black uppercase leading-tight truncate ${isPlotted ? 'text-slate-700' : 'text-slate-400'}`}>{p.nm_urna_candidato}</span>
                                                <div className="flex items-center gap-2 mt-1">
                                                    <span className="text-[8px] font-bold text-slate-400 uppercase">{p.sg_partido}</span>
                                                    <div className="w-1 h-1 rounded-full bg-slate-200" />

                                                    {/* Year Selector Per Politician */}
                                                    <select
                                                        value={politicoYears[p.sq_candidato] || selectedAno}
                                                        onClick={(e) => e.stopPropagation()}
                                                        onChange={(e) => {
                                                            const newYear = Number(e.target.value);
                                                            setPoliticoYears(prev => ({ ...prev, [p.sq_candidato]: newYear }));
                                                        }}
                                                        className="bg-blue-50 text-blue-600 text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md outline-none border-none cursor-pointer hover:bg-blue-100 transition-colors"
                                                    >
                                                        {p.tp_abrangencia === 'M' ? (
                                                            <>
                                                                <option value="2020">2020</option>
                                                                <option value="2024">2024</option>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <option value="2014">2014</option>
                                                                <option value="2018">2018</option>
                                                                <option value="2022">2022</option>
                                                            </>
                                                        )}
                                                    </select>
                                                </div>
                                            </div>
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setSelectedPoliticos(prev => prev.filter(i => i.sq_candidato !== p.sq_candidato));
                                                    setPlottedPoliticoIds(prev => prev.filter(id => id !== p.sq_candidato));
                                                    const newYears = { ...politicoYears };
                                                    delete newYears[p.sq_candidato];
                                                    setPoliticoYears(newYears);
                                                }}
                                                className="text-slate-200 hover:text-rose-500 transition-colors ml-1 p-1"
                                            >
                                                <X size={12} />
                                            </button>
                                        </motion.div>
                                    );
                                })}
                            </AnimatePresence>
                        </div>
                    </div>
                </div>

                <div className="flex-1 flex gap-6 overflow-hidden">
                    {/* Sidebar Stats */}
                    <div className="w-80 bg-white rounded-[2.5rem] border-2 border-slate-100 flex flex-col shadow-sm overflow-hidden">
                        <div className="p-6 border-b border-slate-50">
                            <h3 className="text-[10px] font-black text-slate-900 uppercase tracking-widest mb-1">Rank Regional</h3>
                            <p className="text-[8px] font-bold text-slate-400 uppercase">Maiores Bases de Votos</p>
                        </div>
                        <div className="flex-1 overflow-y-auto p-4 space-y-2">
                            {(() => {
                                const regions = votacoes.filter((v: any) => plottedPoliticoIds.includes(String(v.politicoId))).reduce((acc: Record<string, any>, curr: any) => {
                                    const name = curr.nm_bairro || `ZONA ${curr.nr_zona}` || 'Outros';
                                    if (!acc[name]) acc[name] = { name, votos: 0, lat: curr.lat, lng: curr.lng };
                                    acc[name].votos += curr.qt_votos;
                                    return acc;
                                }, {} as Record<string, any>);
                                const list = Object.values(regions).sort((a: any, b: any) => (b.votos as number) - (a.votos as number));
                                const maxV = list[0]?.votos || 1;
                                return list.map((reg: any) => (
                                    <button key={reg.name} onClick={() => { setMapCenter({ lat: reg.lat, lng: reg.lng }); setMapZoom(14); setActiveRegion(reg.name); }}
                                        className={`w-full p-4 rounded-3xl border-2 text-left transition-all ${activeRegion === reg.name ? 'border-blue-500 bg-blue-50/50' : 'border-slate-50 hover:border-slate-200 bg-white shadow-sm'}`}>
                                        <div className="flex justify-between items-start mb-2">
                                            <span className="text-[10px] font-black text-slate-900 uppercase truncate max-w-[140px] leading-tight">{reg.name}</span>
                                            <span className="text-[10px] font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-lg">{reg.votos.toLocaleString()}</span>
                                        </div>
                                        <div className="w-full bg-slate-100 h-1 rounded-full overflow-hidden">
                                            <motion.div initial={{ width: 0 }} animate={{ width: `${(reg.votos / maxV) * 100}%` }} className="bg-blue-500 h-full" />
                                        </div>
                                    </button>
                                ));
                            })()}
                        </div>
                    </div>

                    {/* Map Area */}
                    <div className="flex-1 relative rounded-[3rem] border-2 border-slate-200 overflow-hidden shadow-2xl">
                        <Map
                            center={mapCenter}
                            zoom={mapZoom}
                            mapId="bf50a91342517173"
                            onCenterChanged={e => setMapCenter(e.detail.center)}
                            onZoomChanged={e => setMapZoom(e.detail.zoom)}
                            disableDefaultUI={false}
                        >
                            {displayItems.map((v: any, idx: number) => (
                                <AdvancedMarker
                                    key={`${v.politicoId}-${idx}`}
                                    position={{ lat: v.lat, lng: v.lng }}
                                    onClick={() => setSelectedSchool(v)}
                                >
                                    <div className="relative group">
                                        {v.isZone && v.qt_votos > 500 && (
                                            <div className="absolute -inset-4 bg-blue-400/20 blur-xl rounded-full animate-pulse" />
                                        )}
                                        <Pin
                                            background={v.color}
                                            borderColor="#ffffff"
                                            glyphColor="#ffffff"
                                            scale={v.isZone ? 1.6 : 1.1}
                                            glyph={v.isZone ? (v.qt_votos >= 1000 ? Math.floor(v.qt_votos / 1000) + 'k' : String(v.qt_votos)) : undefined}
                                        />
                                    </div>
                                </AdvancedMarker>
                            ))}

                            {selectedSchool && (
                                <InfoWindow
                                    position={{ lat: selectedSchool.lat, lng: selectedSchool.lng }}
                                    onCloseClick={() => setSelectedSchool(null)}
                                >
                                    <div className="p-3 min-w-[220px]">
                                        <div className="flex items-center gap-2 mb-3">
                                            <div className="w-2 h-6 rounded-full" style={{ backgroundColor: selectedSchool.color }} />
                                            <div>
                                                <h4 className="font-black text-[11px] text-slate-900 uppercase leading-none">{selectedSchool.nm_local_votacao}</h4>
                                                <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-1">{selectedSchool.nm_municipio}</p>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-2 mb-3">
                                            <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                                                <span className="block text-[7px] font-black text-slate-400 uppercase tracking-widest mb-1">Votos</span>
                                                <span className="font-black text-sm text-slate-900">{selectedSchool.qt_votos.toLocaleString()}</span>
                                            </div>
                                            <div className="bg-blue-50 p-2 rounded-xl border border-blue-100">
                                                <span className="block text-[7px] font-black text-blue-400 uppercase tracking-widest mb-1">Zona</span>
                                                <span className="font-black text-sm text-blue-700">{selectedSchool.nr_zona}</span>
                                            </div>
                                        </div>

                                        {selectedSchool.nm_bairro && (
                                            <div className="flex items-center gap-2 text-[9px] font-bold text-slate-500 uppercase px-1">
                                                <Building2 size={10} /> {selectedSchool.nm_bairro}
                                            </div>
                                        )}
                                        {selectedSchool.ds_local_votacao_endereco && (
                                            <div className="flex items-start gap-2 text-[8px] font-medium text-slate-400 uppercase mt-2 px-1 border-t pt-2">
                                                <MapPin size={10} className="shrink-0" />
                                                <span>{selectedSchool.ds_local_votacao_endereco}</span>
                                            </div>
                                        )}

                                        <div className="mt-4 pt-3 border-t border-slate-50 flex justify-between items-center px-1">
                                            <span className="text-[8px] font-black text-slate-300 uppercase">{selectedSchool.nm_votavel}</span>
                                            <TrendingUp size={12} className="text-emerald-500" />
                                        </div>

                                        {/* Leadership Management directly from Pin */}
                                        <div className="mt-3 bg-slate-50 p-3 rounded-2xl border border-slate-100">
                                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-2">
                                                <Zap size={10} className="text-blue-500" /> Gestão Regional
                                            </p>
                                            {(() => {
                                                const neighborhood = selectedSchool.nm_bairro?.toLowerCase();
                                                const matchingLeaders = allLeaders.filter(l =>
                                                    l.neighborhood?.toLowerCase() === neighborhood ||
                                                    l.city?.toLowerCase() === selectedSchool.nm_municipio?.toLowerCase()
                                                );

                                                if (matchingLeaders.length > 0) {
                                                    return (
                                                        <div className="space-y-2">
                                                            {matchingLeaders.slice(0, 2).map(leader => (
                                                                <button
                                                                    key={leader.id}
                                                                    onClick={() => {
                                                                        setSelectedLeader(leader);
                                                                        setIsActionModalOpen(true);
                                                                    }}
                                                                    className="w-full flex items-center gap-2 bg-white p-2 rounded-xl border border-slate-100 hover:border-blue-200 transition-all text-left group"
                                                                >
                                                                    <div className="w-6 h-6 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center font-black text-[8px]">
                                                                        {leader.name.charAt(0)}
                                                                    </div>
                                                                    <div className="flex-1 min-w-0">
                                                                        <p className="text-[9px] font-black text-slate-700 truncate">{leader.name}</p>
                                                                        <p className="text-[7px] font-bold text-slate-400 uppercase">Ver Metas / Agir</p>
                                                                    </div>
                                                                    <Plus size={10} className="text-slate-300 group-hover:text-blue-500" />
                                                                </button>
                                                            ))}
                                                        </div>
                                                    );
                                                }

                                                return (
                                                    <p className="text-[8px] font-bold text-slate-400 uppercase italic">Nenhuma liderança vinculada a este bairro</p>
                                                );
                                            })()}
                                        </div>
                                    </div>
                                </InfoWindow>
                            )}
                        </Map>

                        {/* No Data Overlay */}
                        {votacoes.length === 0 && selectedPoliticos.length > 0 && !loading && (
                            <div className="absolute inset-0 flex items-center justify-center bg-white/70 backdrop-blur-md z-20">
                                <div className="text-center p-10 bg-white rounded-[3rem] shadow-2xl border border-slate-100 max-w-sm">
                                    <div className="w-20 h-20 bg-blue-50 rounded-3xl flex items-center justify-center mx-auto mb-6">
                                        <Info size={40} className="text-blue-500" />
                                    </div>
                                    <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">Dados não Disponíveis</h3>
                                    <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mt-3 leading-relaxed">
                                        Não existem registros para <span className="text-blue-600 font-black">{selectedEstado}</span> nos anos selecionados: <span className="text-blue-600 font-black">{Array.from(new Set(Object.values(politicoYears))).join(', ') || selectedAno}</span>.
                                    </p>
                                    <div className="mt-8 flex flex-col gap-2 bg-slate-50 p-6 rounded-2xl text-left">
                                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 mb-2"><BarChart3 size={12} /> Tente o seguinte:</p>
                                        <div className="text-[10px] font-bold text-slate-600 flex flex-col gap-2">
                                            {isFederalElection(selectedAno) ? (
                                                <p>• Verifique o ano no card do candidato (Federais: 2018/2022)</p>
                                            ) : (
                                                <p>• Verifique o ano no card do candidato (Municipais: 2020/2024)</p>
                                            )}
                                            <p>• Selecione outro estado do Brasil no menu superior</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Floating Stats */}
                        <div className="absolute bottom-10 right-10 bg-slate-900/95 backdrop-blur-xl text-white p-8 rounded-[2.5rem] shadow-2xl flex gap-10 border border-white/10 z-10">
                            <div className="flex flex-col">
                                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Votos Mapeados</span>
                                <span className="text-2xl font-black tabular-nums">{votacoes.reduce((s: number, v: any) => s + v.qt_votos, 0).toLocaleString()}</span>
                            </div>
                            <div className="w-px bg-white/10 my-1" />
                            <div className="flex flex-col">
                                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Pontos de Coleta</span>
                                <span className="text-2xl font-black text-blue-400 tabular-nums">{displayItems.length}</span>
                            </div>
                        </div>

                        {/* Legend */}
                        <div className="absolute top-10 left-10 bg-white/90 backdrop-blur-md p-5 rounded-3xl border border-slate-100 shadow-xl z-10 space-y-3">
                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1">Legenda</span>
                            <div className="flex items-center gap-3">
                                <div className="w-3 h-3 rounded-full bg-blue-500" />
                                <span className="text-[10px] font-bold text-slate-700 uppercase">Principal</span>
                            </div>
                            {selectedPoliticos.length > 1 && (
                                <div className="flex items-center gap-3">
                                    <div className="w-3 h-3 rounded-full bg-rose-500" />
                                    <span className="text-[10px] font-bold text-slate-700 uppercase">Oponentes</span>
                                </div>
                            )}
                            <div className="w-full h-px bg-slate-100 my-2" />
                            <div className="flex items-center gap-3">
                                <TrendingUp size={12} className="text-blue-500" />
                                <span className="text-[9px] font-black text-slate-400 uppercase">Nível: {viewLevel}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <PoliticoSelectorModal
                    isOpen={isSelectorOpen}
                    onClose={() => setIsSelectorOpen(false)}
                    onSelect={(politicos: Politico[]) => {
                        const unique = [...selectedPoliticos];
                        const newIds = [...plottedPoliticoIds];
                        const newYears = { ...politicoYears };

                        politicos.forEach((p: Politico) => {
                            const pId = String(p.sq_candidato);
                            if (!unique.find(u => String(u.sq_candidato) === pId)) {
                                unique.push(p);
                                newYears[pId] = p.ano_eleicao;
                                if (!newIds.includes(pId)) {
                                    newIds.push(pId);
                                }
                            }
                        });

                        setSelectedPoliticos(unique);
                        setPoliticoYears(newYears);
                        setPlottedPoliticoIds(newIds);
                        setIsSelectorOpen(false);
                    }}
                    title="Analisar Candidato no Mapa"
                    initialSelected={selectedPoliticos}
                />

                <LeadershipActionModal
                    isOpen={isActionModalOpen}
                    onClose={() => setIsActionModalOpen(false)}
                    leader={selectedLeader}
                    onSuccess={() => {
                        // Refresh leaders to see updated goals/stats
                        if (profile?.uid) {
                            leadershipService.listUserLeaderships(profile.uid).then(setAllLeaders);
                        }
                    }}
                />
            </div>
        </APIProvider>
    );
};
