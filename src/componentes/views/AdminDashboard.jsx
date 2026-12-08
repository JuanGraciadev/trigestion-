import React, { useState, useEffect } from 'react';
import api from '../../servicios/api';
import StatCard from '../comunes/StatCard';
import { useAuth } from '../../contexto/AuthContext';

// ─── Panel de alertas de stock bajo ──────────────────────────────────────────
function PanelAlertasStock({ onNavigate }) {
  const [alertas, setAlertas] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    api.get('/materias-primas/alertas')
      .then((res) => { if (res.ok) setAlertas(res); })
      .catch(() => {})
      .finally(() => setCargando(false));
  }, []);

  if (cargando || !alertas || !alertas.hayAlertas) return null;

  return (
    <div className="space-y-3">
      {alertas.agotados.length > 0 && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 flex items-start gap-4 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center shrink-0">
            <i className="fas fa-circle-xmark text-rose-600 text-lg"></i>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-1">
              <p className="font-black text-rose-700 text-sm">
                {alertas.agotados.length} insumo{alertas.agotados.length > 1 ? 's' : ''} AGOTADO{alertas.agotados.length > 1 ? 'S' : ''} — Compra urgente
              </p>
              <button
                onClick={() => onNavigate('entrada_insumos')}
                className="text-[11px] font-black text-rose-700 bg-rose-100 hover:bg-rose-200 border border-rose-300 px-2.5 py-1 rounded-lg shrink-0 transition-colors"
              >
                Ir a Entrada <i className="fas fa-arrow-right ml-1 text-[10px]"></i>
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {alertas.agotados.map((m) => (
                <span key={m.id_materia_prima} className="text-[11px] font-bold bg-rose-100 text-rose-700 border border-rose-200 px-2 py-0.5 rounded-full">
                  {m.nombre}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
      {alertas.stockBajo.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-4 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
            <i className="fas fa-triangle-exclamation text-amber-600 text-lg"></i>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-1">
              <p className="font-black text-amber-700 text-sm">
                {alertas.stockBajo.length} insumo{alertas.stockBajo.length > 1 ? 's' : ''} bajo el mínimo establecido
              </p>
              <button
                onClick={() => onNavigate('entrada_insumos')}
                className="text-[11px] font-black text-amber-700 bg-amber-100 hover:bg-amber-200 border border-amber-300 px-2.5 py-1 rounded-lg shrink-0 transition-colors"
              >
                Reabastecer <i className="fas fa-arrow-right ml-1 text-[10px]"></i>
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {alertas.stockBajo.map((m) => (
                <span key={m.id_materia_prima} className="text-[11px] font-bold bg-amber-100 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full">
                  {m.nombre} ({m.stock}/{m.stock_minimo} {m.unidad_medida})
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminDashboard({ onNavigate }) {
  const { usuario } = useAuth();
  const [metricas, setMetricas] = useState({
    totalUsuarios: 0,
    ventasTotal: 0,
    totalProductos: 0,
  });

  useEffect(() => {
    async function cargarMetricas() {
      try {
        const [resUsers, resVentas, resProd] = await Promise.allSettled([
          api.get('/usuarios?limit=1'),
          api.get('/ventas?limit=5'),
          api.get('/productos?limit=1'),
        ]);

        const totalU =
          resUsers.status === 'fulfilled' && resUsers.value.ok
            ? resUsers.value.total || 0
            : 0;

        const totalV =
          resVentas.status === 'fulfilled' && resVentas.value.ok && resVentas.value.stats
            ? resVentas.value.stats.total_ingresos || 0
            : 0;

        const totalP =
          resProd.status === 'fulfilled' && resProd.value.ok
            ? resProd.value.kpis?.totalProductos ?? (resProd.value.data?.length || 0)
            : 0;

        setMetricas({
          totalUsuarios: totalU,
          ventasTotal: totalV,
          totalProductos: totalP,
        });
      } catch (err) {
        console.error('Error cargando métricas de dashboard:', err);
      }
    }
    cargarMetricas();
  }, []);

  const modulos = [
    {
      id: 'admin_usuarios',
      title: 'Gestión Usuarios',
      desc: 'Administra roles, accesos y habilitación de usuarios.',
      icon: 'fa-users',
      color: 'indigo',
      badge: 'Control Total',
    },
    {
      id: 'ventas',
      title: 'Ventas y Pedidos',
      desc: 'Supervisa solicitudes web y ventas en punto de venta.',
      icon: 'fa-cart-shopping',
      color: 'sky',
      badge: 'Comercial',
    },
    {
      id: 'productos',
      title: 'Gestión de Productos',
      desc: 'Administra catálogo, presentaciones y precios de venta.',
      icon: 'fa-tint',
      color: 'emerald',
      badge: 'Catálogo',
    },
    {
      id: 'entrada_insumos',
      title: 'Entrada de Insumos',
      desc: 'Registra compras, recepciones y abastecimiento de materia prima.',
      icon: 'fa-truck-ramp-box',
      color: 'emerald',
      badge: 'Abastecimiento',
    },
    {
      id: 'inventario_mp',
      title: 'Inventario MP',
      desc: 'Gráficas de stock, estado de insumos y trazabilidad de movimientos.',
      icon: 'fa-chart-bar',
      color: 'amber',
      badge: 'Almacén',
    },
    {
      id: 'inventario_prod',
      title: 'Productos Terminados',
      desc: 'Stock de agua embotellada lista para despacho.',
      icon: 'fa-cubes',
      color: 'teal',
      badge: 'Logística',
    },
    {
      id: 'reportes',
      title: 'Reportes y Analíticas',
      desc: 'Genera estadísticas, gráficos de ventas y balance.',
      icon: 'fa-file-invoice-dollar',
      color: 'rose',
      badge: 'Estrategia',
    },
  ];

  return (
    <div className="space-y-8 animate-fade font-outfit">
      {/* Welcome Banner */}
      <div className="relative rounded-[2.5rem] overflow-hidden bg-gradient-to-br from-[#090e17] via-slate-900 to-indigo-950 p-8 sm:p-12 text-white shadow-2xl shadow-indigo-950/30 border border-white/10">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -right-20 w-80 h-80 bg-sky-500/20 rounded-full blur-3xl"></div>
          <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-indigo-500/20 rounded-full blur-3xl"></div>
        </div>

        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-sky-400 font-bold text-xs mb-4 backdrop-blur-md">
              <i className="fas fa-shield-halved"></i>
              <span>Panel Maestro • Administrador General</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
              Bienvenido, {usuario?.nombres || 'Administrador'}
            </h1>
            <p className="text-slate-300 text-sm sm:text-base mt-2 max-w-xl font-medium opacity-90">
              Control central de todas las operaciones de Trigestion: planta de purificación, stock, ventas, clientes y usuarios.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={() => onNavigate('ventas')}
              className="px-6 py-3.5 rounded-2xl water-gradient text-white font-black text-sm shadow-xl shadow-sky-500/30 hover:shadow-sky-500/50 transform hover:-translate-y-0.5 transition-all flex items-center gap-2"
            >
              <i className="fas fa-cart-shopping"></i>
              <span>Gestionar Ventas</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatCard
          title="Usuarios Registrados"
          value={metricas.totalUsuarios}
          icon="fa-users"
          color="indigo"
          subtitle="En el Sistema"
        />
        <StatCard
          title="Ventas Totales"
          value={`$${Number(metricas.ventasTotal).toLocaleString('es-CO')}`}
          icon="fa-receipt"
          color="emerald"
          subtitle="Ingresos Acumulados"
        />
        <StatCard
          title="Catálogo Productos"
          value={metricas.totalProductos}
          icon="fa-tint"
          color="sky"
          subtitle="Presentaciones Activas"
        />
        <StatCard
          title="Módulos Activos"
          value="100%"
          icon="fa-circle-check"
          color="rose"
          subtitle="Operatividad"
        />
      </div>

      {/* Alertas de stock bajo */}
      <PanelAlertasStock onNavigate={onNavigate} />

      {/* Quick Operations Matrix */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-black text-slate-800 tracking-tight">
              Módulos y Operaciones Principales
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 font-medium">
              Acceso directo a las áreas de gestión del sistema.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {modulos.map((m) => (
            <button
              key={m.id}
              onClick={() => onNavigate(m.id)}
              className="glass-card rounded-[2rem] p-7 border border-white/80 premium-shadow text-left hover:-translate-y-1.5 transition-all duration-300 group flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-50 to-sky-100 text-sky-600 flex items-center justify-center text-2xl font-black shadow-inner group-hover:scale-110 transition-transform">
                    <i className={`fas ${m.icon}`}></i>
                  </div>
                  <span className="text-[10px] font-black uppercase text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100">
                    {m.badge}
                  </span>
                </div>

                <div>
                  <h3 className="text-lg font-black text-slate-800 group-hover:text-sky-600 transition-colors font-outfit">
                    {m.title}
                  </h3>
                  <p className="text-xs text-slate-400 font-medium mt-1 leading-relaxed">
                    {m.desc}
                  </p>
                </div>
              </div>

              <div className="pt-5 mt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-sky-600 group-hover:translate-x-1 transition-transform">
                <span>Ingresar al módulo</span>
                <i className="fas fa-arrow-right text-[11px]"></i>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
