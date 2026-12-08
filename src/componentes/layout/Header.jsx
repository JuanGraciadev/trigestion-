import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../contexto/AuthContext';
import { useCart } from '../../contexto/CartContext';
import { alertaInfo } from '../../servicios/notificaciones';

export default function Header({
  title = 'Dashboard',
  onToggleSidebar,
  pendientesCount = 0,
  onVerPedidos,
}) {
  const { usuario, esCliente, cerrarSesion, rol } = useAuth();
  const { totalItems, toggleDrawer } = useCart();
  const nombreCompleto = usuario?.nombres || 'Usuario';
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const [solicitudesPendientes, setSolicitudesPendientes] = useState(0);

  const rolLabel = rol === 1 ? 'Administrador' : rol === 2 ? 'Trabajador' : 'Cliente';

  // Cerrar dropdown al hacer clic fuera
  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Pollear solicitudes pendientes cada 30s para admin y trabajador
  useEffect(() => {
    if (rol !== 1 && rol !== 2) return;
    const fetchSolicitudes = async () => {
      try {
        const res = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/solicitudes-devolucion`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
        const data = await res.json();
        if (data.ok) setSolicitudesPendientes(data.noLeidas || 0);
      } catch {/* silencioso */}
    };
    fetchSolicitudes();
    const interval = setInterval(fetchSolicitudes, 30000);
    return () => clearInterval(interval);
  }, [rol]);

  const handleBellClick = () => {
    if (window.Swal) {
      if (pendientesCount > 0) {
        window.Swal.fire({
          icon: 'info',
          title: '📦 Pedidos Pendientes',
          html: `<strong style="color:#4f46e5;font-size:2.2rem">${pendientesCount}</strong><br><span style="color:#64748b;font-weight:500;">pedidos esperan tu atención.</span>`,
          confirmButtonColor: '#4f46e5',
          confirmButtonText: '<i class="fas fa-cart-shopping mr-2"></i>Ver Pedidos',
          showCancelButton: true,
          cancelButtonText: 'Cerrar',
          cancelButtonColor: '#94a3b8',
          customClass: {
            popup: 'rounded-[2rem] shadow-2xl border border-slate-100 font-outfit',
            confirmButton: 'rounded-xl',
            cancelButton: 'rounded-xl',
          },
        }).then((result) => {
          if (result.isConfirmed && onVerPedidos) {
            onVerPedidos();
          }
        });
      } else {
        window.Swal.fire({
          icon: 'success',
          title: 'Todo al día',
          text: 'No tienes pedidos pendientes por revisar.',
          confirmButtonColor: '#10b981',
          confirmButtonText: 'Genial',
          customClass: {
            popup: 'rounded-[2rem] shadow-2xl border border-slate-100 font-outfit',
            confirmButton: 'rounded-xl',
          },
        });
      }
    } else {
      alertaInfo('Pedidos Pendientes', `Tienes ${pendientesCount} pedido(s) pendiente(s).`);
    }
  };

  return (
    <header className="h-20 sm:h-24 glass-panel px-4 sm:px-8 flex items-center justify-between sticky top-0 z-20 gap-3">
      {/* Left: Mobile Toggle & Page Title */}
      <div className="flex items-center gap-3 sm:gap-4 flex-1 min-w-0">
        <button
          onClick={onToggleSidebar}
          className="lg:hidden shrink-0 w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-indigo-600 hover:border-indigo-300 hover:shadow-md transition-all flex items-center justify-center focus:outline-none"
        >
          <i className="fas fa-bars text-lg"></i>
        </button>
        <div className="min-w-0">
          <h1 className="text-lg sm:text-2xl font-black text-slate-800 tracking-tight font-outfit truncate">
            {title}
          </h1>
          <p className="text-xs text-slate-400 font-medium hidden sm:block">
            Bienvenido al panel de control de Trigestion!
          </p>
        </div>
      </div>

      {/* Right: Actions, Bell, Cart, User Profile */}
      <div className="flex items-center gap-3 sm:gap-5">
        {/* Floating Cart for Client */}
        {esCliente && (
          <button
            onClick={toggleDrawer}
            className="w-11 h-11 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-sky-600 hover:border-sky-300 hover:shadow-lg transition-all relative flex items-center justify-center"
            title="Ver carrito de compras"
          >
            <i className="fas fa-shopping-cart text-[17px]"></i>
            {totalItems > 0 && (
              <span className="absolute -top-1 -right-1 bg-gradient-to-r from-sky-500 to-indigo-600 text-white text-[10px] font-black rounded-full min-w-[20px] h-[20px] flex items-center justify-center border-2 border-white shadow-sm animate-pulse">
                {totalItems}
              </span>
            )}
          </button>
        )}

        {/* Bell Notifications */}
        <button
          onClick={handleBellClick}
          className="w-11 h-11 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-indigo-600 hover:border-indigo-300 hover:shadow-lg transition-all relative flex items-center justify-center"
          title={
            pendientesCount > 0
              ? `${pendientesCount} pedido(s) pendiente(s)`
              : solicitudesPendientes > 0
              ? `${solicitudesPendientes} solicitud(es) de devolución`
              : 'Sin notificaciones'
          }
        >
          <i className="fas fa-bell text-[17px]"></i>
          {pendientesCount > 0 ? (
            <span className="absolute -top-1 -right-1 bg-gradient-to-r from-rose-500 to-red-600 text-white text-[10px] font-black rounded-full min-w-[20px] h-[20px] flex items-center justify-center border-2 border-white shadow-sm animate-pulse">
              {pendientesCount}
            </span>
          ) : solicitudesPendientes > 0 ? (
            <span className="absolute -top-1 -right-1 bg-gradient-to-r from-violet-500 to-purple-600 text-white text-[10px] font-black rounded-full min-w-[20px] h-[20px] flex items-center justify-center border-2 border-white shadow-sm animate-pulse">
              {solicitudesPendientes}
            </span>
          ) : (
            <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-slate-300 rounded-full border border-white"></span>
          )}
        </button>

        <div className="h-9 w-[1px] bg-slate-200 hidden sm:block"></div>

        {/* User Profile Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen((prev) => !prev)}
            className="flex items-center gap-3 rounded-2xl px-2 py-1.5 hover:bg-slate-100 transition-all cursor-pointer select-none"
          >
            <div className="text-right hidden sm:block">
              <div className="text-sm font-bold text-slate-800 font-outfit truncate max-w-[140px]">
                {nombreCompleto}
              </div>
              <div className="text-[11px] text-emerald-500 font-bold tracking-wide uppercase flex items-center justify-end gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                Online
              </div>
            </div>
            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-indigo-50 to-indigo-100 flex items-center justify-center text-indigo-600 text-base font-bold shadow-sm border border-indigo-200/50">
              <i className="fas fa-user-tie"></i>
            </div>
            <i className={`fas fa-chevron-down text-[10px] text-slate-400 transition-transform duration-200 hidden sm:block ${dropdownOpen ? 'rotate-180' : ''}`}></i>
          </button>

          {/* Dropdown panel */}
          {dropdownOpen && (
            <div className="absolute right-0 top-[calc(100%+0.5rem)] w-56 bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden z-50 animate-fade">
              {/* User info */}
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-100">
                <p className="text-sm font-bold text-slate-800 truncate">{nombreCompleto}</p>
                <p className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider mt-0.5">{rolLabel}</p>
              </div>
              {/* Cerrar sesión */}
              <button
                onClick={() => { setDropdownOpen(false); cerrarSesion(); }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm font-bold text-rose-500 hover:bg-rose-50 transition-all"
              >
                <i className="fas fa-right-from-bracket text-sm"></i>
                <span>Cerrar Sesión</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
