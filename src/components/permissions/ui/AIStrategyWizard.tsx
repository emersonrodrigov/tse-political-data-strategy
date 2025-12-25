import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    X,
    Brain,
    TrendingUp,
    Users,
    MapPin,
    Target,
    Zap,
    BarChart3,
    AlertCircle,
    Loader2,
    Send,
    ChevronLeft,
    CheckCircle2,
    MessageCircle,
    Maximize2,
    Minimize2,
    FileSpreadsheet,
    List,
    Calculator,
    Database,
    Bot,
    Scan,
    Cpu,
    Workflow
} from 'lucide-react';
import { chatService } from '../../../services/ia/chatService';
import { PROMPTS } from '../../../services/ia/promptManager';
import { FeedbackModal } from './FeedbackModal';

interface AnalysisTemplate {
    id: string;
    title: string;
    description: string;
    icon: any;
    color: string;
    prompt: string;
    requiresOpponents?: boolean;
    requiresZones?: boolean;
}

interface AIStrategyWizardProps {
    isOpen: boolean;
    onClose: () => void;
    principalCand: any;
    comparisonCands: any[];
    zones: any[];
}

const ANALYSIS_TEMPLATES: AnalysisTemplate[] = [
    {
        id: 'comparative-attack',
        title: 'Comparação com Oponentes',
        description: 'Tabela comparativa de votos por zona e escola',
        icon: BarChart3,
        color: 'blue',
        prompt: `Sua missão é gerar um relatório de COMPARAÇÃO DIRETA DE VOTOS.
        ITENS OBRIGATÓRIOS:
        1. Tabela Comparativa Geral (Você vs Oponentes)
        2. Analise das Zonas com Gap de votos menor que 5%
        3. Lista de Escolas Cruciais onde oponente domina
        4. Recomendações de mobilização em tópicos curtos.`,
        requiresOpponents: true,
        requiresZones: true
    },
    {
        id: 'zone-analysis',
        title: 'Análise por Zona',
        description: 'Tabela de votos e escolas por zona eleitoral',
        icon: MapPin,
        color: 'emerald',
        prompt: `Analise detalhadamente a performance por ZONA ELEITORAL.
        ITENS OBRIGATÓRIOS:
        1. Tabela de Performance por Zona (Votos, % e Meta)
        2. Identificação das 3 melhores e 3 piores seções de cada zona principal
        3. Plano tático em bullets para recuperação de zonas fracas.`,
        requiresZones: true
    },
    {
        id: 'critical-schools',
        title: 'Escolas Críticas',
        description: 'Tabela de escolas com 0 votos e plano de ação',
        icon: AlertCircle,
        color: 'red',
        prompt: `Resgate de áreas de baixa performance.
        ITENS OBRIGATÓRIOS:
        1. Tabela de Escolas com 0 votos mas com alto potencial (votos dos oponentes)
        2. Análise de por que perdemos nestas áreas (suposição baseada em dados)
        3. Cronograma de 7 dias de ações locais em bullets.`,
        requiresOpponents: true,
        requiresZones: true
    },
    {
        id: 'social-media-campaign',
        title: 'Posts Redes Sociais',
        description: 'Posts prontos com números reais',
        icon: Users,
        color: 'purple',
        prompt: `Crie uma CAMPANHA DE REDES SOCIAIS baseada em resultados reais.
        ITENS OBRIGATÓRIOS:
        1. Cards de Vitória (Onde ganhamos)
        2. Cards de Convocaçao (Onde precisamos de apoio)
        3. Mensagens diretas de WhatsApp para coordenadores destas zonas.`,
        requiresZones: true
    },
    {
        id: 'leadership-mobilization',
        title: 'Mobilização Lideranças',
        description: 'Mensagens e metas por líder',
        icon: Target,
        color: 'orange',
        prompt: `Foque na GESTÃO DAS LIDERANÇAS.
        ITENS OBRIGATÓRIOS:
        1. Tabela de metas por Zona Eleitoral
        2. Mensagens prontas para enviar às lideranças locais
        3. Ranking de zonas prioritárias para visita na semana.`,
        requiresZones: true
    },
    {
        id: 'summation-projection',
        title: 'Somatória de Base (Dobradinha)',
        description: 'Projeção de votos somando você e seus aliados',
        icon: Calculator,
        color: 'indigo',
        prompt: PROMPTS.summation,
        requiresOpponents: true,
        requiresZones: true
    },
    {
        id: 'growth-opportunities',
        title: 'Oportunidades',
        description: 'Tabela de zonas/escolas com maior potencial',
        icon: TrendingUp,
        color: 'cyan',
        prompt: `Identifique as OPORTUNIDADES DE CRESCIMENTO (Voto Útil).
        ITENS OBRIGATÓRIOS:
        1. Tabela de zonas onde o 2º e 3º colocado estão próximos
        2. Estratégias de absorção de votos (Planilha tática)
        3. Argumentos chaves para conversão em bullets.`,
        requiresZones: true
    }
];

