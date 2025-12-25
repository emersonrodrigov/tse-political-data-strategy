import { useState, useEffect } from 'react';
import { useAuth } from '../../services/auth/AuthContext';
import { userService } from '../../services/user/userService';
import { User, Search, Save, CheckCircle2, AlertCircle, Database, RefreshCw, Key, ShieldCheck, Loader2, Users, MapPin } from 'lucide-react';
import { leadershipService } from '../../services/leadership/leadershipService';
import { base44Service } from '../../services/base44/base44Service';
import { motion } from 'framer-motion';
import type { Politico } from '../../types/tse';

export const ProfilePage = () => {
    const { user, profile, refreshProfile } = useAuth();
    const [searchTerm, setSearchTerm] = useState('');
    const [politicos, setPoliticos] = useState<Politico[]>([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [selectedId, setSelectedId] = useState<string | undefined>(profile?.linkedPoliticoId);
    const [status, setStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null);
    const [base44AppId, setBase44AppId] = useState(profile?.base44AppId || '');
    const [base44ApiKey, setBase44ApiKey] = useState(profile?.base44ApiKey || '');
    const [portalCidadaoUrl, setPortalCidadaoUrl] = useState(profile?.portalCidadaoUrl || '');
    const [isSyncing, setIsSyncing] = useState(false);
    const [base44Leaderships, setBase44Leaderships] = useState<any[]>([]);
    const [isLoadingLeaderships, setIsLoadingLeaderships] = useState(false);

    useEffect(() => {
        setSelectedId(profile?.linkedPoliticoId);
        setBase44AppId(profile?.base44AppId || '');
        setBase44ApiKey(profile?.base44ApiKey || '');
        setPortalCidadaoUrl(profile?.portalCidadaoUrl || '');
    }, [profile]);

    // Load Base44 leaderships when credentials are available
    useEffect(() => {
        const loadBase44Leaderships = async () => {
            if (profile?.base44AppId && profile?.base44ApiKey) {
                setIsLoadingLeaderships(true);
                try {
                    const people = await base44Service.listPessoas(profile);
                    const filtered = people.filter((p: any) =>
                        ['responsavel', 'lideranca', 'cordenador', 'coordenador', 'assessor', 'assessor parlamentar', 'assessor_parlamentar'].includes(p.tipo?.toLowerCase()) ||
                        ['responsavel', 'lideranca', 'cordenador', 'coordenador', 'assessor', 'assessor parlamentar', 'assessor_parlamentar'].includes(p.cargo?.toLowerCase())
                    );
                    setBase44Leaderships(filtered);
                } catch (error) {
                    console.error('[Base44] Error loading leaderships:', error);
                } finally {
                    setIsLoadingLeaderships(false);
                }
            }
        };
        loadBase44Leaderships();
    }, [profile?.base44AppId, profile?.base44ApiKey]);

    const handleSearch = async () => {
        if (!searchTerm.trim()) return;
        setLoading(true);
        setStatus(null);
        try {
            const results = await userService.listPoliticos(searchTerm);
            setPoliticos(results);
            if (results.length === 0) {
                setStatus({ type: 'error', message: 'Nenhum político encontrado com esse nome.' });
            }
        } catch (error) {
            console.error('Error searching politicos:', error);
            setStatus({ type: 'error', message: 'Erro ao buscar políticos. Tente novamente.' });
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        if (!user) return;
        setSaving(true);
        setStatus(null);
        try {
            const selectedPolitico = politicos.find(p => p.sq_candidato === selectedId);
            const dataToUpdate: any = {
                linkedPoliticoId: selectedId,
                base44AppId,
                base44ApiKey,
                portalCidadaoUrl
            };

            if (selectedPolitico) {
                dataToUpdate.linkedPoliticoData = {
                    sq_candidato: selectedPolitico.sq_candidato,
                    nm_urna_candidato: selectedPolitico.nm_urna_candidato,
                    sg_partido: selectedPolitico.sg_partido,
                    foto_url: selectedPolitico.foto_url,
                    nm_municipio: selectedPolitico.nm_municipio || selectedPolitico.nm_ue,
                    nm_ue: selectedPolitico.nm_ue,
                    ds_cargo: selectedPolitico.ds_cargo,
                    ano_eleicao: selectedPolitico.ano_eleicao,
                    total_votos: selectedPolitico.votos_total || selectedPolitico.total_votos,
                    sg_uf: selectedPolitico.sg_uf
                };
            }

            await userService.updateUserProfile(user.uid, dataToUpdate);
            await refreshProfile();
            setStatus({ type: 'success', message: 'Perfil atualizado com sucesso!' });
        } catch (error) {
            console.error('Error saving profile:', error);
            setStatus({ type: 'error', message: 'Erro ao salvar perfil.' });
        } finally {
            setSaving(false);
        }
    };

    const handleSyncBase44 = async () => {
        if (!base44AppId || !base44ApiKey || !user || !profile) {
            setStatus({ type: 'error', message: 'Configure o ID e a API Key do Hub Gabinete - IA antes de sincronizar.' });
            return;
        }

        setIsSyncing(true);
        setStatus(null);
        try {
            // Use the consolidated service
            const allPessoas = await base44Service.listPessoas({
                ...profile,
                base44AppId,
                base44ApiKey
            });

            if (!allPessoas || allPessoas.length === 0) {
                setStatus({ type: 'error', message: 'Nenhuma informação encontrada ou erro de autenticação com o Hub Gabinete - IA.' });
                return;
            }

            // Filter leaders and responsibles (types mentioned: responsavel, lideranca, cordenador)
            const targets = allPessoas.filter((p: any) =>
                ['responsavel', 'lideranca', 'cordenador', 'coordenador', 'assessor', 'assessor parlamentar', 'assessor_parlamentar'].includes(p.tipo?.toLowerCase()) ||
                ['responsavel', 'lideranca', 'cordenador', 'coordenador', 'assessor', 'assessor parlamentar', 'assessor_parlamentar'].includes(p.cargo?.toLowerCase())
            );

            if (targets.length === 0) {
                setStatus({ type: 'error', message: 'Nenhuma liderança encontrada no Hub Gabinete - IA para os tipos selecionados.' });
                return;
            }

            // Get existing leaderships to avoid duplicates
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
                        notes: `Sincronizado do Hub Gabinete - IA - Tipo: ${p.tipo}`
                    });
                    importedCount++;
                }
            }

            setStatus({
                type: 'success',
                message: `Sincronização concluída! ${importedCount} novas lideranças importadas de ${targets.length} encontradas.`
            });
        } catch (error: any) {
            console.error('Sync Error:', error);
            setStatus({ type: 'error', message: `Erro na sincronização: ${error.message}` });
        } finally {
            setIsSyncing(false);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-4xl mx-auto space-y-8"
        >
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-3xl font-black text-slate-900">Informações Cadastrais</h2>
                    <p className="text-slate-500 font-medium">Gerencie seu perfil e vincule sua conta a um político.</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* User Info Card */}
                <div className="md:col-span-1 space-y-6">
                    <div className="bg-white border border-slate-200 p-8 rounded-[2.5rem] shadow-sm flex flex-col items-center">
                        <div className="w-24 h-24 rounded-[2rem] bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center mb-6 shadow-md border-2 border-white">
                            <User size={48} className="text-blue-600" />
                        </div>
                        <h3 className="font-black text-slate-900 text-lg text-center">{profile?.displayName || user?.displayName || 'Usuário'}</h3>
                        <p className="text-slate-400 font-bold text-xs uppercase tracking-widest mt-1">{user?.email}</p>
                        <div className="mt-6 px-4 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-[10px] font-black uppercase tracking-widest">
                            {profile?.role === 'admin' ? 'Administrador' : 'Estrategista'}
                        </div>
                    </div>
                </div>

                {/* Right Column: Politician & Gabinete IA Integration */}
                <div className="md:col-span-2 space-y-8">
                    {/* Politician Linkage Card */}
                    <div className="bg-white border border-slate-200 p-8 rounded-[2.5rem] shadow-sm">
                        <h3 className="text-xl font-black text-slate-900 mb-6 flex items-center gap-2">
                            Vínculo Político
                        </h3>

                        <p className="text-sm text-slate-600 font-medium mb-6 leading-relaxed">
                            Selecione o político ao qual você está vinculado. Isso permitirá que o sistema personalize as estratégias e comparações baseadas nos dados deste candidato.
                        </p>

                        <div className="space-y-4">
                            <div className="flex gap-4">
                                <div className="flex-1 flex items-center gap-3 bg-slate-50 border border-slate-100 px-5 py-3 rounded-2xl focus-within:bg-white focus-within:border-blue-400 focus-within:ring-4 focus-within:ring-blue-100 transition-all shadow-inner">
                                    <Search size={18} className="text-slate-400" />
                                    <input
                                        type="text"
                                        placeholder="Pesquisar por nome ou nome de urna..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                                        className="bg-transparent border-none outline-none text-sm w-full text-slate-700 font-medium"
                                    />
                                </div>
                                <button
                                    onClick={handleSearch}
                                    disabled={loading}
                                    className="px-6 py-3 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-800 transition-all disabled:opacity-50"
                                >
                                    {loading ? 'Buscando...' : 'Buscar'}
                                </button>
                            </div>

                            {politicos.length > 0 && (
                                <div className="mt-4 space-y-2 max-h-64 overflow-y-auto pr-2 scroll-area">
                                    {politicos.map((p) => (
                                        <div
                                            key={p.sq_candidato}
                                            onClick={() => setSelectedId(p.sq_candidato)}
                                            className={`p-4 rounded-2xl border flex items-center gap-4 cursor-pointer transition-all ${selectedId === p.sq_candidato
                                                ? 'bg-blue-50 border-blue-200 ring-2 ring-blue-100'
                                                : 'bg-white border-slate-100 hover:border-slate-200'
                                                }`}
                                        >
                                            <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center border border-slate-200 shrink-0">
                                                <User size={20} className="text-slate-400" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="font-extrabold text-slate-900 truncate">{p.nm_urna_candidato}</p>
                                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest truncate">
                                                    {p.sg_partido} • {p.ds_cargo} • {p.nm_municipio}
                                                </p>
                                            </div>
                                            {selectedId === p.sq_candidato && (
                                                <CheckCircle2 size={20} className="text-blue-600" />
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}

                            {!politicos.length && !selectedId && (
                                <div className="p-8 border-2 border-dashed border-slate-100 rounded-[2rem] flex flex-col items-center justify-center text-center">
                                    <AlertCircle size={32} className="text-slate-200 mb-4" />
                                    <p className="text-slate-400 font-medium text-sm italic">Nenhum político selecionado</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Gabinete IA Integration Card */}
                    <div className="bg-white border border-slate-200 p-8 rounded-[2.5rem] shadow-sm relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-8 opacity-5">
                            <Database size={120} className="text-blue-900" />
                        </div>

                        <div className="relative z-10">
                            <h3 className="text-xl font-black text-slate-900 mb-2 flex items-center gap-3">
                                <Database size={24} className="text-blue-600" />
                                Integração Hub Gabinete - IA
                            </h3>
                            <p className="text-sm text-slate-500 font-medium mb-8">
                                Conecte sua conta ao Hub Gabinete - IA para importar lideranças, responsáveis e coordenadores automaticamente.
                            </p>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">ID da Aplicação (Hub Gabinete - IA)</label>
                                    <div className="flex items-center gap-3 bg-slate-50 border border-slate-100 px-5 py-3 rounded-2xl focus-within:bg-white focus-within:border-blue-400 transition-all">
                                        <ShieldCheck size={18} className="text-slate-300" />
                                        <input
                                            type="text"
                                            value={base44AppId}
                                            onChange={(e) => setBase44AppId(e.target.value)}
                                            placeholder="Ex: 687280b9e2e7..."
                                            className="bg-transparent border-none outline-none text-sm w-full font-bold text-slate-700"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Chave de API (API Key)</label>
                                    <div className="flex items-center gap-3 bg-slate-50 border border-slate-100 px-5 py-3 rounded-2xl focus-within:bg-white focus-within:border-blue-400 transition-all">
                                        <Key size={18} className="text-slate-300" />
                                        <input
                                            type="password"
                                            value={base44ApiKey}
                                            onChange={(e) => setBase44ApiKey(e.target.value)}
                                            placeholder="Sua chave secreta..."
                                            className="bg-transparent border-none outline-none text-sm w-full font-bold text-slate-700"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Link do Portal Cidadão</label>
                                <div className="flex items-center gap-3 bg-slate-50 border border-slate-100 px-5 py-3 rounded-2xl focus-within:bg-white focus-within:border-blue-400 transition-all">
                                    <Database size={18} className="text-slate-300" />
                                    <input
                                        type="url"
                                        value={portalCidadaoUrl}
                                        onChange={(e) => setPortalCidadaoUrl(e.target.value)}
                                        placeholder="https://portal-cidadao.exemplo.com.br"
                                        className="bg-transparent border-none outline-none text-sm w-full font-bold text-slate-700"
                                    />
                                </div>
                                <p className="text-[9px] text-slate-400 font-medium italic ml-1">
                                    URL base do portal (será usado para gerar links de cadastro de eleitores)
                                </p>
                            </div>

                            <div className="mt-8 flex flex-col md:flex-row gap-4">
                                <button
                                    onClick={handleSyncBase44}
                                    disabled={isSyncing || !base44AppId || !base44ApiKey}
                                    className="flex-1 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-2xl font-black text-[11px] uppercase tracking-[0.15em] hover:shadow-lg hover:shadow-blue-500/20 transition-all flex items-center justify-center gap-3 disabled:opacity-30"
                                >
                                    {isSyncing ? <Loader2 size={18} className="animate-spin" /> : <RefreshCw size={18} />}
                                    Carregar Lideranças do Hub Gabinete - IA
                                </button>
                            </div>

                            {/* Leaderships List with Portal Links */}
                            {base44AppId && base44ApiKey && portalCidadaoUrl && (
                                <div className="mt-8">
                                    <h4 className="text-sm font-black text-slate-700 mb-4 flex items-center gap-2">
                                        <Users size={16} className="text-blue-600" />
                                        Lideranças / Responsáveis / Coordenadores
                                    </h4>

                                    {isLoadingLeaderships ? (
                                        <div className="flex items-center justify-center py-8">
                                            <Loader2 size={24} className="animate-spin text-blue-600" />
                                            <span className="ml-3 text-sm text-slate-500 font-medium">Carregando lideranças...</span>
                                        </div>
                                    ) : base44Leaderships.length > 0 ? (
                                        <div className="space-y-2 max-h-96 overflow-y-auto scroll-area">
                                            {base44Leaderships.map((person) => (
                                                <div
                                                    key={person.id || person.nome_completo}
                                                    className="flex items-center justify-between p-4 bg-slate-50 border border-slate-100 rounded-2xl hover:bg-white hover:border-blue-200 transition-all"
                                                >
                                                    <div className="flex items-center gap-3 flex-1 min-w-0">
                                                        <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center shrink-0">
                                                            <User size={20} className="text-blue-600" />
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <p className="font-bold text-slate-900 truncate">{person.nome_completo}</p>
                                                            <div className="flex items-center gap-2 mt-0.5">
                                                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                                                                    {person.tipo || person.cargo || 'Liderança'}
                                                                </p>
                                                                {person.endereco?.bairro && (
                                                                    <>
                                                                        <span className="text-slate-200">|</span>
                                                                        <div className="flex items-center gap-1">
                                                                            <span className="text-[10px] font-black text-blue-600 uppercase">{person.endereco.bairro}</span>
                                                                            <a
                                                                                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${person.endereco.logradouro || ''} ${person.endereco.numero || ''} ${person.endereco.bairro || ''} ${person.endereco.cidade || ''}`)}`}
                                                                                target="_blank"
                                                                                rel="noopener noreferrer"
                                                                                className="text-blue-500 hover:text-blue-700 transition-colors"
                                                                                title="Ver no Mapa"
                                                                            >
                                                                                <MapPin size={10} />
                                                                            </a>
                                                                        </div>
                                                                    </>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    {person.id && (
                                                        <a
                                                            href={`${portalCidadaoUrl}/CadastroEleitor?id=${person.id}`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 shrink-0"
                                                        >
                                                            <Database size={14} />
                                                            Portal
                                                        </a>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="p-8 border-2 border-dashed border-slate-100 rounded-2xl text-center">
                                            <Users size={32} className="text-slate-200 mx-auto mb-3" />
                                            <p className="text-slate-400 font-medium text-sm">
                                                Nenhuma liderança encontrada. Clique em "Carregar Lideranças" acima.
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Global Actions (Save Profile) */}
                    <div className="sticky bottom-0 pt-4 bg-gradient-to-t from-slate-50 via-slate-50 to-transparent pb-8">
                        {status && (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className={`mb-4 p-5 rounded-[2rem] flex items-center gap-4 ${status.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-rose-50 text-rose-700 border border-rose-100'}`}
                            >
                                {status.type === 'success' ? <CheckCircle2 size={24} /> : <AlertCircle size={24} />}
                                <p className="text-xs font-bold">{status.message}</p>
                            </motion.div>
                        )}

                        <button
                            onClick={handleSave}
                            disabled={saving}
                            className="w-full py-5 bg-slate-900 text-white rounded-[2rem] font-black text-sm uppercase tracking-[0.2em] hover:bg-slate-800 transition-all shadow-2xl flex items-center justify-center gap-3 disabled:opacity-30"
                        >
                            {saving ? <Loader2 size={20} className="animate-spin" /> : <Save size={20} />}
                            Salvar Alterações do Perfil
                        </button>
                    </div>
                </div>
            </div>
        </motion.div >
    );
};
