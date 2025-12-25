import { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Users,
  Map as MapIcon,
  TrendingUp,
  Settings,
  Search,
  MessageSquare,
  ChevronRight,
  User,
  FileText,
  Radar,
  LogOut,
  Bell,
  Menu,
  ChevronLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { PoliticoTable } from './modules/politicos/PoliticoTable';
import { ElectionMap } from './modules/mapa/ElectionMap';
import { ComparisonDashboard } from './modules/estrategia/ComparisonDashboard';
import { MetricsDashboard } from './modules/dashboard/MetricsDashboard';
import { UserManagement } from './modules/admin/UserManagement';
import { LeadershipRadar } from './modules/liderancas/LeadershipRadar';
import ReportsPage from './modules/relatorios/ReportsPage';
import { chatService } from './services/ia/chatService';
import { Login } from './modules/auth';
import { AuthProvider, useAuth } from './services/auth/AuthContext';
import type { Message } from './services/ia/chatService';
import { ProtectedRoute } from './components/permissions/ProtectedRoute';
import { usePermissions } from './hooks/usePermissions';
import { Resource, Action } from './types/permissions';

const SidebarItem = ({ icon: Icon, label, active, onClick, collapsed }: { icon: any, label: string, active: boolean, onClick: () => void, collapsed: boolean }) => (
  <button
    onClick={onClick}
    className={`flex items-center w-full gap-2 px-3 py-2 border-b border-transparent rounded-xl transition-all duration-300 ${active
      ? 'bg-blue-600/10 text-blue-400 border-blue-500/30'
      : 'text-slate-400 hover:bg-white/5 hover:text-white'
      } ${collapsed ? 'justify-center px-0' : ''}`}
    title={collapsed ? label : ''}
  >
    <div className={`p-1.5 rounded-lg transition-colors ${active ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/40' : 'bg-slate-800 text-slate-500 group-hover:text-slate-300'}`}>
      <Icon size={14} />
    </div>
    {!collapsed && (
      <motion.span
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        className={`font-black text-[10px] uppercase tracking-wider transition-all ${active ? 'ml-0.5' : ''}`}
      >
        {label}
      </motion.span>
    )}
    {!collapsed && active && <motion.div layoutId="active" className="ml-auto w-1 h-3 rounded-full bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.8)]" />}
  </button>
);

const SidebarGroup = ({ label, collapsed }: { label: string, collapsed: boolean }) => (
  <div className={`px-4 pt-3 pb-1 ${collapsed ? 'flex justify-center' : ''}`}>
    {collapsed ? (
      <div className="w-4 h-px bg-slate-800" />
    ) : (
      <span className="text-[9px] font-black text-slate-600 uppercase tracking-[0.2em]">{label}</span>
    )}
  </div>
);

import { ProfilePage } from './pages/ProfilePage';
import logoGabinete from './assets/logo-gabinete.png';


function MainApp() {
  const { user, profile, logout } = useAuth();
  const { canAccess } = usePermissions();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: 'model', parts: [{ text: 'Olá! Como posso ajudar com sua estratégia política hoje?' }] }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);

  const handleTabChange = (tab: string) => {
    if (tab === activeTab) return;
    setIsNavigating(true);
    setActiveTab(tab);
    setTimeout(() => setIsNavigating(false), 800);
  };

  // Listen for cross-component tab switching
  useEffect(() => {
    const handleSwitchTab = (e: any) => {
      const { tab } = e.detail;
      if (tab) handleTabChange(tab);
    };
    window.addEventListener('switchTab', handleSwitchTab);
    return () => window.removeEventListener('switchTab', handleSwitchTab);
  }, []);

  if (!user) return <Login />;

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isAsking) return;
    const userMessage: Message = { role: 'user', parts: [{ text: inputValue }] };
    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsAsking(true);

    try {
      // Bloco de Contexto Estruturado V2.0 para Assistente Global
      const context = {
        bloco_1_perfil: {
          nome: profile?.displayName || user?.displayName || 'Usuário',
          role: profile?.role || 'Estrategista',
          modulo_ativo: activeTab,
          objetivo: "Suporte consultivo global via IA"
        },
        bloco_historico: {
          mensagens_anteriores: messages.slice(-4)
        }
      };

      const response = await chatService.generateInsight(inputValue, context);
      setMessages(prev => [...prev, { role: 'model', parts: [{ text: response }] }]);
    } catch {
      setMessages(prev => [...prev, { role: 'model', parts: [{ text: 'Erro ao conectar com a inteligência. Tente novamente.' }] }]);
    } finally {
      setIsAsking(false);
    }
  };

  return (
    <div className="flex h-screen w-screen bg-[#f8fafc] overflow-hidden">
      {/* Sidebar */}
      <motion.aside
        animate={{ width: isSidebarCollapsed ? 80 : 260 }}
        className="bg-[#0f172a] flex flex-col p-4 z-20 shadow-[20px_0_50px_rgba(0,0,0,0.2)] relative"
      >
        <button
          onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          className="absolute -right-3 top-24 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center shadow-lg hover:scale-110 active:scale-95 transition-all z-30"
        >
          {isSidebarCollapsed ? <Menu size={12} /> : <ChevronLeft size={12} />}
        </button>

        <div className={`flex items-center justify-center mb-2 px-0 transition-all duration-500 ${isSidebarCollapsed ? 'scale-75 -mx-4' : '-mx-4'}`}>
          <img
            src={logoGabinete}
            alt="Gabinete.IA"
            className="w-full h-auto max-h-[160px] object-contain drop-shadow-[0_0_20px_rgba(0,217,255,0.4)]"
          />
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto pr-2 scroll-area no-scrollbar">
          <SidebarGroup label="Análise Profissional" collapsed={isSidebarCollapsed} />
          {canAccess(Resource.DASHBOARD) && (
            <SidebarItem
              icon={LayoutDashboard}
              label="Visão Geral"
              active={activeTab === 'dashboard'}
              onClick={() => handleTabChange('dashboard')}
              collapsed={isSidebarCollapsed}
            />
          )}
          {canAccess(Resource.POLITICIANS) && (
            <SidebarItem
              icon={Users}
              label="Base TSE"
              active={activeTab === 'politicians'}
              onClick={() => handleTabChange('politicians')}
              collapsed={isSidebarCollapsed}
            />
          )}
          {canAccess(Resource.MAP) && (
            <SidebarItem
              icon={MapIcon}
              label="Mapa Eleitoral"
              active={activeTab === 'map'}
              onClick={() => handleTabChange('map')}
              collapsed={isSidebarCollapsed}
            />
          )}

          <SidebarGroup label="Inteligências" collapsed={isSidebarCollapsed} />
          {canAccess(Resource.STRATEGY) && (
            <SidebarItem
              icon={TrendingUp}
              label="Estratégia"
              active={activeTab === 'strategy'}
              onClick={() => handleTabChange('strategy')}
              collapsed={isSidebarCollapsed}
            />
          )}
          {canAccess(Resource.GOALS) && (
            <SidebarItem
              icon={Radar}
              label="Radar Lideranças"
              active={activeTab === 'goals'}
              onClick={() => handleTabChange('goals')}
              collapsed={isSidebarCollapsed}
            />
          )}
          {canAccess(Resource.STRATEGY) && (
            <SidebarItem
              icon={FileText}
              label="Relatórios"
              active={activeTab === 'reports'}
              onClick={() => handleTabChange('reports')}
              collapsed={isSidebarCollapsed}
            />
          )}

          <SidebarGroup label="Configuração & Equipe" collapsed={isSidebarCollapsed} />
          {canAccess(Resource.PROFILE) && (
            <SidebarItem
              icon={User}
              label="Meu Perfil"
              active={activeTab === 'profile'}
              onClick={() => handleTabChange('profile')}
              collapsed={isSidebarCollapsed}
            />
          )}
          {canAccess(Resource.ADMIN) && (
            <SidebarItem
              icon={Users}
              label="Gestão de Equipe"
              active={activeTab === 'users'}
              onClick={() => handleTabChange('users')}
              collapsed={isSidebarCollapsed}
            />
          )}
        </nav>

        <div className="mt-auto pt-3 border-t border-slate-800 space-y-2">
          <div className="space-y-0.5">
            <button
              onClick={() => setActiveTab('settings')}
              className={`flex items-center w-full gap-2 px-3 py-1.5 rounded-xl transition-all duration-300 ${activeTab === 'settings' ? 'bg-blue-600/10 text-blue-400' : 'text-slate-400 hover:text-white hover:bg-white/5'} ${isSidebarCollapsed ? 'justify-center px-0' : ''}`}
              title={isSidebarCollapsed ? "Ajustes do Sistema" : ""}
            >
              <div className={`p-1 rounded-lg transition-colors ${activeTab === 'settings' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-500'}`}>
                <Settings size={14} />
              </div>
              {!isSidebarCollapsed && <span className="font-black text-[10px] uppercase tracking-wider">Ajustes</span>}
            </button>

            <button
              onClick={() => logout()}
              className={`flex items-center w-full gap-2 px-3 py-1.5 rounded-xl text-rose-400 hover:bg-rose-400/10 transition-all font-black text-[10px] uppercase tracking-wider ${isSidebarCollapsed ? 'justify-center px-0' : ''}`}
              title={isSidebarCollapsed ? "Deslogar" : ""}
            >
              <div className="p-1 bg-rose-500/10 rounded-lg text-rose-500">
                <LogOut size={14} />
              </div>
              {!isSidebarCollapsed && <span>Sair</span>}
            </button>
          </div>

          {!isSidebarCollapsed ? (
            <div className="flex items-center gap-2.5 px-3 py-2 bg-white/5 rounded-2xl border border-white/5 transition-all">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 p-0.5 shadow-lg group">
                <div className="w-full h-full rounded-[10px] bg-[#0f172a] overflow-hidden flex items-center justify-center">
                  {profile?.foto_url || user?.photoURL ? (
                    <img src={profile?.foto_url || user?.photoURL || ''} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <User size={18} className="text-blue-400" />
                  )}
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[9px] font-black text-white truncate uppercase tracking-tight">{profile?.displayName || user?.displayName || 'Usuário'}</p>
                <div className="flex items-center gap-1">
                  <span className="w-1 h-1 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                  <span className="text-[7px] font-black text-slate-500 uppercase tracking-widest leading-none">Online</span>
                </div>
              </div>
            </div>
          ) : (
            <div
              className="flex justify-center p-0.5 cursor-pointer"
              onClick={() => setActiveTab('profile')}
              title="Ver Perfil"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 p-0.5 shadow-lg">
                <div className="w-full h-full rounded-[10px] bg-[#0f172a] overflow-hidden flex items-center justify-center">
                  {profile?.foto_url || user?.photoURL ? (
                    <img src={profile?.foto_url || user?.photoURL || ''} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <User size={18} className="text-blue-400" />
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </motion.aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col relative min-w-0">
        {/* Header */}
        <header className="h-20 flex items-center justify-between px-10 bg-white/50 backdrop-blur-md border-b border-slate-200 z-10">
          <div className="flex items-center gap-4 bg-white border border-slate-200 px-5 py-3 rounded-2xl text-slate-400 w-[500px] focus-within:border-blue-400 focus-within:ring-4 focus-within:ring-blue-100 transition-all shadow-sm">
            <Search size={20} className="text-slate-300" />
            <input
              type="text"
              placeholder="Pesquisar inteligência de dados..."
              className="bg-transparent border-none outline-none text-sm w-full text-slate-700 font-medium placeholder:text-slate-300"
            />
          </div>

          <div className="flex items-center gap-6">
            <button className="relative p-2 text-slate-400 hover:text-slate-900 transition-colors">
              <Bell size={22} />
              <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-rose-500 text-white text-[8px] font-black rounded-full border-2 border-white flex items-center justify-center">3</span>
            </button>

            <button
              onClick={() => setIsChatOpen(!isChatOpen)}
              className={`flex items-center gap-3 px-5 py-2.5 rounded-2xl border font-bold text-sm transition-all ${isChatOpen ? 'bg-blue-600 border-blue-600 text-white shadow-lg' : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 shadow-sm'}`}
            >
              <MessageSquare size={18} />
              IA Strategist
            </button>

            <div
              className="flex items-center gap-3 pl-6 border-l border-slate-200 cursor-pointer hover:opacity-80 transition-opacity"
              onClick={() => setActiveTab('profile')}
            >
              <div className="text-right hidden sm:block">
                <p className="text-sm font-black text-slate-900 leading-none">{profile?.displayName || user?.displayName || user?.email?.split('@')[0]}</p>
                <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest mt-1">
                  {profile?.role === 'admin' ? 'Administrador' : 'Estrategista Chef'}
                </p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-100 to-indigo-100 overflow-hidden border-2 border-white shadow-md flex items-center justify-center">
                {profile?.foto_url || user?.photoURL ? (
                  <img src={profile?.foto_url || user?.photoURL || ''} alt="" className="w-full h-full object-cover" />
                ) : (
                  <User size={24} className="text-blue-600" />
                )}
              </div>
            </div>
          </div>
        </header >

        {/* Dynamic Content */}
        < div className="flex-1 p-10 scroll-area bg-[#f8fafc]" >
          <AnimatePresence mode="wait">
            {activeTab === 'dashboard' && (
              <ProtectedRoute resource={Resource.DASHBOARD} action={Action.VIEW}>
                <MetricsDashboard key="dashboard" />
              </ProtectedRoute>
            )}
            {activeTab === 'politicians' && (
              <ProtectedRoute resource={Resource.POLITICIANS} action={Action.VIEW}>
                <motion.div key="politicians" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} className="h-full">
                  <PoliticoTable />
                </motion.div>
              </ProtectedRoute>
            )}
            {activeTab === 'map' && (
              <ProtectedRoute resource={Resource.MAP} action={Action.VIEW}>
                <motion.div key="map" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-full">
                  <ElectionMap />
                </motion.div>
              </ProtectedRoute>
            )}
            {activeTab === 'strategy' && (
              <ProtectedRoute resource={Resource.STRATEGY} action={Action.VIEW}>
                <motion.div key="strategy" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="h-full">
                  <ComparisonDashboard />
                </motion.div>
              </ProtectedRoute>
            )}
            {activeTab === 'profile' && (
              <ProtectedRoute resource={Resource.PROFILE} action={Action.VIEW}>
                <div className="h-full" key="profile">
                  <ProfilePage />
                </div>
              </ProtectedRoute>
            )}
            {activeTab === 'goals' && (
              <ProtectedRoute resource={Resource.GOALS} action={Action.VIEW}>
                <motion.div key="goals" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} className="h-full">
                  <LeadershipRadar />
                </motion.div>
              </ProtectedRoute>
            )}
            {activeTab === 'reports' && (
              <ProtectedRoute resource={Resource.STRATEGY} action={Action.VIEW}>
                <motion.div key="reports" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} className="h-full">
                  <ReportsPage />
                </motion.div>
              </ProtectedRoute>
            )}
            {activeTab === 'users' && profile?.role === 'admin' && (
              <motion.div key="users" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-full">
                <UserManagement />
              </motion.div>
            )}
            {activeTab === 'settings' && (
              <motion.div key="settings" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="h-full">
                {profile?.role === 'admin' ? <UserManagement /> : <ProfilePage />}
              </motion.div>
            )}
          </AnimatePresence>
        </div >
      </main >

      {/* IA Chat Drawer */}
      <AnimatePresence>
        {
          isChatOpen && (
            <motion.div
              initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="w-[450px] bg-white h-full flex flex-col z-30 shadow-[-20px_0_60px_rgba(0,0,0,0.05)] border-l border-slate-100"
            >
              <div className="p-8 border-b border-slate-100 flex justify-between items-center">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 border border-blue-100">
                    <MessageSquare size={24} />
                  </div>
                  <div>
                    <h3 className="font-black text-slate-900 text-lg uppercase tracking-tight">Estrategista IA</h3>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Sincronizado</span>
                    </div>
                  </div>
                </div>
                <button onClick={() => setIsChatOpen(false)} className="w-10 h-10 hover:bg-slate-50 rounded-xl flex items-center justify-center text-slate-400 transition-colors">
                  <ChevronRight size={28} />
                </button>
              </div>

              <div className="flex-1 p-8 scroll-area space-y-8">
                {messages.map((msg, idx) => (
                  <motion.div initial={{ opacity: 0, x: msg.role === 'user' ? 10 : -10 }} animate={{ opacity: 1, x: 0 }} key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[90%] p-5 rounded-[1.5rem] text-sm leading-relaxed font-medium shadow-sm ${msg.role === 'user' ? 'bg-blue-600 text-white' : 'bg-slate-50 text-slate-700 border border-slate-100'
                      }`}>
                      {msg.parts[0].text}
                    </div>
                  </motion.div>
                ))}
                {isAsking && (
                  <div className="flex justify-start">
                    <div className="bg-slate-50 p-5 rounded-[1.5rem] flex gap-1.5 items-center">
                      {[0, 1, 2].map(i => <div key={i} className="w-1.5 h-1.5 bg-blue-600/30 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.2}s` }}></div>)}
                    </div>
                  </div>
                )}
              </div>

              <div className="p-8 border-t border-slate-100 bg-white">
                <div className="relative group">
                  <textarea
                    value={inputValue} onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSendMessage())}
                    placeholder="Olá estrategista, quais são os redutos chave hoje?"
                    className="w-full bg-slate-50 border border-slate-100 rounded-[2rem] p-6 pr-16 text-sm outline-none focus:bg-white focus:border-blue-400 transition-all resize-none h-28 font-medium shadow-inner"
                  />
                  <button
                    onClick={handleSendMessage} disabled={!inputValue.trim() || isAsking}
                    className="absolute bottom-6 right-6 p-3 bg-blue-600 rounded-2xl hover:bg-blue-700 transition-all text-white shadow-xl shadow-blue-500/30 disabled:opacity-30 disabled:scale-95 active:scale-90"
                  >
                    <ChevronRight size={24} />
                  </button>
                </div>
              </div>
            </motion.div>
          )
        }
      </AnimatePresence >
      {/* Navigation Loading Overlay */}
      <AnimatePresence>
        {isNavigating && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-slate-400/5 backdrop-blur-[2px] flex items-center justify-center pointer-events-none"
          >
            <motion.div
              initial={{ scale: 0.9, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white/90 backdrop-blur-md px-8 py-5 rounded-[2rem] border border-slate-200/50 shadow-2xl flex items-center gap-5"
            >
              <div className="relative w-6 h-6">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1.2, repeat: Infinity, ease: "linear" }}
                  className="absolute inset-0 border-2 border-blue-100 border-t-blue-600 rounded-full"
                />
              </div>
              <div className="flex flex-col">
                <h3 className="text-slate-900 font-extrabold uppercase tracking-[0.2em] text-[10px]">Sincronizando Módulo</h3>
                <p className="text-blue-600 text-[8px] font-bold uppercase tracking-widest mt-0.5">Hub Gabinete - IA</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div >
  );
}

function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}

export default App;
