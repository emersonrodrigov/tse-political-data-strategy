export interface Base44Pessoa {
    id?: string;
    nome_completo: string;
    apelido?: string;
    email?: string;
    telefone?: string;
    cpf?: string;
    sexo?: 'masculino' | 'feminino' | 'outro';
    data_nascimento?: string;
    tipo: 'eleitor' | 'lideranca' | 'coordenador' | 'responsavel';
    origem_cadastro?: string;
    lideranca_id?: string;
    coordenador_id?: string;
    cargo?: string;
    setor?: string;
    whatsapp?: boolean;
    migrado?: boolean;
    origem_migracao?: string;
    endereco?: {
        cep?: string;
        logradouro?: string;
        numero?: string;
        complemento?: string;
        bairro?: string;
        cidade?: string;
        estado?: string;
    };
    segmentacao?: {
        regiao?: string[];
        origem_cadastro?: string[];
        interesses?: string[];
        grupos?: string[];
        perfil_politico?: string[];
        tags_personalizadas?: string[];
    };
    outras_informacoes?: {
        campo: string;
        valor: string;
        tipo?: 'texto' | 'numero' | 'data' | 'telefone' | 'email' | 'url';
    }[];
    observacoes?: string;
    titulo_eleitor?: string;
    zona_eleitoral?: string;
    secao_eleitoral?: string;
    ativo?: boolean;
    foto_url?: string;
    redes_sociais?: {
        instagram?: string;
        facebook?: string;
        twitter?: string;
        linkedin?: string;
    };
}

export interface Base44Atendimento {
    id?: string;
    protocolo: string;
    eleitor_id?: string;
    eleitor_nome?: string;
    lideranca_id?: string;
    lideranca_nome?: string;
    responsavel_nome?: string;
    assunto_id?: string;
    descricao: string;
    status: 'aberto' | 'recebido' | 'enviado_responsavel' | 'enviado_orgao' | 'aguardando_retorno_eleitor' | 'concluido' | 'nao_concluido' | 'cancelado' | 'transferido_sub_sistema';
    prioridade: 'baixa' | 'media' | 'alta' | 'urgente';
    responsavel_id?: string;
    orgao_id?: string;
    numero_sei?: string;
    numero_156?: string;
    numero_oficio?: string;
    data_solicitacao?: string;
    prazo_atendimento?: string;
    endereco?: {
        cep?: string;
        logradouro?: string;
        numero?: string;
        complemento?: string;
        bairro?: string;
        cidade?: string;
        estado?: string;
    };
    historico?: {
        data: string;
        tipo: 'status' | 'responsavel' | 'orgao' | 'documento' | 'documento_excluido' | 'documento_visibilidade' | 'ocorrencia' | 'transferencia_sub_sistema';
        status_anterior?: string;
        status_novo?: string;
        responsavel_id?: string;
        responsavel_nome?: string;
        orgao_id?: string;
        orgao_nome?: string;
        arquivo_url?: string;
        arquivo_nome?: string;
        tipo_ocorrencia?: 'informacao' | 'contato' | 'interna' | 'externa';
        usuario_id: string;
        usuario_nome: string;
        observacao?: string;
        sub_sistema_destino_id?: string;
        sub_sistema_destino_nome?: string;
    }[];
}

export interface PortalLiderancaConfig {
    id?: string;
    lideranca_id?: string | null;
    url_base?: string;
    path_cadastro_pessoa?: string;
    path_cadastro_atendimento?: string;
    path_cadastro_evento?: string;
    identificador_unico?: string;
    parametro_url?: string;
    frase_personalizada?: string;
    foto_url?: string;
    meta_cadastros?: number;
    meta_atendimentos?: number;
    cor_destaque?: string;
    link_cadastro_eleitor?: string;
    link_cadastro_atendimento?: string;
    contato_lideranca?: {
        telefone?: string;
        email?: string;
    };
    redes_sociais_lideranca?: {
        facebook?: string;
        instagram?: string;
        twitter?: string;
        youtube?: string;
        tiktok?: string;
        linkedin?: string;
    };
}
