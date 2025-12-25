// Recursos disponíveis no sistema
export type Resource =
    | 'dashboard'
    | 'politicians'
    | 'map'
    | 'strategy'
    | 'profile'
    | 'admin'
    | 'metrics'
    | 'goals';

// Ações possíveis em cada recurso
export type Action =
    | 'view'
    | 'create'
    | 'edit'
    | 'delete'
    | 'manage';

// Constantes para recursos
export const Resource = {
    DASHBOARD: 'dashboard' as Resource,
    POLITICIANS: 'politicians' as Resource,
    MAP: 'map' as Resource,
    STRATEGY: 'strategy' as Resource,
    PROFILE: 'profile' as Resource,
    ADMIN: 'admin' as Resource,
    METRICS: 'metrics' as Resource,
    GOALS: 'goals' as Resource
} as const;

// Constantes para ações
export const Action = {
    VIEW: 'view' as Action,
    CREATE: 'create' as Action,
    EDIT: 'edit' as Action,
    DELETE: 'delete' as Action,
    MANAGE: 'manage' as Action
} as const;

// Estrutura de permissão individual
export interface Permission {
    resource: Resource;
    actions: Action[];
}

// Tipo para mapear roles para suas permissões
export type RolePermissions = {
    [key: string]: Permission[];
};

// Labels amigáveis para recursos
export const ResourceLabels: Record<Resource, string> = {
    dashboard: 'Dashboard',
    politicians: 'Políticos',
    map: 'Mapa Eleitoral',
    strategy: 'Estratégia',
    profile: 'Perfil',
    admin: 'Administração',
    metrics: 'Métricas',
    goals: 'Metas Lideranças'
};

// Labels amigáveis para ações
export const ActionLabels: Record<Action, string> = {
    view: 'Visualizar',
    create: 'Criar',
    edit: 'Editar',
    delete: 'Deletar',
    manage: 'Gerenciar'
};

// Ícones para cada ação (usando lucide-react)
export const ActionIcons: Record<Action, string> = {
    view: 'Eye',
    create: 'Plus',
    edit: 'Edit',
    delete: 'Trash',
    manage: 'Settings'
};
