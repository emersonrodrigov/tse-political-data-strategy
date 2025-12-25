import { useState } from 'react';
import {
    signInWithEmailAndPassword,
    signInWithPopup,
    sendPasswordResetEmail
} from 'firebase/auth';
import { auth, googleProvider } from '../../services/firebase/config';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Mail,
    Lock,
    Chrome,
    ArrowRight,
    AlertCircle,
    Loader2,
    Brain,
    ShieldCheck,
    BarChart3,
    Sparkles
} from 'lucide-react';
import logoGabinete from '../../assets/logo-gabinete.png';

export const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [resetSent, setResetSent] = useState(false);
    const [isResetMode, setIsResetMode] = useState(false);

    const handleEmailLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        try {
            await signInWithEmailAndPassword(auth, email, password);
        } catch (err: any) {
            console.error('Login error:', err);
            setError('E-mail ou senha inválidos. Por favor, tente novamente.');
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleLogin = async () => {
        setLoading(true);
        setError(null);
        try {
            await signInWithPopup(auth, googleProvider);
        } catch (err: any) {
            console.error('Google login error:', err);
            setError('Erro ao conectar com o Google. Tente novamente.');
        } finally {
            setLoading(false);
        }
    };

    const handlePasswordReset = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!email) {
            setError('Por favor, informe seu e-mail.');
            return;
        }
        setLoading(true);
        setError(null);
        try {
            await sendPasswordResetEmail(auth, email);
            setResetSent(true);
            setTimeout(() => setIsResetMode(false), 5000);
        } catch (err: any) {
            setError('Erro ao enviar e-mail de recuperação. Verifique o endereço informado.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen bg-slate-50 overflow-hidden font-sans">
            {/* Left Side - Hero/Info (requested to be centralized and not clipped) */}
            <div className="hidden lg:flex lg:w-1/2 relative bg-slate-900 items-center justify-center p-12 overflow-hidden">
                {/* Decorative Gradients */}
                <div className="absolute top-0 left-0 w-full h-full">
                    <div className="absolute top-[-10%] right-[-10%] w-[60%] h-[60%] bg-blue-600/20 blur-[120px] rounded-full" />
                    <div className="absolute bottom-[-10%] left-[-10%] w-[60%] h-[60%] bg-purple-600/20 blur-[120px] rounded-full" />
                </div>

                <div className="relative z-10 max-w-lg w-full">
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8 }}
                    >
                        <img
                            src={logoGabinete}
                            alt="Gabinete.IA"
                            className="w-112 h-auto mb-2 drop-shadow-[0_0_15px_rgba(255,255,255,0.2)]"
                        />

                        <h1 className="text-5xl font-black text-white leading-tight mb-6 uppercase tracking-tight">
                            Estratégia Política <br />
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">
                                Movida a Inteligência
                            </span>
                        </h1>

                        <p className="text-lg text-slate-400 font-medium mb-12 leading-relaxed">
                            A plataforma definitiva para análise de dados eleitorais, gestão de lideranças e inteligência estratégica.
                        </p>

                        <div className="grid grid-cols-2 gap-6">
                            {[
                                { icon: Brain, label: 'IA Estrategista', desc: 'Análises em tempo real' },
                                { icon: BarChart3, label: 'Analytics TSE', desc: 'Dados oficiais integrados' },
                                { icon: ShieldCheck, label: 'Segurança', desc: 'Dados protegidos' },
                                { icon: Sparkles, label: 'Cenários', desc: 'Previsões assertivas' }
                            ].map((feature, idx) => (
                                <motion.div
                                    key={idx}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: 0.5 + (idx * 0.1) }}
                                    className="flex items-start gap-4"
                                >
                                    <div className="p-2 bg-white/10 rounded-lg text-blue-400">
                                        <feature.icon size={20} />
                                    </div>
                                    <div>
                                        <p className="text-sm font-black text-white uppercase tracking-wider">{feature.label}</p>
                                        <p className="text-xs text-slate-500">{feature.desc}</p>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    </motion.div>
                </div>
            </div>

            {/* Right Side - Login Form */}
            <div className="w-full lg:w-1/2 flex items-center justify-center p-8 sm:p-12 md:p-16 lg:p-24 bg-white relative">
                {/* Mobile Logo */}
                <div className="lg:hidden absolute top-12 left-1/2 -translate-x-1/2">
                    <img src={logoGabinete} alt="Gabinete.IA" className="w-64" />
                </div>

                <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="w-full max-w-sm"
                >
                    <div className="mb-10 text-center lg:text-left">
                        <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tighter mb-2">
                            {isResetMode ? 'Recuperar Senha' : 'Bem-vindo de volta'}
                        </h2>
                        <p className="text-slate-500 font-bold text-sm uppercase tracking-widest">
                            {isResetMode
                                ? 'Informe seu e-mail para receber o link'
                                : 'Acesse seu painel estratégico'}
                        </p>
                    </div>

                    <AnimatePresence mode="wait">
                        {error && (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                className="mb-6 p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-center gap-3 text-rose-600"
                            >
                                <AlertCircle size={20} className="shrink-0" />
                                <p className="text-xs font-black uppercase tracking-tight">{error}</p>
                            </motion.div>
                        )}

                        {resetSent && (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className="mb-6 p-4 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-center gap-3 text-emerald-600"
                            >
                                <AlertCircle size={20} className="shrink-0" />
                                <p className="text-xs font-black uppercase tracking-tight">E-mail de recuperação enviado com sucesso!</p>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <form onSubmit={isResetMode ? handlePasswordReset : handleEmailLogin} className="space-y-5">
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">E-mail</label>
                            <div className="relative group">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors" size={20} />
                                <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl py-4 pl-12 pr-4 text-sm font-bold text-slate-900 outline-none focus:border-blue-600 focus:bg-white transition-all"
                                    placeholder="exemplo@gabinete.ia"
                                />
                            </div>
                        </div>

                        {!isResetMode && (
                            <div className="space-y-2">
                                <div className="flex justify-between items-center ml-2 mr-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Senha</label>
                                    <button
                                        type="button"
                                        onClick={() => setIsResetMode(true)}
                                        className="text-[10px] font-black text-blue-600 uppercase tracking-[0.2em] hover:text-blue-700 transition-colors"
                                    >
                                        Esqueceu?
                                    </button>
                                </div>
                                <div className="relative group">
                                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors" size={20} />
                                    <input
                                        type="password"
                                        required
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl py-4 pl-12 pr-4 text-sm font-bold text-slate-900 outline-none focus:border-blue-600 focus:bg-white transition-all"
                                        placeholder="••••••••"
                                    />
                                </div>
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-2xl py-4 font-black text-xs uppercase tracking-widest transition-all shadow-xl shadow-blue-500/20 flex items-center justify-center gap-3 active:scale-[0.98]"
                        >
                            {loading ? (
                                <Loader2 size={18} className="animate-spin" />
                            ) : (
                                <>
                                    <span>{isResetMode ? 'Enviar Link' : 'Entrar na Plataforma'}</span>
                                    {!isResetMode && <ArrowRight size={18} />}
                                </>
                            )}
                        </button>

                        {isResetMode && (
                            <button
                                type="button"
                                onClick={() => setIsResetMode(false)}
                                className="w-full text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] hover:text-slate-600 transition-all text-center"
                            >
                                Voltar para o Login
                            </button>
                        )}
                    </form>

                    {!isResetMode && (
                        <>
                            <div className="my-8 flex items-center gap-4">
                                <div className="flex-1 h-px bg-slate-100" />
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">ou</span>
                                <div className="flex-1 h-px bg-slate-100" />
                            </div>

                            <button
                                onClick={handleGoogleLogin}
                                disabled={loading}
                                className="w-full bg-white border-2 border-slate-100 hover:border-blue-600 text-slate-700 rounded-2xl py-4 font-black text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-3 active:scale-[0.98]"
                            >
                                {loading ? (
                                    <Loader2 size={18} className="animate-spin" />
                                ) : (
                                    <>
                                        <Chrome size={20} className="text-rose-500" />
                                        <span>Entrar com Google</span>
                                    </>
                                )}
                            </button>
                        </>
                    )}

                    <div className="mt-12 text-center">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                            Desenvolvido por <span className="text-slate-900 underline">Gabinete.IA - Company </span>
                        </p>
                    </div>
                </motion.div>
            </div>
        </div>
    );
};
