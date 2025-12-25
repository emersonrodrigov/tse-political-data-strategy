import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, ChevronRight } from 'lucide-react';

interface Option {
    value: string;
    label: string;
}

interface SearchableSelectProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
    options: (string | Option)[];
    disabled?: boolean;
    placeholder?: string;
}

export const SearchableSelect = ({ label, value, onChange, options, disabled, placeholder = "Selecione..." }: SearchableSelectProps) => {
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState('');

    const filteredOptions = options.filter((opt: any) => {
        const text = (opt.label || opt).toString().toLowerCase();
        return text.includes(search.toLowerCase());
    });

    const displayValue = options.find((o: any) => (o.value !== undefined ? o.value : o) === value);
    const displayLabel: any = displayValue ? (displayValue as any).label || displayValue : placeholder;

    return (
        <div className="relative flex-1 min-w-[170px]">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2 mb-1 block">{label}</label>
            <div
                className={`w-full bg-slate-50 border-2 border-transparent rounded-xl py-2.5 px-3 text-xs font-bold transition-all cursor-pointer flex items-center justify-between group ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:border-blue-300 hover:bg-white active:scale-[0.98]'}`}
                onClick={() => !disabled && setIsOpen(!isOpen)}
            >
                <span className={`truncate ${value ? 'text-slate-900' : 'text-slate-400'}`}>
                    {displayLabel}
                </span>
                <ChevronRight
                    size={14}
                    className={`transform transition-transform duration-300 text-slate-300 group-hover:text-blue-500 ${isOpen ? 'rotate-90' : ''}`}
                />
            </div>

            <AnimatePresence>
                {isOpen && (
                    <>
                        <div className="fixed inset-0 z-[60]" onClick={() => setIsOpen(false)} />
                        <motion.div
                            initial={{ opacity: 0, y: -4, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -4, scale: 0.98 }}
                            className="absolute z-[70] mt-2 w-full min-w-[200px] bg-white border-2 border-slate-100 rounded-2xl shadow-2xl overflow-hidden"
                        >
                            <div className="p-2 border-b border-slate-50 bg-slate-50/30">
                                <div className="relative flex items-center">
                                    <Search className="absolute left-3 text-slate-400" size={12} />
                                    <input
                                        autoFocus
                                        type="text"
                                        className="w-full bg-white rounded-xl py-2 pl-9 pr-3 text-xs outline-none border-2 border-transparent focus:border-blue-100 transition-all font-bold placeholder:text-slate-300"
                                        placeholder="Pesquisar..."
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        onClick={(e) => e.stopPropagation()}
                                    />
                                </div>
                            </div>
                            <div className="max-h-60 overflow-y-auto custom-scrollbar p-1.5">
                                {filteredOptions.length > 0 ? (
                                    filteredOptions.map((opt: any, idx: number) => {
                                        const val = opt.value !== undefined ? opt.value : opt;
                                        const label = (opt as any).label || opt;
                                        return (
                                            <div
                                                key={`${idx}-${val}`}
                                                className={`px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer mb-0.5 last:mb-0 ${value === val ? 'bg-blue-600 text-white shadow-lg shadow-blue-100' : 'hover:bg-blue-50 text-slate-700 hover:text-blue-600'}`}
                                                onClick={() => {
                                                    onChange(val);
                                                    setIsOpen(false);
                                                    setSearch('');
                                                }}
                                            >
                                                {label}
                                            </div>
                                        );
                                    })
                                ) : (
                                    <div className="p-6 text-center">
                                        <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest italic">Sem resultados</p>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
};
