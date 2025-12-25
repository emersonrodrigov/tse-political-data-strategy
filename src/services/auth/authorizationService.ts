import { db } from '../firebase/config';
import { doc, updateDoc } from 'firebase/firestore';
import type { Permission, Resource, Action, RolePermissions } from '../../types/permissions';
import { Resource as ResourceConst, Action as ActionConst } from '../../types/permissions';
import type { UserProfile } from '../../types/user';

// Permissões padrão por perfil
const DEFAULT_PERMISSIONS: RolePermissions = {
    volunteer: [
        { resource: ResourceConst.DASHBOARD, actions: [ActionConst.VIEW] },
        { resource: ResourceConst.POLITICIANS, actions: [ActionConst.VIEW] },
        { resource: ResourceConst.PROFILE, actions: [ActionConst.VIEW, ActionConst.EDIT] }
    ],
    user: [
        { resource: ResourceConst.DASHBOARD, actions: [ActionConst.VIEW] },
        { resource: ResourceConst.POLITICIANS, actions: [ActionConst.VIEW] },
        { resource: ResourceConst.PROFILE, actions: [ActionConst.VIEW, ActionConst.EDIT] }
    ],
    assistant: [
        { resource: ResourceConst.DASHBOARD, actions: [ActionConst.VIEW] },
        { resource: ResourceConst.POLITICIANS, actions: [ActionConst.VIEW] },
        { resource: ResourceConst.MAP, actions: [ActionConst.VIEW] },
        { resource: ResourceConst.STRATEGY, actions: [ActionConst.VIEW] },
        { resource: ResourceConst.PROFILE, actions: [ActionConst.VIEW, ActionConst.EDIT] }
    ],
    coordinator: [
        { resource: ResourceConst.DASHBOARD, actions: [ActionConst.VIEW] },
        { resource: ResourceConst.POLITICIANS, actions: [ActionConst.VIEW, ActionConst.EDIT] },
        { resource: ResourceConst.MAP, actions: [ActionConst.VIEW] },
        { resource: ResourceConst.STRATEGY, actions: [ActionConst.VIEW, ActionConst.EDIT] },
        { resource: ResourceConst.METRICS, actions: [ActionConst.VIEW] },
        { resource: ResourceConst.GOALS, actions: [ActionConst.VIEW, ActionConst.CREATE, ActionConst.EDIT] },
        { resource: ResourceConst.PROFILE, actions: [ActionConst.VIEW, ActionConst.EDIT] }
    ],
    politician: [
        { resource: ResourceConst.DASHBOARD, actions: [ActionConst.VIEW] },
        { resource: ResourceConst.POLITICIANS, actions: [ActionConst.VIEW] },
        { resource: ResourceConst.MAP, actions: [ActionConst.VIEW] },
        { resource: ResourceConst.STRATEGY, actions: [ActionConst.VIEW, ActionConst.EDIT] },
        { resource: ResourceConst.METRICS, actions: [ActionConst.VIEW] },
        { resource: ResourceConst.GOALS, actions: [ActionConst.VIEW] },
        { resource: ResourceConst.PROFILE, actions: [ActionConst.VIEW, ActionConst.EDIT] }
    ],
    admin: [
        { resource: ResourceConst.DASHBOARD, actions: [ActionConst.VIEW, ActionConst.CREATE, ActionConst.EDIT, ActionConst.DELETE, ActionConst.MANAGE] },
        { resource: ResourceConst.POLITICIANS, actions: [ActionConst.VIEW, ActionConst.CREATE, ActionConst.EDIT, ActionConst.DELETE, ActionConst.MANAGE] },
        { resource: ResourceConst.MAP, actions: [ActionConst.VIEW, ActionConst.CREATE, ActionConst.EDIT, ActionConst.DELETE, ActionConst.MANAGE] },
        { resource: ResourceConst.STRATEGY, actions: [ActionConst.VIEW, ActionConst.CREATE, ActionConst.EDIT, ActionConst.DELETE, ActionConst.MANAGE] },
        { resource: ResourceConst.METRICS, actions: [ActionConst.VIEW, ActionConst.CREATE, ActionConst.EDIT, ActionConst.DELETE, ActionConst.MANAGE] },
        { resource: ResourceConst.GOALS, actions: [ActionConst.VIEW, ActionConst.CREATE, ActionConst.EDIT, ActionConst.DELETE, ActionConst.MANAGE] },
        { resource: ResourceConst.PROFILE, actions: [ActionConst.VIEW, ActionConst.CREATE, ActionConst.EDIT, ActionConst.DELETE, ActionConst.MANAGE] },
        { resource: ResourceConst.ADMIN, actions: [ActionConst.VIEW, ActionConst.CREATE, ActionConst.EDIT, ActionConst.DELETE, ActionConst.MANAGE] }
    ]
};

