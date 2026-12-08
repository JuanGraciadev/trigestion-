import React from 'react';
import { useAuth } from '../../contexto/AuthContext';

export default function Sidebar({
  activeTab,
  setActiveTab,
  isOpen,
  setIsOpen,
  pendientesCount = 0,
}) {
  const { rol } = useAuth();

  const navItem = (id, icon, label, badge) => {
    const isActive = activeTab === id;
    const baseCls =
      'flex items-center gap-3 px-4 py-3.5 rounded-xl font-outfit text-sm transition-all relative overflow-hidden group cursor-pointer';
    const activeCls =
      'bg-gradient-to-r from-sky-500 to-indigo-600 text-white shadow-[0_10px_20px_-10px_rgba(14,165,233,0.5)] font-bold border border-sky-400/50 scale-[1.02] transform';
    const inactiveCls =
      'text-slate-400 hover:bg-slate-800/80 hover:text-white border border-transparent font-medium';

    return (
      <button
        key={id}
        onClick={() => {
          setActiveTab(id);
          setIsOpen(false);
        }}
        className={`${baseCls} ${isActive ? activeCls : inactiveCls} w-full text-left`}
      >
        <i
          className={`fas ${icon} text-base transition-colors ${
            isActive ? 'text-white' : 'text-slate-400 group-hover:text-sky-400'
          }`}
        ></i>
        <span className="flex-1 truncate">{label}</span>
        {badge != null && badge > 0 && (
          <span className="bg-rose-500 text-white text-[11px] font-black px-2 py-0.5 rounded-full min-w-[1.3rem] text-center animate-pulse shadow-sm">
            {badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-30 lg:hidden transition-opacity"
          onClick={() => setIsOpen(false)}
        ></div>
      )}

      {/* Sidebar Container */}
      <aside
        className={`w-[280px] shrink-0 bg-[#090e17] text-slate-400 flex flex-col z-40 fixed inset-y-0 left-0 transform transition-transform duration-300 ease-in-out lg:relative lg:translate-x-0 shadow-[10px_0_40px_-15px_rgba(0,0,0,0.5)] border-r border-white/5 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Glow Decals */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-24 -left-24 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 right-0 w-64 h-64 bg-sky-500/5 rounded-full blur-3xl"></div>
        </div>

        <div className="relative z-10 flex flex-col h-full">
          {/* Logo Branding */}
          <div className="h-24 flex items-center px-6 border-b border-white/5 gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 to-indigo-600 flex items-center justify-center text-white text-lg shadow-md shadow-sky-500/20">
              <i className="fas fa-droplet"></i>
            </div>
            <div>
              <div className="text-[10px] font-black text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-indigo-400 tracking-[0.2em] uppercase">
                SISTEMA
              </div>
              <div className="text-xl font-bold text-white tracking-wide font-outfit">
                TRIGESTION
              </div>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="flex-1 overflow-y-auto py-6 px-4 space-y-1.5 custom-scrollbar">
            <div className="px-4 mb-2 text-[11px] font-bold text-slate-500 uppercase tracking-widest">
              Menú Principal
            </div>

            {/* Administrador (Rol 1) */}
            {rol === 1 && (
              <>
                {navItem('admin_dash', 'fa-gauge-high', 'Dashboard General')}
                {navItem('admin_usuarios', 'fa-users', 'Gestión Usuarios')}

                <div className="pt-5 px-4 mb-2 text-[11px] font-bold text-slate-500 uppercase tracking-widest">
                  Operaciones
                </div>
                {navItem('entrada_insumos', 'fa-truck-ramp-box', 'Entrada de Insumos')}
                {navItem('inventario_mp', 'fa-chart-bar', 'Inventario MP')}
                {navItem('lotes', 'fa-box-open', 'Gestión de Lotes')}
                {navItem('categorias', 'fa-tags', 'Categorías')}
                {navItem('productos', 'fa-tint', 'Productos')}
                {navItem('inventario_prod', 'fa-cubes', 'Inventario Productos')}
                {navItem(
                  'ventas',
                  'fa-cart-shopping',
                  'Ventas y Pedidos',
                  pendientesCount
                )}
                {navItem('devoluciones', 'fa-rotate-left', 'Devoluciones')}

                <div className="pt-5 px-4 mb-2 text-[11px] font-bold text-slate-500 uppercase tracking-widest">
                  Análisis
                </div>
                {navItem('reportes', 'fa-file-invoice-dollar', 'Reportes Generales')}

              </>
            )}

            {/* Trabajador (Rol 2) */}
            {rol === 2 && (
              <>
                {navItem('trabajador_dash', 'fa-chart-pie', 'Dashboard')}
                <div className="pt-5 px-4 mb-2 text-[11px] font-bold text-slate-500 uppercase tracking-widest">
                  Operaciones
                </div>
                {navItem('produccion', 'fa-industry', 'Producción')}
                {navItem('entrada_insumos', 'fa-truck-ramp-box', 'Entrada de Insumos')}
                {navItem('inventario_mp', 'fa-chart-bar', 'Inventario MP')}
                {navItem('lotes', 'fa-box-open', 'Gestión de Lotes')}
                {navItem('inventario_prod', 'fa-cubes', 'Inventario Productos')}
              </>
            )}

            {/* Cliente (Rol 3) */}
            {rol === 3 && (
              <>
                {navItem('cliente_dash', 'fa-chart-pie', 'Mi Dashboard')}
                {navItem('catalogo', 'fa-store', 'Catálogo de Productos')}
                {navItem('mis_compras', 'fa-shopping-bag', 'Mis Compras')}
              </>
            )}

            {/* Bottom spacer */}
            <div className="pt-4"></div>
          </nav>
        </div>
      </aside>
    </>
  );
}
