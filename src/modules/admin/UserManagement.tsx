import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, UserPlus, Mail, Shield, User as UserIcon, Loader2, Search } from 'lucide-react';
import { userService } from '../../services/user/userService';
import type { UserProfile } from '../../types/user';
import { UserFormModal } from '../../components/permissions/ui/UserFormModal';

export const UserManagement = () => {
    const [users, setUsers] = useState<UserProfile[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    const loadUsers = async () => {
        setIsLoading(true);
        try {
            const data = await userService.listAllUsers();
            setUsers(data);
        } catch (error) {
            console.error("Error loading users:", error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadUsers();
    }, []);

    const filteredUsers = users.filter(u =>
        u.displayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const getRoleBadge = (role: string) => {
        const styles: Record<string, string> = {
            admin: 'bg-red-50 text-red-600 border-red-100',
            politician: 'bg-blue-50 text-blue-600 border-blue-100',
            coordinator: 'bg-purple-50 text-purple-600 border-purple-100',
            assistant: 'bg-green-50 text-green-600 border-green-100',
            volunteer: 'bg-slate-50 text-slate-600 border-slate-100'
        };

        const labels: Record<string, string> = {
            admin: 'Administrador',
            politician: 'Político',
            coordinator: 'Coordenador',
            assistant: 'Assessor',
            volunteer: 'Voluntário'
        };

        return (
            <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border-2 ${styles[role] || styles.volunteer}`}>
                {labels[role] || role}
            </span>
        );
    };

    return (
        <div className="h-full flex flex-col gap-6">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tight">Gestão de Usuários</h2>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">
                        Controle de acessos e permissões da equipe
                    </p>
                </div>
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg shadow-blue-200"
                >
                    <UserPlus size={16} />
                    Novo Usuário
                </button>
            </header>

            <div className="bg-white/80 backdrop-blur-xl rounded-[2.5rem] border-2 border-slate-100 shadow-xl overflow-hidden flex flex-col">
                {/* Toolbar */}
                <div className="p-6 border-b-2 border-slate-50 flex flex-col md:flex-row gap-4 items-center">
                    <div className="bg-slate-50 flex-1 flex items-center gap-3 px-5 py-3 rounded-2xl border-2 border-transparent focus-within:border-blue-200 focus-within:bg-white transition-all w-full md:w-auto">
                        <Search size={18} className="text-slate-400" />
                        <input
                            type="text"
                            placeholder="Buscar por nome ou e-mail..."
                            className="bg-transparent text-sm font-bold text-slate-600 outline-none w-full placeholder:text-slate-300"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>

                {/* Table */}
                <div className="flex-1 overflow-auto">
                    {isLoading ? (
                        <div className="h-64 flex flex-col items-center justify-center gap-4">
                            <Loader2 size={40} className="text-blue-600 animate-spin" />
                            <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Carregando usuários...</span>
                        </div>
                    ) : filteredUsers.length === 0 ? (
                        <div className="h-64 flex flex-col items-center justify-center gap-4 grayscale opacity-50">
                            <Users size={48} className="text-slate-300" />
                            <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Nenhum usuário encontrado</span>
                        </div>
                    ) : (
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-slate-50/50">
                                    <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b-2 border-slate-50">Usuário</th>
                                    <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b-2 border-slate-50">Nível de Acesso</th>
                                    <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b-2 border-slate-50">Vínculo</th>
                                    <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b-2 border-slate-50 text-right">Ações</th>
                                </tr>
                            </thead>
                            <tbody>
                                <AnimatePresence mode='popLayout'>
                                    {filteredUsers.map((user) => (
                                        <motion.tr
                                            layout
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            exit={{ opacity: 0 }}
                                            key={user.uid}
                                            className="hover:bg-blue-50/30 transition-colors group"
                                        >
                                            <td className="px-8 py-5 border-b-2 border-slate-50">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-10 h-10 bg-gradient-to-br from-slate-100 to-slate-200 rounded-full flex items-center justify-center text-slate-400 group-hover:from-blue-100 group-hover:to-blue-200 group-hover:text-blue-600 transition-all border-2 border-white shadow-sm overflow-hidden">
                                                        {user.foto_url ? (
                                                            <img src={user.foto_url} alt="" className="w-full h-full object-cover" />
                                                        ) : (
                                                            <UserIcon size={20} />
                                                        )}
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-black text-slate-900 leading-none mb-1 uppercase tracking-tight">{user.displayName}</p>
                                                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400">
                                                            <Mail size={12} />
                                                            {user.email}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-8 py-5 border-b-2 border-slate-50">
                                                {getRoleBadge(user.role)}
                                            </td>
                                            <td className="px-8 py-5 border-b-2 border-slate-50">
                                                {user.linkedPoliticoData ? (
                                                    <div className="flex items-center gap-2">
                                                        <div className="w-6 h-6 rounded-full bg-slate-100 border border-slate-200 overflow-hidden flex-shrink-0">
                                                            <img src={user.linkedPoliticoData.foto_url} alt="" className="w-full h-full object-cover" />
                                                        </div>
                                                        <span className="text-xs font-bold text-slate-600 uppercase tracking-tight">{user.linkedPoliticoData.nm_urna_candidato}</span>
                                                    </div>
                                                ) : (
                                                    <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest italic">Sem vínculo</span>
                                                )}
                                            </td>
                                            <td className="px-8 py-5 border-b-2 border-slate-50 text-right">
                                                <button className="p-2 text-slate-300 hover:text-blue-600 transition-colors">
                                                    <Shield size={18} />
                                                </button>
                                            </td>
                                        </motion.tr>
                                    ))}
                                </AnimatePresence>
                            </tbody>
                        </table>
                    )}
                </div>
            </div>

            <UserFormModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSuccess={() => {
                    setIsModalOpen(false);
                    loadUsers();
                }}
            />
        </div>
    );
};
