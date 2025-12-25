export interface Politico {
    ano_eleicao: number;
    cd_tipo_eleicao?: number;
    nm_tipo_eleicao?: string;
    nr_turno?: number;
    cd_eleicao?: string;
    ds_eleicao?: string;
    dt_eleicao?: string;
    tp_abrangencia?: 'M' | 'E' | 'F';
    sg_uf: string;
    nm_municipio?: string;
    sg_ue?: string;
    nm_ue?: string;
    cd_cargo: string;
    ds_cargo: string;
    sq_candidato: string;
    nr_candidato: string;
    nm_candidato: string;
    nm_urna_candidato: string;
    nm_social_candidato?: string;
    ds_email?: string;
    sg_partido: string;
    nm_partido: string;
    foto_url?: string;
    total_votos?: number;

    // Novos campos da coleção tse-politicos
    ds_sit_tot_turno?: string;
    cd_sit_tot_turno?: string;
    dt_nascimento?: string;
    ds_grau_instrucao?: string;
    ds_ocupacao?: string;
    ds_cor_raca?: string;
    ds_estado_civil?: string;
    ds_genero?: string;
    nm_coligacao?: string;
    ds_composicao_coligacao?: string;

    // Equipe e Financeiro
    equipe_campanha?: {
        cabos_eleitorais: number;
        coordenadores: number;
        marketing: number;
    };
    fontes_financiamento?: any[];
    gastos_campanha?: number;
    receitas_campanha?: number;
    orcamento_campanha?: number;

    // Campos de histórico e redes
    eleicoes_anteriores?: Array<{
        ano: number;
        cargo: string;
        votos: number;
        resultado: string;
        partido: string;
    }>;
    redes_sociais?: Array<{
        tipo_rede: 'facebook' | 'instagram' | 'tiktok' | 'youtube' | 'twitter' | 'linkedin' | 'site' | 'whatsapp' | 'outro';
        url: string;
    }>;
    total_bens?: number;
    bens?: Array<{
        tipo: string;
        descricao: string;
        valor: number;
    }>;
    info_complementares?: {
        ds_nacionalidade?: string;
        nm_municipio_nascimento?: string;
        nr_idade_data_posse?: number;
        vr_despesa_max_campanha?: number;
        st_reeleicao?: 'S' | 'N';
        st_declarar_bens?: 'S' | 'N';
        cd_situacao_candidato_pleito?: string;
        ds_situacao_candidato_pleito?: string;
        ds_detalhe_situacao_cand?: string;
        st_quilombola?: 'S' | 'N';
        ds_situacao_julgamento?: string;
        ds_situacao_tot?: string;
    };
    // Votação detalhada vinda do Firestore
    votos_total?: number;
    votos_zona?: Array<{
        zona_eleitoral: number | string;
        qtd_votos: number;
    }>;
}

export interface VotacaoEscola {
    ano_eleicao: number;
    nr_turno: number;
    sg_uf: string;
    nm_municipio: string;
    nr_zona: string;
    cd_cargo: string;
    ds_cargo: string;
    nr_votavel: string;
    nm_votavel: string;
    qt_votos: number;
    nr_local_votacao: string;
    nm_local_votacao: string;
    ds_local_votacao_endereco: string;
    sq_candidato?: string;
}

export interface PoliticoFilters {
    ano?: number | string;
    estado?: string;
    municipio?: string;
    partido?: string;
    cargo?: string;
    searchTerm?: string;
}
