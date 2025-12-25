import { motion } from 'framer-motion';
import { Shield, Eye, Edit, Plus, Trash, Settings, CheckCircle } from 'lucide-react';
import { usePermissions } from '../../hooks/usePermissions';
import { ResourceLabels, ActionLabels, Action as ActionConst } from '../../types/permissions';
import type { Resource, Action } from '../../types/permissions';

/**
 * Componente para visualizar as permissões do usuário atual
 */
export const PermissionsViewer = () => {
    const { permissions, profile, isAdmin } = usePermissions();

    if (!profile) return null;

    // Agrupa permissões por recurso
    const permissionsByResource = permissions.reduce((acc, perm) => {
        acc[perm.resource] = perm.actions;
        return acc;
    }, {} as Record<Resource, Action[]>);

    const getActionIcon = (action: Action) => {
        switch (action) {
            case ActionConst.VIEW: return <Eye size={14} />;
            case ActionConst.CREATE: return <Plus size={14} />;
            case ActionConst.EDIT: return <Edit size={14} />;
            case ActionConst.DELETE: return <Trash size={14} />;
            case ActionConst.MANAGE: return <Settings size={14} />;
            default: return <Shield size={14} />;
        }
    };

    const getActionColor = (action: Action) => {
        switch (action) {
            case ActionConst.VIEW: return 'bg-blue-100 text-blue-700 border-blue-200';
            case ActionConst.CREATE: return 'bg-emerald-100 text-emerald-700 border-emerald-200';
            case ActionConst.EDIT: return 'bg-amber-100 text-amber-700 border-amber-200';
            case ActionConst.DELETE: return 'bg-rose-100 text-rose-700 border-rose-200';
            case ActionConst.MANAGE: return 'bg-purple-100 text-purple-700 border-purple-200';
            default: return 'bg-slate-100 text-slate-700 border-slate-200';
        }
    };

    return (
        <div className="bg-white border-2 border-slate-100 rounded-[2rem] p-6">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-50 rounded-xl text-blue-600">
                        <Shield size={24} />
                    </div>
                    <div>
                        <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight">
                            Suas Permissões
                        </h3>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                            {profile.useDefaultPermissions !== false ? 'Permissões Padrão' : 'Permissões Customizadas'}
                        </p>
                    </div>
                </div>
                {isAdmin && (
                    <div className="flex items-center gap-2 bg-purple-50 border border-purple-200 px-3 py-1.5 rounded-xl">
                        <CheckCircle size={16} className="text-purple-600" />
                        <span className="text-xs font-black text-purple-700 uppercase tracking-widest">
                            Administrador
                        </span>
                    </div>
                )}
            </div>

            {/* Permissions List */}
            <div className="space-y-3">
                {Object.entries(permissionsByResource).map(([resource, actions]) => (
                    <motion.div
                        key={resource}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-slate-50 border border-slate-100 rounded-2xl p-4"
                    >
                        <div className="flex items-start justify-between gap-4">
                            <div className="flex-1">
                                <h4 className="text-sm font-black text-slate-900 uppercase tracking-tight mb-2">
                                    {ResourceLabels[resource as Resource]}
                                </h4>
                                <div className="flex flex-wrap gap-2">
                                    {actions.map((action) => (
                                        <div
                                            key={action}
                                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black uppercase tracking-widest border ${getActionColor(action)}`}
                                        >
                                            {getActionIcon(action)}
                                            {ActionLabels[action]}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </motion.div>
                ))}
            </div>

            {permissions.length === 0 && (
                <div className="text-center py-12 border-2 border-dashed border-slate-200 rounded-2xl">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Shield size={32} className="text-slate-300" />
                    </div>
                    <p className="text-sm font-bold text-slate-600 mb-2">Nenhuma permissão atribuída</p>
                    <p className="text-xs text-slate-400">Entre em contato com um administrador</p>
                </div>
            )}
        </div>
    );
};
