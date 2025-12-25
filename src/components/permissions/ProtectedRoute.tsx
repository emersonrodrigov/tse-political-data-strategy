import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Shield, Lock, ArrowLeft } from 'lucide-react';
import { usePermissions } from '../../hooks/usePermissions';
import type { Resource, Action } from '../../types/permissions';
import { Action as ActionConst } from '../../types/permissions';

interface ProtectedRouteProps {
    resource: Resource;
    action?: Action;
    fallback?: ReactNode;
    children: ReactNode;
}

/**
 * Componente que protege rotas/funcionalidades baseado em permissões
 * Renderiza children apenas se o usuário tiver a permissão necessária
 */
export const ProtectedRoute = ({
    resource,
    action = ActionConst.VIEW,
    fallback,
    children
}: ProtectedRouteProps) => {
    const { hasPermission } = usePermissions();

    if (!hasPermission(resource, action)) {
        return <>{fallback || <AccessDenied resource={resource} action={action} />}</>;
    }

    return <>{children}</>;
};

interface AccessDeniedProps {
    resource?: Resource;
    action?: Action;
}

/**
 * Componente de feedback para acesso negado
 */
export const AccessDenied = ({ resource, action }: AccessDeniedProps) => {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-center min-h-[400px] p-8"
        >
            <div className="max-w-md w-full bg-white border-2 border-rose-100 rounded-[2.5rem] p-12 text-center">
                {/* Icon */}
                <div className="w-20 h-20 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-6">
                    <Lock size={40} className="text-rose-500" />
                </div>

                {/* Title */}
                <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tight mb-3">
                    Acesso Negado
                </h2>

                {/* Message */}
                <p className="text-sm font-bold text-slate-600 mb-6">
                    Você não tem permissão para acessar este recurso.
                    {resource && (
                        <span className="block mt-2 text-xs text-slate-400">
                            Recurso: <span className="font-black text-rose-600">{resource}</span>
                            {action && ` • Ação: ${action}`}
                        </span>
                    )}
                </p>

                {/* Info Box */}
                <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 mb-6">
                    <div className="flex items-start gap-3">
                        <Shield size={20} className="text-blue-600 mt-0.5 shrink-0" />
                        <div className="text-left">
                            <p className="text-xs font-black text-blue-900 uppercase tracking-widest mb-1">
                                Precisa de Acesso?
                            </p>
                            <p className="text-xs font-medium text-blue-700">
                                Entre em contato com um administrador do sistema para solicitar as permissões necessárias.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Back Button */}
                <button
                    onClick={() => window.history.back()}
                    className="flex items-center justify-center gap-2 w-full bg-slate-900 text-white px-6 py-3 rounded-2xl text-sm font-black uppercase tracking-widest hover:bg-slate-800 transition-all shadow-lg"
                >
                    <ArrowLeft size={18} />
                    Voltar
                </button>
            </div>
        </motion.div>
    );
};
