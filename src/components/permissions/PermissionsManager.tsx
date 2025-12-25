import { useState } from 'react';
import { motion } from 'framer-motion';
import { Shield, Save, RotateCcw, CheckCircle, Eye, Edit, Plus, Trash, Settings } from 'lucide-react';
import { authorizationService } from '../../services/auth/authorizationService';
import { Resource, Action, ResourceLabels, ActionLabels } from '../../types/permissions';
import type { Permission } from '../../types/permissions';
import type { UserProfile } from '../../types/user';

interface PermissionsManagerProps {
    targetProfile: UserProfile;
    onSave?: () => void;
}

/**
 * Componente para gerenciar permissões de um usuário (apenas para admins)
 */
export const PermissionsManager = ({ targetProfile, onSave }: PermissionsManagerProps) => {
    const [useDefault, setUseDefault] = useState(targetProfile.useDefaultPermissions !== false);
    const [customPermissions, setCustomPermissions] = useState<Permission[]>(
        targetProfile.permissions || authorizationService.getDefaultPermissions(targetProfile.role)
    );
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

    // Todos os recursos disponíveis
    const allResources: Resource[] = [
        'dashboard',
        'politicians',
        'map',
        'strategy',
        'goals',
        'metrics',
        'profile',
        'admin'
    ];

    // Todas as ações disponíveis
    const allActions: Action[] = ['view', 'create', 'edit', 'delete', 'manage'];

    const getActionIcon = (action: Action) => {
        switch (action) {
            case 'view': return <Eye size={14} />;
            case 'create': return <Plus size={14} />;
            case 'edit': return <Edit size={14} />;
            case 'delete': return <Trash size={14} />;
            case 'manage': return <Settings size={14} />;
        }
    };

    // Verifica se uma ação está habilitada para um recurso
    const hasAction = (resource: Resource, action: Action): boolean => {
        const perm = customPermissions.find(p => p.resource === resource);
        return perm?.actions.includes(action) || false;
    };

    // Toggle de uma ação para um recurso
    const toggleAction = (resource: Resource, action: Action) => {
        if (useDefault) return; // Não permite edição se estiver usando padrões

        setCustomPermissions(prev => {
            const existingPerm = prev.find(p => p.resource === resource);

            if (!existingPerm) {
                // Cria nova permissão para o recurso
                return [...prev, { resource, actions: [action] }];
            }

            const hasIt = existingPerm.actions.includes(action);

            if (hasIt) {
                // Remove a ação
                const newActions = existingPerm.actions.filter(a => a !== action);
                if (newActions.length === 0) {
                    // Remove o recurso se não tem mais ações
                    return prev.filter(p => p.resource !== resource);
                }
                return prev.map(p =>
                    p.resource === resource
                        ? { ...p, actions: newActions }
                        : p
                );
            } else {
                // Adiciona a ação
                return prev.map(p =>
                    p.resource === resource
                        ? { ...p, actions: [...p.actions, action] }
                        : p
                );
            }
        });
    };

    // Salvar permissões
    const handleSave = async () => {
        setSaving(true);
        setMessage(null);

        try {
            await authorizationService.updateUserPermissions(
                targetProfile.uid,
                customPermissions,
                useDefault
            );
            setMessage({ type: 'success', text: 'Permissões atualizadas com sucesso!' });
            onSave?.();
        } catch (error) {
            console.error('Erro ao salvar permissões:', error);
            setMessage({ type: 'error', text: 'Erro ao salvar permissões' });
        } finally {
            setSaving(false);
        }
    };

    // Resetar para permissões padrão
    const handleReset = () => {
        const defaultPerms = authorizationService.getDefaultPermissions(targetProfile.role);
        setCustomPermissions(defaultPerms);
        setUseDefault(true);
    };

    return (
        <div className="bg-white border-2 border-slate-100 rounded-[2rem] p-6">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-purple-50 rounded-xl text-purple-600">
                        <Shield size={24} />
                    </div>
                    <div>
                        <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight">
                            Gerenciar Permissões
                        </h3>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                            {targetProfile.displayName} • {targetProfile.role}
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
                        {message.type === 'success' && <CheckCircle size={18} />}
                        <span className="text-sm font-bold">{message.text}</span>
                    </motion.div>
                )}
            </div>

            {/* Toggle: Usar Padrões */}
            <div className="mb-6 bg-blue-50 border border-blue-200 rounded-2xl p-4">
                <label className="flex items-center gap-3 cursor-pointer">
                    <input
                        type="checkbox"
                        checked={useDefault}
                        onChange={(e) => {
                            setUseDefault(e.target.checked);
                            if (e.target.checked) {
                                setCustomPermissions(authorizationService.getDefaultPermissions(targetProfile.role));
                            }
                        }}
                        className="w-5 h-5 rounded border-2 border-blue-300 text-blue-600 focus:ring-2 focus:ring-blue-500"
                    />
                    <div>
                        <p className="text-sm font-black text-blue-900 uppercase tracking-tight">
                            Usar Permissões Padrão do Perfil
                        </p>
                        <p className="text-xs font-medium text-blue-700">
                            Permissões serão automaticamente ajustadas conforme o perfil do usuário
                        </p>
                    </div>
                </label>
            </div>

            {/* Permissions Grid */}
            <div className="border-2 border-slate-100 rounded-2xl overflow-hidden">
                <table className="w-full">
                    <thead>
                        <tr className="bg-slate-50 border-b-2 border-slate-100">
                            <th className="px-6 py-4 text-left text-xs font-black text-slate-900 uppercase tracking-widest">
                                Recurso
                            </th>
                            {allActions.map(action => (
                                <th key={action} className="px-4 py-4 text-center text-xs font-black text-slate-900 uppercase tracking-widest">
                                    <div className="flex flex-col items-center gap-1">
                                        {getActionIcon(action)}
                                        <span>{ActionLabels[action]}</span>
                                    </div>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {allResources.map(resource => (
                            <tr key={resource} className="hover:bg-slate-50 transition-colors">
                                <td className="px-6 py-4 text-sm font-black text-slate-900 uppercase">
                                    {ResourceLabels[resource]}
                                </td>
                                {allActions.map(action => (
                                    <td key={action} className="px-4 py-4 text-center">
                                        <button
                                            onClick={() => toggleAction(resource, action)}
                                            disabled={useDefault}
                                            className={`w-8 h-8 rounded-lg border-2 transition-all ${hasAction(resource, action)
                                                ? 'bg-emerald-500 border-emerald-600 text-white'
                                                : 'bg-white border-slate-200 text-slate-300 hover:border-slate-300'
                                                } ${useDefault ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:scale-110'}`}
                                        >
                                            {hasAction(resource, action) && <CheckCircle size={16} className="mx-auto" />}
                                        </button>
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Actions */}
            <div className="flex justify-between items-center mt-6 pt-6 border-t-2 border-slate-100">
                <button
                    onClick={handleReset}
                    className="flex items-center gap-2 px-6 py-3 bg-slate-100 text-slate-700 rounded-xl text-sm font-black uppercase tracking-widest hover:bg-slate-200 transition-all"
                >
                    <RotateCcw size={18} />
                    Resetar
                </button>
                <button
                    onClick={handleSave}
                    disabled={saving}
                    className="flex items-center gap-2 px-8 py-3 bg-purple-600 text-white rounded-xl text-sm font-black uppercase tracking-widest hover:bg-purple-700 transition-all shadow-lg shadow-purple-500/20 disabled:opacity-50"
                >
                    {saving ? (
                        <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                            Salvando...
                        </>
                    ) : (
                        <>
                            <Save size={18} />
                            Salvar Permissões
                        </>
                    )}
                </button>
            </div>
        </div>
    );
};
