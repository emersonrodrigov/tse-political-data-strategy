export interface UserProfile {
    // Identificação
    uid: string;
    email: string;

    // Dados Pessoais
    displayName: string;
    cpf?: string;
    telefone?: string;
    dataNascimento?: string;
    foto_url?: string;

    // Endereço
    endereco?: {
        cep?: string;
        logradouro?: string;
        numero?: string;
        complemento?: string;
        bairro?: string;
        cidade?: string;
        estado?: string;
    };

    // Vínculo Político
    linkedPoliticoId?: string; // sq_candidato do político vinculado
    linkedPoliticoData?: {
        sq_candidato: string;
        nm_urna_candidato: string;
        sg_partido: string;
        foto_url?: string;
        nm_municipio?: string;
        nm_ue?: string;
        ds_cargo?: string;
        ano_eleicao?: number;
        total_votos?: number;
        votos_total?: number;
    };

    // Função/Cargo na Equipe
    role: 'admin' | 'politician' | 'coordinator' | 'assistant' | 'volunteer';
    cargo?: string; // Cargo específico (ex: "Coordenador de Campanha", "Assessor Jurídico")

    // Sistema de Permissões
    permissions?: import('./permissions').Permission[]; // Permissões customizadas (override das padrões)
    useDefaultPermissions?: boolean; // Se true ou undefined, usa permissões padrão do role

    // Preferências
    preferences?: {
        theme?: 'light' | 'dark';
        notifications?: boolean;
        emailUpdates?: boolean;
    };

    // Metadados
    createdAt: number;
    updatedAt: number;
    lastLogin?: number;
    isActive?: boolean;

    // Integração Gabinete IA
    base44AppId?: string;
    base44ApiKey?: string;
    portalCidadaoUrl?: string; // URL base do Portal Cidadão (ex: https://portal-cidadao.silvaoleite.com.br)
    favoritePoliticos?: string[]; // Lista de sq_candidato dos políticos favoritos
}
