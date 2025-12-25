import { useState, useEffect, Fragment, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Zap, Loader2, ChevronDown, User, X, LayoutGrid, FileText, Save, Printer, ChevronUp, UserPlus, Search as SearchIcon, MapPin, MessageCircle, Send, Phone, Mail, Users, Target, Map as MapIcon, Database, Sparkles, Heart } from 'lucide-react';
// @ts-ignore
import html2pdf from 'html2pdf.js';
import { useAuth } from '../../services/auth/AuthContext';
import { PoliticoSelectorModal } from '../../components/permissions/ui/PoliticoSelectorModal';
import { CampaignNameModal } from '../../components/permissions/ui/CampaignNameModal';
import { LeadershipSelectorModal } from '../../components/permissions/ui/LeadershipSelectorModal';
import { FeedbackModal } from '../../components/permissions/ui/FeedbackModal';
import { AIStrategyWizard } from '../../components/permissions/ui/AIStrategyWizard';
import { strategyService, type ZoneStrategy, type SchoolStrategy } from '../../services/strategy/strategyService';
import { municipalStrategyService } from '../../services/strategy/municipalStrategyService';
import { userService } from '../../services/user/userService';
import { leadershipService, type Leadership } from '../../services/leadership/leadershipService';
import { base44Service } from '../../services/base44';
import type { Politico } from '../../types/tse';
import { GoalFormModal } from '../goals/GoalFormModal';
import type { Goal } from '../../types/goals';
import { MunicipalNavigator } from './MunicipalNavigator';
import { MunicipalDetailView } from './MunicipalDetailView';
import { StrategyOnboardingModal } from '../../components/permissions/ui/StrategyOnboardingModal';
import { LeadershipActionModal } from '../liderancas/LeadershipActionModal';

