import { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, User, CheckCircle, Calendar, MapPin, Building2, Loader2, Map as LucideMap, ChevronDown, Heart } from 'lucide-react';
import { useAuth } from '../../../services/auth/AuthContext';
import { userService, isFederalElection } from '../../../services/user/userService';
import type { Politico } from '../../../types/tse';

interface PoliticoSelectorModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSelect: (politicos: Politico[]) => void;
    title?: string;
    initialSelected?: Politico[];
    contextPolitico?: Politico | null;
    multiple?: boolean;
}

// Searchable Select Component for better UX with many items
const SearchableSelect = ({
    label,
    value,
    onChange,
    options,
    placeholder,
    icon: Icon,
    disabled = false
}: {
    label: string,
    value: string,
    onChange: (val: string) => void,
    options: string[] | { value: string, label: string }[],
    placeholder: string,
    icon: any,
    disabled?: boolean
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const wrapperRef = useRef<HTMLDivElement>(null);

    const filteredOptions = options.filter(opt => {
        const labelStr = typeof opt === 'string' ? opt : opt.label;
        return labelStr.toLowerCase().includes(searchTerm.toLowerCase());
    });

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const selectedLabel = useMemo(() => {
        const found = options.find(opt => (typeof opt === 'string' ? opt : opt.value) === value);
        return found ? (typeof found === 'string' ? found : found.label) : placeholder;
    }, [value, options, placeholder]);

    return (
        <div className="relative" ref={wrapperRef}>
            <div
                onClick={() => !disabled && setIsOpen(!isOpen)}
                className={`bg-slate-50 border border-slate-100 rounded-xl px-4 py-2 cursor-pointer transition-all ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:border-blue-300'}`}
            >
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1 mb-1">
                    <Icon size={10} /> {label}
                </label>
                <div className="flex justify-between items-center">
                    <span className={`text-xs font-bold truncate ${value ? 'text-slate-700' : 'text-slate-400'}`}>
                        {selectedLabel}
                    </span>
                    <ChevronDown size={14} className={`text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </div>
            </div>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className="absolute z-[60] mt-2 w-full bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden"
                    >
                        <div className="p-3 border-b border-slate-50">
                            <div className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-xl border border-slate-100">
                                <Search size={14} className="text-slate-400" />
                                <input
                                    autoFocus
                                    type="text"
                                    className="bg-transparent border-none outline-none text-xs w-full font-bold"
                                    placeholder="Filtrar..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="max-h-60 overflow-y-auto py-1">
                            {filteredOptions.length === 0 && (
                                <div className="p-4 text-center text-xs text-slate-400 font-bold italic">Nenhum item encontrado</div>
                            )}
                            {filteredOptions.map((opt, idx) => {
                                const val = typeof opt === 'string' ? opt : opt.value;
                                const lab = typeof opt === 'string' ? opt : opt.label;
                                return (
                                    <div
                                        key={idx}
                                        onClick={() => {
                                            onChange(val);
                                            setIsOpen(false);
                                            setSearchTerm('');
                                        }}
                                        className={`px-4 py-2 text-xs font-bold cursor-pointer transition-colors ${val === value ? 'bg-blue-50 text-blue-600' : 'text-slate-600 hover:bg-slate-50'}`}
                                    >
                                        {lab}
                                    </div>
                                );
                            })}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

const PoliticoRow = ({
    p,
    isSelected,
    onToggle,
    isFavorite = false,
    onToggleFavorite,
    favoritingId
}: {
    p: Politico,
    isSelected: boolean,
    onToggle: () => void,
    isFavorite?: boolean,
    onToggleFavorite?: (e: React.MouseEvent, id: string) => void,
    favoritingId?: string | null
}) => (
    <div
        onClick={onToggle}
        className={`group p-4 rounded-2xl border transition-all cursor-pointer flex items-center gap-4 ${isSelected
            ? 'border-blue-500 bg-blue-50/50'
            : 'border-slate-100 bg-white hover:border-blue-300 hover:bg-slate-50'
            }`}
    >
        <div className={`w-12 h-12 rounded-xl overflow-hidden border transition-colors shrink-0 ${isSelected
            ? 'border-blue-300'
            : 'border-slate-200'
            }`}>
            {p.foto_url ? (
                <img
                    src={p.foto_url}
                    alt={p.nm_urna_candidato}
                    className="w-full h-full object-cover"
                />
            ) : (
                <div className={`w-full h-full flex items-center justify-center ${isSelected ? 'bg-blue-100' : 'bg-slate-100'}`}>
                    <User size={24} className={isSelected ? 'text-blue-600' : 'text-slate-400'} />
                </div>
            )}
        </div>
        <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
                <p className="font-extrabold text-slate-900 truncate uppercase tracking-tight">{p.nm_urna_candidato}</p>
                {onToggleFavorite && (
                    <button
                        onClick={(e) => onToggleFavorite(e, p.sq_candidato)}
                        disabled={favoritingId === p.sq_candidato}
                        className={`p-1.5 rounded-lg transition-all ${isFavorite ? 'bg-rose-50 text-rose-500' : 'text-slate-300 hover:bg-slate-100 hover:text-slate-400'}`}
                    >
                        <Heart
                            size={14}
                            className={`${isFavorite ? 'fill-rose-500' : ''} ${favoritingId === p.sq_candidato ? 'animate-pulse' : ''}`}
                        />
                    </button>
                )}
                {!onToggleFavorite && isFavorite && <Heart size={12} className="fill-rose-500 text-rose-500 shadow-sm" />}
            </div>
            <div className="flex flex-wrap items-center gap-2 mt-0.5">
                <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest">{p.sg_partido}</span>
                <span className="text-[10px] text-slate-400">•</span>
                <div className="flex items-center gap-1.5 px-2 py-0.5 bg-slate-100 rounded-lg">
                    <MapPin size={10} className="text-slate-400" />
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest truncate">
                        {p.ds_cargo} • {p.nm_municipio || p.nm_ue || '-'} {p.sg_uf}
                    </span>
                    {(p.nm_municipio || p.nm_ue) && (
                        <a
                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.nm_municipio || p.nm_ue} ${p.sg_uf}`)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="ml-0.5 text-blue-500 hover:text-blue-700 transition-colors"
                            title="Ver no Mapa"
                        >
                            <LucideMap size={10} />
                        </a>
                    )}
                </div>
            </div>
        </div>
        {isSelected ? (
            <CheckCircle size={22} className="text-blue-600" />
        ) : (
            <div className="w-5 h-5 rounded-full border-2 border-slate-200 group-hover:border-blue-300 transition-colors" />
        )}
    </div>
);

