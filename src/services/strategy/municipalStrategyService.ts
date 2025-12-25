import type { ZoneStrategy, MunicipalStrategy } from '../../types/strategy';

/**
 * Serviço para processar e organizar dados de estratégia por município
 * Útil para campanhas federais/estaduais com múltiplas cidades
 */
export const municipalStrategyService = {
    /**
     * Agrupa zonas por município e calcula estatísticas agregadas
     */
    groupByMunicipality(zones: ZoneStrategy[], comparisonCandidateIds: string[] = []): MunicipalStrategy[] {
        const municipalityMap = new Map<string, MunicipalStrategy>();

        zones.forEach(zone => {
            const municipio = zone.municipio || 'SEM MUNICÍPIO';

            if (!municipalityMap.has(municipio)) {
                municipalityMap.set(municipio, {
                    municipio,
                    uf: '', // Will be extracted from zone data if available
                    votosPrincipal: 0,
                    oponentVotes: {},
                    zones: [],
                    totalZones: 0,
                    totalSchools: 0,
                    avgVotesPerZone: 0,
                    avgVotesPerSchool: 0
                });
            }

            const municipal = municipalityMap.get(municipio)!;
            municipal.zones.push(zone);
            municipal.votosPrincipal += zone.votosPrincipal;
            municipal.totalZones++;
            municipal.totalSchools += zone.schools.length;

            // Agregar votos de oponentes
            comparisonCandidateIds.forEach(candidateId => {
                const votes = zone.oponentVotes[candidateId] || 0;
                municipal.oponentVotes[candidateId] = (municipal.oponentVotes[candidateId] || 0) + votes;
            });

            // Agregar coordenadores (se existirem líderes na zona, considerá-los como coordenadores municipais)
            if (zone.leaders && zone.leaders.length > 0) {
                if (!municipal.coordinators) {
                    municipal.coordinators = [];
                }
                zone.leaders.forEach(leader => {
                    if (!municipal.coordinators!.some(c => c.id === leader.id)) {
                        municipal.coordinators!.push(leader);
                    }
                });
            }
        });

        // Calcular médias e performance
        const municipalities = Array.from(municipalityMap.values()).map(m => {
            m.avgVotesPerZone = m.totalZones > 0 ? m.votosPrincipal / m.totalZones : 0;
            m.avgVotesPerSchool = m.totalSchools > 0 ? m.votosPrincipal / m.totalSchools : 0;

            // Calcular performance baseada em votos e estrutura
            m.performance = this.calculatePerformance(m);

            return m;
        });

        // Calcular ranking
        municipalities.sort((a, b) => b.votosPrincipal - a.votosPrincipal);
        municipalities.forEach((m, index) => {
            m.ranking = index + 1;
        });

        return municipalities;
    },

    /**
     * Calcula a performance de um município baseado em múltiplos fatores
     */
    calculatePerformance(municipality: MunicipalStrategy): 'excellent' | 'good' | 'average' | 'critical' {
        const avgVotesPerSchool = municipality.avgVotesPerSchool;
        const hasCoordinators = municipality.coordinators && municipality.coordinators.length > 0;
        const hasMeta = municipality.meta !== undefined;
        const metaProgress = hasMeta && municipality.meta ? (municipality.votosPrincipal / municipality.meta) : 0;

        // Critérios de performance
        let score = 0;

        // 1. Votos por colégio (40 pontos)
        if (avgVotesPerSchool >= 100) score += 40;
        else if (avgVotesPerSchool >= 50) score += 30;
        else if (avgVotesPerSchool >= 20) score += 20;
        else if (avgVotesPerSchool >= 10) score += 10;

        // 2. Estrutura de coordenação (30 pontos)
        if (hasCoordinators) {
            const coordCount = municipality.coordinators!.length;
            if (coordCount >= 5) score += 30;
            else if (coordCount >= 3) score += 20;
            else if (coordCount >= 1) score += 10;
        }

        // 3. Progresso de meta (30 pontos)
        if (hasMeta) {
            if (metaProgress >= 1.0) score += 30;
            else if (metaProgress >= 0.8) score += 25;
            else if (metaProgress >= 0.6) score += 20;
            else if (metaProgress >= 0.4) score += 10;
        } else {
            // Se não tem meta definida, considera neutro
            score += 15;
        }

        // Classificação final
        if (score >= 80) return 'excellent';
        if (score >= 60) return 'good';
        if (score >= 40) return 'average';
        return 'critical';
    },

    /**
     * Filtra municípios por critérios específicos
     */
    filterMunicipalities(
        municipalities: MunicipalStrategy[],
        filters: {
            minVotes?: number;
            maxVotes?: number;
            performance?: ('excellent' | 'good' | 'average' | 'critical')[];
            hasCoordinators?: boolean;
            searchTerm?: string;
        }
    ): MunicipalStrategy[] {
        return municipalities.filter(m => {
            if (filters.minVotes !== undefined && m.votosPrincipal < filters.minVotes) return false;
            if (filters.maxVotes !== undefined && m.votosPrincipal > filters.maxVotes) return false;
            if (filters.performance && !filters.performance.includes(m.performance!)) return false;
            if (filters.hasCoordinators !== undefined) {
                const hasCoords = m.coordinators && m.coordinators.length > 0;
                if (filters.hasCoordinators !== hasCoords) return false;
            }
            if (filters.searchTerm) {
                const term = filters.searchTerm.toLowerCase();
                if (!m.municipio.toLowerCase().includes(term)) return false;
            }
            return true;
        });
    },

    /**
     * Identifica municípios críticos que precisam de atenção
     */
    getCriticalMunicipalities(municipalities: MunicipalStrategy[]): MunicipalStrategy[] {
        return municipalities.filter(m => {
            const hasLowVotes = m.avgVotesPerSchool < 10;
            const noCoordinators = !m.coordinators || m.coordinators.length === 0;
            const belowMeta = m.meta && m.votosPrincipal < m.meta * 0.5;

            return hasLowVotes || noCoordinators || belowMeta;
        }).sort((a, b) => a.votosPrincipal - b.votosPrincipal); // Menor votação primeiro
    },

    /**
     * Identifica municípios com melhor desempenho
     */
    getTopMunicipalities(municipalities: MunicipalStrategy[], limit: number = 10): MunicipalStrategy[] {
        return [...municipalities]
            .sort((a, b) => b.votosPrincipal - a.votosPrincipal)
            .slice(0, limit);
    },

    /**
     * Calcula estatísticas gerais de todos os municípios
     */
    getOverallStats(municipalities: MunicipalStrategy[]) {
        const totalVotes = municipalities.reduce((acc, m) => acc + m.votosPrincipal, 0);
        const totalZones = municipalities.reduce((acc, m) => acc + m.totalZones, 0);
        const totalSchools = municipalities.reduce((acc, m) => acc + m.totalSchools, 0);
        const totalCoordinators = municipalities.reduce((acc, m) => acc + (m.coordinators?.length || 0), 0);

        const avgVotesPerMunicipality = municipalities.length > 0 ? totalVotes / municipalities.length : 0;
        const avgZonesPerMunicipality = municipalities.length > 0 ? totalZones / municipalities.length : 0;

        const performanceDistribution = {
            excellent: municipalities.filter(m => m.performance === 'excellent').length,
            good: municipalities.filter(m => m.performance === 'good').length,
            average: municipalities.filter(m => m.performance === 'average').length,
            critical: municipalities.filter(m => m.performance === 'critical').length
        };

        return {
            totalMunicipalities: municipalities.length,
            totalVotes,
            totalZones,
            totalSchools,
            totalCoordinators,
            avgVotesPerMunicipality,
            avgZonesPerMunicipality,
            performanceDistribution
        };
    },

    /**
     * Gera recomendações estratégicas baseadas nos dados municipais
     */
    generateRecommendations(municipalities: MunicipalStrategy[]): {
        priority: 'high' | 'medium' | 'low';
        type: 'structure' | 'votes' | 'meta' | 'expansion';
        municipality: string;
        message: string;
    }[] {
        const recommendations: any[] = [];

        municipalities.forEach(m => {
            // Recomendação 1: Municípios sem coordenadores
            if (!m.coordinators || m.coordinators.length === 0) {
                recommendations.push({
                    priority: 'high',
                    type: 'structure',
                    municipality: m.municipio,
                    message: `${m.municipio} não possui coordenadores. Atribua pelo menos 1 coordenador municipal.`
                });
            }

            // Recomendação 2: Municípios com baixa votação
            if (m.avgVotesPerSchool < 10 && m.totalSchools > 5) {
                recommendations.push({
                    priority: 'high',
                    type: 'votes',
                    municipality: m.municipio,
                    message: `${m.municipio} tem média muito baixa (${m.avgVotesPerSchool.toFixed(1)} votos/colégio). Priorize ações de mobilização.`
                });
            }

            // Recomendação 3: Municípios abaixo da meta
            if (m.meta && m.votosPrincipal < m.meta * 0.7) {
                recommendations.push({
                    priority: 'medium',
                    type: 'meta',
                    municipality: m.municipio,
                    message: `${m.municipio} está ${((1 - m.votosPrincipal / m.meta) * 100).toFixed(0)}% abaixo da meta. Revise a estratégia local.`
                });
            }

            // Recomendação 4: Municípios com potencial de expansão
            if (m.avgVotesPerSchool >= 50 && m.performance === 'excellent') {
                recommendations.push({
                    priority: 'low',
                    type: 'expansion',
                    municipality: m.municipio,
                    message: `${m.municipio} tem excelente desempenho (${m.avgVotesPerSchool.toFixed(1)} votos/colégio). Considere expandir a estrutura.`
                });
            }
        });

        // Ordenar por prioridade
        const priorityOrder: Record<string, number> = { high: 1, medium: 2, low: 3 };
        return recommendations.sort((a, b) => (priorityOrder[a.priority] || 4) - (priorityOrder[b.priority] || 4));
    }
};