export const ComparisonDashboard = () => {
    const { user, profile, loading: authLoading } = useAuth();
    const [principalCand, setPrincipalCand] = useState<Politico | null>(null);
    const [comparisonCands, setComparisonCands] = useState<Politico[]>([]);
    const [isSelectorOpen, setIsSelectorOpen] = useState(false);
    const [isNameModalOpen, setIsNameModalOpen] = useState(false);
    const [zones, setZones] = useState<ZoneStrategy[]>([]);
    const [isSaving, setIsSaving] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [savedStrategies, setSavedStrategies] = useState<any[]>([]);
    const [expandedZones, setExpandedZones] = useState<Set<string>>(new Set());
    const [leaderships, setLeaderships] = useState<Leadership[]>([]);
    const [isAddingLeader, setIsAddingLeader] = useState<{
        zi?: number | null;
        si?: number | null;
        municipio?: string;
        zona?: string;
        schoolId?: string;
    } | null>(null);
    const [searchZone, setSearchZone] = useState('');
    const [searchSchool, setSearchSchool] = useState('');

    const [base44Counts, setBase44Counts] = useState<Record<string, number>>({});
    const [base44AtendimentoCounts, setBase44AtendimentoCounts] = useState<Record<string, number>>({});
    const [base44Photos, setBase44Photos] = useState<Record<string, string>>({});
    const [base44Metas, setBase44Metas] = useState<Record<string, any>>({});
    const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);
    const [selectedLeaderDetails, setSelectedLeaderDetails] = useState<Leadership | null>(null);
    const [aiConsulting, setAiConsulting] = useState<string | null>(null);
    const [isConsultingLoading, setIsConsultingLoading] = useState(false);
    const [aiChatMessages, setAiChatMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([]);
    const [aiChatInput, setAiChatInput] = useState('');
    const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
    const [goalInitialData, setGoalInitialData] = useState<Partial<Goal>>({});
    const [feedback, setFeedback] = useState<{ isOpen: boolean; type: 'success' | 'error'; title: string; message: string } | null>(null);
    const [activeStrategy, setActiveStrategy] = useState<any>(null);
    const [isLoadingLeaderships, setIsLoadingLeaderships] = useState(false);
    const [isAIWizardOpen, setIsAIWizardOpen] = useState(false);

    // Municipal View States
    const [viewMode, setViewMode] = useState<'zones' | 'municipalities'>('zones');
    const [selectedMunicipality, setSelectedMunicipality] = useState<string | null>(null);

    // Onboarding & Strategy Level States
    const [isOnboardingOpen, setIsOnboardingOpen] = useState(true);
    const [strategyLevel, setStrategyLevel] = useState<'zone' | 'school'>('school');

    // Helper to normalize politico data from different sources
    const normalizePolitico = (p: any): Politico => {
        if (!p) return p;
        const total = Number(p.votos_total || p.total_votos || p.qtd_votos || 0);
        return {
            ...p,
            total_votos: total,
            votos_total: total,
            ano_eleicao: Number(p.ano_eleicao) || 2024,
            sg_uf: p.sg_uf || p.uf || p.UF || p.sg_ue || 'SP'
        } as Politico;
    };

    // Default Principals from profile
    useEffect(() => {
        const loadFromProfile = async () => {
            if (authLoading) return;

            if (profile?.linkedPoliticoId) {
                // Se já estiver o correto, pula
                if (principalCand?.sq_candidato === profile.linkedPoliticoId) return;

                // Se houver dados no perfil, usa eles direto (mais rápido)
                if (profile.linkedPoliticoData && profile.linkedPoliticoData.sq_candidato === profile.linkedPoliticoId) {
                    setPrincipalCand(normalizePolitico(profile.linkedPoliticoData));
                } else {
                    // Buscar dados completos na coleção real (resiliente)
                    setIsLoading(true);
                    const data = await userService.getPoliticoById(profile.linkedPoliticoId);
                    if (data) {
                        setPrincipalCand(normalizePolitico(data));
                    } else {
                        // Fallback se não achar no banco mas tiver ID (pode ser oponente sem cadastro completo)
                        setPrincipalCand(normalizePolitico({
                            sq_candidato: profile.linkedPoliticoId,
                            nm_urna_candidato: profile.displayName || "CANDIDATO",
                            sg_partido: "",
                            ano_eleicao: 2024
                        }));
                    }
                    setIsLoading(false);
                }
            } else if (profile && principalCand?.sq_candidato !== "demo-p") {
                // Se o perfil carregou e não tem ninguém vinculado, usa o Demo
                setPrincipalCand({
                    sq_candidato: "demo-p",
                    nm_urna_candidato: "CANDIDATO PRINCIPAL",
                    nm_candidato: "DEMO CANDIDATO",
                    sg_partido: "DEMO",
                    ano_eleicao: 2024,
                    total_votos: 0
                } as any);
                setZones([]);
            }
        };
        loadFromProfile();
    }, [profile, authLoading, principalCand?.sq_candidato]);

    // Load available strategies and leaderships from Base44 API directly
    useEffect(() => {
        const loadInitialData = async () => {
            if (user) {
                try {
                    // Load strategies from Firestore
                    const strats = await strategyService.listUserStrategies(user.uid);
                    setSavedStrategies(strats);

                    // Load leaderships directly from Base44 API (always fresh data)
                    if (profile?.base44AppId && profile?.base44ApiKey) {
                        setIsLoadingLeaderships(true);
                        console.log('[Base44] Carregando lideranças diretamente da API...');
                        const people = await base44Service.listPessoas(profile);
                        const filteredPeople = people.filter((p: any) =>
                            ['responsavel', 'lideranca', 'cordenador', 'coordenador', 'assessor', 'assessor parlamentar', 'assessor_parlamentar'].includes(p.tipo?.toLowerCase()) ||
                            ['responsavel', 'lideranca', 'cordenador', 'coordenador', 'assessor', 'assessor parlamentar', 'assessor_parlamentar'].includes(p.cargo?.toLowerCase())
                        );

                        // Convert Base44 people to Leadership format
                        const base44Leaderships: Leadership[] = filteredPeople.map(p => ({
                            id: p.id || `base44-${p.nome_completo}`,
                            userId: user.uid,
                            name: p.nome_completo,
                            email: p.email,
                            phone: p.telefone,
                            role: p.cargo || p.tipo || 'Liderança',
                            type: p.tipo,
                            photoUrl: p.foto_url,
                            coordinatorId: p.coordenador_id,
                            base44Id: p.id,
                            notes: `Hub Gabinete - IA - ${p.tipo}`,
                            createdAt: Date.now()
                        }));

                        setLeaderships(base44Leaderships);
                        setIsLoadingLeaderships(false);
                        console.log(`[Hub Gabinete - IA] ${base44Leaderships.length} lideranças carregadas da API`);
                    } else {
                        // Fallback to local leaderships if Base44 not configured
                        const leaders = await leadershipService.listUserLeaderships(user.uid);
                        setLeaderships(leaders);
                    }
                } catch (e) {
                    console.error("Error loading initial data:", e);
                    setIsLoadingLeaderships(false);
                }
            }
        };
        loadInitialData();
    }, [user, profile?.base44AppId, profile?.base44ApiKey]);

    // Load Base44 Summary Data (counts and photos)
    useEffect(() => {
        const loadBase44Summary = async () => {
            if (profile?.base44AppId && profile?.base44ApiKey) {
                console.log('[Hub Gabinete - IA] Carregando dados agregados...');
                try {
                    const { voterCounts, attendanceCounts, photoUrls, metas } = await base44Service.getBase44Summary(profile);
                    setBase44Counts(voterCounts);
                    setBase44AtendimentoCounts(attendanceCounts);
                    setBase44Photos(photoUrls);
                    setBase44Metas(metas);
                } catch (e) {
                    console.error('[Base44] Error loading summary data:', e);
                }
            }
        };
        loadBase44Summary();
    }, [profile?.base44AppId, profile?.base44ApiKey]);

    // Data Load & Merge Logic for Multiple Oponents using sq_candidato
    useEffect(() => {
        const loadStrategyData = async () => {
            // Se não houver candidato nenhum (nem demo), não carrega
            if (!principalCand) {
                console.log('[CampaignStrategy] Nenhum candidato principal definido, aguardando...');
                return;
            }

            console.log('[CampaignStrategy] Iniciando carregamento de dados...');
            console.log('[CampaignStrategy] Principal:', principalCand.nm_urna_candidato, principalCand.sq_candidato);

            setIsLoading(true);
            try {
                // Fetch principal votes by ID (skip if demo)
                let votesP: any[] = [];
                if (principalCand.sq_candidato !== 'demo-p') {
                    console.log('[CampaignStrategy] Buscando votos do candidato principal...');
                    votesP = await strategyService.fetchVotesForPolitician(
                        principalCand.sq_candidato,
                        principalCand.ano_eleicao || 2024,
                        principalCand.sg_uf
                    );
                    console.log(`[CampaignStrategy] Encontrados ${votesP.length} registros de votos para o principal`);
                } else {
                    console.log('[CampaignStrategy] Candidato demo, pulando busca de votos');
                }

                // Fetch all oponent votes by ID
                const oponentVotesPromises = comparisonCands.map(c =>
                    strategyService.fetchVotesForPolitician(c.sq_candidato, c.ano_eleicao || 2024, c.sg_uf)
                );
                const oponentVotesResults = await Promise.all(oponentVotesPromises);

                console.log(`[CampaignStrategy] Carregando estrutura de colégios da collection 'tse-votos-detalhe'`);
                console.log(`[CampaignStrategy] Candidato Principal: ${principalCand.nm_urna_candidato} (${principalCand.sq_candidato})`);
                if (comparisonCands.length > 0) {
                    console.log(`[CampaignStrategy] Oponentes: ${comparisonCands.map(c => c.nm_urna_candidato).join(', ')}`);
                }

                // Helper to get value from various possible field names (case insensitive & aliases)
                const getVal = (obj: any, keys: string[]) => {
                    for (const key of keys) {
                        if (obj[key] !== undefined && obj[key] !== null) return obj[key];
                        if (obj[key.toUpperCase()] !== undefined && obj[key.toUpperCase()] !== null) return obj[key.toUpperCase()];
                        if (obj[key.toLowerCase()] !== undefined && obj[key.toLowerCase()] !== null) return obj[key.toLowerCase()];
                    }
                    return null;
                };

                const zoneMap = new Map<string, ZoneStrategy>();

                // Process Data (Principal)
                votesP.forEach(v => {
                    const zonaVal = getVal(v, ['nr_zona', 'zona', 'NR_ZONA']);
                    const zonaNr = String(zonaVal || "000").padStart(3, '0');
                    if (!zoneMap.has(zonaNr)) {
                        zoneMap.set(zonaNr, {
                            zona: zonaNr,
                            municipio: getVal(v, ['nm_ue', 'nm_municipio', 'municipio', 'NM_UE', 'NM_MUNICIPIO']) || "SEM MUNICIPIO",
                            votosPrincipal: 0,
                            oponentVotes: {},
                            schools: []
                        });
                    }
                    const zone = zoneMap.get(zonaNr)!;

                    // Support nested 'escolas' array or flat structure
                    const escolasArray = v.escolas || [];
                    if (Array.isArray(escolasArray) && escolasArray.length > 0) {
                        escolasArray.forEach((esc: any) => {
                            const vCount = Number(getVal(esc, ['votos', 'qt_votos', 'qtd_votos']) || 0);
                            zone.votosPrincipal += vCount;

                            const schoolName = String(getVal(esc, ['nome_escola', 'nm_local_votacao', 'schoolName']) || "Local s/ nome");
                            const schoolId = String(getVal(esc, ['cd_local_votacao', 'cd_local']) || schoolName);

                            let school = zone.schools.find(s => s.schoolId === schoolId);
                            if (!school) {
                                school = {
                                    schoolId: schoolId,
                                    schoolName: schoolName,
                                    bairro: String(getVal(esc, ['endereco', 'nm_bairro', 'bairro']) || "Endereço não informado"),
                                    votosPrincipal: 0,
                                    oponentVotes: {}
                                };
                                zone.schools.push(school);
                            }
                            school.votosPrincipal += vCount;
                        });
                    } else {
                        // Flat structure logic (legacy fallback)
                        const vCount = Number(getVal(v, ['qt_votos', 'qtd_votos', 'votos', 'total_votos', 'votos_total', 'votos_total_na_zona']) || 0);
                        zone.votosPrincipal += vCount;
                        const schoolId = String(getVal(v, ['cd_local_votacao', 'nr_local_votacao', 'cd_local', 'schoolId']) || getVal(v, ['nm_local_votacao', 'NM_LOCAL_VOTACAO']) || "0000");
                        let school = zone.schools.find(s => s.schoolId === schoolId);
                        if (!school) {
                            school = {
                                schoolId: schoolId,
                                schoolName: String(getVal(v, ['nm_local_votacao', 'NM_LOCAL_VOTACAO', 'nome_local', 'schoolName']) || "Local s/ nome"),
                                bairro: String(getVal(v, ['nm_bairro', 'bairro', 'NM_BAIRRO']) || "Bairro"),
                                votosPrincipal: 0,
                                oponentVotes: {}
                            };
                            zone.schools.push(school);
                        }
                        school.votosPrincipal += vCount;
                    }
                });

                // Process Data (Oponents)
                comparisonCands.forEach((cand, idx) => {
                    const oponentVotes = oponentVotesResults[idx];
                    oponentVotes.forEach(v => {
                        const zonaVal = getVal(v, ['nr_zona', 'zona', 'NR_ZONA']);
                        const zonaNr = String(zonaVal || "000").padStart(3, '0');
                        if (!zoneMap.has(zonaNr)) {
                            zoneMap.set(zonaNr, {
                                zona: zonaNr,
                                municipio: getVal(v, ['nm_ue', 'nm_municipio', 'municipio', 'NM_UE', 'NM_MUNICIPIO']) || "SEM MUNICIPIO",
                                votosPrincipal: 0,
                                oponentVotes: {},
                                schools: []
                            });
                        }
                        const zone = zoneMap.get(zonaNr)!;

                        const escolasArray = v.escolas || [];
                        if (Array.isArray(escolasArray) && escolasArray.length > 0) {
                            escolasArray.forEach((esc: any) => {
                                const vCount = Number(getVal(esc, ['votos', 'qt_votos', 'qtd_votos']) || 0);
                                zone.oponentVotes[cand.sq_candidato] = (zone.oponentVotes[cand.sq_candidato] || 0) + vCount;

                                const schoolName = String(getVal(esc, ['nome_escola', 'nm_local_votacao', 'schoolName']) || "Local s/ nome");
                                const schoolId = String(getVal(esc, ['cd_local_votacao', 'cd_local']) || schoolName);

                                let school = zone.schools.find(s => s.schoolId === schoolId);
                                if (!school) {
                                    school = {
                                        schoolId: schoolId,
                                        schoolName: schoolName,
                                        bairro: String(getVal(esc, ['endereco', 'nm_bairro', 'bairro']) || "Endereço não informado"),
                                        votosPrincipal: 0,
                                        oponentVotes: {}
                                    };
                                    zone.schools.push(school);
                                }
                                school.oponentVotes[cand.sq_candidato] = (school.oponentVotes[cand.sq_candidato] || 0) + vCount;
                            });
                        } else {
                            // Flat structure logic (legacy fallback)
                            const vCount = Number(getVal(v, ['qt_votos', 'qtd_votos', 'votos', 'total_votos', 'votos_total', 'votos_total_na_zona']) || 0);
                            zone.oponentVotes[cand.sq_candidato] = (zone.oponentVotes[cand.sq_candidato] || 0) + vCount;
                            const schoolId = String(getVal(v, ['cd_local_votacao', 'nr_local_votacao', 'cd_local', 'schoolId']) || getVal(v, ['nm_local_votacao', 'NM_LOCAL_VOTACAO']) || "0000");
                            let school = zone.schools.find(s => s.schoolId === schoolId);
                            if (!school) {
                                school = {
                                    schoolId: schoolId,
                                    schoolName: String(getVal(v, ['nm_local_votacao', 'NM_LOCAL_VOTACAO', 'nome_local', 'schoolName']) || "Local s/ nome"),
                                    bairro: String(getVal(v, ['nm_bairro', 'bairro', 'NM_BAIRRO']) || "Bairro"),
                                    votosPrincipal: 0,
                                    oponentVotes: {}
                                };
                                zone.schools.push(school);
                            }
                            school.oponentVotes[cand.sq_candidato] = (school.oponentVotes[cand.sq_candidato] || 0) + vCount;
                        }
                    });
                });

                // Sort zones by number
                let sortedZones = Array.from(zoneMap.values()).sort((a, b) => a.zona.localeCompare(b.zona));

                // MERGE: Preserve metadata (meta, percent, leaders) from previous zones if they exist
                if (zones.length > 0) {
                    console.log('[CampaignStrategy] Mesclando metadados de zonas existentes...');
                    sortedZones = sortedZones.map(newZone => {
                        const existingZone = zones.find(z => z.zona === newZone.zona);
                        if (!existingZone) return newZone;

                        // Merge Zone metadata
                        const mergedZone = {
                            ...newZone,
                            meta: existingZone.meta,
                            percent: existingZone.percent,
                            leaders: existingZone.leaders
                        };

                        // Merge School metadata
                        mergedZone.schools = mergedZone.schools.map(newSchool => {
                            const existingSchool = existingZone.schools.find(s => s.schoolId === newSchool.schoolId);
                            if (!existingSchool) return newSchool;

                            return {
                                ...newSchool,
                                meta: existingSchool.meta,
                                percent: existingSchool.percent,
                                leaders: existingSchool.leaders
                            };
                        });

                        return mergedZone;
                    });
                }

                console.log(`[CampaignStrategy] ✅ Estrutura montada e mesclada: ${sortedZones.length} Zonas`);
                setZones(sortedZones);

                // Auto-expand all zones on initial load (only if none are expanded yet)
                if (sortedZones.length > 0 && expandedZones.size === 0) {
                    console.log('[CampaignStrategy] Auto-expandindo todas as zonas...');
                    setExpandedZones(new Set(sortedZones.map(z => z.zona)));
                }
            } catch (error) {
                console.error("[CampaignStrategy] ❌ Erro ao carregar dados:", error);
            } finally {
                setIsLoading(false);
            }
        };
        loadStrategyData();
    }, [principalCand, comparisonCands, strategyLevel]);

    const handleSave = async (campaignName: string, description: string) => {
        if (!user || !principalCand) return;
        setIsSaving(true);
        console.log('[Save] Iniciando processo de salvamento de estratégia...');

        try {
            const dataToSave: any = {
                userId: user.uid,
                name: campaignName,
                description: description || '',
                principalId: principalCand.sq_candidato,
                comparisonIds: comparisonCands.map(c => c.sq_candidato),
                zones: zones,
                municipalities: municipalities, // Salvar agrupamento municipal
                scope: municipalities.length > 1 ? 'estadual' : 'municipal',
                type: strategyLevel,
                updatedAt: Date.now()
            };

            if (activeStrategy?.id) {
                dataToSave.id = activeStrategy.id;
            }

            // Deep clean object to remove undefined values which Firestore hates
            const cleanStrategyData = JSON.parse(JSON.stringify(dataToSave));

            console.log('[Save] Dados preparados e sanitizados:', cleanStrategyData);

            const savedId = await strategyService.saveStrategy(cleanStrategyData);
            console.log('[Save] Estratégia salva com sucesso! ID:', savedId);

            // Refresh strategy list
            const data = await strategyService.listUserStrategies(user.uid);
            setSavedStrategies(data);

            // Mantém a estratégia como ativa (se for nova, pega o novo ID)
            setActiveStrategy({ ...cleanStrategyData, id: savedId });

            setIsNameModalOpen(false);
            setFeedback({
                isOpen: true,
                type: 'success',
                title: activeStrategy?.id ? 'Estratégia Atualizada!' : 'Estratégia Salva!',
                message: activeStrategy?.id
                    ? 'As alterações no planejamento estratégico foram salvas com sucesso.'
                    : 'O planejamento estratégico foi registrado com sucesso em seu perfil.'
            });
        } catch (error: any) {
            console.error('[Save] Erro crítico ao salvar estratégia:', error);

            let errorMessage = 'Não foi possível salvar a estratégia. Verifique sua conexão.';

            if (error.code === 'permission-denied') {
                errorMessage = 'Você não tem permissão para salvar dados. Verifique seu acesso.';
            } else if (error.message?.includes('too large')) {
                errorMessage = 'A estratégia é muito grande para ser salva de uma vez. Tente reduzir o número de escolas ou lideranças.';
            }

            setFeedback({
                isOpen: true,
                type: 'error',
                title: 'Ocorreu um Erro',
                message: errorMessage
            });
        } finally {
            setIsSaving(false);
        }
    };
    const loadSavedStrategy = async (strat: any) => {
        setIsLoading(true);
        try {
            setActiveStrategy(strat);
            setStrategyLevel(strat.type || 'school');
            setIsOnboardingOpen(false);
            // Restore zones with all their values (meta, percent, etc.)
            setZones(strat.zones);

            // Restore oponents metadata
            if (strat.comparisonIds && strat.comparisonIds.length > 0) {
                const results = await Promise.all(
                    strat.comparisonIds.map((id: string) => userService.getPoliticoById(id))
                );
                const validResults = results.filter(r => r !== null) as Politico[];
                setComparisonCands(validResults);
            } else {
                setComparisonCands([]);
            }



            // Expand all zones by default when loading a strategy
            const allZones: Set<string> = new Set(strat.zones.map((z: any) => String(z.zona)));
            setExpandedZones(allZones);
        } catch (error) {
            console.error(error);
            setFeedback({
                isOpen: true,
                type: 'error',
                title: 'Erro ao Carregar',
                message: 'Não foi possível carregar os detalhes desta estratégia.'
            });
        } finally {
            setIsLoading(false);
        }
    };

    const updateMetric = (zi: number, si: number | null, field: 'meta' | 'percent', value: number) => {
        setZones(prev => {
            const newZones = [...prev];
            const zone = { ...newZones[zi] };
            newZones[zi] = zone;

            if (si !== null) {
                const schools = [...zone.schools];
                zone.schools = schools;
                const school = { ...schools[si] };
                schools[si] = school;

                const base = school.votosPrincipal || 0;
                if (field === 'percent') {
                    school.percent = value;
                    school.meta = Math.round(base * (1 + value / 100));
                } else {
                    school.meta = value;
                }
            } else {
                const base = zone.votosPrincipal || 0;
                if (field === 'percent') {
                    zone.percent = value;
                    zone.meta = Math.round(base * (1 + value / 100));
                } else {
                    zone.meta = value;
                }
            }
            return newZones;
        });
    };



    const toggleZone = (zona: string) => {
        setExpandedZones(prev => {
            const newSet = new Set(prev);
            if (newSet.has(zona)) {
                newSet.delete(zona);
            } else {
                newSet.add(zona);
            }
            return newSet;
        });
    };

    const handleExportToSheets = () => {
        if (!zones || zones.length === 0) {
            setFeedback({
                isOpen: true,
                title: 'Sem Dados para Exportar',
                message: 'Você precisa carregar os dados eleitorais antes de gerar o relatório.',
                type: 'error'
            });
            return;
        }

        // Prepare data for Google Sheets
        const sheetData: any[][] = [];

        // Header row
        const headers = [
            'Zona',
            'Escola',
            'Liderança/Responsável',
            'Contato',
            'Votos (Sua Urna)',
            'Meta de Votos',
            'Meta %',
            'Eleitores Base44',
            'Atendimentos Base44',
        ];

        sheetData.push(headers);

        // Add data rows grouped by zone
        zones.forEach((zone) => {
            // Zone header row
            const zoneLeader = zone.leaders && zone.leaders.length > 0 ? zone.leaders[0].name : 'Não definido';
            const zoneContact = zone.leaders && zone.leaders.length > 0 ? zone.leaders[0].phone || zone.leaders[0].email || '-' : '-';

            const zoneRow = [
                `ZONA ${zone.zona}`,
                'TOTAL DA ZONA',
                zoneLeader,
                zoneContact,
                zone.votosPrincipal || 0,
                zone.meta || 0,
                zone.percent || 0,
                base44Counts[zone.zona] || 0,
                base44AtendimentoCounts[zone.zona] || 0,
            ];

            sheetData.push(zoneRow);

            // School rows for this zone
            if (zone.schools && zone.schools.length > 0) {
                zone.schools.forEach((school) => {
                    const schoolLeader = school.leaders && school.leaders.length > 0 ? school.leaders[0].name : 'Não definido';
                    const schoolContact = school.leaders && school.leaders.length > 0 ? school.leaders[0].phone || school.leaders[0].email || '-' : '-';

                    const schoolRow = [
                        '', // Empty zone column for school rows
                        school.schoolName,
                        schoolLeader,
                        schoolContact,
                        school.votosPrincipal || 0,
                        school.meta || 0,
                        school.percent || 0,
                        '-', // Base44 data is at zone level
                        '-',
                    ];

                    sheetData.push(schoolRow);
                });
            }

            // Add blank row between zones for readability
            sheetData.push([]);
        });

        // Add total row
        const totalVotes = zones.reduce((sum, z) => sum + (z.votosPrincipal || 0), 0);
        const totalBase44 = Object.values(base44Counts).reduce((sum: number, count) => sum + (count as number), 0);
        const totalAtendimentos = Object.values(base44AtendimentoCounts).reduce((sum: number, count) => sum + (count as number), 0);

        const totalRow = [
            'TOTAL GERAL',
            '',
            '',
            '',
            totalVotes,
            zones.reduce((sum, z) => sum + (z.meta || 0), 0),
            '', // No avg percent
            totalBase44,
            totalAtendimentos,
        ];

        sheetData.push(totalRow);

        // Convert to CSV format
        const csv = sheetData.map(row =>
            row.map(cell => {
                const cellStr = String(cell ?? '');
                if (cellStr.includes(',') || cellStr.includes('"') || cellStr.includes('\n')) {
                    return `"${cellStr.replace(/"/g, '""')}"`;
                }
                return cellStr;
            }).join(',')
        ).join('\n');

        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);

        link.setAttribute('href', url);
        link.setAttribute('download', `${principalCand?.nm_urna_candidato || 'estrategia'}-campanha.csv`);
        link.style.visibility = 'hidden';

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        console.log('[Export] Dados exportados com sucesso.');
    };

    const handleCreateLeaderFromModal = async (data: Partial<Leadership>) => {
        if (!user || !data.name || !isAddingLeader) return;

        try {
            let base44Id: string | null = null;

            // Create in Base44 API
            if (profile?.base44AppId && profile?.base44ApiKey) {
                try {
                    base44Id = await base44Service.createPessoa(profile, {
                        nome_completo: data.name,
                        email: data.email,
                        telefone: data.phone,
                        data_nascimento: data.birthDate,
                        endereco: {
                            cep: data.cep,
                            logradouro: data.address,
                            numero: data.addressNumber,
                            bairro: data.neighborhood,
                            cidade: data.city,
                            estado: data.state,
                        },
                        tipo: 'lideranca',
                        origem_cadastro: 'Estrategia Campanha',
                        coordenador_id: data.coordinatorId
                    });
                    console.log(`[Base44] Leader created with ID: ${base44Id}, origem_cadastro='Estrategia Campanha'`);

                    // Reload all leaderships from Base44 API to get fresh data
                    const people = await base44Service.listPessoas(profile);
                    const filteredPeople = people.filter((p: any) =>
                        ['responsavel', 'lideranca', 'cordenador', 'coordenador', 'assessor', 'assessor parlamentar', 'assessor_parlamentar'].includes(p.tipo?.toLowerCase()) ||
                        ['responsavel', 'lideranca', 'cordenador', 'coordenador', 'assessor', 'assessor parlamentar', 'assessor_parlamentar'].includes(p.cargo?.toLowerCase())
                    );

                    const base44Leaderships: Leadership[] = filteredPeople.map(p => ({
                        id: p.id || `base44-${p.nome_completo}`,
                        userId: user.uid,
                        name: p.nome_completo,
                        email: p.email,
                        phone: p.telefone,
                        role: p.cargo || p.tipo || 'Liderança',
                        type: p.tipo,
                        photoUrl: p.foto_url,
                        coordinatorId: p.coordenador_id,
                        base44Id: p.id,
                        notes: `Base44 - ${p.tipo}`,
                        createdAt: Date.now()
                    }));

                    setLeaderships(base44Leaderships);

                    // Find the newly created leader to assign
                    const newLeader = base44Leaderships.find(l => l.base44Id === base44Id);
                    if (newLeader && isAddingLeader?.zi !== undefined && isAddingLeader?.zi !== null) {
                        assignLeader(isAddingLeader.zi, isAddingLeader.si ?? null, newLeader);
                    }
                } catch (b44Error) {
                    console.error("[Base44] Error creating leader:", b44Error);
                }
            } else {
                console.warn("[Base44] Base44 not configured, cannot create leader");
            }
        } catch (error) {
            console.error("Error creating leader:", error);
        }
    };

    const assignLeader = (zi: number | undefined | null, si: number | null, leader: Leadership) => {
        if (zi === undefined || zi === null) return;
        setZones(prev => {
            const newZones = [...prev];
            const zone = { ...newZones[zi] };
            newZones[zi] = zone;

            let target: ZoneStrategy | SchoolStrategy;
            if (si !== null) {
                const schools = [...zone.schools];
                zone.schools = schools;
                const school = { ...schools[si] };
                schools[si] = school;
                target = school;
            } else {
                target = zone;
            }

            if (!target.leaders) target.leaders = [];
            const leaders = [...target.leaders];
            target.leaders = leaders;

            const exists = leaders.some(l => l.id === leader.id);
            if (exists) {
                target.leaders = leaders.filter(l => l.id !== leader.id);
            } else {
                target.leaders.push(leader);
            }

            return newZones;
        });
    };



    const filteredZones = zones.filter(z => {
        const matchZone = z.zona.toLowerCase().includes(searchZone.toLowerCase());
        const matchSchool = !searchSchool || z.schools.some(s =>
            s.schoolName.toLowerCase().includes(searchSchool.toLowerCase()) ||
            s.bairro?.toLowerCase().includes(searchSchool.toLowerCase())
        );
        return matchZone && matchSchool;
    }).map(z => {
        if (!searchSchool) return z;
        return {
            ...z,
            schools: z.schools.filter(s =>
                s.schoolName.toLowerCase().includes(searchSchool.toLowerCase()) ||
                s.bairro?.toLowerCase().includes(searchSchool.toLowerCase())
            )
        };
    });

    // Process municipal data for federal/state campaigns
    const municipalities = useMemo(() => {
        if (zones.length === 0) return [];
        const candidateIds = comparisonCands.map(c => c.sq_candidato);
        return municipalStrategyService.groupByMunicipality(zones, candidateIds);
    }, [zones, comparisonCands]);

    // Get selected municipality data
    const selectedMunicipalityData = useMemo(() => {
        if (!selectedMunicipality) return null;
        return municipalities.find(m => m.municipio === selectedMunicipality) || null;
    }, [municipalities, selectedMunicipality]);

    // Leaderships are already loaded from Base44 API directly, no need to merge
    const mergedLeaderships = useMemo(() => {
        return leaderships;
    }, [leaderships]);

    const totals = useMemo(() => {
        const principal = zones.reduce((sum, z) => sum + (z.votosPrincipal || 0), 0);
        const meta = zones.reduce((sum, z) => sum + (z.meta || 0), 0);
        const opponents: Record<string, number> = {};
        comparisonCands.forEach(cand => {
            opponents[cand.sq_candidato] = zones.reduce((sum, z) => sum + (z.oponentVotes?.[cand.sq_candidato] || 0), 0);
        });
        return { principal, meta, opponents };
    }, [zones, comparisonCands]);





    const handleAiChatQuestion = async () => {
        if (!aiChatInput.trim() || !aiConsulting) return;

        const userMessage = aiChatInput.trim();
        setAiChatMessages(prev => [...prev, { role: 'user', text: userMessage }]);
        setAiChatInput('');
        setIsConsultingLoading(true);

        try {
            const dataContext = {
                bloco_1_perfil: {
                    principal: principalCand?.nm_urna_candidato || 'Não identificado',
                    objetivo: "Aprofundamento tático sobre a análise de comparação"
                },
                bloco_historico: {
                    analise_anterior: aiConsulting,
                    mensagens_anteriores: aiChatMessages.slice(-4)
                }
            };

            const contextPrompt = `Pergunta do usuário: ${userMessage}`;

            const { chatService } = await import('../../services/ia/chatService');
            const response = await chatService.generateInsight(contextPrompt, dataContext);

            setAiChatMessages(prev => [...prev, { role: 'assistant', text: response }]);
        } catch (error) {
            console.error('Error in AI chat:', error);
            setAiChatMessages(prev => [...prev, {
                role: 'assistant',
                text: 'Desculpe, ocorreu um erro ao processar sua pergunta. Tente novamente.'
            }]);
        } finally {
            setIsConsultingLoading(false);
        }
    };



    const renderLeadershipSelector = (zi: number, si: number | null, item: ZoneStrategy | SchoolStrategy) => {
        const currentLeaders = item.leaders || [];

        return (
            <div className="relative min-w-[140px]">
                <div className="flex items-center gap-3">
                    {currentLeaders.length > 0 ? (
                        <div className="flex items-center gap-2">
                            {/* Avatar Layer */}
                            <button
                                onClick={() => setSelectedLeaderDetails(currentLeaders[0])}
                                className="relative outline-none group/leader"
                                title={`Ver detalhes de ${currentLeaders[0].name}`}
                            >
                                <div className="w-9 h-9 rounded-xl overflow-hidden border-2 border-white bg-slate-100 shadow-sm shrink-0 z-10 group-hover/leader:scale-110 transition-transform">
                                    {(currentLeaders[0].photoUrl || base44Photos[currentLeaders[0].id || ''] || base44Photos[currentLeaders[0].name.toLowerCase().trim()]) ? (
                                        <img
                                            src={currentLeaders[0].photoUrl || base44Photos[currentLeaders[0].id || ''] || base44Photos[currentLeaders[0].name.toLowerCase().trim()]}
                                            alt={currentLeaders[0].name}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-slate-300">
                                            <User size={16} />
                                        </div>
                                    )}
                                </div>
                            </button>

                            {/* "Ver Equipe" Button */}
                            <button
                                onClick={() => setIsTeamModalOpen(true)}
                                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 border border-blue-500 rounded-xl text-[9px] font-black text-white uppercase tracking-widest transition-all whitespace-nowrap shadow-md shadow-blue-500/20"
                            >
                                Equipe
                            </button>

                            {/* Portal Cidadão Link */}
                            {currentLeaders[0].base44Id && profile?.portalCidadaoUrl && (
                                <a
                                    href={`${profile.portalCidadaoUrl}/CadastroEleitor?id=${currentLeaders[0].base44Id}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 border border-emerald-500 rounded-xl text-[9px] font-black text-white uppercase tracking-widest transition-all whitespace-nowrap shadow-md shadow-emerald-500/20 flex items-center gap-1"
                                    title="Abrir Portal Cidadão"
                                >
                                    <Database size={12} />
                                    Portal
                                </a>
                            )}

                            {/* Add/Edit Button */}
                            <button
                                onClick={() => setIsAddingLeader({ zi, si })}
                                className="p-2 rounded-xl border border-dashed border-emerald-200 text-emerald-600 bg-emerald-50 hover:bg-emerald-100 hover:border-emerald-500 transition-all"
                                title="Gerenciar Lideranças"
                            >
                                <UserPlus size={14} />
                            </button>
                        </div>
                    ) : (
                        <button
                            onClick={() => setIsAddingLeader({ zi, si })}
                            className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-dashed border-emerald-200 bg-emerald-50 text-emerald-600 hover:border-emerald-500 hover:bg-emerald-100 transition-all text-[9px] font-black uppercase tracking-widest"
                        >
                            <UserPlus size={14} />
                            Vincular
                        </button>
                    )}
                </div>
            </div>
        );
    };

    return (
        <div className="h-full flex flex-col gap-4 overflow-y-auto bg-slate-50/50 p-6 print:p-0 print:bg-white" id="printable-strategy">
            {/* Header Section */}
            <div className="flex justify-between items-center bg-white p-5 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 print:shadow-none print:border-b print:rounded-none">
                <div className="flex items-center gap-5">
                    <div className="p-4 bg-blue-600 rounded-3xl text-white shadow-lg shadow-blue-500/20 print:bg-blue-600">
                        <Zap size={24} />
                    </div>
                    <div>
                        <h2 className="text-2xl font-black text-slate-900 tracking-tight uppercase leading-none">Estratégia de Campanha</h2>
                        <p className="text-[11px] text-slate-400 font-bold uppercase tracking-widest mt-2 flex items-center gap-2">
                            {strategyLevel === 'zone' ? 'Planejamento Regional por Zonas' : 'Planejamento Tático por Colégios Eleitorais'}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-4 print:hidden">
                    <button
                        onClick={() => setIsAIWizardOpen(true)}
                        className="bg-gradient-to-r from-purple-50 to-blue-50 hover:from-purple-100 hover:to-blue-100 text-purple-700 px-6 py-3 rounded-2xl font-black text-[11px] uppercase tracking-widest transition-all flex items-center gap-2 border border-purple-200 shadow-sm"
                    >
                        <Sparkles size={16} />
                        IA Estrategista
                    </button>

                    <button
                        onClick={() => setIsTeamModalOpen(true)}
                        className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 px-6 py-3 rounded-2xl font-black text-[11px] uppercase tracking-widest transition-all flex items-center gap-2 border border-emerald-100 shadow-sm"
                    >
                        <User size={16} />
                        Equipe & Metas
                    </button>

                    {activeStrategy && (
                        <div className="flex items-center gap-3 px-4 py-2 bg-blue-50/50 rounded-2xl border border-blue-100">
                            <div className="flex flex-col items-end">
                                <span className="text-[8px] font-black text-blue-500 uppercase tracking-widest leading-none mb-1">Ativa</span>
                                <span className="text-[10px] font-black text-slate-700 uppercase tracking-tight">{activeStrategy.name}</span>
                            </div>
                            <button
                                onClick={() => {
                                    setActiveStrategy(null);
                                    setZones([]);
                                    setComparisonCands([]);
                                }}
                                className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-500 rounded-lg transition-all group"
                                title="Fechar Estratégia"
                            >
                                <X size={12} className="group-hover:rotate-90 transition-transform" />
                            </button>
                        </div>
                    )}

                    {/* Municipal View Toggle - Only show if there are multiple municipalities */}
                    {municipalities.length > 1 && (
                        <div className="flex items-center gap-1 bg-slate-100 rounded-2xl p-1">
                            <button
                                onClick={() => {
                                    setViewMode('zones');
                                    setSelectedMunicipality(null);
                                }}
                                className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all flex items-center gap-2 ${viewMode === 'zones'
                                    ? 'bg-white text-blue-600 shadow-sm'
                                    : 'text-slate-500 hover:text-slate-700'
                                    }`}
                                title="Visualização por Zonas"
                            >
                                <LayoutGrid size={14} />
                                Zonas
                            </button>
                            <button
                                onClick={() => setViewMode('municipalities')}
                                className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all flex items-center gap-2 ${viewMode === 'municipalities'
                                    ? 'bg-white text-blue-600 shadow-sm'
                                    : 'text-slate-500 hover:text-slate-700'
                                    }`}
                                title="Visualização por Municípios"
                            >
                                <MapIcon size={14} />
                                Municípios ({municipalities.length})
                            </button>
                        </div>
                    )}

                    <div className="relative">
                        <button
                            onClick={() => setIsOnboardingOpen(true)}
                            className="bg-slate-50 text-slate-600 px-6 py-3 rounded-2xl font-black text-[11px] uppercase tracking-widest hover:bg-slate-100 border border-slate-100 transition-all flex items-center gap-2 shadow-sm"
                        >
                            <FileText size={16} />
                            Gestão
                        </button>
                    </div>

                    <button
                        onClick={() => setIsNameModalOpen(true)}
                        disabled={zones.length === 0 || isSaving || isLoading}
                        className={`${activeStrategy ? 'bg-blue-600 shadow-blue-500/20' : 'bg-emerald-600 shadow-emerald-500/20'} text-white px-8 py-3 rounded-2xl font-black text-[11px] uppercase tracking-widest hover:brightness-110 shadow-xl disabled:bg-slate-200 transition-all flex items-center gap-2`}
                    >
                        {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                        {activeStrategy ? 'Atualizar' : 'Salvar'}
                    </button>

                    <button
                        onClick={handleExportToSheets}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-700 p-3 rounded-2xl transition-all"
                        title="Exportar para Google Sheets (CSV)"
                    >
                        <Printer size={20} />
                    </button>
                </div>
            </div>

            {/* Politicians Selection Section */}
            <div className="flex items-center gap-4 bg-white/50 backdrop-blur-sm p-5 rounded-3xl border-2 border-slate-100 overflow-x-auto scroll-area print:hidden min-h-[80px]">
                <button
                    onClick={() => setIsSelectorOpen(true)}
                    className="shrink-0 w-12 h-12 rounded-2xl border-2 border-dashed border-slate-200 text-slate-400 flex items-center justify-center hover:border-blue-400 hover:text-blue-600 transition-all hover:bg-blue-50"
                    title="Adicionar Político"
                >
                    <UserPlus size={24} />
                </button>

                <div className="flex items-center gap-3">
                    {principalCand && (
                        <motion.div
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            key={principalCand.sq_candidato}
                            className="flex items-center gap-3 bg-white px-3 py-2 rounded-2xl border-2 border-blue-200 shadow-sm"
                        >
                            <div className="w-8 h-8 rounded-xl overflow-hidden border-2 border-blue-400 flex items-center justify-center bg-slate-50 shrink-0">
                                {principalCand.sq_candidato === 'demo-p' ? (
                                    <User size={16} className="text-slate-300" />
                                ) : (
                                    <img
                                        src={principalCand.foto_url || `https://divulgacandcontas.tse.jus.br/divulga/rest/v1/candidato/get/foto/${principalCand.ano_eleicao || 2024}/${principalCand.sg_ue || principalCand.sg_uf}/${principalCand.sq_candidato}`}
                                        alt={principalCand.nm_urna_candidato}
                                        className="w-full h-full object-cover"
                                        onError={(e) => {
                                            e.currentTarget.style.display = 'none';
                                            e.currentTarget.parentElement?.classList.add('flex', 'items-center', 'justify-center');
                                            const icon = document.createElement('div');
                                            icon.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-user text-slate-300"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
                                            e.currentTarget.parentElement?.appendChild(icon.firstChild as Node);
                                        }}
                                    />
                                )}
                            </div>
                            <div className="flex flex-col min-w-[80px]">
                                <div className="flex items-center gap-1">
                                    <span className="text-[10px] font-black text-slate-700 uppercase tracking-tight truncate max-w-[120px]">
                                        {principalCand.nm_urna_candidato}
                                    </span>
                                    {profile?.favoritePoliticos?.includes(principalCand.sq_candidato) && (
                                        <Heart size={10} className="fill-rose-500 text-rose-500" />
                                    )}
                                </div>
                                <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">
                                    {principalCand.sg_partido}
                                </span>
                            </div>
                        </motion.div>
                    )}

                    {comparisonCands.map((p, idx) => {
                        const CANDIDATE_COLORS = ['#ef4444', '#f97316', '#f59e0b', '#84cc16', '#10b981', '#14b8a6', '#06b6d4', '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899'];
                        return (
                            <motion.div
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                key={p.sq_candidato}
                                className="flex items-center gap-3 bg-white px-3 py-2 rounded-2xl border-2 border-slate-100 shadow-sm"
                            >
                                <div
                                    className="w-8 h-8 rounded-xl overflow-hidden border-2 flex items-center justify-center bg-slate-50 shrink-0"
                                    style={{ borderColor: CANDIDATE_COLORS[idx % CANDIDATE_COLORS.length] }}
                                >
                                    <img
                                        src={p.foto_url || `https://divulgacandcontas.tse.jus.br/divulga/rest/v1/candidato/get/foto/${p.ano_eleicao || 2024}/${p.sg_ue || p.sg_uf}/${p.sq_candidato}`}
                                        alt={p.nm_urna_candidato}
                                        className="w-full h-full object-cover"
                                        onError={(e) => {
                                            e.currentTarget.style.display = 'none';
                                            e.currentTarget.parentElement?.classList.add('flex', 'items-center', 'justify-center');
                                            const icon = document.createElement('div');
                                            icon.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-user text-slate-300"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
                                            e.currentTarget.parentElement?.appendChild(icon.firstChild as Node);
                                        }}
                                    />
                                </div>
                                <div className="flex flex-col min-w-[80px]">
                                    <div className="flex items-center gap-1">
                                        <span className="text-[10px] font-black text-slate-700 uppercase tracking-tight truncate max-w-[120px]">
                                            {p.nm_urna_candidato}
                                        </span>
                                        {profile?.favoritePoliticos?.includes(p.sq_candidato) && (
                                            <Heart size={10} className="fill-rose-500 text-rose-500" />
                                        )}
                                    </div>
                                    <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">
                                        {p.sg_partido}
                                    </span>
                                </div>
                                <button
                                    onClick={() => setComparisonCands(prev => prev.filter(item => item.sq_candidato !== p.sq_candidato))}
                                    className="p-1 hover:bg-rose-50 rounded-lg text-slate-300 hover:text-rose-500 transition-colors"
                                >
                                    <X size={14} />
                                </button>
                            </motion.div>
                        );
                    })}
                    {!principalCand && comparisonCands.length === 0 && (
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest py-2 px-4 italic">
                            Nenhum político selecionado
                        </span>
                    )}
                </div>
            </div>


            {/* AI Analysis Result */}
            {aiConsulting && (
                <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mb-6 bg-white rounded-[2rem] shadow-xl overflow-hidden"
                >
                    {/* Header */}
                    <div className="p-6 bg-gradient-to-r from-slate-900 to-blue-900 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="p-3 bg-white/20 rounded-xl">
                                <Sparkles size={20} className="text-yellow-400" />
                            </div>
                            <div>
                                <h3 className="text-lg font-black text-white uppercase tracking-tight">Análise Estratégica</h3>
                                <p className="text-xs text-blue-200 font-medium">Gerado pela IA Estrategista</p>
                            </div>
                        </div>
                        <button
                            onClick={() => setAiConsulting(null)}
                            className="p-2 hover:bg-white/10 rounded-lg text-white/60 hover:text-white transition-colors"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    {/* Analysis Content */}
                    <div className="p-8">
                        <div
                            className="prose prose-slate max-w-none
                                prose-headings:font-black prose-headings:text-slate-900 prose-headings:uppercase prose-headings:tracking-tight
                                prose-h1:text-2xl prose-h2:text-xl prose-h3:text-lg
                                prose-p:text-slate-700 prose-p:leading-relaxed prose-p:font-medium
                                prose-strong:text-slate-900 prose-strong:font-black
                                prose-ul:list-disc prose-ul:pl-6 prose-ul:space-y-2
                                prose-ol:list-decimal prose-ol:pl-6 prose-ol:space-y-2
                                prose-li:text-slate-700 prose-li:font-medium prose-li:leading-relaxed
                                prose-table:w-full prose-table:border-collapse prose-table:shadow-lg prose-table:rounded-xl prose-table:overflow-hidden
                                prose-thead:bg-slate-900
                                prose-th:text-left prose-th:py-4 prose-th:px-4 prose-th:text-xs prose-th:font-black prose-th:text-white prose-th:uppercase prose-th:tracking-widest
                                prose-td:py-3 prose-td:px-4 prose-td:border-b prose-td:border-slate-200 prose-td:font-medium prose-td:text-slate-700
                                prose-tr:hover:bg-slate-50 prose-tr:transition-colors
                                prose-code:bg-blue-50 prose-code:text-blue-700 prose-code:px-2 prose-code:py-1 prose-code:rounded prose-code:font-bold prose-code:text-sm
                                prose-blockquote:border-l-4 prose-blockquote:border-blue-600 prose-blockquote:pl-4 prose-blockquote:italic prose-blockquote:text-slate-600
                                prose-a:text-blue-600 prose-a:font-bold prose-a:no-underline hover:prose-a:underline"
                            dangerouslySetInnerHTML={{ __html: aiConsulting }}
                        />
                    </div>

                    {/* Contextual Chat */}
                    <div className="border-t border-slate-200 bg-slate-50 p-6">
                        <div className="flex items-center gap-3 mb-4">
                            <MessageCircle size={20} className="text-blue-600" />
                            <h4 className="text-sm font-black text-slate-900 uppercase tracking-widest">Fazer Perguntas sobre esta Análise</h4>
                        </div>

                        {/* Chat Messages */}
                        {aiChatMessages.length > 0 && (
                            <div className="mb-4 space-y-3 max-h-[300px] overflow-y-auto custom-scrollbar-light">
                                {aiChatMessages.map((msg, idx) => (
                                    <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                        <div className={`max-w-[80%] p-4 rounded-2xl ${msg.role === 'user'
                                            ? 'bg-blue-600 text-white'
                                            : 'bg-white text-slate-700 border border-slate-200'
                                            }`}>
                                            <p className="text-sm font-medium leading-relaxed">{msg.text}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Chat Input */}
                        <div className="relative">
                            <input
                                type="text"
                                value={aiChatInput}
                                onChange={(e) => setAiChatInput(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey && aiChatInput.trim()) {
                                        e.preventDefault();
                                        handleAiChatQuestion();
                                    }
                                }}
                                placeholder="Ex: Quais são as 3 ações mais urgentes?"
                                className="w-full bg-white border-2 border-slate-200 rounded-2xl py-4 px-6 pr-14 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                                disabled={isConsultingLoading}
                            />
                            <button
                                onClick={handleAiChatQuestion}
                                disabled={!aiChatInput.trim() || isConsultingLoading}
                                className="absolute right-2 top-1/2 -translate-y-1/2 p-3 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-xl transition-all disabled:cursor-not-allowed"
                            >
                                {isConsultingLoading ? (
                                    <Loader2 size={18} className="animate-spin" />
                                ) : (
                                    <Send size={18} />
                                )}
                            </button>
                        </div>
                    </div>
                </motion.div>
            )}

            {/* Strategy Table - Conditional Rendering based on View Mode */}
            {
                viewMode === 'municipalities' && municipalities.length > 1 ? (
                    <div className="grid grid-cols-12 gap-4">
                        {/* Municipal Navigator - Left Side */}
                        <div className="col-span-4">
                            <MunicipalNavigator
                                municipalities={municipalities}
                                onSelectMunicipality={setSelectedMunicipality}
                                selectedMunicipality={selectedMunicipality || undefined}
                            />
                        </div>

                        {/* Municipal Detail View - Right Side */}
                        <div className="col-span-8">
                            {selectedMunicipalityData ? (
                                <MunicipalDetailView
                                    municipality={selectedMunicipalityData}
                                    comparisonCandidates={comparisonCands}
                                    onAssignCoordinator={(municipio) => {
                                        setIsAddingLeader({ municipio });
                                    }}
                                    onAssignSchoolLeader={(zona, schoolId) => {
                                        setIsAddingLeader({ zona, schoolId });
                                    }}
                                />
                            ) : (
                                <div className="h-full flex items-center justify-center bg-white rounded-[2.5rem] border border-slate-100 shadow-xl">
                                    <div className="text-center p-12">
                                        <div className="w-20 h-20 mx-auto mb-4 bg-blue-50 rounded-3xl flex items-center justify-center">
                                            <MapIcon size={40} className="text-blue-400" />
                                        </div>
                                        <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight mb-2">
                                            Selecione um Município
                                        </h3>
                                        <p className="text-sm text-slate-500 font-bold">
                                            Escolha uma cidade no painel à esquerda para visualizar os detalhes
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                ) : (
                    /* Original Zones View */
                    <div className="bg-white border border-slate-100 rounded-[2.5rem] shadow-xl shadow-slate-200/40 flex flex-col print:border-none print:shadow-none">
                        <div className="p-6 bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-blue-100 print:hidden">
                            <div className="flex items-center gap-4 max-w-6xl mx-auto">
                                {/* Filtro de Zona - Destacado */}
                                <div className="flex-1 min-w-[280px]">
                                    <div className="relative group">
                                        <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl opacity-20 group-hover:opacity-30 blur transition-all"></div>
                                        <div className="relative bg-white rounded-2xl shadow-lg shadow-blue-200/50 border-2 border-blue-200 hover:border-blue-400 transition-all">
                                            <div className="flex items-center gap-3 p-4">
                                                <div className="p-3 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl text-white shadow-lg shadow-blue-500/30">
                                                    <MapPin size={22} className="animate-pulse" />
                                                </div>
                                                <div className="flex-1">
                                                    <label className="text-[11px] font-black text-blue-700 uppercase tracking-widest mb-1.5 block flex items-center gap-2">
                                                        <span className="inline-block w-2 h-2 bg-blue-600 rounded-full animate-pulse"></span>
                                                        Filtrar Zona
                                                    </label>
                                                    <input
                                                        type="text"
                                                        placeholder="Digite o número da zona..."
                                                        value={searchZone}
                                                        onChange={(e) => setSearchZone(e.target.value)}
                                                        className="w-full bg-transparent border-none outline-none text-sm font-bold text-slate-900 placeholder:text-slate-400 placeholder:font-medium"
                                                    />
                                                </div>
                                                {searchZone && (
                                                    <button
                                                        onClick={() => setSearchZone('')}
                                                        className="p-2 hover:bg-blue-50 rounded-lg text-slate-400 hover:text-blue-600 transition-all"
                                                        title="Limpar filtro"
                                                    >
                                                        <X size={16} />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Separador Visual */}
                                <div className="h-16 w-px bg-gradient-to-b from-transparent via-blue-300 to-transparent"></div>

                                {/* Filtro de Colégio/Bairro - Destacado */}
                                <div className="flex-1 min-w-[320px]">
                                    <div className="relative group">
                                        <div className="absolute -inset-0.5 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl opacity-20 group-hover:opacity-30 blur transition-all"></div>
                                        <div className="relative bg-white rounded-2xl shadow-lg shadow-indigo-200/50 border-2 border-indigo-200 hover:border-indigo-400 transition-all">
                                            <div className="flex items-center gap-3 p-4">
                                                <div className="p-3 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-xl text-white shadow-lg shadow-indigo-500/30">
                                                    <SearchIcon size={22} className="animate-pulse" />
                                                </div>
                                                <div className="flex-1">
                                                    <label className="text-[11px] font-black text-indigo-700 uppercase tracking-widest mb-1.5 block flex items-center gap-2">
                                                        <span className="inline-block w-2 h-2 bg-indigo-600 rounded-full animate-pulse"></span>
                                                        Filtrar Colégio ou Bairro
                                                    </label>
                                                    <input
                                                        type="text"
                                                        placeholder="Escola, rua ou bairro..."
                                                        value={searchSchool}
                                                        onChange={(e) => setSearchSchool(e.target.value)}
                                                        className="w-full bg-transparent border-none outline-none text-sm font-bold text-slate-900 placeholder:text-slate-400 placeholder:font-medium"
                                                    />
                                                </div>
                                                {searchSchool && (
                                                    <button
                                                        onClick={() => setSearchSchool('')}
                                                        className="p-2 hover:bg-indigo-50 rounded-lg text-slate-400 hover:text-indigo-600 transition-all"
                                                        title="Limpar filtro"
                                                    >
                                                        <X size={16} />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {isLoading && (
                                <div className="flex items-center gap-2 text-blue-600 font-black text-[10px] uppercase tracking-widest pl-4">
                                    <Loader2 size={16} className="animate-spin" />
                                    Sincronizando...
                                </div>
                            )}
                        </div>

                        <div className="w-full">
                            <table className="w-full text-left border-collapse min-w-[1200px] print:min-w-0">
                                <thead className="sticky top-0 z-10 bg-white border-b border-slate-100 shadow-sm print:static">
                                    <tr className="bg-slate-50/50">
                                        <th className="px-8 py-5 text-xs font-black text-blue-600 uppercase tracking-widest w-[120px] bg-blue-50/50 border-r border-blue-100/50">Zona</th>
                                        <th className="px-8 py-5 text-xs font-black text-blue-600 uppercase tracking-widest min-w-[300px] bg-blue-50/50 border-r border-blue-100/50">Colégio Eleitoral</th>
                                        <th className="px-8 py-5 text-xs font-black text-blue-600 uppercase tracking-widest w-[200px] bg-blue-50/50 border-r border-blue-100/50">Liderança</th>
                                        <th className="px-6 py-5 text-center text-xs font-black text-blue-700 uppercase tracking-widest w-[140px] bg-blue-50/80 border-r border-blue-200/50">
                                            <div className="flex flex-col gap-1">
                                                <span>Votos ({principalCand?.nm_urna_candidato || 'Sua Urna'})</span>
                                                <span className="text-[10px] font-bold text-blue-500/60 lowercase italic">Total: {totals.principal.toLocaleString()}</span>
                                            </div>
                                        </th>

                                        {/* Dynamic Opponent Columns */}
                                        {comparisonCands.map(cand => (
                                            <th key={cand.sq_candidato} className="px-6 py-5 text-center text-xs font-black text-red-600 uppercase tracking-widest w-[140px] bg-red-50/50 border-r border-red-100/50 last:border-r-0">
                                                <div className="flex flex-col gap-1">
                                                    <span>{cand.nm_urna_candidato}</span>
                                                    <span className="text-[10px] font-bold text-red-400/60 lowercase italic">Total: {(totals.opponents[cand.sq_candidato] || 0).toLocaleString()}</span>
                                                </div>
                                            </th>
                                        ))}

                                        <th className="px-6 py-5 text-center text-xs font-black text-white uppercase tracking-widest w-[160px] bg-emerald-600 border-x border-emerald-500 shadow-inner">
                                            <div className="flex flex-col gap-1">
                                                <span>Meta Votos 2026</span>
                                                <span className="text-[10px] font-bold text-emerald-100/60 lowercase italic">Total: {totals.meta.toLocaleString()}</span>
                                            </div>
                                        </th>
                                        <th className="px-6 py-5 text-center text-xs font-black text-white uppercase tracking-widest w-[120px] bg-emerald-600 shadow-inner">Cresc. %</th>
                                        <th className="w-[60px] print:hidden"></th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {filteredZones.length === 0 && !isLoading && (
                                        <tr>
                                            <td colSpan={7 + comparisonCands.length} className="px-8 py-20 text-center">
                                                <div className="flex flex-col items-center gap-4">
                                                    <div className="p-5 bg-slate-50 rounded-3xl text-slate-300">
                                                        <SearchIcon size={40} />
                                                    </div>
                                                    <div>
                                                        <p className="text-slate-400 font-black uppercase text-xs tracking-widest">Nenhum dado encontrado nos filtros</p>
                                                        <p className="text-[10px] text-slate-300 font-bold uppercase mt-1">Ajuste seu termo de busca por Zona ou Colégio</p>
                                                    </div>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                    {filteredZones.map((z, zi) => (
                                        <Fragment key={z.zona}>
                                            {/* Zona Row */}
                                            <tr className="bg-slate-50/20 group hover:bg-slate-50 transition-colors cursor-pointer">
                                                <td className="px-8 py-4 bg-blue-50/10 border-r border-blue-50/50">
                                                    <div className="flex items-center gap-2">
                                                        {strategyLevel === 'school' && (
                                                            <button
                                                                onClick={() => toggleZone(z.zona)}
                                                                className="p-1 hover:bg-white rounded transition-colors shadow-sm"
                                                            >
                                                                {expandedZones.has(z.zona) ? (
                                                                    <ChevronDown size={14} className="text-blue-600" />
                                                                ) : (
                                                                    <ChevronUp size={14} className="text-blue-600" />
                                                                )}
                                                            </button>
                                                        )}
                                                        <span className="text-sm font-black text-blue-800 text-nowrap">ZONA {z.zona}</span>
                                                    </div>
                                                </td>
                                                <td className="px-8 py-4 bg-blue-50/10 border-r border-blue-50/50">
                                                    <span className="text-sm font-extrabold text-blue-500/70 uppercase">{z.municipio}</span>
                                                </td>
                                                <td className="px-6 py-4 bg-blue-50/10 border-r border-blue-50/50">
                                                    {renderLeadershipSelector(zi, null, z)}
                                                </td>
                                                <td className="px-6 py-4 text-center bg-blue-100/20 border-r border-blue-200/30">
                                                    <span className="text-sm font-black text-blue-700">{(z.votosPrincipal || 0).toLocaleString()}</span>
                                                </td>

                                                {/* Dynamic Opponent Values */}
                                                {comparisonCands.map(cand => (
                                                    <td key={cand.sq_candidato} className="px-6 py-4 text-center bg-red-50/10 border-r border-red-50/50">
                                                        <span className="text-sm font-black text-red-600/90">
                                                            {(z.oponentVotes[cand.sq_candidato] || 0).toLocaleString()}
                                                        </span>
                                                    </td>
                                                ))}

                                                <td className="px-6 py-4 text-center bg-emerald-50 border-x border-emerald-100/50">
                                                    <div className="flex flex-col items-center gap-1">
                                                        <span className="text-[9px] font-black text-emerald-400 uppercase tracking-widest">Meta de Votos</span>
                                                        <input
                                                            type="text"
                                                            inputMode="numeric"
                                                            value={z.meta || ''}
                                                            onChange={(e) => {
                                                                const val = e.target.value.replace(/[^0-9]/g, '');
                                                                updateMetric(zi, null, 'meta', Number(val));
                                                            }}
                                                            className="w-28 text-center bg-white border-2 border-emerald-200 rounded-xl py-2 text-sm font-black text-emerald-700 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 outline-none transition-all shadow-sm"
                                                        />
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-center bg-emerald-50">
                                                    <div className="flex flex-col items-center gap-1">
                                                        <span className="text-[9px] font-black text-emerald-400 uppercase tracking-widest">Crescimento</span>
                                                        <div className="relative">
                                                            <input
                                                                type="text"
                                                                inputMode="numeric"
                                                                value={z.percent || ''}
                                                                onChange={(e) => {
                                                                    const val = e.target.value.replace(/[^0-9]/g, '');
                                                                    updateMetric(zi, null, 'percent', Number(val));
                                                                }}
                                                                className="w-16 pr-6 text-center bg-white border-2 border-emerald-200 rounded-xl py-2 text-sm font-black text-emerald-700 focus:border-emerald-500 outline-none transition-all shadow-sm"
                                                            />
                                                            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-black text-emerald-400">%</span>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-right print:hidden"></td>
                                            </tr>
                                            {/* Sub-items (Schools) - Only show if zone is expanded AND detailed mode is on */}
                                            {expandedZones.has(z.zona) && strategyLevel === 'school' && z.schools.map((s, si) => (
                                                <tr key={s.schoolId} className="group hover:bg-slate-50/30 transition-colors">
                                                    <td className="px-8 py-3 bg-blue-50/5 border-r border-blue-50/30"></td>
                                                    <td className="px-8 py-3 bg-blue-50/5 border-r border-blue-50/30 border-l-4 border-l-blue-400">
                                                        <div className="flex flex-col">
                                                            <span className="text-xs font-bold text-blue-600/80 truncate max-w-[250px]">{s.schoolName}</span>
                                                            <span className="text-[10px] font-black text-blue-400/60 uppercase tracking-tighter mt-1">{s.bairro}</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-3 bg-blue-50/5 border-r border-blue-50/30">
                                                        {renderLeadershipSelector(zi, si, s)}
                                                    </td>
                                                    <td className="px-6 py-3 text-center bg-blue-50/20 border-r border-blue-100/30">
                                                        <span className="text-sm font-bold text-blue-500">{(s.votosPrincipal || 0).toLocaleString()}</span>
                                                    </td>

                                                    {/* Dynamic Opponent School Values */}
                                                    {comparisonCands.map(cand => (
                                                        <td key={cand.sq_candidato} className="px-6 py-3 text-center bg-red-50/5 border-r border-red-50/30">
                                                            <span className="text-sm font-bold text-red-500/80">
                                                                {(s.oponentVotes[cand.sq_candidato] || 0).toLocaleString()}
                                                            </span>
                                                        </td>
                                                    ))}

                                                    <td className="px-6 py-3 text-center bg-emerald-50/50 border-x border-emerald-100/20">
                                                        <input
                                                            type="text"
                                                            inputMode="numeric"
                                                            value={s.meta || ''}
                                                            onChange={(e) => {
                                                                const val = e.target.value.replace(/[^0-9]/g, '');
                                                                updateMetric(zi, si, 'meta', Number(val));
                                                            }}
                                                            className="w-24 text-center bg-white border-2 border-emerald-100 rounded-lg py-1 text-xs font-black text-emerald-600 focus:border-emerald-500 outline-none transition-all shadow-sm"
                                                        />
                                                    </td>
                                                    <td className="px-6 py-3 text-center bg-emerald-50/50">
                                                        <div className="relative inline-block">
                                                            <input
                                                                type="text"
                                                                inputMode="numeric"
                                                                value={s.percent || ''}
                                                                onChange={(e) => {
                                                                    const val = e.target.value.replace(/[^0-9]/g, '');
                                                                    updateMetric(zi, si, 'percent', Number(val));
                                                                }}
                                                                className="w-16 pr-5 text-center bg-white border-2 border-emerald-100 rounded-lg py-1 text-xs font-black text-emerald-600 focus:border-emerald-500 outline-none transition-all shadow-sm"
                                                            />
                                                            <span className="absolute right-1 top-1/2 -translate-y-1/2 text-[9px] font-black text-emerald-400">%</span>
                                                        </div>
                                                    </td>
                                                    <td className="print:hidden"></td>
                                                </tr>
                                            ))
                                            }
                                        </Fragment>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )
            }

            <style>
                {`
                 @media print {
                     @page { margin: 1cm; size: landscape; }
                     body * { visibility: hidden; }
                     #printable-strategy, #printable-strategy * { visibility: visible; }
                     #printable-strategy { position: absolute; left: 0; top: 0; width: 100%; height: auto !important; overflow: visible !important; }
                     .print\\:hidden { display: none !important; }
                     .print\\:shadow-none { shadow: none !important; }
                     .print\\:border-none { border: none !important; }
                     .print\\:bg-white { background-color: white !important; }
                     input { border: none !important; background: transparent !important; }
                     .scroll-area { overflow: visible !important; }
                     thead { display: table-header-group !important; }
                     tr { page-break-inside: avoid !important; }
                 }
                 `}
            </style>

            {/* Modals */}
            <AnimatePresence>
                {isSelectorOpen && (
                    <PoliticoSelectorModal
                        isOpen={isSelectorOpen}
                        onClose={() => setIsSelectorOpen(false)}
                        contextPolitico={principalCand}
                        onSelect={(selection) => {
                            if (selection.length > 0) {
                                // First selected becomes principal if not set
                                if (!principalCand || principalCand.sq_candidato === 'demo-p') {
                                    setPrincipalCand(normalizePolitico(selection[0]));
                                    // Rest become opponents
                                    if (selection.length > 1) {
                                        setComparisonCands(selection.slice(1).map(normalizePolitico));
                                    }
                                } else {
                                    // All selections become opponents
                                    const newOpponents = selection.map(normalizePolitico).filter(
                                        s => s.sq_candidato !== principalCand.sq_candidato
                                    );
                                    setComparisonCands(prev => {
                                        const combined = [...prev, ...newOpponents];
                                        // Remove duplicates
                                        return combined.filter((item, index, self) =>
                                            index === self.findIndex(t => t.sq_candidato === item.sq_candidato)
                                        );
                                    });
                                }
                            }
                            setIsSelectorOpen(false);
                        }}
                        initialSelected={[principalCand, ...comparisonCands].filter(Boolean) as Politico[]}
                        title="Selecionar Políticos"
                        multiple={true}
                    />
                )}
                {isNameModalOpen && (
                    <CampaignNameModal
                        isOpen={isNameModalOpen}
                        onClose={() => setIsNameModalOpen(false)}
                        onSave={handleSave}
                        isSaving={isSaving}
                        initialName={activeStrategy?.name}
                        initialDescription={activeStrategy?.description}
                    />
                )}
                {isAddingLeader && (
                    <LeadershipSelectorModal
                        isOpen={isAddingLeader !== null}
                        onClose={() => setIsAddingLeader(null)}
                        leaderships={mergedLeaderships}
                        currentLeaders={
                            isAddingLeader.si !== null && isAddingLeader.zi !== undefined && isAddingLeader.zi !== null
                                ? zones[isAddingLeader.zi]?.schools[isAddingLeader.si!]?.leaders || []
                                : (isAddingLeader.zi !== undefined && isAddingLeader.zi !== null)
                                    ? zones[isAddingLeader.zi]?.leaders || []
                                    : []
                        }
                        onSelect={(leader) => {
                            if (!isAddingLeader) return;

                            const newZones = [...zones];

                            if (isAddingLeader.municipio) {
                                // Coordenador municipal (víncula a todas as zonas do município)
                                newZones.forEach((z, idx) => {
                                    if (z.municipio === isAddingLeader.municipio) {
                                        const leaders = z.leaders || [];
                                        if (!leaders.some(l => l.id === leader.id)) {
                                            newZones[idx] = { ...z, leaders: [...leaders, leader] };
                                        }
                                    }
                                });
                            } else if (isAddingLeader.zona && isAddingLeader.schoolId) {
                                // Líder de colégio via tela municipal
                                const zi = newZones.findIndex(z => z.zona === isAddingLeader.zona);
                                if (zi !== -1) {
                                    const si = newZones[zi].schools.findIndex(s => s.schoolId === isAddingLeader.schoolId);
                                    if (si !== -1) {
                                        const school = newZones[zi].schools[si];
                                        const leaders = school.leaders || [];
                                        if (!leaders.some(l => l.id === leader.id)) {
                                            const newSchools = [...newZones[zi].schools];
                                            newSchools[si] = { ...school, leaders: [...leaders, leader] };
                                            newZones[zi] = { ...newZones[zi], schools: newSchools };
                                        }
                                    }
                                }
                            } else if (isAddingLeader.zi !== undefined && isAddingLeader.zi !== null) {
                                assignLeader(isAddingLeader.zi, isAddingLeader.si ?? null, leader);
                                return; // assignLeader already updates state
                            }

                            setZones(newZones);
                            setIsAddingLeader(null);
                        }}
                        onCreateNew={handleCreateLeaderFromModal}
                        isLoading={isLoadingLeaderships}
                    />
                )}
                {isTeamModalOpen && (
                    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
                            onClick={() => setIsTeamModalOpen(false)}
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className="relative w-full max-w-6xl bg-white rounded-[3rem] shadow-2xl border border-slate-100 overflow-hidden flex flex-col h-[90vh]"
                        >
                            {/* Header - Fixed */}
                            <div className="p-10 border-b border-slate-50 bg-slate-50/50 flex justify-between items-center shrink-0">
                                <div>
                                    <div className="flex items-center gap-3 mb-2">
                                        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
                                            <Users size={18} />
                                        </div>
                                        <h3 className="text-3xl font-black text-slate-900 uppercase tracking-tight">Equipe & Performance</h3>
                                    </div>
                                    <p className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em]">Monitoramento em tempo real de cadastros e metas via Hub Gabinete - IA</p>
                                </div>
                                <button
                                    onClick={() => setIsTeamModalOpen(false)}
                                    className="p-4 hover:bg-white rounded-2xl text-slate-300 transition-colors"
                                >
                                    <X size={28} />
                                </button>
                            </div>

                            {/* Content - Scrollable */}
                            <div className="flex-1 overflow-y-auto custom-scrollbar p-10">
                                <div className="space-y-10">
                                    {(() => {
                                        // Collect unique leaders across all zones and schools
                                        const leaderMap = new Map<string, Leadership>();
                                        zones.forEach(z => {
                                            z.leaders?.forEach(l => { if (l.id || l.name) leaderMap.set(l.id || l.name, l); });
                                            z.schools.forEach(s => {
                                                s.leaders?.forEach(l => { if (l.id || l.name) leaderMap.set(l.id || l.name, l); });
                                            });
                                        });

                                        const uniqueLeaders = Array.from(leaderMap.values());

                                        if (uniqueLeaders.length === 0) {
                                            return (
                                                <div className="flex flex-col items-center justify-center py-20 bg-slate-50 rounded-[3rem] border-2 border-dashed border-slate-200">
                                                    <div className="w-20 h-20 bg-white rounded-[2rem] flex items-center justify-center text-slate-300 mb-6 shadow-sm">
                                                        <Users size={40} />
                                                    </div>
                                                    <h4 className="text-lg font-black text-slate-900 uppercase tracking-tight mb-2">Sem Equipe Vinculada</h4>
                                                    <p className="text-slate-400 font-bold text-xs uppercase tracking-widest text-center max-w-sm">
                                                        Vincule lideranças às zonas ou escolas para monitorar a performance individual nesta vista.
                                                    </p>
                                                </div>
                                            );
                                        }

                                        const totalVoters = uniqueLeaders.reduce((acc, l) => acc + (base44Counts[l.id || ''] || base44Counts[l.name.toLowerCase().trim()] || 0), 0);
                                        const totalAtend = uniqueLeaders.reduce((acc, l) => acc + (base44AtendimentoCounts[l.id || ''] || base44AtendimentoCounts[l.name.toLowerCase().trim()] || 0), 0);
                                        const maxVoters = Math.max(...uniqueLeaders.map(l => base44Counts[l.id || ''] || base44Counts[l.name.toLowerCase().trim()] || 0), 1);

                                        return (
                                            <div className="space-y-8">
                                                {/* Stats Grid */}
                                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                                    <div className="p-6 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-[2.5rem] text-white shadow-xl shadow-blue-500/20 relative overflow-hidden group">
                                                        <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:scale-110 transition-transform">
                                                            <Users size={80} />
                                                        </div>
                                                        <div className="relative z-10">
                                                            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center mb-4 backdrop-blur-md">
                                                                <Users size={20} />
                                                            </div>
                                                            <span className="block text-[10px] font-black uppercase tracking-widest opacity-70 mb-1">Membros Ativos</span>
                                                            <span className="text-3xl font-black tracking-tighter">{uniqueLeaders.length}</span>
                                                        </div>
                                                    </div>

                                                    <div className="p-6 bg-white border-2 border-slate-100 rounded-[2.5rem] shadow-xl shadow-slate-200/40 relative overflow-hidden group">
                                                        <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform text-blue-600">
                                                            <Zap size={80} />
                                                        </div>
                                                        <div className="relative z-10">
                                                            <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center mb-4">
                                                                <Zap size={20} className="text-blue-600" />
                                                            </div>
                                                            <span className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Total de Cadastros</span>
                                                            <span className="text-3xl font-black tracking-tighter text-slate-900">{totalVoters}</span>
                                                        </div>
                                                    </div>

                                                    <div className="p-6 bg-white border-2 border-slate-100 rounded-[2.5rem] shadow-xl shadow-slate-200/40 relative overflow-hidden group">
                                                        <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform text-orange-500">
                                                            <MessageCircle size={80} />
                                                        </div>
                                                        <div className="relative z-10">
                                                            <div className="w-10 h-10 bg-orange-50 rounded-xl flex items-center justify-center mb-4">
                                                                <MessageCircle size={20} className="text-orange-500" />
                                                            </div>
                                                            <span className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Total Atendimentos</span>
                                                            <span className="text-3xl font-black tracking-tighter text-slate-900">{totalAtend}</span>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Modern Table Layout */}
                                                <div className="bg-white rounded-[2.5rem] border border-slate-100 overflow-hidden shadow-sm">
                                                    <div className="grid grid-cols-[1fr,150px,250px,120px] px-8 py-5 bg-slate-50/50 border-b border-slate-100">
                                                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Liderança</span>
                                                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 text-center">Tipo / Cargo</span>
                                                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 text-center">Cadastros / Meta</span>
                                                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 text-right">Ações</span>
                                                    </div>

                                                    <div className="divide-y divide-slate-50">
                                                        {uniqueLeaders.map(leader => {
                                                            const vCount = base44Counts[leader.id || ''] || base44Counts[leader.name.toLowerCase().trim()] || 0;
                                                            const aCount = base44AtendimentoCounts[leader.id || ''] || base44AtendimentoCounts[leader.name.toLowerCase().trim()] || 0;
                                                            const meta = base44Metas[leader.id || ''] || base44Metas[leader.name.toLowerCase().trim()] || { cadastros: 0, atendimentos: 0 };
                                                            const vMeta = meta.cadastros || 0;
                                                            const aMeta = meta.atendimentos || 0;

                                                            const perfPercent = vMeta > 0 ? Math.round((vCount / vMeta) * 100) : Math.round((vCount / maxVoters) * 100);

                                                            return (
                                                                <div key={leader.id} className="grid grid-cols-[1fr,150px,250px,120px] px-8 py-6 items-center hover:bg-slate-50/30 transition-colors group">
                                                                    {/* Leader Column */}
                                                                    <div className="flex items-center gap-4">
                                                                        <div className="w-12 h-12 rounded-2xl overflow-hidden border-2 border-white shadow-md shadow-slate-200/50 bg-slate-50 group-hover:scale-105 transition-transform">
                                                                            {(leader.photoUrl || base44Photos[leader.id || ''] || base44Photos[leader.name.toLowerCase().trim()]) ? (
                                                                                <img
                                                                                    src={leader.photoUrl || base44Photos[leader.id || ''] || base44Photos[leader.name.toLowerCase().trim()]}
                                                                                    alt={leader.name}
                                                                                    className="w-full h-full object-cover"
                                                                                />
                                                                            ) : (
                                                                                <div className="w-full h-full flex items-center justify-center text-slate-300">
                                                                                    <User size={20} />
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                        <div className="min-w-0">
                                                                            <h4 className="text-sm font-black text-slate-900 truncate uppercase tracking-tight">{leader.name}</h4>
                                                                            <div className="flex items-center gap-2">
                                                                                <p className="text-[10px] font-bold text-slate-400 truncate">{leader.email || 'Sem e-mail'}</p>
                                                                                {(leader.neighborhood || leader.city) && (
                                                                                    <>
                                                                                        <span className="text-slate-200">|</span>
                                                                                        <div className="flex items-center gap-1">
                                                                                            <span className="text-[9px] font-black text-blue-500 uppercase">{leader.neighborhood}</span>
                                                                                            <a
                                                                                                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${leader.address || ''} ${leader.neighborhood || ''} ${leader.city || ''}`)}`}
                                                                                                target="_blank"
                                                                                                rel="noopener noreferrer"
                                                                                                className="text-blue-400 hover:text-blue-600 transition-colors"
                                                                                                title="Ver localização"
                                                                                            >
                                                                                                <MapPin size={10} />
                                                                                            </a>
                                                                                        </div>
                                                                                    </>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                    </div>

                                                                    {/* Type Column */}
                                                                    <div className="flex flex-col items-center gap-1.5">
                                                                        <span className="px-3 py-1 bg-blue-50 text-blue-600 rounded-lg text-[9px] font-black uppercase tracking-widest border border-blue-100/50 text-center w-full">
                                                                            {leader.role || 'Liderança'}
                                                                        </span>
                                                                        <span className="text-[8px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md uppercase">
                                                                            {leader.type || 'Padrão'}
                                                                        </span>
                                                                    </div>

                                                                    {/* Performance Column */}
                                                                    <div className="px-4">
                                                                        <div className="flex justify-between items-end mb-1.5 px-1 whitespace-nowrap gap-4">
                                                                            <div className="flex flex-col">
                                                                                <span className="text-[8px] font-black text-slate-400 uppercase leading-none mb-1">Cadastros</span>
                                                                                <span className="text-[11px] font-black text-slate-800 uppercase tracking-tight">
                                                                                    {vCount} <span className="text-slate-300">/ {vMeta}</span>
                                                                                </span>
                                                                            </div>
                                                                            <div className="flex flex-col items-end">
                                                                                <span className="text-[8px] font-black text-slate-400 uppercase leading-none mb-1">Atendimentos</span>
                                                                                <span className="text-[11px] font-black text-orange-600 uppercase tracking-tight">
                                                                                    {aCount} <span className="text-slate-300">/ {aMeta}</span>
                                                                                </span>
                                                                            </div>
                                                                        </div>
                                                                        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden border border-slate-50">
                                                                            <motion.div
                                                                                initial={{ width: 0 }}
                                                                                animate={{ width: `${Math.min(perfPercent, 100)}%` }}
                                                                                className={`h-full rounded-full ${perfPercent >= 100 ? 'bg-emerald-500' : perfPercent > 70 ? 'bg-blue-500' : perfPercent > 30 ? 'bg-orange-500' : 'bg-red-400'}`}
                                                                            />
                                                                        </div>
                                                                    </div>

                                                                    {/* Actions Column */}
                                                                    <div className="flex items-center justify-end gap-2">
                                                                        <button
                                                                            onClick={() => setSelectedLeaderDetails(leader)}
                                                                            className="w-9 h-9 bg-white text-slate-400 rounded-xl flex items-center justify-center border border-slate-100 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-all shadow-sm"
                                                                            title="Gerenciar Performance & Metas"
                                                                        >
                                                                            <Target size={16} />
                                                                        </button>
                                                                        {leader.phone && (
                                                                            <a
                                                                                href={`https://wa.me/${leader.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Oi ${leader.name}, vi aqui no painel que precisamos dar um gás nos seus números. Como posso te ajudar?`)}`}
                                                                                target="_blank"
                                                                                rel="noopener noreferrer"
                                                                                className="w-9 h-9 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center border border-emerald-100 hover:bg-emerald-500 hover:text-white transition-all shadow-sm"
                                                                                title="Engajar via WhatsApp"
                                                                            >
                                                                                <MessageCircle size={16} />
                                                                            </a>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })()}
                                </div>
                            </div>

                            <div className="p-8 bg-slate-50/50 border-t border-slate-100 flex justify-between items-center sticky bottom-0 z-10">
                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Sincronizado com Hub Gabinete - IA</p>
                                <button
                                    onClick={() => setIsTeamModalOpen(false)}
                                    className="bg-slate-900 text-white px-8 py-3 rounded-2xl font-black text-[11px] uppercase tracking-widest hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/20"
                                >
                                    Fechar
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}

                <LeadershipActionModal
                    isOpen={!!selectedLeaderDetails}
                    onClose={() => setSelectedLeaderDetails(null)}
                    leader={selectedLeaderDetails}
                    onSuccess={() => {
                        const refreshSummary = async () => {
                            if (profile?.base44AppId && profile?.base44ApiKey) {
                                try {
                                    const { voterCounts, attendanceCounts, photoUrls, metas } = await base44Service.getBase44Summary(profile);
                                    setBase44Counts(voterCounts);
                                    setBase44AtendimentoCounts(attendanceCounts);
                                    setBase44Photos(photoUrls);
                                    setBase44Metas(metas);
                                } catch (e) {
                                    console.error('[Base44] Error refreshing summary data:', e);
                                }
                            }
                        };
                        refreshSummary();
                    }}
                    profile={profile}
                />

                {isGoalModalOpen && (
                    <GoalFormModal
                        isOpen={isGoalModalOpen}
                        onClose={() => setIsGoalModalOpen(false)}
                        onSuccess={() => {
                            setFeedback({
                                isOpen: true,
                                type: 'success',
                                title: 'Meta criada com sucesso!',
                                message: 'Você poderá monitorar o progresso desta meta e o engajamento no módulo de Gestão de Metas.'
                            });
                        }}
                        userId={user?.uid || ''}
                        leaders={leaderships}
                        initialData={goalInitialData}
                    />
                )}

                {feedback && (
                    <FeedbackModal
                        isOpen={feedback.isOpen}
                        onClose={() => setFeedback(null)}
                        type={feedback.type}
                        title={feedback.title}
                        message={feedback.message}
                    />
                )}

                <StrategyOnboardingModal
                    isOpen={isOnboardingOpen}
                    onClose={() => setIsOnboardingOpen(false)}
                    onNewStrategy={(level: 'zone' | 'school') => {
                        setStrategyLevel(level);
                        setActiveStrategy(null);
                        setZones([]);
                        setComparisonCands([]);
                        setExpandedZones(new Set());
                        setIsOnboardingOpen(false);
                    }}
                    onLoadStrategy={(strat: any) => {
                        loadSavedStrategy(strat);
                    }}
                    savedStrategies={savedStrategies}
                />

                <AIStrategyWizard
                    isOpen={isAIWizardOpen}
                    onClose={() => setIsAIWizardOpen(false)}
                    principalCand={principalCand}
                    comparisonCands={comparisonCands}
                    zones={zones}
                />
            </AnimatePresence>
        </div>
    );
};
