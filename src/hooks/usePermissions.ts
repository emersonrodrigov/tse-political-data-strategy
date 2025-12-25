import { useAuth } from '../services/auth/AuthContext';
import { authorizationService } from '../services/auth/authorizationService';
import type { Resource, Action, Permission } from '../types/permissions';

/**
 * Hook customizado para verificação de permissões
 * Fornece funções utilitárias para verificar acesso a recursos e ações
 */
export const usePermissions = () => {
    const { profile } = useAuth();

    /**
     * Verifica se o usuário tem uma permissão específica
     */
    const hasPermission = (resource: Resource, action: Action): boolean => {
        return authorizationService.hasPermission(profile, resource, action);
    };

    /**
     * Verifica se o usuário pode acessar um recurso (tem pelo menos VIEW)
     */
    const canAccess = (resource: Resource): boolean => {
        return authorizationService.canAccessResource(profile, resource);
    };

    /**
     * Obtém todas as ações permitidas para um recurso
     */
    const getActions = (resource: Resource): Action[] => {
        return authorizationService.getResourceActions(profile, resource);
    };

    /**
     * Obtém todas as permissões do usuário
     */
    const permissions: Permission[] = authorizationService.getUserPermissions(profile);

    /**
     * Verifica se o usuário é admin
     */
    const isAdmin: boolean = authorizationService.isAdmin(profile);

    /**
     * Obtém todos os recursos acessíveis
     */
    const accessibleResources: Resource[] = authorizationService.getAccessibleResources(profile);

    return {
        hasPermission,
        canAccess,
        getActions,
        permissions,
        isAdmin,
        accessibleResources,
        profile
    };
};
