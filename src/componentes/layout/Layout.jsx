import React, { useState, useEffect } from 'react';
import Sidebar from './Sidebar';
import Header from './Header';
import CartDrawer from '../comunes/CartDrawer';
import ChatIAPanel from '../comunes/ChatIAPanel';

export default function Layout({
  children,
  title,
  activeTab,
  setActiveTab,
  pendientesCount,
  onVerPedidos,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [activeTab]);

  return (
    <div className="min-h-screen bg-slate-50 flex relative overflow-x-hidden font-outfit text-slate-800 w-full">
      {/* Ambient background Blobs */}
      <div className="bg-blobs">
        <div className="blob-1"></div>
        <div className="blob-2"></div>
        <div className="blob-3"></div>
      </div>

      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isOpen={sidebarOpen}
        setIsOpen={setSidebarOpen}
        pendientesCount={pendientesCount}
      />

      {/* Main Wrapper */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen relative z-10">
        <Header
          title={title}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          pendientesCount={pendientesCount}
          onVerPedidos={onVerPedidos}
        />

        <main className="p-4 sm:p-8 md:p-10 flex-1 min-w-0">
          {children}
        </main>

        {/* ── Footer ── */}
        <footer className="relative z-10 mt-8 border-t border-white/60 bg-white/40 backdrop-blur-sm px-6 sm:px-10 py-6">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">

            {/* Marca */}
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-400 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-sky-500/20 shrink-0">
                <i className="fas fa-droplet text-sm"></i>
              </div>
              <div>
                <span className="font-black text-slate-800 text-sm tracking-tight">TRIGESTION</span>
                <span className="text-[10px] font-bold text-slate-400 ml-2 uppercase tracking-widest">Sistema de Gestión</span>
              </div>
            </div>

            {/* Centro — Info */}
            <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] font-bold text-slate-400">
              <span className="flex items-center gap-1.5">
                <i className="fas fa-droplet text-sky-400 text-[10px]"></i>
                Agua Purificada
              </span>
              <span className="w-1 h-1 rounded-full bg-slate-300 hidden sm:block"></span>
              <span className="flex items-center gap-1.5">
                <i className="fas fa-shield-halved text-emerald-400 text-[10px]"></i>
                Producción Controlada
              </span>
              <span className="w-1 h-1 rounded-full bg-slate-300 hidden sm:block"></span>
              <span className="flex items-center gap-1.5">
                <i className="fas fa-circle-check text-indigo-400 text-[10px]"></i>
                Sistema Activo
              </span>
            </div>

            {/* Derecha — Copyright */}
            <div className="text-[11px] font-bold text-slate-400 text-center sm:text-right">
              <span>© {new Date().getFullYear()} Trigestion</span>
              <span className="mx-1.5 text-slate-200">·</span>
              <span>Todos los derechos reservados</span>
            </div>
          </div>
        </footer>
      </div>

      {/* Sliding Cart Drawer */}
      <CartDrawer />

      {/* ── Botón flotante IA ── */}
      <button
        onClick={() => setChatOpen((prev) => !prev)}
        title="Asistente IA"
        className={`fixed bottom-6 right-6 z-50 w-14 h-14 rounded-2xl shadow-2xl flex items-center justify-center text-white text-xl transition-all duration-300 hover:scale-110 active:scale-95
          ${chatOpen
            ? 'bg-gradient-to-br from-slate-700 to-slate-900 shadow-slate-900/40 rotate-12'
            : 'bg-gradient-to-br from-violet-600 to-purple-700 shadow-purple-900/50'
          }`}
      >
        <i className={`fas ${chatOpen ? 'fa-xmark' : 'fa-robot'}`}></i>
      </button>

      {/* ── Panel de Chat IA ── */}
      <ChatIAPanel isOpen={chatOpen} onClose={() => setChatOpen(false)} />
    </div>
  );
}
