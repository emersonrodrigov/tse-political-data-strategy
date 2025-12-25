import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, User, CheckCircle, Mail, Phone, Plus, Tag, Briefcase, MessageCircle, MapPin, Map } from 'lucide-react';
import type { Leadership } from '../../../services/leadership/leadershipService';

interface LeadershipSelectorModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSelect: (leader: Leadership) => void;
    onCreateNew: (data: Partial<Leadership>) => void;
    leaderships: Leadership[];
    currentLeaders: Leadership[];
    title?: string;
    onFinish?: () => Promise<void>;
    isLoading?: boolean;
}

export const LeadershipSelectorModal = ({
    isOpen,
    onClose,
    onSelect,
    onCreateNew,
    leaderships,
    currentLeaders,
    title = "Vincular Equipe / Responsável",
    onFinish,
    isLoading = false
}: LeadershipSelectorModalProps) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [isCreating, setIsCreating] = useState(false);
    const [isFinishing, setIsFinishing] = useState(false);
    const [typeFilter, setTypeFilter] = useState<'all' | 'lideranca' | 'responsavel' | 'coordenador'>('all');

    // New Form State
    const [newName, setNewName] = useState('');
    const [newEmail, setNewEmail] = useState('');
    const [newPhone, setNewPhone] = useState('');
    const [newBirthDate, setNewBirthDate] = useState('');
    const [newCep, setNewCep] = useState('');
    const [newAddress, setNewAddress] = useState('');
    const [newAddressNumber, setNewAddressNumber] = useState('');
    const [newNeighborhood, setNewNeighborhood] = useState('');
    const [newCity, setNewCity] = useState('');
    const [newState, setNewState] = useState('');
    const [newCoordinatorId, setNewCoordinatorId] = useState('');
    const [isLoadingCep, setIsLoadingCep] = useState(false);

    // Pre-fill form with current leader data when modal opens
    useEffect(() => {
        if (isOpen && currentLeaders.length > 0) {
            const leader = currentLeaders[0];
            setNewName(leader.name || '');
            setNewEmail(leader.email || '');
            setNewPhone(leader.phone || '');
            setNewBirthDate(leader.birthDate || '');
            setNewCep(leader.cep || '');
            setNewAddress(leader.address || '');
            setNewAddressNumber(leader.addressNumber || '');
            setNewNeighborhood(leader.neighborhood || '');
            setNewCity(leader.city || '');
            setNewState(leader.state || '');
        }
    }, [isOpen, currentLeaders]);

    const filteredLeaderships = useMemo(() => {
        return leaderships.filter(l => {
            // Search term filter
            const matchesSearch = l.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                l.email?.toLowerCase().includes(searchTerm.toLowerCase());

            // Type filter
            const matchesType = typeFilter === 'all' ||
                l.type?.toLowerCase() === typeFilter ||
                l.role?.toLowerCase().includes(typeFilter);

            return matchesSearch && matchesType;
        });
    }, [leaderships, searchTerm, typeFilter]);

    // Filter only coordinators and supervisors for the dropdown
    const coordinators = useMemo(() => {
        return leaderships.filter(l =>
            l.type?.toLowerCase() === 'coordenador' ||
            l.type?.toLowerCase() === 'responsavel' ||
            l.role?.toLowerCase().includes('coordenador') ||
            l.role?.toLowerCase().includes('responsavel')
        );
    }, [leaderships]);

    const isSelected = (id: string) => currentLeaders.some(cl => cl.id === id);

    const handleCEPBlur = async () => {
        const cep = newCep.replace(/\D/g, '');
        if (cep.length !== 8) return;

        setIsLoadingCep(true);
        try {
            const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
            const data = await response.json();
            if (!data.erro) {
                setNewAddress(data.logradouro);
                setNewNeighborhood(data.bairro);
                setNewCity(data.localidade);
                setNewState(data.uf);
            }
        } catch (error) {
            console.error('Error fetching CEP:', error);
        } finally {
            setIsLoadingCep(false);
        }
    };

    const formatPhone = (value: string) => {
        const numbers = value.replace(/\D/g, '');
        if (numbers.length <= 10) {
            return numbers.replace(/(\d{2})(\d{4})(\d{0,4})/, (_, ddd, first, second) => {
                let formatted = `(${ddd}`;
                if (first) formatted += `) ${first}`;
                if (second) formatted += `-${second}`;
                return formatted;
            });
        }
        return numbers.replace(/(\d{2})(\d{5})(\d{0,4})/, (_, ddd, first, second) => {
            let formatted = `(${ddd}`;
            if (first) formatted += `) ${first}`;
            if (second) formatted += `-${second}`;
            return formatted;
        });
    };

    const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const formatted = formatPhone(e.target.value);
        setNewPhone(formatted);
    };

    const handleCreate = () => {
        if (!newName.trim()) return;
        onCreateNew({
            name: newName,
            email: newEmail,
            phone: newPhone,
            birthDate: newBirthDate,
            cep: newCep,
            address: newAddress,
            addressNumber: newAddressNumber,
            neighborhood: newNeighborhood,
            city: newCity,
            state: newState,
            coordinatorId: newCoordinatorId || undefined,
            type: 'lideranca' // Default to leadership
        });

        // Reset
        setNewName('');
        setNewEmail('');
        setNewPhone('');
        setNewBirthDate('');
        setNewCep('');
        setNewAddress('');
        setNewAddressNumber('');
        setNewNeighborhood('');
        setNewCity('');
        setNewState('');
        setNewCoordinatorId('');
        setIsCreating(false);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
            <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[90vh]"
            >
                {/* Header */}
                <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                    <div>
                        <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tight">{title}</h3>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Gerencie os responsáveis por esta zona/escola</p>
                    </div>
                    <button onClick={onClose} className="p-3 hover:bg-white hover:shadow-md rounded-2xl transition-all text-slate-400 hover:text-rose-500 bg-white/50 border border-transparent hover:border-slate-100">
                        <X size={24} />
                    </button>
                </div>

                <div className="p-8 overflow-y-auto scroll-area space-y-6 flex-1">
                    {/* Search and Action Bar */}
                    <div className="flex gap-4">
                        <div className="flex-1 flex items-center gap-3 bg-slate-50 border border-slate-100 px-5 py-4 rounded-2xl focus-within:bg-white focus-within:border-blue-400 focus-within:ring-4 focus-within:ring-blue-100 transition-all shadow-inner">
                            <Search size={20} className="text-slate-400" />
                            <input
                                type="text"
                                placeholder="Buscar por nome ou email..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="bg-transparent border-none outline-none text-base w-full text-slate-700 font-medium placeholder:text-slate-300"
                            />
                        </div>
                        <button
                            onClick={() => setIsCreating(true)}
                            className="px-6 py-4 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-500/20 flex items-center gap-2 shrink-0"
                        >
                            <Plus size={18} />
                            Novo Membro
                        </button>
                    </div>

                    {/* Quick Type Filter */}
                    <div className="flex items-center gap-3">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Filtro Rápido:</span>
                        <div className="flex items-center gap-2 bg-slate-100 rounded-2xl p-1">
                            <button
                                onClick={() => setTypeFilter('all')}
                                className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${typeFilter === 'all'
                                    ? 'bg-white text-blue-600 shadow-sm'
                                    : 'text-slate-500 hover:text-slate-700'
                                    }`}
                            >
                                Todos
                            </button>
                            <button
                                onClick={() => setTypeFilter('lideranca')}
                                className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${typeFilter === 'lideranca'
                                    ? 'bg-white text-blue-600 shadow-sm'
                                    : 'text-slate-500 hover:text-slate-700'
                                    }`}
                            >
                                Liderança
                            </button>
                            <button
                                onClick={() => setTypeFilter('responsavel')}
                                className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${typeFilter === 'responsavel'
                                    ? 'bg-white text-blue-600 shadow-sm'
                                    : 'text-slate-500 hover:text-slate-700'
                                    }`}
                            >
                                Responsáveis
                            </button>
                            <button
                                onClick={() => setTypeFilter('coordenador')}
                                className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${typeFilter === 'coordenador'
                                    ? 'bg-white text-blue-600 shadow-sm'
                                    : 'text-slate-500 hover:text-slate-700'
                                    }`}
                            >
                                Coordenadores
                            </button>
                        </div>
                    </div>

                    {/* Create New Form (Collapsible) */}
                    <AnimatePresence>
                        {isCreating && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="overflow-hidden"
                            >
                                <div className="bg-slate-50 border border-emerald-100 rounded-[2.5rem] p-8 space-y-6">
                                    <div className="flex justify-between items-center">
                                        <div className="flex items-center gap-3">
                                            <h4 className="text-xs font-black text-emerald-600 uppercase tracking-widest flex items-center gap-2">
                                                <Tag size={14} /> Cadastrar Nova Liderança
                                            </h4>
                                            {currentLeaders.length > 0 && newName && (
                                                <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-xl text-[9px] font-black uppercase tracking-widest">
                                                    Dados Pré-preenchidos
                                                </span>
                                            )}
                                        </div>
                                        <button onClick={() => setIsCreating(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                                            <X size={16} />
                                        </button>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nome Completo *</label>
                                            <input
                                                type="text"
                                                value={newName}
                                                onChange={(e) => setNewName(e.target.value)}
                                                placeholder="Ex: João da Silva"
                                                className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 focus:border-emerald-500 outline-none transition-all shadow-sm"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Data de Nascimento *</label>
                                            <input
                                                type="date"
                                                value={newBirthDate}
                                                onChange={(e) => setNewBirthDate(e.target.value)}
                                                className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 focus:border-emerald-500 outline-none transition-all shadow-sm"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">E-mail *</label>
                                            <input
                                                type="email"
                                                value={newEmail}
                                                onChange={(e) => setNewEmail(e.target.value)}
                                                placeholder="joao@exemplo.com"
                                                className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 focus:border-emerald-500 outline-none transition-all shadow-sm"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Telefone / WhatsApp *</label>
                                            <input
                                                type="text"
                                                value={newPhone}
                                                onChange={handlePhoneChange}
                                                placeholder="(11) 99999-9999"
                                                maxLength={15}
                                                className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 focus:border-emerald-500 outline-none transition-all shadow-sm"
                                            />
                                        </div>
                                    </div>

                                    {/* Coordinator Selection */}
                                    {coordinators.length > 0 && (
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                                                Coordenador / Responsável (Opcional)
                                            </label>
                                            <select
                                                value={newCoordinatorId}
                                                onChange={(e) => setNewCoordinatorId(e.target.value)}
                                                className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 focus:border-emerald-500 outline-none transition-all shadow-sm"
                                            >
                                                <option value="">Nenhum (independente)</option>
                                                {coordinators.map(coord => (
                                                    <option key={coord.id} value={coord.id}>
                                                        {coord.name} - {coord.type || coord.role}
                                                    </option>
                                                ))}
                                            </select>
                                            <p className="text-[9px] text-slate-400 font-medium italic ml-1 mt-1">
                                                Selecione caso esta liderança esteja subordinada a um coordenador
                                            </p>
                                        </div>
                                    )}

                                    <div className="h-px bg-slate-200 w-full" />

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">CEP *</label>
                                            <div className="relative">
                                                <input
                                                    type="text"
                                                    value={newCep}
                                                    onChange={(e) => setNewCep(e.target.value)}
                                                    onBlur={handleCEPBlur}
                                                    placeholder="00000-000"
                                                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 focus:border-emerald-500 outline-none transition-all shadow-sm"
                                                />
                                                {isLoadingCep && (
                                                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                                        <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}>
                                                            <Plus size={16} className="text-slate-400" />
                                                        </motion.div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Endereço</label>
                                            <input
                                                type="text"
                                                value={newAddress}
                                                onChange={(e) => setNewAddress(e.target.value)}
                                                placeholder="Rua, Avenida..."
                                                className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 focus:border-emerald-500 outline-none transition-all shadow-sm"
                                            />
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-1">
                                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Número</label>
                                                <input
                                                    type="text"
                                                    value={newAddressNumber}
                                                    onChange={(e) => setNewAddressNumber(e.target.value)}
                                                    placeholder="123"
                                                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 focus:border-emerald-500 outline-none transition-all shadow-sm"
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Bairro</label>
                                                <input
                                                    type="text"
                                                    value={newNeighborhood}
                                                    onChange={(e) => setNewNeighborhood(e.target.value)}
                                                    placeholder="Centro"
                                                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 focus:border-emerald-500 outline-none transition-all shadow-sm"
                                                />
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-1">
                                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Cidade</label>
                                                <input
                                                    type="text"
                                                    value={newCity}
                                                    onChange={(e) => setNewCity(e.target.value)}
                                                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 focus:border-emerald-500 outline-none transition-all shadow-sm"
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">UF</label>
                                                <input
                                                    type="text"
                                                    value={newState}
                                                    onChange={(e) => setNewState(e.target.value)}
                                                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 focus:border-emerald-500 outline-none transition-all shadow-sm"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex justify-end pt-4">
                                        <button
                                            onClick={handleCreate}
                                            disabled={!newName.trim() || !newEmail.trim() || !newPhone.trim() || !newCep.trim() || !newBirthDate.trim()}
                                            className="px-12 py-4 bg-emerald-600 text-white rounded-2xl font-black text-[11px] uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-500/20 disabled:opacity-50"
                                        >
                                            Salvar e Vincular Membro
                                        </button>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Loading State */}
                    {isLoading ? (
                        <div className="space-y-4">
                            <div className="flex flex-col items-center justify-center py-12">
                                <motion.div
                                    animate={{ rotate: 360 }}
                                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                                    className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full mb-4"
                                />
                                <p className="text-sm font-black text-slate-600 uppercase tracking-widest">
                                    Carregando Lideranças...
                                </p>
                                <p className="text-xs text-slate-400 font-medium mt-2">
                                    Buscando dados do Base44
                                </p>
                            </div>
                            {/* Skeleton Cards */}
                            {[1, 2, 3].map((i) => (
                                <div key={i} className="p-4 rounded-2xl border-2 border-slate-100 bg-white animate-pulse">
                                    <div className="flex items-center gap-4">
                                        <div className="w-14 h-14 rounded-2xl bg-slate-200" />
                                        <div className="flex-1 space-y-2">
                                            <div className="h-4 bg-slate-200 rounded w-3/4" />
                                            <div className="h-3 bg-slate-100 rounded w-1/2" />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <>
                            {/* Results List */}
                            <div className="space-y-3">
                                {filteredLeaderships.map((l) => (
                                    <div
                                        key={l.id}
                                        onClick={() => onSelect(l)}
                                        className={`group p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-center gap-4 ${isSelected(l.id!)
                                            ? 'border-emerald-500 bg-emerald-50/50'
                                            : 'border-slate-100 bg-white hover:border-blue-200 hover:bg-slate-50'
                                            }`}
                                    >
                                        <div className={`w-14 h-14 rounded-2xl overflow-hidden border-2 transition-colors shrink-0 ${isSelected(l.id!)
                                            ? 'border-emerald-300'
                                            : 'border-slate-200'
                                            }`}>
                                            {l.photoUrl ? (
                                                <img
                                                    src={l.photoUrl}
                                                    alt={l.name}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <div className={`w-full h-full flex items-center justify-center ${isSelected(l.id!) ? 'bg-emerald-100' : 'bg-slate-100'}`}>
                                                    <User size={28} className={isSelected(l.id!) ? 'text-emerald-600' : 'text-slate-400'} />
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="font-black text-slate-900 uppercase tracking-tight text-lg leading-tight">{l.name}</p>
                                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1">
                                                {l.email && (
                                                    <span className="flex items-center gap-1.5 text-xs font-bold text-slate-400">
                                                        <Mail size={12} className="text-blue-500" /> {l.email}
                                                    </span>
                                                )}
                                                {l.phone && (
                                                    <span className="flex items-center gap-1.5 text-xs font-bold text-slate-400">
                                                        <Phone size={12} className="text-emerald-500" /> {l.phone}
                                                        <a
                                                            href={`https://wa.me/${l.phone.replace(/\D/g, '')}`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="ml-1 p-1 bg-emerald-100 hover:bg-emerald-200 rounded-lg transition-all"
                                                            title="Abrir WhatsApp"
                                                            onClick={(e) => e.stopPropagation()}
                                                        >
                                                            <MessageCircle size={12} className="text-emerald-600" />
                                                        </a>
                                                    </span>
                                                )}
                                                {(l.role || l.type) && (
                                                    <div className="flex flex-wrap gap-2 pt-1">
                                                        <span className="flex items-center gap-1.5 text-[10px] font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-lg uppercase tracking-widest">
                                                            <Briefcase size={10} /> {l.role || l.type}
                                                        </span>
                                                        {(l.neighborhood || l.city) && (
                                                            <div className="flex items-center gap-1.5 px-2 py-0.5 bg-slate-100 rounded-lg">
                                                                <MapPin size={10} className="text-slate-400" />
                                                                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                                                                    {l.neighborhood}{l.city ? ` - ${l.city}` : ''}
                                                                </span>
                                                                {(l.address || l.neighborhood) && (
                                                                    <a
                                                                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${l.address || ''} ${l.neighborhood || ''} ${l.city || ''} ${l.state || ''}`)}`}
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        className="ml-1 text-blue-500 hover:text-blue-700"
                                                                        onClick={(e) => e.stopPropagation()}
                                                                        title="Ver no Mapa"
                                                                    >
                                                                        <Map size={10} />
                                                                    </a>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        {isSelected(l.id!) ? (
                                            <div className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-500/30">
                                                <CheckCircle size={20} className="text-white" />
                                            </div>
                                        ) : (
                                            <div className="w-6 h-6 rounded-full border-2 border-slate-200 group-hover:border-blue-400 transition-colors" />
                                        )}
                                    </div>
                                ))}

                                {filteredLeaderships.length === 0 && (
                                    <div className="text-center py-16 px-4">
                                        <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-200">
                                            <User size={40} />
                                        </div>
                                        <p className="text-slate-400 font-extrabold uppercase text-xs tracking-widest">
                                            {searchTerm ? 'Nenhuma liderança encontrada' : 'Comece cadastrando sua primeira liderança'}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </div>

                {/* Footer */}
                <div className="p-8 border-t border-slate-100 bg-slate-50/50 flex justify-end">
                    <button
                        onClick={async () => {
                            if (onFinish) {
                                setIsFinishing(true);
                                await onFinish();
                                setIsFinishing(false);
                            }
                            onClose();
                        }}
                        disabled={isFinishing}
                        className="px-12 py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/20 active:scale-95 disabled:opacity-50 flex items-center gap-3"
                    >
                        {isFinishing && <Plus size={18} className="animate-spin" />}
                        {isFinishing ? 'Salvando...' : 'Concluir e Voltar'}
                    </button>
                </div>
            </motion.div>
        </div>
    );
};