/**
 * Obtém as permissões efetivas de um usuário
 * Se useDefaultPermissions for true ou undefined, retorna permissões padrão do role
 * Caso contrário, retorna permissões customizadas
 */
export const getUserPermissions = (profile: UserProfile | null): Permission[] => {
    if (!profile) return [];

    // Se não tem permissões customizadas ou está configurado para usar padrões
    if (!profile.permissions || profile.useDefaultPermissions !== false) {
        // Fallback para 'volunteer' se o role for desconhecido
        return DEFAULT_PERMISSIONS[profile.role] || DEFAULT_PERMISSIONS.volunteer;
    }

    // Retorna permissões customizadas
    return profile.permissions;
};

/**
 * Verifica se o usuário tem uma permissão específica
 */
export const hasPermission = (
    profile: UserProfile | null,
    resource: Resource,
    action: Action
): boolean => {
    if (!profile) return false;

    const permissions = getUserPermissions(profile);

    // Procura pela permissão do recurso
    const resourcePermission = permissions.find(p => p.resource === resource);

    if (!resourcePermission) return false;

    // Verifica se a ação está permitida
    return resourcePermission.actions.includes(action);
};

/**
 * Verifica se o usuário pode acessar um recurso (tem pelo menos VIEW)
 */
export const canAccessResource = (
    profile: UserProfile | null,
    resource: Resource
): boolean => {
    return hasPermission(profile, resource, ActionConst.VIEW);
};

/**
 * Obtém todas as ações permitidas para um recurso
 */
export const getResourceActions = (
    profile: UserProfile | null,
    resource: Resource
): Action[] => {
    if (!profile) return [];

    const permissions = getUserPermissions(profile);
    const resourcePermission = permissions.find(p => p.resource === resource);

    return resourcePermission?.actions || [];
};

/**
 * Atualiza as permissões de um usuário no Firestore
 */
export const updateUserPermissions = async (
    uid: string,
    permissions: Permission[],
    useDefault: boolean = false
): Promise<void> => {
    const userRef = doc(db, 'users', uid);

    await updateDoc(userRef, {
        permissions: useDefault ? null : permissions,
        useDefaultPermissions: useDefault,
        updatedAt: Date.now()
    });
};

/**
 * Obtém as permissões padrão de um role
 */
export const getDefaultPermissions = (role: UserProfile['role']): Permission[] => {
    return DEFAULT_PERMISSIONS[role] || [];
};

/**
 * Verifica se o usuário é admin
 */
export const isAdmin = (profile: UserProfile | null): boolean => {
    return profile?.role === 'admin';
};

/**
 * Obtém todos os recursos acessíveis pelo usuário
 */
export const getAccessibleResources = (profile: UserProfile | null): Resource[] => {
    if (!profile) return [];

    const permissions = getUserPermissions(profile);
    return permissions.map(p => p.resource);
};

export const authorizationService = {
    getUserPermissions,
    hasPermission,
    canAccessResource,
    getResourceActions,
    updateUserPermissions,
    getDefaultPermissions,
    isAdmin,
    getAccessibleResources,
    DEFAULT_PERMISSIONS
};
