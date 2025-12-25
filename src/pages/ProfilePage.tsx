import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    User,
    Mail,
    Phone,
    Calendar,
    MapPin,
    Briefcase,
    Shield,
    Save,
    Search,
    CheckCircle,
    AlertCircle,
    Database,
    RefreshCw,
    Key,
    Loader2,
    Trash2,
    Users,
    X
} from 'lucide-react';
import type { Leadership } from '../services/leadership/leadershipService';
import { leadershipService } from '../services/leadership/leadershipService';
import { useAuth } from '../services/auth/AuthContext';
import { userService } from '../services/user/userService';
import { base44Service } from '../services/base44/base44Service';
import type { UserProfile } from '../types/user';
import type { Politico } from '../types/tse';
import { PoliticoSelectorModal } from '../components/permissions/ui/PoliticoSelectorModal';
import { PermissionsViewer } from '../components/permissions/PermissionsViewer';
import { PermissionsManager } from '../components/permissions/PermissionsManager';
import { usePermissions } from '../hooks/usePermissions';
import { Resource, Action } from '../types/permissions';

export const ProfilePage = () => {
    const { user } = useAuth();
    const { hasPermission } = usePermissions();
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
    const [showPoliticoSelector, setShowPoliticoSelector] = useState(false);

    // Form states
    const [displayName, setDisplayName] = useState('');
    const [cpf, setCpf] = useState('');
    const [telefone, setTelefone] = useState('');
    const [dataNascimento, setDataNascimento] = useState('');
    const [cargo, setCargo] = useState('');
    const [role, setRole] = useState<UserProfile['role']>('volunteer');
    const [base44AppId, setBase44AppId] = useState('');
    const [base44ApiKey, setBase44ApiKey] = useState('');
    const [isSyncing, setIsSyncing] = useState(false);
    const [leaderships, setLeaderships] = useState<Leadership[]>([]);
    const [loadingLeaders, setLoadingLeaders] = useState(false);
    const [showLeadersModal, setShowLeadersModal] = useState(false);
    const [leaderSearch, setLeaderSearch] = useState('');

    useEffect(() => {
        loadProfile();
        loadLeaderships();
    }, [user]);

    const loadLeaderships = async () => {
        if (!user) return;
        setLoadingLeaders(true);
        try {
            const data = await leadershipService.listUserLeaderships(user.uid);
            setLeaderships(data);
        } catch (error) {
            console.error('Error loading leaders:', error);
        } finally {
            setLoadingLeaders(false);
        }
    };

    const loadProfile = async () => {
        if (!user) return;

        setLoading(true);
        try {
            const data = await userService.getUserProfile(user.uid);
            if (data) {
                setProfile(data);
                setDisplayName(data.displayName || '');
                setCpf(data.cpf || '');
                setTelefone(data.telefone || '');
                setDataNascimento(data.dataNascimento || '');
                setCargo(data.cargo || '');
                setRole(data.role || 'volunteer');
                setBase44AppId(data.base44AppId || '');
                setBase44ApiKey(data.base44ApiKey || '');
            } else {
                // Create initial profile
                const newProfile: UserProfile = {
                    uid: user.uid,
                    email: user.email || '',
                    displayName: user.displayName || '',
                    role: 'volunteer',
                    createdAt: Date.now(),
                    updatedAt: Date.now(),
                    isActive: true
                };
                await userService.createUserProfile(newProfile);
                setProfile(newProfile);
            }
        } catch (error) {
            console.error('Erro ao carregar perfil:', error);
            setMessage({ type: 'error', text: 'Erro ao carregar perfil' });
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        if (!user || !profile) return;

        if (!hasPermission(Resource.PROFILE, Action.EDIT)) {
            setMessage({ type: 'error', text: 'Você não tem permissão para editar o perfil.' });
            return;
        }

        setSaving(true);
        setMessage(null);

        try {
            const updates: Partial<UserProfile> = {
                displayName,
                cpf,
                telefone,
                dataNascimento,
                cargo,
                role,
                base44AppId,
                base44ApiKey,
                updatedAt: Date.now()
            };

            await userService.updateUserProfile(user.uid, updates);
            setProfile({ ...profile, ...updates });
            setMessage({ type: 'success', text: 'Perfil atualizado com sucesso!' });
        } catch (error) {
            console.error('Erro ao salvar perfil:', error);
            setMessage({ type: 'error', text: 'Erro ao salvar perfil' });
        } finally {
            setSaving(false);
        }
    };

    const handlePoliticoSelect = async (politicos: Politico[]) => {
        if (!user || !profile || politicos.length === 0) return;

        if (!hasPermission(Resource.PROFILE, Action.EDIT)) {
            setMessage({ type: 'error', text: 'Você não tem permissão para vincular políticos.' });
            return;
        }

        const politico = politicos[0];

        try {
            // Create linkedPoliticoData object and remove undefined fields
            const linkedPoliticoData: any = {
                sq_candidato: politico.sq_candidato,
                nm_urna_candidato: politico.nm_urna_candidato,
                sg_partido: politico.sg_partido,
                sg_uf: politico.sg_uf,
                ano_eleicao: politico.ano_eleicao
            };

            // Only add optional fields if they have values
            if (politico.foto_url) linkedPoliticoData.foto_url = politico.foto_url;
            if (politico.nm_municipio) linkedPoliticoData.nm_municipio = politico.nm_municipio;
            if (politico.nm_ue) linkedPoliticoData.nm_ue = politico.nm_ue;
            if (politico.ds_cargo) linkedPoliticoData.ds_cargo = politico.ds_cargo;

            const updates: Partial<UserProfile> = {
                linkedPoliticoId: politico.sq_candidato,
                linkedPoliticoData,
                updatedAt: Date.now()
            };

            await userService.updateUserProfile(user.uid, updates);
            setProfile({ ...profile, ...updates });
            setMessage({ type: 'success', text: 'Vínculo político atualizado!' });
        } catch (error) {
            console.error('Erro ao vincular político:', error);
            setMessage({ type: 'error', text: 'Erro ao vincular político' });
        }
    };

    const handleRemovePolitico = async () => {
        if (!user || !profile) return;

        if (!hasPermission(Resource.PROFILE, Action.EDIT)) {
            setMessage({ type: 'error', text: 'Você não tem permissão para remover o vínculo.' });
            return;
        }

        try {
            const updates: any = {
                linkedPoliticoId: null,
                linkedPoliticoData: null,
                updatedAt: Date.now()
            };

            await userService.updateUserProfile(user.uid, updates);
            setProfile({ ...profile, ...updates });
            setMessage({ type: 'success', text: 'Vínculo político removido!' });
        } catch (error) {
            console.error('Erro ao remover vínculo:', error);
            setMessage({ type: 'error', text: 'Erro ao remover vínculo' });
        }
    };

    const handleSyncBase44 = async () => {
        if (!base44AppId || !base44ApiKey || !user || !profile) {
            setMessage({ type: 'error', text: 'Configure o ID e a API Key do Hub Gabinete - IA antes de sincronizar.' });
            return;
        }

        if (!hasPermission(Resource.PROFILE, Action.EDIT)) {
            setMessage({ type: 'error', text: 'Você não tem permissão para sincronizar lideranças.' });
            return;
        }

        setIsSyncing(true);
        setMessage(null);
        try {
            // Use the consolidated service
            const allPessoas = await base44Service.listPessoas({
                ...profile,
                base44AppId,
                base44ApiKey
            });

            if (!allPessoas || allPessoas.length === 0) {
                setMessage({ type: 'error', text: 'Nenhuma informação encontrada ou erro de autenticação com o Hub Gabinete - IA.' });
                return;
            }

            const targets = allPessoas.filter((p: any) =>
                ['responsavel', 'lideranca', 'cordenador', 'coordenador', 'assessor', 'assessor parlamentar', 'assessor_parlamentar'].includes(p.tipo?.toLowerCase()) ||
                ['responsavel', 'lideranca', 'cordenador', 'coordenador', 'assessor', 'assessor parlamentar', 'assessor_parlamentar'].includes(p.cargo?.toLowerCase())
            );

            if (targets.length === 0) {
                setMessage({ type: 'error', text: 'Nenhuma liderança encontrada no Hub Gabinete - IA para os tipos selecionados.' });
                return;
            }

            const existing = await leadershipService.listUserLeaderships(user.uid);
            const existingNames = new Set(existing.map(ex => ex.name.toLowerCase()));

            let importedCount = 0;
            for (const p of targets) {
                if (!existingNames.has(p.nome_completo.toLowerCase())) {
                    await leadershipService.createLeadership({
                        userId: user.uid,
                        name: p.nome_completo,
                        email: p.email || '',
                        phone: p.telefone || '',
                        role: p.cargo || p.tipo || 'Liderança',
                        type: p.tipo,
                        photoUrl: p.foto_url || '',
                        notes: `Sincronizado do Hub Gabinete - IA - Tipo: ${p.tipo}`
                    });
                    importedCount++;
                }
            }

            if (importedCount > 0) {
                await loadLeaderships();
            }

            setMessage({
                type: 'success',
                text: `Sincronização concluída! ${importedCount} novas lideranças importadas.`
            });
        } catch (error: any) {
            console.error('Sync Error:', error);
            setMessage({ type: 'error', text: `Erro na sincronização: ${error.message}` });
        } finally {
            setTimeout(() => setIsSyncing(false), 500);
        }
    };

    const handleDeleteLeader = async (id: string) => {
        if (!window.confirm('Deseja realmente remover esta liderança?')) return;
        try {
            await leadershipService.deleteLeadership(id);
            setLeaderships(prev => prev.filter(l => l.id !== id));
            setMessage({ type: 'success', text: 'Liderança removida com sucesso!' });
        } catch (error) {
            console.error('Error deleting leader:', error);
            setMessage({ type: 'error', text: 'Erro ao remover liderança.' });
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6 max-w-5xl mx-auto p-6">
            {/* Header */}
            <div className="bg-white border-2 border-slate-100 rounded-[2rem] p-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-blue-50 rounded-2xl text-blue-600">
                            <User size={32} />
                        </div>
                        <div>
                            <h1 className="text-2xl font-black text-slate-900 uppercase tracking-tight">Meu Perfil</h1>
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">
                                Gerencie suas informações pessoais
                            </p>
                        </div>
                    </div>
                    {message && (
                        <motion.div
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            className={`flex items-center gap-2 px-4 py-2 rounded-xl ${message.type === 'success'
                                ? 'bg-emerald-50 text-emerald-600'
                                : 'bg-rose-50 text-rose-600'
                                }`}
                        >
                            {message.type === 'success' ? <CheckCircle size={20} /> : <AlertCircle size={20} />}
                            <span className="text-sm font-bold">{message.text}</span>
                        </motion.div>
                    )}
                </div>
            </div>

            {/* Vínculo Político */}
            <div className="bg-white border-2 border-blue-100 rounded-[2rem] p-6">
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-2">
                        <Shield size={20} className="text-blue-600" />
                        <h2 className="text-lg font-black text-slate-900 uppercase tracking-tight">Vínculo Político</h2>
                    </div>
                    {!profile?.linkedPoliticoData && (
                        <button
                            onClick={() => setShowPoliticoSelector(true)}
                            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-blue-700 transition-all"
                        >
                            <Search size={16} />
                            Vincular Político
                        </button>
                    )}
                </div>

                {profile?.linkedPoliticoData ? (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-[2rem] p-6"
                    >
                        <div className="flex items-center gap-6">
                            <div className="w-24 h-24 rounded-[2rem] overflow-hidden bg-white border-4 border-white shadow-xl shrink-0">
                                {profile.linkedPoliticoData.foto_url ? (
                                    <img
                                        src={profile.linkedPoliticoData.foto_url}
                                        alt={profile.linkedPoliticoData.nm_urna_candidato}
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-slate-300">
                                        <User size={40} />
                                    </div>
                                )}
                            </div>

                            <div className="flex-1">
                                <h3 className="text-xl font-black text-slate-900 mb-1">
                                    {profile.linkedPoliticoData.nm_urna_candidato}
                                </h3>
                                <div className="flex items-center gap-3 mb-3">
                                    <span className="bg-blue-600 text-white px-3 py-1 rounded-full text-xs font-black uppercase">
                                        {profile.linkedPoliticoData.sg_partido}
                                    </span>
                                    <span className="text-xs font-bold text-slate-600 uppercase">
                                        {profile.linkedPoliticoData.ds_cargo}
                                    </span>
                                </div>
                                {profile.linkedPoliticoData.nm_municipio && (
                                    <div className="flex items-center gap-2 text-slate-600">
                                        <MapPin size={14} />
                                        <span className="text-xs font-bold">{profile.linkedPoliticoData.nm_municipio}</span>
                                    </div>
                                )}
                            </div>

                            <div className="flex flex-col gap-2">
                                <button
                                    onClick={() => setShowPoliticoSelector(true)}
                                    className="px-4 py-2 bg-white border-2 border-blue-200 text-blue-600 rounded-xl text-xs font-black uppercase hover:bg-blue-50 transition-all"
                                >
                                    Alterar
                                </button>
                                <button
                                    onClick={handleRemovePolitico}
                                    className="px-4 py-2 bg-white border-2 border-rose-200 text-rose-600 rounded-xl text-xs font-black uppercase hover:bg-rose-50 transition-all"
                                >
                                    Remover
                                </button>
                            </div>
                        </div>
                    </motion.div>
                ) : (
                    <div className="text-center py-12 border-2 border-dashed border-slate-200 rounded-[2rem]">
                        <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Shield size={32} className="text-slate-300" />
                        </div>
                        <p className="text-sm font-bold text-slate-600 mb-2">Nenhum vínculo político</p>
                        <p className="text-xs text-slate-400">Clique em "Vincular Político" para associar sua conta a um político</p>
                    </div>
                )}
            </div>

            {/* Dados Pessoais */}
            <div className="bg-white border-2 border-slate-100 rounded-[2rem] p-6">
                <div className="flex items-center gap-2 mb-6">
                    <User size={20} className="text-slate-600" />
                    <h2 className="text-lg font-black text-slate-900 uppercase tracking-tight">Dados Pessoais</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                        icon={User}
                        label="Nome Completo"
                        value={displayName}
                        onChange={setDisplayName}
                        placeholder="Seu nome completo"
                    />
                    <FormField
                        icon={Mail}
                        label="E-mail"
                        value={profile?.email || ''}
                        disabled
                        placeholder="seu@email.com"
                    />
                    <FormField
                        icon={User}
                        label="CPF"
                        value={cpf}
                        onChange={setCpf}
                        placeholder="000.000.000-00"
                    />
                    <FormField
                        icon={Phone}
                        label="Telefone"
                        value={telefone}
                        onChange={setTelefone}
                        placeholder="(00) 00000-0000"
                    />
                    <FormField
                        icon={Calendar}
                        label="Data de Nascimento"
                        type="date"
                        value={dataNascimento}
                        onChange={setDataNascimento}
                    />
                    <FormField
                        icon={Briefcase}
                        label="Cargo/Função"
                        value={cargo}
                        onChange={setCargo}
                        placeholder="Ex: Coordenador de Campanha"
                    />
                </div>

                <div className="mt-6">
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-2 mb-2 block">
                        Tipo de Acesso
                    </label>
                    <select
                        value={role}
                        onChange={(e) => setRole(e.target.value as UserProfile['role'])}
                        className="w-full bg-slate-50 border-2 border-transparent rounded-xl py-3 px-4 text-sm font-bold outline-none focus:border-blue-500 transition-all appearance-none cursor-pointer"
                    >
                        <option value="volunteer">Voluntário</option>
                        <option value="assistant">Assessor</option>
                        <option value="coordinator">Coordenador</option>
                        <option value="politician">Político</option>
                        <option value="admin">Administrador</option>
                    </select>
                </div>
            </div>

            {/* Equipe e Lideranças */}
            <div className="bg-white border-2 border-slate-100 rounded-[2rem] p-8 shadow-sm">
                <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-3">
                        <Users size={24} className="text-blue-600" />
                        <h2 className="text-lg font-black text-slate-900 uppercase tracking-tight">Equipe e Lideranças</h2>
                    </div>
                    <div className="flex items-center gap-4">
                        <span className="bg-slate-50 text-slate-400 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border border-slate-100">
                            {leaderships.length} Cadastrados
                        </span>
                        {leaderships.length > 3 && (
                            <button
                                onClick={() => setShowLeadersModal(true)}
                                className="text-blue-600 font-black text-[10px] uppercase tracking-[0.15em] hover:text-blue-700 transition-colors"
                            >
                                Ver Todos
                            </button>
                        )}
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {loadingLeaders ? (
                        [1, 2, 3].map(i => (
                            <div key={i} className="h-28 bg-slate-50 rounded-[1.5rem] animate-pulse" />
                        ))
                    ) : leaderships.length > 0 ? (
                        leaderships.slice(0, 3).map((leader) => (
                            <div
                                key={leader.id}
                                className="bg-slate-50 border-2 border-transparent p-4 rounded-[1.5rem] flex items-center gap-4"
                            >
                                <div className="w-12 h-12 rounded-2xl bg-white border border-slate-100 shadow-sm overflow-hidden shrink-0">
                                    {leader.photoUrl ? (
                                        <img src={leader.photoUrl} alt={leader.name} className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-slate-300">
                                            <User size={24} />
                                        </div>
                                    )}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className="font-black text-slate-900 text-xs truncate uppercase">{leader.name}</h4>
                                    <p className="text-[9px] font-black text-blue-600 uppercase tracking-widest truncate">{leader.role || leader.type || 'Liderança'}</p>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="col-span-full py-8 text-center border-2 border-dashed border-slate-100 rounded-[1.5rem]">
                            <p className="text-xs font-bold text-slate-400">Nenhuma liderança cadastrada</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Modal de Todas as Lideranças */}
            <AnimatePresence>
                {showLeadersModal && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setShowLeadersModal(false)}
                            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className="relative w-full max-w-4xl bg-white rounded-[2.5rem] shadow-2xl overflow-hidden"
                        >
                            <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <div className="flex items-center gap-4">
                                    <div className="p-3 bg-blue-600 rounded-2xl text-white">
                                        <Users size={24} />
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-black text-slate-900 uppercase">Base de Lideranças</h3>
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{leaderships.length} contatos sincronizados</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setShowLeadersModal(false)}
                                    className="p-2 hover:bg-slate-100 rounded-xl transition-colors"
                                >
                                    <X size={24} className="text-slate-400" />
                                </button>
                            </div>

                            <div className="p-8">
                                <div className="flex items-center gap-4 mb-8 bg-slate-100 px-6 py-4 rounded-[1.5rem] border border-slate-200">
                                    <Search size={20} className="text-slate-400" />
                                    <input
                                        type="text"
                                        placeholder="Pesquisar por nome ou cargo..."
                                        value={leaderSearch}
                                        onChange={(e) => setLeaderSearch(e.target.value)}
                                        className="bg-transparent border-none outline-none text-sm w-full font-bold text-slate-700"
                                    />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[50vh] overflow-y-auto pr-4 scroll-area">
                                    {leaderships
                                        .filter(l => l.name.toLowerCase().includes(leaderSearch.toLowerCase()) ||
                                            (l.role || '').toLowerCase().includes(leaderSearch.toLowerCase()))
                                        .map((leader) => (
                                            <div
                                                key={leader.id}
                                                className="group bg-slate-50 hover:bg-white border-2 border-transparent hover:border-blue-100 p-5 rounded-[1.5rem] transition-all flex items-start gap-4 relative"
                                            >
                                                <div className="w-14 h-14 rounded-2xl bg-white border border-slate-100 shadow-sm overflow-hidden shrink-0">
                                                    {leader.photoUrl ? (
                                                        <img src={leader.photoUrl} alt={leader.name} className="w-full h-full object-cover" />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center text-slate-300">
                                                            <User size={28} />
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <h4 className="font-black text-slate-900 text-sm truncate uppercase tracking-tight">{leader.name}</h4>
                                                    <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-2 truncate">{leader.role || leader.type || 'Liderança'}</p>
                                                    <div className="space-y-1">
                                                        {leader.email && (
                                                            <div className="flex items-center gap-2 text-slate-500">
                                                                <Mail size={12} />
                                                                <span className="text-[10px] font-bold truncate">{leader.email}</span>
                                                            </div>
                                                        )}
                                                        {leader.phone && (
                                                            <div className="flex items-center gap-2 text-slate-500">
                                                                <Phone size={12} />
                                                                <span className="text-[10px] font-bold">{leader.phone}</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={() => leader.id && handleDeleteLeader(leader.id)}
                                                    className="p-2 text-rose-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        ))}
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Integração Gabinete IA */}
            <div className="bg-white border-2 border-slate-100 rounded-[2rem] p-8 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-8 opacity-5">
                    <Database size={120} className="text-blue-900" />
                </div>

                <div className="relative z-10">
                    <div className="flex items-center gap-3 mb-2">
                        <Database size={24} className="text-blue-600" />
                        <h2 className="text-lg font-black text-slate-900 uppercase tracking-tight">Integração Hub Gabinete - IA</h2>
                    </div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-9 mb-8">
                        Conecte sua conta para importar lideranças automaticamente
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 block">ID da Aplicação (Hub Gabinete - IA)</label>
                            <div className="flex items-center gap-3 bg-slate-50 border-2 border-transparent focus-within:border-blue-500 px-5 py-3 rounded-2xl transition-all">
                                <Shield size={18} className="text-slate-300" />
                                <input
                                    type="text"
                                    value={base44AppId}
                                    onChange={(e) => setBase44AppId(e.target.value)}
                                    placeholder="Ex: 687280b9e2e7..."
                                    className="bg-transparent border-none outline-none text-sm w-full font-bold text-slate-700 mx-1"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 block">Chave de API (API Key)</label>
                            <div className="flex items-center gap-3 bg-slate-50 border-2 border-transparent focus-within:border-blue-500 px-5 py-3 rounded-2xl transition-all">
                                <Key size={18} className="text-slate-300" />
                                <input
                                    type="password"
                                    value={base44ApiKey}
                                    onChange={(e) => setBase44ApiKey(e.target.value)}
                                    placeholder="Sua chave secreta..."
                                    className="bg-transparent border-none outline-none text-sm w-full font-bold text-slate-700 mx-1"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="mt-8">
                        <button
                            onClick={handleSyncBase44}
                            disabled={isSyncing || !base44AppId || !base44ApiKey}
                            className="w-full md:w-auto px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-2xl font-black text-[11px] uppercase tracking-[0.15em] hover:shadow-lg hover:shadow-blue-500/20 transition-all flex items-center justify-center gap-3 disabled:opacity-30"
                        >
                            {isSyncing ? <Loader2 size={18} className="animate-spin" /> : <RefreshCw size={18} />}
                            Sincronizar Lideranças do Hub Gabinete - IA
                        </button>
                    </div>
                </div>
            </div>

            {/* Permissões - Visualização */}
            <PermissionsViewer />

            {/* Permissões - Gerenciamento (apenas para quem tem permissão de gerenciar admin) */}
            {profile && hasPermission(Resource.ADMIN, Action.MANAGE) && (
                <PermissionsManager
                    targetProfile={profile}
                    onSave={loadProfile}
                />
            )}

            {/* Actions */}
            <div className="flex justify-end gap-3">
                <button
                    onClick={handleSave}
                    disabled={saving}
                    className="flex items-center gap-2 bg-blue-600 text-white px-8 py-3 rounded-xl text-sm font-black uppercase tracking-widest hover:bg-blue-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/20"
                >
                    {saving ? (
                        <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                            Salvando...
                        </>
                    ) : (
                        <>
                            <Save size={18} />
                            Salvar Alterações
                        </>
                    )}
                </button>
            </div>

            <PoliticoSelectorModal
                isOpen={showPoliticoSelector}
                onClose={() => setShowPoliticoSelector(false)}
                onSelect={handlePoliticoSelect}
                title="Selecionar Político para Vínculo"
                initialSelected={[]}
            />
        </div>
    );
};

interface FormFieldProps {
    icon: any;
    label: string;
    value: string;
    onChange?: (value: string) => void;
    placeholder?: string;
    type?: string;
    disabled?: boolean;
}

const FormField = ({ icon: Icon, label, value, onChange, placeholder, type = 'text', disabled }: FormFieldProps) => (
    <div>
        <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-2 mb-2 block flex items-center gap-2">
            <Icon size={12} />
            {label}
        </label>
        <input
            type={type}
            value={value}
            onChange={(e) => onChange?.(e.target.value)}
            placeholder={placeholder}
            disabled={disabled}
            className="w-full bg-slate-50 border-2 border-transparent rounded-xl py-3 px-4 text-sm font-bold outline-none focus:border-blue-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        />
    </div>
);
