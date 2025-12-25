import type { Leadership } from '../services/leadership/leadershipService';

export interface SchoolStrategy {
    schoolId: string;
    schoolName: string;
    bairro?: string;
    votosPrincipal: number;
    oponentVotes: Record<string, number>;
    meta?: number;
    percent?: number;
    leaders?: Leadership[];
}

export interface ZoneStrategy {
    zona: string;
    municipio: string;
    votosPrincipal: number;
    oponentVotes: Record<string, number>;
    meta?: number;
    percent?: number;
    leaders?: Leadership[];
    schools: SchoolStrategy[];
}

export interface MunicipalStrategy {
    municipio: string;
    uf: string;
    votosPrincipal: number;
    oponentVotes: Record<string, number>;
    meta?: number;
    percent?: number;
    coordinators?: Leadership[]; // Coordenadores municipais
    zones: ZoneStrategy[];
    // Estatísticas agregadas
    totalZones: number;
    totalSchools: number;
    avgVotesPerZone: number;
    avgVotesPerSchool: number;
    // Análise de desempenho
    ranking?: number; // Posição no ranking de municípios
    performance?: 'excellent' | 'good' | 'average' | 'critical';
}

export interface CampaignStrategy {
    id?: string;
    userId: string;
    name: string;
    description?: string;
    principalId: string;
    comparisonIds: string[];
    zones: ZoneStrategy[];
    municipalities?: MunicipalStrategy[]; // Agrupamento por município
    updatedAt: number;
    // Metadados da campanha
    scope: 'municipal' | 'estadual' | 'federal'; // Âmbito da eleição
    year: number;
    uf?: string;
}
