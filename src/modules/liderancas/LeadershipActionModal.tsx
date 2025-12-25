import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    X,
    Target,
    MessageCircle,
    Zap,
    Send,
    Copy,
    Check,
    Users,
    PhoneCall,
    Calendar,
    Loader2
} from 'lucide-react';
import type { Leadership } from '../../services/leadership/leadershipService';
import { leadershipService } from '../../services/leadership/leadershipService';
import { base44Service } from '../../services/base44/base44Service';
import type { UserProfile } from '../../types/user';
import { FeedbackModal } from '../../components/permissions/ui/FeedbackModal';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    leader: Leadership | null;
    onSuccess: () => void;
    profile: UserProfile | null;
    initialTab?: 'goals' | 'message' | 'engagement';
}

export const LeadershipActionModal = ({ isOpen, onClose, leader, onSuccess, profile, initialTab = 'goals' }: Props) => {
    const [activeTab, setActiveTab] = useState<'goals' | 'message' | 'engagement'>(initialTab);
    const [loading, setLoading] = useState(false);
    const [copied, setCopied] = useState(false);

    // Goals state
    const [voterTarget, setVoterTarget] = useState('0');
    const [visitTarget, setVisitTarget] = useState('0');
    const [fetchingMetas, setFetchingMetas] = useState(false);

    // Engagement state
    const [notes, setNotes] = useState('');

    // Modais de Feedback
    const [showMsgModal, setShowMsgModal] = useState(false);
    const [modalConfig, setModalConfig] = useState<{ title: string, message: string, type: 'error' | 'success' }>({
        title: '',
        message: '',
        type: 'success'
    });

    useEffect(() => {
        const syncMetasFromBase44 = async () => {
            if (isOpen && leader && profile && leader.base44Id) {
                setFetchingMetas(true);
                try {
                    const configs = await base44Service.listPortalConfigs(profile);
                    const config = configs.find(c => c.lideranca_id === leader.base44Id);
                    if (config) {
                        setVoterTarget(String(config.meta_cadastros || '0'));
                        setVisitTarget(String(config.meta_atendimentos || '0'));
                    }
                } catch (e) {
                    console.error('[ActionModal] Error syncing metas:', e);
                } finally {
                    setFetchingMetas(false);
                }
            }
        };

        if (isOpen && leader) {
            setVoterTarget(String(leader.goals?.voterTarget || '0'));
            setVisitTarget(String(leader.goals?.visitTarget || '0'));
            setActiveTab(initialTab);
            syncMetasFromBase44();
        }
    }, [isOpen, leader, initialTab, profile]);

    const handleNumericChange = (value: string, setter: (val: string) => void) => {
        const numericValue = value.replace(/\D/g, '');
        setter(numericValue || '0');
    };

    const openWhatsApp = (message: string) => {
        if (!leader?.phone) {
            setModalConfig({
                title: 'Telefone Ausente',
                message: 'Esta liderança não possui telefone cadastrado no sistema para envio de WhatsApp.',
                type: 'error'
            });
            setShowMsgModal(true);
            return;
        }
        const cleanPhone = leader.phone.replace(/\D/g, '');
        const url = `https://wa.me/55${cleanPhone}?text=${encodeURIComponent(message)}`;
        window.open(url, '_blank');
    };

    const suggestions = useMemo(() => {
        if (!leader) return [];

        const name = leader.name.split(' ')[0];
        const progress = leader.goals?.voterTarget
            ? (leader.stats?.votersCaptured || 0) / leader.goals.voterTarget * 100
            : 0;

        const templates = [
            {
                id: 'urgent_registration',
                title: 'Alerta: Baixa Captação',
                context: 'Abaixo da meta de cadastros',
                message: `Olá ${name}! 🚀 Analisando os dados regionais, vi que nossa meta de cadastros está em ${Math.round(progress)}%. Precisamos intensificar as abordagens esta semana para recuperar o ritmo. Algum desafio específico no bairro? Vamos pra cima! 👊`,
                condition: progress < 50
            },
            {
                id: 'urgent_visits',
                title: 'Alerta: Meta de Visitas',
                context: 'Pendência de atendimentos',
                message: `Fala ${name}, tudo bem? Notei que o volume de visitas/atendimentos registrados está um pouco abaixo do esperado para sua região. O contato presencial é nossa maior força agora. Consegue priorizar 3 visitas para amanhã? Abs!`,
                condition: (leader.stats?.visitsDone || 0) < (leader.goals?.visitTarget || 0) * 0.4
            },
            {
                id: 'stagnant_engagement',
                title: 'Reativação de Líder',
                context: 'Mais de 10 dias sem contato',
                message: `Grande ${name}! Como estão os trabalhos? Faz mais de 10 dias que não atualizamos as informações do seu setor. É fundamental mantermos o fluxo para a estratégia não esfriar. Podemos alinhar os próximos passos hoje?`,
                condition: !leader.lastEngagement || (Date.now() - leader.lastEngagement > 10 * 24 * 60 * 60 * 1000)
            },
            {
                id: 'blitz_request',
                title: 'Meta de Mutirão',
                context: 'Solicitação de força-tarefa',
                message: `Bom dia ${name}! 📊 Estamos planejando um mutirão de cadastros para sua região no sábado. O objetivo é buscar os ${leader.goals?.voterTarget ? leader.goals.voterTarget - (leader.stats?.votersCaptured || 0) : 'votos'} que faltam para batermos sua meta. Conto com sua organização!`,
                condition: leader.radarLevel === 'warning'
            },
            {
                id: 'congratulate',
                title: 'Incentivo de Performance',
                context: 'Meta próxima ou batida',
                message: `Excelente trabalho, ${name}! 🏆 Já atingimos ${Math.round(progress)}% da meta! Você é peça fundamental no nosso crescimento. Continue com esse foco, o que precisar de suporte extra para fechar o 100%, me avisa!`,
                condition: progress >= 80
            },
            {
                id: 'new_strategy',
                title: 'Direcionamento Tático',
                context: 'Mudança de foco regional',
                message: `Oi ${name}. Estava olhando o mapa de calor e vi que temos uma oportunidade grande na região próxima ao seu setor. Vamos focar os esforços de cadastro lá nos próximos 3 dias? Vou te enviar os pontos exatos.`,
                condition: true
            }
        ];

        return templates.filter(t => t.condition).slice(0, 3);
    }, [leader]);

    const handleSaveGoals = async () => {
        if (!leader?.id) return;
        setLoading(true);
        try {
            // 1. Update Firestore
            await leadershipService.updateLeadership(leader.id, {
                goals: {
                    ...leader.goals,
                    voterTarget: Number(voterTarget),
                    visitTarget: Number(visitTarget),
                    callTarget: leader.goals?.callTarget || 0
                }
            });

            // 2. Update Base44 if applicable
            if (profile && leader.base44Id) {
                const configs = await base44Service.listPortalConfigs(profile);
                const existing = configs.find(c => c.lideranca_id === leader.base44Id);

                await base44Service.savePortalConfig(profile, {
                    ...(existing || {}),
                    lideranca_id: leader.base44Id,
                    meta_cadastros: Number(voterTarget),
                    meta_atendimentos: Number(visitTarget)
                });
            }

            onSuccess();
            setActiveTab('message');
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleRegisterEngagement = async () => {
        if (!leader?.id) return;
        setLoading(true);
        try {
            await leadershipService.updateLeadership(leader.id, {
                lastEngagement: Date.now(),
                notes: notes ? `${leader.notes || ''}\n[${new Date().toLocaleDateString()}] ${notes}` : leader.notes
            });
            onSuccess();
            onClose();
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <AnimatePresence>
            {isOpen && leader && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
                    />

                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="relative w-full max-w-2xl bg-white rounded-[3rem] shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]"
                    >
                        {/* Header */}
                        <div className="p-8 bg-slate-900 text-white flex justify-between items-start">
                            <div className="flex items-center gap-5">
                                <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20 overflow-hidden">
                                    {leader.photoUrl ? <img src={leader.photoUrl} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><Users size={32} /></div>}
                                </div>
                                <div>
                                    <h2 className="text-2xl font-black uppercase tracking-tight">{leader.name}</h2>
                                    <p className="text-blue-400 text-xs font-black uppercase tracking-[0.2em]">{leader.role || 'LIDERANÇA'} • {leader.neighborhood || 'SEM REGIÃO'}</p>
                                </div>
                            </div>
                            <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl transition-colors"><X size={24} /></button>
                        </div>

                        {/* Tabs */}
                        <div className="flex border-b border-slate-50 px-8">
                            {[
                                { id: 'goals', label: 'Metas', icon: Target },
                                { id: 'message', label: 'Mensagens IA', icon: MessageCircle },
                                { id: 'engagement', label: 'Atendimento', icon: Zap }
                            ].map(tab => (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id as any)}
                                    className={`flex items-center gap-3 px-6 py-5 text-[10px] font-black uppercase tracking-widest transition-all relative ${activeTab === tab.id ? 'text-blue-600' : 'text-slate-400 hover:text-slate-600'}`}
                                >
                                    <tab.icon size={14} /> {tab.label}
                                    {activeTab === tab.id && <motion.div layoutId="tab-active" className="absolute bottom-0 left-0 right-0 h-1 bg-blue-600 rounded-t-full" />}
                                </button>
                            ))}
                        </div>

                        <div className="flex-1 overflow-y-auto p-8">
                            <AnimatePresence mode="wait">
                                {activeTab === 'goals' && (
                                    <motion.div key="goals-tab" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="space-y-8">
                                        <div className="grid grid-cols-2 gap-6">
                                            <div className="space-y-3">
                                                <div className="flex justify-between items-center ml-1">
                                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Meta de Cadastro</label>
                                                    {fetchingMetas && <span className="text-[8px] font-black text-blue-500 animate-pulse uppercase">Sincronizando...</span>}
                                                </div>
                                                <div className={`relative group transition-opacity ${fetchingMetas ? 'opacity-50' : ''}`}>
                                                    <Users className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-blue-500 transition-colors" size={20} />
                                                    <input
                                                        type="text"
                                                        inputMode="numeric"
                                                        value={voterTarget}
                                                        onChange={e => handleNumericChange(e.target.value, setVoterTarget)}
                                                        disabled={fetchingMetas}
                                                        className="w-full bg-slate-50 border-2 border-slate-100 focus:border-blue-100 focus:bg-white py-4 pl-12 pr-4 rounded-2xl outline-none font-black text-slate-700 transition-all"
                                                    />
                                                </div>
                                            </div>
                                            <div className="space-y-3">
                                                <div className="flex justify-between items-center ml-1">
                                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Meta de Atendimento</label>
                                                    {fetchingMetas && <span className="text-[8px] font-black text-emerald-500 animate-pulse uppercase">Sincronizando...</span>}
                                                </div>
                                                <div className={`relative group transition-opacity ${fetchingMetas ? 'opacity-50' : ''}`}>
                                                    <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-emerald-500 transition-colors" size={20} />
                                                    <input
                                                        type="text"
                                                        inputMode="numeric"
                                                        value={visitTarget}
                                                        onChange={e => handleNumericChange(e.target.value, setVisitTarget)}
                                                        disabled={fetchingMetas}
                                                        className="w-full bg-slate-50 border-2 border-slate-100 focus:border-blue-100 focus:bg-white py-4 pl-12 pr-4 rounded-2xl outline-none font-black text-slate-700 transition-all"
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        <div className="bg-blue-50/50 p-6 rounded-3xl border border-blue-100/50 flex items-center gap-5">
                                            <div className="w-16 h-16 bg-white rounded-2xl shadow-lg shadow-blue-500/10 border border-blue-100 shrink-0 overflow-hidden flex items-center justify-center p-1.5">
                                                <img
                                                    src="/assets/gabinete_ia.png"
                                                    alt="Gabinete IA Logo"
                                                    className="w-full h-full object-contain"
                                                />
                                            </div>
                                            <div className="flex-1">
                                                <h4 className="text-xs font-black text-slate-900 uppercase tracking-tight mb-1 flex items-center gap-2">
                                                    Hub Gabinete - IA
                                                    <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                                                </h4>
                                                <p className="text-[10px] font-bold text-slate-500 uppercase leading-relaxed">
                                                    As metas definidas aqui serão automaticamente sincronizadas com o Portal da Liderança no Base44.
                                                </p>
                                            </div>
                                        </div>

                                        <button
                                            onClick={handleSaveGoals}
                                            disabled={loading}
                                            className="w-full bg-slate-900 text-white py-5 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-black transition-all shadow-xl shadow-slate-200 flex items-center justify-center gap-3 disabled:opacity-50"
                                        >
                                            {loading ? <Loader2 className="animate-spin" size={20} /> : <Target size={20} />}
                                            {loading ? 'Salvando...' : 'Salvar Metas e Gerar Ações'}
                                        </button>
                                    </motion.div>
                                )}

                                {activeTab === 'message' && (
                                    <motion.div key="msg-tab" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="space-y-6">
                                        <div className="space-y-4">
                                            {suggestions.map((s) => (
                                                <div key={s.id} className="bg-white border-2 border-slate-100 rounded-3xl overflow-hidden group hover:border-blue-100 transition-all">
                                                    <div className="p-5 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
                                                        <div>
                                                            <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-tight">{s.title}</h4>
                                                            <span className="text-[8px] font-black text-blue-500 uppercase tracking-widest">{s.context}</span>
                                                        </div>
                                                        <div className="flex gap-2">
                                                            <button
                                                                onClick={() => copyToClipboard(s.message)}
                                                                className="p-2.5 bg-white text-slate-400 hover:text-blue-600 rounded-xl border border-slate-200 transition-all"
                                                            >
                                                                {copied ? <Check size={14} /> : <Copy size={14} />}
                                                            </button>
                                                            <button
                                                                onClick={() => openWhatsApp(s.message)}
                                                                className="p-2.5 bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl shadow-lg shadow-emerald-500/20 transition-all"
                                                            >
                                                                <Send size={14} />
                                                            </button>
                                                        </div>
                                                    </div>
                                                    <div className="p-6">
                                                        <p className="text-xs font-bold text-slate-600 leading-relaxed italic">"{s.message}"</p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </motion.div>
                                )}

                                {activeTab === 'engagement' && (
                                    <motion.div key="eng-tab" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="space-y-8">
                                        <div className="space-y-4 text-center pb-4">
                                            <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-3xl flex items-center justify-center mx-auto shadow-xl shadow-emerald-500/10 border border-emerald-100/50">
                                                <PhoneCall size={32} />
                                            </div>
                                            <div>
                                                <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight">Registro de Atendimento</h3>
                                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Marque este líder como atendido hoje</p>
                                            </div>
                                        </div>

                                        <div className="space-y-3">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Notas da conversa (Opcional)</label>
                                            <textarea
                                                value={notes}
                                                onChange={e => setNotes(e.target.value)}
                                                placeholder="Descreva brevemente os pontos alinhados..."
                                                className="w-full bg-slate-50 border-2 border-slate-100 focus:border-blue-100 focus:bg-white p-6 rounded-3xl outline-none font-bold text-sm text-slate-700 transition-all h-32 resize-none"
                                            />
                                        </div>

                                        <button
                                            onClick={handleRegisterEngagement}
                                            disabled={loading}
                                            className="w-full bg-emerald-600 text-white py-5 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-500/30"
                                        >
                                        </button>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </motion.div>
                </div>
            )}
            <FeedbackModal
                isOpen={showMsgModal}
                onClose={() => setShowMsgModal(false)}
                title={modalConfig.title}
                message={modalConfig.message}
                type={modalConfig.type}
            />
        </AnimatePresence>
    );
};