type Step = 'template' | 'processing' | 'result';

export const AIStrategyWizard = ({
    isOpen,
    onClose,
    principalCand,
    comparisonCands,
    zones
}: AIStrategyWizardProps) => {
    const [currentStep, setCurrentStep] = useState<Step>('template');
    const [showErrorModal, setShowErrorModal] = useState(false);
    const [errorModalConfig, setErrorModalConfig] = useState({ title: '', message: '' });
    const [selectedTemplate, setSelectedTemplate] = useState<AnalysisTemplate | null>(null);
    const [loadingMessage, setLoadingMessage] = useState('');
    const [analysisResult, setAnalysisResult] = useState<string | null>(null);
    const [chatMessages, setChatMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([]);
    const [chatInput, setChatInput] = useState('');
    const [isChatLoading, setIsChatLoading] = useState(false);
    const [isChatExpanded, setIsChatExpanded] = useState(true);

    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [chatMessages]);

    const loadingMessages = [
        'Analisando dados eleitorais...',
        'Processando votos por zona...',
        'Identificando escolas críticas...',
        'Gerando itens estratégicos...',
        'Formatando tabelas de performance...',
        'Finalizando análise resumida...'
    ];

    const handleSelectTemplate = (template: AnalysisTemplate) => {
        setSelectedTemplate(template);
    };

    const handleStartAnalysis = async () => {
        if (!selectedTemplate) return;

        setCurrentStep('processing');
        setAnalysisResult(null);
        setChatMessages([]);

        let messageIndex = 0;
        setLoadingMessage(loadingMessages[0]);
        const messageInterval = setInterval(() => {
            messageIndex = (messageIndex + 1) % loadingMessages.length;
            setLoadingMessage(loadingMessages[messageIndex]);
        }, 2000);

        try {
            // Preparar Contexto Estruturado V2.0 Modular
            const context = {
                bloco_1_perfil: {
                    principal: principalCand?.nm_urna_candidato || principalCand?.name || 'Não identificado',
                    partido: principalCand?.sg_partido || '',
                    uf: principalCand?.sg_uf || '',
                    objetivo: selectedTemplate.title
                },
                bloco_2_tse: {
                    total_votos_principal: zones.reduce((sum, z) => sum + (z.votosPrincipal || 0), 0),
                    ano_eleicao: principalCand?.ano_eleicao || 2024
                },
                bloco_3_estrategia: {
                    oponentes: comparisonCands.map(c => ({
                        nome: c.nm_urna_candidato || c.name || `Oponente ${c.sq_candidato}`,
                        partido: c.sg_partido || '',
                        votos_total: zones.reduce((sum, z) => {
                            const v = z.oponentVotes?.[c.sq_candidato] || 0;
                            return sum + (typeof v === 'number' ? v : 0);
                        }, 0)
                    }))
                },
                bloco_5_geografia: {
                    top_locais_disputa: zones.slice(0, 10).map(z => ({
                        escola: z.escola || z.local || 'Local não mapeado',
                        zona: z.zona,
                        votos_p: z.votosPrincipal,
                        lideranca: z.leaders?.[0]?.name || 'Nenhum'
                    }))
                }
            };

            const fullPrompt = `
                ${selectedTemplate.prompt}
                
                Gere uma análise técnica sênior utilizando Tabelas HTML com design premium para comparativos e Bullets para recomendações táticas. 
                Utilize o ecossistema Hub Gabinete - IA em suas sugestões.
            `;

            const result = await chatService.generateInsight(fullPrompt, { context });

            // Limpeza e processamento do resultado
            let cleanedResult = result
                .replace(/```html/g, '')
                .replace(/```/g, '')
                .trim();

            // Fallback: Se a IA enviar tabelas em Markdown por engano, converter para HTML
            if (cleanedResult.includes('|') && cleanedResult.includes('---')) {
                const rows = cleanedResult.split('\n');
                let inTable = false;
                let htmlTable = '<table class="min-w-full"><thead>';

                cleanedResult = rows.map(row => {
                    if (row.trim().startsWith('|')) {
                        const cols = row.split('|').filter(c => c.trim() !== '');
                        if (row.includes('---')) return ''; // Skip separator

                        const tag = !inTable ? 'th' : 'td';
                        let rowHtml = `<tr>${cols.map(c => `<${tag}>${c.trim()}</${tag}>`).join('')}</tr>`;

                        if (!inTable) {
                            inTable = true;
                            return htmlTable + rowHtml + '</thead><tbody>';
                        }
                        return rowHtml;
                    } else {
                        if (inTable) {
                            inTable = false;
                            return '</tbody></table>' + (row.trim() ? `<p>${row}</p>` : '');
                        }
                        return row.trim() ? `<p>${row}</p>` : '';
                    }
                }).join('\n');

                if (inTable) cleanedResult += '</tbody></table>';
            }

            // Garantir que asteriscos soltos virem quebras de linha/bullets se a IA falhar
            cleanedResult = cleanedResult.replace(/^\* (.*)/gm, '<li>$1</li>');
            if (cleanedResult.includes('<li>') && !cleanedResult.includes('<ul>')) {
                cleanedResult = cleanedResult.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');
            }

            clearInterval(messageInterval);
            setAnalysisResult(cleanedResult);
            setCurrentStep('result');
        } catch (error) {
            clearInterval(messageInterval);
            setErrorModalConfig({
                title: 'Erro na Inteligência',
                message: 'Não conseguimos processar esta análise tática. Por favor, verifique sua conexão ou tente novamente.'
            });
            setShowErrorModal(true);
            setCurrentStep('template');
        }
    };

    const handleExportTables = () => {
        if (!analysisResult) return;

        const parser = new DOMParser();
        const doc = parser.parseFromString(analysisResult, 'text/html');
        const tables = doc.querySelectorAll('table');

        if (tables.length === 0) {
            setErrorModalConfig({
                title: 'Dados Indisponíveis',
                message: 'Não encontramos tabelas estruturadas nesta análise para realizar a exportação.'
            });
            setShowErrorModal(true);
            return;
        }

        tables.forEach((table, index) => {
            let csv: string[] = [];
            const rows = table.querySelectorAll('tr');

            rows.forEach(row => {
                const cols = row.querySelectorAll('td, th');
                const rowData = Array.from(cols).map(col => `"${col.textContent?.replace(/"/g, '""')}"`);
                csv.push(rowData.join(','));
            });

            const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + csv.join("\n");
            const encodedUri = encodeURI(csvContent);
            const link = document.createElement("a");
            link.setAttribute("href", encodedUri);
            link.setAttribute("download", `analise_IA_tabela_${index + 1}.csv`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        });
    };

    const handleSendChatMessage = async () => {
        if (!chatInput.trim() || isChatLoading) return;

        const userMsg = chatInput.trim();
        setChatMessages(prev => [...prev, { role: 'user', text: userMsg }]);
        setChatInput('');
        setIsChatLoading(true);

        try {
            // Re-preparar o contexto para garantir que a IA tenha os mesmos dados seguindo o padrão V2.0
            const dataContext = {
                bloco_1_perfil: {
                    principal: principalCand?.nm_urna_candidato || principalCand?.name || 'Não identificado',
                    objetivo: "Esclarecimento de dúvidas sobre a análise tática gerada"
                },
                bloco_2_tse: {
                    total_votos: zones.reduce((sum, z) => sum + (z.votosPrincipal || 0), 0)
                },
                bloco_3_estrategia: {
                    oponentes: comparisonCands.map(c => ({
                        nome: c.nm_urna_candidato || c.name,
                        votos_total: zones.reduce((sum, z) => sum + (z.oponentVotes?.[c.sq_candidato] || 0), 0)
                    }))
                },
                bloco_historico: {
                    analise_inicial: analysisResult,
                    mensagens_anteriores: chatMessages.slice(-4)
                }
            };

            const chatPrompt = `Responda à pergunta do usuário: "${userMsg}". Utilize o contexto histórico e os dados eleitorais para ser preciso.`;

            const response = await chatService.generateInsight(chatPrompt, { context: dataContext });
            setChatMessages(prev => [...prev, { role: 'assistant', text: response }]);
        } catch (error) {
            setChatMessages(prev => [...prev, { role: 'assistant', text: 'Desculpe, tive um problema ao processar seu cenário. Pode repetir?' }]);
        } finally {
            setIsChatLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
            <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 30 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 30 }}
                className="bg-white w-full max-w-6xl rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-200 h-[90vh] flex flex-col"
            >
                {/* Header Compacto */}
                <div className="bg-slate-900 px-8 py-5">
                    <div className="flex justify-between items-center mb-6">
                        <div className="flex items-center gap-3">
                            <div className="p-2.5 bg-blue-600 rounded-xl text-white">
                                <Brain size={24} />
                            </div>
                            <div>
                                <h3 className="text-xl font-black text-white uppercase tracking-tight">Assistente Estratégico</h3>
                                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">IA Inteligência Eleitoral</p>
                            </div>
                        </div>
                        <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-xl transition-all text-slate-500">
                            <X size={20} />
                        </button>
                    </div>

                    {/* Timeline Profissional */}
                    <div className="flex items-center justify-center max-w-2xl mx-auto relative px-10">
                        <div className="absolute top-[22px] left-0 right-0 h-0.5 bg-slate-800 rounded-full" />
                        <div className="relative flex justify-between w-full">
                            {[
                                { id: 'template', icon: List, label: 'Modelos' },
                                { id: 'processing', icon: Loader2, label: 'Gerando' },
                                { id: 'result', icon: MessageCircle, label: 'Resultado' }
                            ].map((s, idx) => {
                                const isActive = currentStep === s.id;
                                const isCompleted = (currentStep === 'processing' && idx === 0) || (currentStep === 'result' && idx < 2);
                                return (
                                    <div key={s.id} className="flex flex-col items-center gap-2 relative z-10 w-20">
                                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all ${isActive ? 'bg-blue-600 text-white scale-105 shadow-lg' : isCompleted ? 'bg-emerald-500 text-white' : 'bg-slate-800 text-slate-500'}`}>
                                            {isCompleted ? <CheckCircle2 size={18} /> : <s.icon size={18} className={isActive && s.id === 'processing' ? 'animate-spin' : ''} />}
                                        </div>
                                        <span className={`text-[9px] font-black uppercase tracking-widest ${isActive ? 'text-blue-400' : isCompleted ? 'text-emerald-400' : 'text-slate-600'}`}>{s.label}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Área de Conteúdo */}
                <div className="flex-1 overflow-hidden flex flex-col bg-slate-50">
                    <AnimatePresence mode="wait">
                        {currentStep === 'template' && (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 h-full overflow-y-auto">
                                <div className="max-w-5xl mx-auto">
                                    <div className="mb-8 text-center">
                                        <h2 className="text-2xl font-black text-slate-900 uppercase">Selecione uma Análise Tática</h2>
                                        <p className="text-slate-400 font-bold uppercase text-[10px] mt-1">Nossa IA processará os dados e criará itens acionáveis de forma resumida</p>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                                        {ANALYSIS_TEMPLATES.map((t) => {
                                            const isSelected = selectedTemplate?.id === t.id;
                                            return (
                                                <button key={t.id} onClick={() => handleSelectTemplate(t)} className={`group p-6 rounded-[2rem] border-2 text-left transition-all ${isSelected ? 'bg-white border-blue-600 shadow-xl' : 'bg-white border-transparent hover:border-slate-200 shadow-sm'}`}>
                                                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 transition-all ${isSelected ? 'bg-blue-600 text-white' : 'bg-slate-50 text-slate-400 group-hover:bg-slate-900 group-hover:text-white'}`}>
                                                        <t.icon size={24} />
                                                    </div>
                                                    <h4 className="text-base font-black text-slate-900 uppercase tracking-tight mb-1">{t.title}</h4>
                                                    <p className="text-[11px] text-slate-500 font-bold leading-relaxed mb-4">{t.description}</p>

                                                    <div className="flex items-center gap-1.5">
                                                        {t.requiresOpponents && (
                                                            <span className="text-[7px] font-black uppercase tracking-widest bg-rose-50 text-rose-500 px-2.5 py-1 rounded-md border border-rose-100">Oponentes</span>
                                                        )}
                                                        {t.requiresZones && (
                                                            <span className="text-[7px] font-black uppercase tracking-widest bg-emerald-50 text-emerald-500 px-2.5 py-1 rounded-md border border-emerald-100">Dados Zona</span>
                                                        )}
                                                        {!t.requiresOpponents && !t.requiresZones && (
                                                            <span className="text-[7px] font-black uppercase tracking-widest bg-blue-50 text-blue-500 px-2.5 py-1 rounded-md border border-blue-100">Geral</span>
                                                        )}
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {currentStep === 'processing' && (
                            <div className="h-full flex flex-col items-center justify-center p-8 relative overflow-hidden bg-[#020617]">
                                {/* High-Tech Technical Background */}
                                <div className="absolute inset-0">
                                    <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-20" />
                                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-blue-600/10 rounded-full blur-[120px] animate-pulse" />

                                    {/* Scanning laser line */}
                                    <motion.div
                                        animate={{ top: ['0%', '100%', '0%'] }}
                                        transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                                        className="absolute left-0 right-0 h-px bg-blue-500/20 shadow-[0_0_15px_rgba(59,130,246,0.5)] z-0"
                                    />
                                </div>

                                {/* Fábrica de IA Container */}
                                <div className="relative w-full max-w-5xl h-[400px] flex items-center justify-between z-10">

                                    {/* 1. DATA INPUT HUB (Left) */}
                                    <div className="flex flex-col items-center w-48 relative">
                                        <div className="mb-10 flex flex-col items-center">
                                            <div className="p-3 bg-blue-900/40 rounded-2xl border border-blue-500/30 text-blue-400 mb-2">
                                                <Database size={24} />
                                            </div>
                                            <span className="text-[10px] font-black text-blue-400 uppercase tracking-[0.3em]">Data Source</span>
                                        </div>

                                        <div className="relative h-48 w-full">
                                            <AnimatePresence>
                                                {[Database, Users, MapPin, Target, Workflow].map((Icon, i) => (
                                                    <motion.div
                                                        key={`data-packet-${i}`}
                                                        initial={{ x: -50, opacity: 0, scale: 0.5 }}
                                                        animate={{
                                                            x: [0, 400],
                                                            opacity: [0, 1, 1, 0],
                                                            scale: [0.8, 1, 1, 0.5],
                                                            y: [0, -20, 20, 0]
                                                        }}
                                                        transition={{
                                                            duration: 3,
                                                            repeat: Infinity,
                                                            delay: i * 0.6,
                                                            ease: "easeInOut"
                                                        }}
                                                        className="absolute left-0 top-1/2 -translate-y-1/2 p-3 bg-slate-900/80 rounded-xl border border-blue-500/20 text-blue-400 shadow-[0_0_20px_rgba(59,130,246,0.1)] backdrop-blur-md"
                                                    >
                                                        <Icon size={20} />
                                                    </motion.div>
                                                ))}
                                            </AnimatePresence>

                                            {/* Robotic Scanning Arm (Input Side) */}
                                            <motion.div
                                                animate={{
                                                    y: [-40, 40, -40],
                                                    opacity: [0.4, 0.8, 0.4]
                                                }}
                                                transition={{ duration: 4, repeat: Infinity }}
                                                className="absolute left-[80px] top-0 bottom-0 w-1 bg-gradient-to-b from-transparent via-blue-500 to-transparent blur-[2px]"
                                            />
                                        </div>
                                    </div>

                                    {/* 2. QUANTUM AI CORE (Center) */}
                                    <div className="relative flex flex-col items-center justify-center">
                                        {/* Scanner Robot Head */}
                                        <motion.div
                                            animate={{
                                                y: [0, -10, 0],
                                                rotate: [0, 5, -5, 0]
                                            }}
                                            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                                            className="absolute -top-24 p-3 bg-slate-900 rounded-2xl border-2 border-blue-500 text-blue-500 shadow-[0_0_30px_rgba(59,130,246,0.4)] z-30"
                                        >
                                            <Bot size={32} />
                                            {/* Pulse effect */}
                                            <div className="absolute inset-0 bg-blue-500/20 rounded-2xl animate-ping" />
                                        </motion.div>

                                        <div className="relative w-48 h-48 flex items-center justify-center">
                                            {/* Multi-layered orbital rings */}
                                            <motion.div animate={{ rotate: 360 }} transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
                                                className="absolute inset-0 border-2 border-dashed border-blue-500/20 rounded-full" />
                                            <motion.div animate={{ rotate: -360 }} transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                                                className="absolute inset-4 border border-blue-400/30 rounded-full shadow-[inset_0_0_30px_rgba(59,130,246,0.1)]" />
                                            <motion.div animate={{ rotate: 180 }} transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                                                className="absolute inset-8 border-2 border-blue-500/10 rounded-[2rem]" />

                                            {/* Core Brain */}
                                            <motion.div
                                                animate={{ scale: [1, 1.05, 1] }}
                                                transition={{ duration: 2, repeat: Infinity }}
                                                className="relative z-10 w-24 h-24 bg-gradient-to-br from-blue-600 to-indigo-900 rounded-[2.5rem] flex items-center justify-center text-white shadow-[0_0_60px_rgba(37,99,235,0.5)] border border-blue-400/50"
                                            >
                                                <Brain size={48} />
                                                {/* Vertical scan beam over the brain */}
                                                <motion.div
                                                    animate={{ top: ['-20%', '120%'] }}
                                                    transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                                                    className="absolute left-0 right-0 h-4 bg-gradient-to-b from-transparent via-blue-400 to-transparent opacity-50 z-20"
                                                />
                                            </motion.div>

                                            {/* Energy pulses exiting core */}
                                            <motion.div
                                                animate={{
                                                    scale: [1, 1.5],
                                                    opacity: [0.5, 0]
                                                }}
                                                transition={{ duration: 1.5, repeat: Infinity }}
                                                className="absolute inset-0 border-4 border-blue-500/30 rounded-full"
                                            />
                                        </div>

                                        <div className="mt-12 group">
                                            <div className="px-6 py-2.5 bg-blue-600 rounded-full border border-blue-400 shadow-lg shadow-blue-500/20 overflow-hidden relative">
                                                <motion.div
                                                    animate={{ x: ['-100%', '200%'] }}
                                                    transition={{ duration: 2, repeat: Infinity }}
                                                    className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                                                />
                                                <span className="relative z-10 text-[11px] font-black text-white uppercase tracking-widest flex items-center gap-2">
                                                    <Cpu size={14} className="animate-pulse" />
                                                    Quantum Synthesis
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* 3. STRATEGY OUTPUT (Right) */}
                                    <div className="flex flex-col items-center w-48 relative">
                                        <div className="mb-10 flex flex-col items-center">
                                            <div className="p-3 bg-emerald-900/40 rounded-2xl border border-emerald-500/30 text-emerald-400 mb-2">
                                                <Zap size={24} />
                                            </div>
                                            <span className="text-[10px] font-black text-emerald-400 uppercase tracking-[0.3em]">Strategy Output</span>
                                        </div>

                                        <div className="relative h-48 w-full">
                                            <AnimatePresence>
                                                {[BarChart3, FileSpreadsheet, List, TrendingUp, CheckCircle2].map((Icon, i) => (
                                                    <motion.div
                                                        key={`output-packet-${i}`}
                                                        initial={{ x: -100, opacity: 0, scale: 0.5 }}
                                                        animate={{
                                                            x: [0, 150],
                                                            opacity: [0, 1, 1, 0],
                                                            scale: [0.8, 1, 1, 0.8],
                                                            y: [0, 20, -20, 0]
                                                        }}
                                                        transition={{
                                                            duration: 2.5,
                                                            repeat: Infinity,
                                                            delay: i * 0.5 + 1.5,
                                                            ease: "linear"
                                                        }}
                                                        className="absolute left-0 top-1/2 -translate-y-1/2 p-3 bg-slate-900/80 rounded-xl border border-emerald-500/30 text-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.1)] backdrop-blur-md"
                                                    >
                                                        <Icon size={20} />
                                                    </motion.div>
                                                ))}
                                            </AnimatePresence>
                                        </div>
                                    </div>
                                </div>

                                {/* Status Dashboard Footer */}
                                <div className="mt-12 flex flex-col items-center z-20">
                                    <div className="flex gap-8 mb-6">
                                        <div className="flex flex-col items-center">
                                            <span className="text-[8px] font-black text-slate-500 uppercase tracking-[0.2em] mb-1">Process Status</span>
                                            <div className="h-1 w-24 bg-slate-800 rounded-full overflow-hidden">
                                                <motion.div
                                                    animate={{ width: ['0%', '100%'] }}
                                                    transition={{ duration: 10, repeat: Infinity }}
                                                    className="h-full bg-blue-500"
                                                />
                                            </div>
                                        </div>
                                        <div className="flex flex-col items-center">
                                            <span className="text-[8px] font-black text-slate-500 uppercase tracking-[0.2em] mb-1">Neural Load</span>
                                            <div className="h-1 w-24 bg-slate-800 rounded-full overflow-hidden">
                                                <motion.div
                                                    animate={{ width: ['30%', '80%', '40%', '90%'] }}
                                                    transition={{ duration: 4, repeat: Infinity }}
                                                    className="h-full bg-emerald-500"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <motion.div
                                        animate={{ opacity: [0.6, 1, 0.6] }}
                                        transition={{ duration: 1.5, repeat: Infinity }}
                                        className="text-center"
                                    >
                                        <h2 className="text-3xl font-black text-white uppercase tracking-tighter italic scale-y-90">
                                            {loadingMessage.split('...')[0]}
                                        </h2>
                                        <div className="flex items-center justify-center gap-2 mt-2">
                                            <Scan size={12} className="text-blue-500 animate-pulse" />
                                            <p className="text-blue-400 font-bold tracking-[0.3em] text-[10px] uppercase">
                                                Sintetizando Inteligência Digital
                                            </p>
                                        </div>
                                    </motion.div>
                                </div>
                            </div>
                        )}

                        {currentStep === 'result' && (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex h-full relative">
                                {/* Resultado Principal */}
                                <div className={`h-full overflow-y-auto p-10 bg-white border-r border-slate-100 transition-all duration-500 ${isChatExpanded ? 'w-2/3' : 'w-full'}`}>
                                    <div className="max-w-4xl mx-auto">
                                        <div className="flex items-center justify-between mb-8">
                                            <div>
                                                <h2 className="text-2xl font-black text-slate-900 uppercase">Estratégia Sintetizada</h2>
                                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Foco em Itens Acionáveis e Tabelas</p>
                                            </div>
                                            <div className="flex gap-2">
                                                {analysisResult?.includes('<table') && (
                                                    <button onClick={handleExportTables} className="px-4 py-2 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-100 font-bold text-[9px] uppercase hover:bg-emerald-100 flex items-center gap-2">
                                                        <FileSpreadsheet size={14} /> Planilha
                                                    </button>
                                                )}
                                                <button onClick={() => setIsChatExpanded(!isChatExpanded)} className="px-4 py-2 bg-slate-50 text-slate-900 rounded-xl border border-slate-100 font-bold text-[9px] uppercase hover:bg-slate-100 flex items-center gap-2">
                                                    {isChatExpanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                                                    {isChatExpanded ? 'Ocultar Chat' : 'Abrir Consultoria'}
                                                </button>
                                            </div>
                                        </div>

                                        <div className="prose prose-slate prose-sm max-w-none whitespace-pre-line
                                            prose-headings:uppercase prose-headings:text-slate-900 prose-headings:font-black prose-headings:tracking-tighter
                                            prose-h2:border-b-4 prose-h2:border-blue-600 prose-h2:pb-3 prose-h2:mb-8 prose-h2:mt-10
                                            prose-h3:text-blue-500 prose-h3:font-bold prose-h3:mt-8 prose-h3:mb-4
                                            prose-table:w-full prose-table:my-8 prose-table:border-separate prose-table:border-spacing-0 prose-table:border prose-table:rounded-[2rem] prose-table:overflow-hidden prose-table:shadow-2xl prose-table:shadow-blue-500/10
                                            prose-thead:bg-slate-900 prose-thead:text-white
                                            prose-th:px-6 prose-th:py-5 prose-th:text-[11px] prose-th:font-black prose-th:uppercase prose-th:tracking-widest prose-th:text-center
                                            prose-td:px-6 prose-td:py-5 prose-td:font-bold prose-td:text-slate-700 prose-td:text-center prose-td:border-b prose-td:border-slate-100
                                            prose-tr:last:border-0 hover:prose-tr:bg-blue-50/30 transition-colors
                                            prose-strong:text-blue-600 prose-strong:font-black
                                            prose-p:mb-4 prose-p:leading-relaxed
                                            prose-ul:list-none prose-ul:pl-0 prose-ul:space-y-6 prose-ul:my-8
                                            prose-li:bg-white prose-li:p-6 prose-li:rounded-3xl prose-li:border prose-li:border-slate-100 prose-li:shadow-md prose-li:font-bold prose-li:text-slate-600 prose-li:flex prose-li:items-start prose-li:before:content-['⚡'] prose-li:before:mr-4 prose-li:before:text-blue-500 prose-li:before:text-lg">
                                            <div dangerouslySetInnerHTML={{ __html: analysisResult || '' }} />
                                        </div>
                                    </div>
                                </div>

                                {/* Chat Lateral com Expand/Collapse */}
                                <AnimatePresence>
                                    {isChatExpanded && (
                                        <motion.div initial={{ x: 300, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 300, opacity: 0 }} className="w-1/3 flex flex-col bg-slate-50 border-l border-slate-200">
                                            <div className="p-5 border-b border-slate-200 bg-white flex justify-between items-center">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white">
                                                        <MessageCircle size={16} />
                                                    </div>
                                                    <h4 className="text-xs font-black text-slate-900 uppercase">Refinar</h4>
                                                </div>
                                                <button onClick={() => setIsChatExpanded(false)} className="text-slate-400 hover:text-slate-600"><X size={16} /></button>
                                            </div>

                                            <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-4">
                                                {chatMessages.map((m, idx) => (
                                                    <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                                        <div className={`max-w-[90%] p-4 rounded-2xl text-[12px] font-bold leading-snug ${m.role === 'user' ? 'bg-slate-900 text-white rounded-tr-none' : 'bg-white border border-slate-200 text-slate-700 rounded-tl-none shadow-sm'}`}>
                                                            {m.text}
                                                        </div>
                                                    </div>
                                                ))}
                                                {isChatLoading && <div className="flex justify-start"><div className="bg-white p-4 rounded-2xl animate-pulse text-[10px] font-black uppercase text-slate-400">Processando...</div></div>}
                                            </div>

                                            <div className="p-4 bg-white border-t border-slate-200">
                                                <div className="relative">
                                                    <input type="text" value={chatInput} onChange={(e) => setChatInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSendChatMessage()} placeholder="Dúvida estratégica..." className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-3 pl-4 pr-10 text-xs font-bold outline-none focus:border-blue-600 transition-all" />
                                                    <button onClick={handleSendChatMessage} disabled={!chatInput.trim() || isChatLoading} className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-blue-600 text-white rounded-lg"><Send size={14} /></button>
                                                </div>
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Footer Nav */}
                <div className="px-8 py-5 border-t border-slate-100 bg-white flex justify-between items-center">
                    <div className="flex gap-2">
                        {currentStep === 'result' && (
                            <button onClick={() => setCurrentStep('template')} className="flex items-center gap-2 text-slate-400 font-black text-[10px] uppercase tracking-widest hover:text-slate-900"><ChevronLeft size={14} /> Voltar</button>
                        )}
                    </div>
                    <div className="flex gap-3">
                        <button onClick={onClose} className="px-6 py-3 bg-slate-100 text-slate-900 rounded-xl font-black text-[10px] uppercase hover:bg-slate-200">Fechar</button>
                        {currentStep === 'template' && (
                            <button onClick={handleStartAnalysis} disabled={!selectedTemplate} className="px-10 py-3 bg-blue-600 text-white rounded-xl font-black text-[10px] uppercase hover:bg-blue-700 shadow-lg shadow-blue-500/10 flex items-center gap-2">
                                <Zap size={16} /> Gerar Estatégia Sintética
                            </button>
                        )}
                    </div>
                </div>
            </motion.div>
            {/* Modal de Feedback/Erro */}
            <FeedbackModal
                isOpen={showErrorModal}
                onClose={() => setShowErrorModal(false)}
                title={errorModalConfig.title}
                message={errorModalConfig.message}
                type="error"
            />
        </div>
    );
};
