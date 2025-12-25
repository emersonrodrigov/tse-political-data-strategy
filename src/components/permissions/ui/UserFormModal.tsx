import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Mail, Lock, User, Shield, Loader2, Search, Link as LinkIcon } from 'lucide-react';
import { userService } from '../../../services/user/userService';
import { PoliticoSelectorModal } from './PoliticoSelectorModal';
import type { Politico } from '../../../types/tse';

interface UserFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

export const UserFormModal = ({ isOpen, onClose, onSuccess }: UserFormModalProps) => {
    const [loading, setLoading] = useState(false);
    const [isIdOpen, setIsIdOpen] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [form, setForm] = useState({
        displayName: '',
        email: '',
        passwordAlt: '',
        role: 'coordinator' as any,
        linkedPoliticoId: '',
        linkedPoliticoData: undefined as any
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            await userService.adminCreateUser(form);
            onSuccess();
        } catch (err: any) {
            console.error("Error creating user:", err);
            setError(err.message || "Erro ao criar usuário");
        } finally {
            setLoading(false);
        }
    };

    const handleSelectPolitico = (politicos: Politico[]) => {
        if (politicos.length > 0) {
            const p = politicos[0];
            setForm(prev => ({
                ...prev,
                linkedPoliticoId: p.sq_candidato,
                linkedPoliticoData: {
                    sq_candidato: p.sq_candidato,
                    nm_urna_candidato: p.nm_urna_candidato,
                    sg_partido: p.sg_partido,
                    sg_uf: p.sg_uf,
                    ano_eleicao: p.ano_eleicao,
                    foto_url: p.foto_url,
                    nm_municipio: p.nm_municipio,
                    ds_cargo: p.ds_cargo
                }
            }));
        }
        setIsIdOpen(false);
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
                    />

                    <motion.div
                        initial={{ scale: 0.9, opacity: 0, y: 20 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.9, opacity: 0, y: 20 }}
                        className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-xl overflow-hidden relative z-10 border-2 border-slate-100"
                    >
                        {/* Header */}
                        <div className="bg-slate-50 px-8 py-6 flex items-center justify-between border-b-2 border-slate-100">
                            <div>
                                <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">Novo Usuário</h3>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Cadastro administrativo direto</p>
                            </div>
                            <button onClick={onClose} className="p-2 hover:bg-white rounded-full transition-all text-slate-400">
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-8 space-y-6">
                            {error && (
                                <div className="bg-red-50 text-red-600 p-4 rounded-2xl text-[10px] font-black uppercase tracking-widest border-2 border-red-100">
                                    {error}
                                </div>
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Name */}
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nome Completo</label>
                                    <div className="relative group">
                                        <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-blue-600 transition-colors" size={18} />
                                        <input
                                            required
                                            type="text"
                                            className="w-full bg-slate-50 border-2 border-transparent focus:border-blue-200 focus:bg-white pl-12 pr-4 py-3 rounded-2xl outline-none text-sm font-bold text-slate-700 transition-all"
                                            value={form.displayName}
                                            onChange={e => setForm(f => ({ ...f, displayName: e.target.value }))}
                                            placeholder="Ex: João Silva"
                                        />
                                    </div>
                                </div>

                                {/* Role */}
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Tipo de Acesso</label>
                                    <div className="relative group">
                                        <Shield className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-blue-600 transition-colors" size={18} />
                                        <select
                                            className="w-full bg-slate-50 border-2 border-transparent focus:border-blue-200 focus:bg-white pl-12 pr-4 py-3 rounded-2xl outline-none text-sm font-bold text-slate-700 transition-all appearance-none"
                                            value={form.role}
                                            onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
                                        >
                                            <option value="coordinator">Coordenador</option>
                                            <option value="politician">Político</option>
                                            <option value="assistant">Assessor</option>
                                            <option value="volunteer">Voluntário</option>
                                            <option value="admin">Administrador</option>
                                        </select>
                                    </div>
                                </div>

                                {/* Email */}
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">E-mail</label>
                                    <div className="relative group">
                                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-blue-600 transition-colors" size={18} />
                                        <input
                                            required
                                            type="email"
                                            className="w-full bg-slate-50 border-2 border-transparent focus:border-blue-200 focus:bg-white pl-12 pr-4 py-3 rounded-2xl outline-none text-sm font-bold text-slate-700 transition-all"
                                            value={form.email}
                                            onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                                            placeholder="email@exemplo.com"
                                        />
                                    </div>
                                </div>

                                {/* Password */}
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Senha Temporária</label>
                                    <div className="relative group">
                                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-blue-600 transition-colors" size={18} />
                                        <input
                                            required
                                            type="password"
                                            autoComplete='new-password'
                                            className="w-full bg-slate-50 border-2 border-transparent focus:border-blue-200 focus:bg-white pl-12 pr-4 py-3 rounded-2xl outline-none text-sm font-bold text-slate-700 transition-all"
                                            value={form.passwordAlt}
                                            onChange={e => setForm(f => ({ ...f, passwordAlt: e.target.value }))}
                                            placeholder="******"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Politico Selection */}
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Vincular Político (Opcional)</label>
                                <div
                                    onClick={() => setIsIdOpen(true)}
                                    className="flex items-center justify-between p-4 bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl cursor-pointer hover:border-blue-300 hover:bg-blue-50/30 transition-all group"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-white rounded-xl border border-slate-200 flex items-center justify-center text-slate-300 group-hover:text-blue-500 transition-colors">
                                            {form.linkedPoliticoData?.foto_url ? (
                                                <img src={form.linkedPoliticoData.foto_url} alt="" className="w-full h-full object-cover rounded-xl" />
                                            ) : (
                                                <LinkIcon size={20} />
                                            )}
                                        </div>
                                        <div>
                                            <p className="text-xs font-black text-slate-600 uppercase tracking-tight">
                                                {form.linkedPoliticoData?.nm_urna_candidato || "Selecionar Político"}
                                            </p>
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                                                {form.linkedPoliticoData?.sg_partido || "Clique para buscar na base do TSE"}
                                            </p>
                                        </div>
                                    </div>
                                    <Search size={18} className="text-slate-300 group-hover:text-blue-500" />
                                </div>
                            </div>

                            <div className="pt-4">
                                <button
                                    disabled={loading}
                                    type="submit"
                                    className="w-full bg-blue-600 text-white py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-blue-700 transition-all shadow-xl shadow-blue-200 disabled:opacity-50 disabled:shadow-none flex items-center justify-center gap-2"
                                >
                                    {loading ? (
                                        <>
                                            <Loader2 size={16} className="animate-spin" />
                                            Criando Conta...
                                        </>
                                    ) : (
                                        "Finalizar Cadastro"
                                    )}
                                </button>
                            </div>
                        </form>
                    </motion.div>

                    <PoliticoSelectorModal
                        isOpen={isIdOpen}
                        onClose={() => setIsIdOpen(false)}
                        onSelect={handleSelectPolitico}
                    />
                </div>
            )}
        </AnimatePresence>
    );
};
