import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export type FeedbackType = 'success' | 'error' | 'info';

interface FeedbackModalProps {
    isOpen: boolean;
    onClose: () => void;
    type?: FeedbackType;
    title: string;
    message: string;
    buttonText?: string;
}

export const FeedbackModal = ({
    isOpen,
    onClose,
    type = 'success',
    title,
    message,
    buttonText = 'Entendido'
}: FeedbackModalProps) => {

    const getConfig = () => {
        switch (type) {
            case 'success':
                return {
                    icon: <CheckCircle2 size={40} className="text-emerald-500" />,
                    bg: 'bg-emerald-50',
                    border: 'border-emerald-100',
                    button: 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20'
                };
            case 'error':
                return {
                    icon: <AlertCircle size={40} className="text-rose-500" />,
                    bg: 'bg-rose-50',
                    border: 'border-rose-100',
                    button: 'bg-rose-600 hover:bg-rose-700 shadow-rose-500/20'
                };
            default:
                return {
                    icon: <Info size={40} className="text-blue-500" />,
                    bg: 'bg-blue-50',
                    border: 'border-blue-100',
                    button: 'bg-blue-600 hover:bg-blue-700 shadow-blue-500/20'
                };
        }
    };

    const config = getConfig();

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="bg-white w-full max-w-sm rounded-[2.5rem] shadow-2xl border border-slate-100 overflow-hidden relative"
                    >
                        {/* Close button */}
                        <button
                            onClick={onClose}
                            className="absolute top-6 right-6 p-2 hover:bg-slate-50 rounded-xl text-slate-400 transition-colors"
                        >
                            <X size={20} />
                        </button>

                        <div className="p-10 flex flex-col items-center text-center">
                            <div className={`w-20 h-20 ${config.bg} rounded-[2rem] flex items-center justify-center mb-6 border ${config.border}`}>
                                {config.icon}
                            </div>

                            <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight mb-2">
                                {title}
                            </h3>

                            <p className="text-slate-500 text-sm font-medium leading-relaxed mb-8">
                                {message}
                            </p>

                            <button
                                onClick={onClose}
                                className={`w-full py-4 rounded-2xl text-white font-black text-xs uppercase tracking-widest transition-all shadow-xl active:scale-95 ${config.button}`}
                            >
                                {buttonText}
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};