export const PoliticoSelectorModal = ({
    isOpen,
    onClose,
    onSelect,
    title = "Selecionar Candidato",
    initialSelected = [],
    contextPolitico = null,
    multiple = true
}: PoliticoSelectorModalProps) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [results, setResults] = useState<Politico[]>([]);
    const [selectedItems, setSelectedItems] = useState<Politico[]>(initialSelected);
    const [loading, setLoading] = useState(false);

    // Filter states
    const [anos, setAnos] = useState<number[]>([]);
    const [estados, setEstados] = useState<{ value: string, label: string }[]>([]);
    const [municipios, setMunicipios] = useState<string[]>([]);
    const [selectedAno, setSelectedAno] = useState<string>('');
    const [selectedEstado, setSelectedEstado] = useState<string>('');
    const [selectedMunicipio, setSelectedMunicipio] = useState<string>('');
    const { profile, refreshProfile } = useAuth();
    const [favoritePoliticos, setFavoritePoliticos] = useState<Politico[]>([]);
    const [activeTab, setActiveTab] = useState<'search' | 'favorites'>('search');
    const [loadingFavorites, setLoadingFavorites] = useState(false);
    const [favoritingId, setFavoritingId] = useState<string | null>(null);

    const handleToggleFavorite = async (e: React.MouseEvent, politicoId: string) => {
        e.stopPropagation();
        if (!profile?.uid) return;

        setFavoritingId(politicoId);
        try {
            await userService.toggleFavoritePolitico(profile.uid, politicoId);
            await refreshProfile();
        } catch (error) {
            console.error('Erro ao favoritar:', error);
        } finally {
            setFavoritingId(null);
        }
    };

    useEffect(() => {
        const loadInitialFilters = async () => {
            const anosList = await userService.listAnosEleicoes();
            setAnos(anosList);
            // Default to 2024 if not set
            if (!selectedAno && anosList.includes(2024)) {
                setSelectedAno('2024');
            }
        };
        loadInitialFilters();
    }, []);

    // Effect to auto-fill filters based on contextPolitico when modal opens
    useEffect(() => {
        if (isOpen && contextPolitico) {
            console.log("[PoliticoSelector] Preenchendo filtros de contexto:", contextPolitico.nm_urna_candidato);
            // Suggest same year, state and municipality (if municipal election)
            const anoStr = String(contextPolitico.ano_eleicao);
            setSelectedAno(anoStr);
            setSelectedEstado(contextPolitico.sg_uf);

            const isFederal = isFederalElection(anoStr);
            if (!isFederal && contextPolitico.nm_municipio) {
                // For municipal, we wait a bit or let individual effects handle it, 
                // but setting it here is the intent
                setSelectedMunicipio(contextPolitico.nm_municipio);
            } else if (!isFederal && contextPolitico.nm_ue) {
                setSelectedMunicipio(contextPolitico.nm_ue);
            } else {
                setSelectedMunicipio('');
            }
        }
    }, [isOpen, contextPolitico]);

    useEffect(() => {
        if (selectedAno) {
            const loadStates = async () => {
                const list = await userService.listEstados();
                setEstados(list.map(e => ({ value: e.sg_uf, label: e.nm_estado })));
            };
            loadStates();
        } else {
            setEstados([]);
            setMunicipios([]);
            setSelectedEstado('');
            setSelectedMunicipio('');
        }
    }, [selectedAno]);

    useEffect(() => {
        setSelectedMunicipio('');
        setResults([]); // Clear results when state changes
        const isFederal = isFederalElection(selectedAno);

        if (selectedEstado && selectedAno) {
            const loadMunicipios = async () => {
                if (!isFederal) {
                    const list = await userService.listMunicipios(selectedEstado, Number(selectedAno));
                    setMunicipios(list);

                    // Se estivermos em contexto mas o município ainda não tiver sido setado (ex: efeito de limpeza), restaurar
                    if (contextPolitico && (contextPolitico.nm_municipio || contextPolitico.nm_ue)) {
                        const mName = contextPolitico.nm_municipio || contextPolitico.nm_ue || '';
                        if (list.includes(mName)) {
                            setSelectedMunicipio(mName);
                        }
                    }
                } else {
                    setMunicipios([]);
                    // Se for federal, busca automático ao selecionar estado
                    handleSearch();
                }
            };
            loadMunicipios();
        } else {
            setMunicipios([]);
        }
    }, [selectedEstado, selectedAno]);

    const loadResults = async (term?: string) => {
        if (!selectedAno) return;

        const isFederal = isFederalElection(selectedAno);
        // Requisito: se municipal, precisa do município. Se federal, basta o estado.
        if (!selectedEstado || (!isFederal && !selectedMunicipio)) {
            setResults([]);
            return;
        }

        setLoading(true);
        try {
            const data = await userService.listElectedPoliticos({
                ano: selectedAno,
                estado: selectedEstado,
                municipio: isFederal ? '' : selectedMunicipio,
                searchTerm: term !== undefined ? term : (searchTerm || undefined)
            });
            setResults(data);
        } catch (error) {
            console.error('Error searching:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = () => {
        loadResults();
    };

    // Auto-load politicians when filters or search term change (debounced)
    useEffect(() => {
        const timeoutId = setTimeout(() => loadResults(), 300);
        return () => clearTimeout(timeoutId);
    }, [selectedAno, selectedEstado, selectedMunicipio, searchTerm]);

    // Load actual politico data for favorites
    useEffect(() => {
        if (isOpen && profile?.favoritePoliticos && profile.favoritePoliticos.length > 0) {
            const loadFavorites = async () => {
                setLoadingFavorites(true);
                try {
                    const favIds = profile.favoritePoliticos || [];
                    const favs = await userService.getPoliticosByIds(favIds);
                    setFavoritePoliticos(favs);
                } catch (e) {
                    console.error("Error loading favorites:", e);
                } finally {
                    setLoadingFavorites(false);
                }
            };
            loadFavorites();
        }
    }, [isOpen, profile?.favoritePoliticos]);

    const sortedResults = useMemo(() => {
        return [...results].sort((a: Politico, b: Politico) => a.nm_urna_candidato.localeCompare(b.nm_urna_candidato));
    }, [results]);

    const toggleSelection = (p: Politico) => {
        if (!multiple) {
            setSelectedItems([p]);
            return;
        }
        setSelectedItems((prev: Politico[]) => {
            const isSelected = prev.find((item: Politico) => item.sq_candidato === p.sq_candidato);
            if (isSelected) {
                return prev.filter((item: Politico) => item.sq_candidato !== p.sq_candidato);
            } else {
                return [...prev, p];
            }
        });
    };

    const isSelected = (id: string) => selectedItems.some(item => item.sq_candidato === id);

    const handleConfirm = () => {
        onSelect(selectedItems);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
            <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-200"
            >
                <div className="p-8 border-b border-slate-100 flex justify-between items-center">
                    <div>
                        <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">{title}</h3>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Busque na base de dados do TSE</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-50 rounded-xl transition-colors text-slate-400">
                        <X size={24} />
                    </button>
                </div>

                <div className="p-8 space-y-6">
                    {/* Filters Row */}
                    <div className={`grid ${isFederalElection(selectedAno) ? 'grid-cols-2' : 'grid-cols-3'} gap-3`}>
                        <div className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-2">
                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1 mb-1">
                                <Calendar size={10} /> Ano
                            </label>
                            <select
                                value={selectedAno}
                                onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setSelectedAno(e.target.value)}
                                className="w-full bg-transparent text-xs font-bold text-slate-700 outline-none"
                            >
                                <option value="">Ano...</option>
                                {anos.map((a: number) => <option key={a} value={a}>{a}</option>)}
                            </select>
                        </div>

                        <SearchableSelect
                            label="Estado"
                            value={selectedEstado}
                            onChange={setSelectedEstado}
                            options={estados}
                            placeholder="Estado..."
                            icon={MapPin}
                            disabled={!selectedAno}
                        />

                        {!isFederalElection(selectedAno) && (
                            <SearchableSelect
                                label="Município"
                                value={selectedMunicipio}
                                onChange={setSelectedMunicipio}
                                options={municipios}
                                placeholder="Município..."
                                icon={Building2}
                                disabled={!selectedEstado}
                            />
                        )}
                    </div>

                    <div className="flex gap-4">
                        <div className="flex-1 flex items-center gap-3 bg-slate-50 border border-slate-100 px-5 py-3 rounded-2xl focus-within:bg-white focus-within:border-blue-400 focus-within:ring-4 focus-within:ring-blue-100 transition-all shadow-inner">
                            <Search size={18} className="text-slate-400" />
                            <input
                                type="text"
                                placeholder="Nome do candidato..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                                className="bg-transparent border-none outline-none text-sm w-full text-slate-700 font-medium"
                            />
                        </div>
                        <button
                            onClick={handleSearch}
                            disabled={loading || !selectedAno || !selectedEstado || (!isFederalElection(selectedAno) && !selectedMunicipio)}
                            className="px-8 py-3 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 disabled:opacity-50 flex items-center gap-2"
                        >
                            {loading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
                            Buscar
                        </button>
                    </div>

                    {/* Tabs */}
                    <div className="flex items-center gap-6 border-b border-slate-100">
                        <button
                            onClick={() => setActiveTab('search')}
                            className={`pb-4 text-xs font-black uppercase tracking-widest transition-all relative ${activeTab === 'search' ? 'text-blue-600' : 'text-slate-400 hover:text-slate-600'}`}
                        >
                            Pesquisa Geral
                            {activeTab === 'search' && <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-1 bg-blue-600 rounded-full" />}
                        </button>
                        <button
                            onClick={() => setActiveTab('favorites')}
                            className={`pb-4 text-xs font-black uppercase tracking-widest transition-all relative flex items-center gap-2 ${activeTab === 'favorites' ? 'text-rose-600' : 'text-slate-400 hover:text-slate-600'}`}
                        >
                            <Heart size={14} className={activeTab === 'favorites' ? 'fill-rose-600' : ''} />
                            Favoritos ({favoritePoliticos.length})
                            {activeTab === 'favorites' && <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-1 bg-rose-600 rounded-full" />}
                        </button>
                    </div>

                    <div className="max-h-80 overflow-y-auto pr-2 scroll-area space-y-3">
                        {activeTab === 'search' ? (
                            <>
                                {loading && results.length === 0 && (
                                    <div className="flex flex-col items-center justify-center py-12 gap-3 text-slate-400">
                                        <Loader2 size={32} className="animate-spin text-blue-500" />
                                        <span className="text-xs font-bold uppercase tracking-widest">Buscando Candidatos...</span>
                                    </div>
                                )}
                                {sortedResults.map((p) => (
                                    <PoliticoRow
                                        key={p.sq_candidato}
                                        p={p}
                                        isSelected={isSelected(p.sq_candidato)}
                                        onToggle={() => toggleSelection(p)}
                                        isFavorite={profile?.favoritePoliticos?.includes(p.sq_candidato)}
                                        onToggleFavorite={handleToggleFavorite}
                                        favoritingId={favoritingId}
                                    />
                                ))}
                                {searchTerm && !loading && sortedResults.length === 0 && (
                                    <div className="text-center py-12 px-4 italic text-slate-400 font-medium">
                                        Nenhum resultado encontrado para "{searchTerm}"
                                    </div>
                                )}
                                {!searchTerm && results.length === 0 && !loading && (
                                    <div className="text-center py-12 px-4 italic text-slate-400 font-medium border-2 border-dashed border-slate-100 rounded-[2rem]">
                                        Selecione os filtros para listar candidatos locais
                                    </div>
                                )}
                            </>
                        ) : (
                            <>
                                {loadingFavorites && (
                                    <div className="flex flex-col items-center justify-center py-12 gap-3 text-slate-400">
                                        <Loader2 size={32} className="animate-spin text-rose-500" />
                                        <span className="text-xs font-bold uppercase tracking-widest">Carregando Favoritos...</span>
                                    </div>
                                )}
                                {favoritePoliticos.length === 0 && !loadingFavorites ? (
                                    <div className="text-center py-12 px-4 border-2 border-dashed border-rose-50 rounded-[2rem]">
                                        <Heart size={32} className="mx-auto mb-4 text-rose-100" />
                                        <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Nenhum favorito ainda</p>
                                        <p className="text-[10px] text-slate-300 font-bold uppercase mt-1">Favorite políticos na tela de consulta para vê-los aqui</p>
                                    </div>
                                ) : (
                                    favoritePoliticos
                                        .filter(p => p.nm_urna_candidato.toLowerCase().includes(searchTerm.toLowerCase()))
                                        .map((p) => (
                                            <PoliticoRow
                                                key={p.sq_candidato}
                                                p={p}
                                                isSelected={isSelected(p.sq_candidato)}
                                                onToggle={() => toggleSelection(p)}
                                                isFavorite
                                                onToggleFavorite={handleToggleFavorite}
                                                favoritingId={favoritingId}
                                            />
                                        ))
                                )}
                            </>
                        )}
                    </div>

                    {selectedItems.length > 0 && (
                        <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                            <span className="text-xs font-black text-slate-400 uppercase tracking-widest">
                                {selectedItems.length} selecionado(s)
                            </span>
                            <button
                                onClick={handleConfirm}
                                className="px-10 py-3 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-800 transition-all shadow-xl"
                            >
                                Confirmar Seleção
                            </button>
                        </div>
                    )}
                </div>
            </motion.div>
        </div>
    );
};
