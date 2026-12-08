import React, { useState, useEffect } from 'react';
import api from '../../servicios/api';

// ─── Panel de alertas de stock bajo ──────────────────────────────────────────
function PanelAlertasStock({ onNavigate }) {
  const [alertas, setAlertas] = useState(null);

  useEffect(() => {
    api.get('/materias-primas/alertas')
      .then((res) => { if (res.ok) setAlertas(res); })
      .catch(() => {});
  }, []);

  if (!alertas || !alertas.hayAlertas) return null;

  const total = alertas.agotados.length + alertas.stockBajo.length;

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
                {alertas.agotados.length} insumo{alertas.agotados.length > 1 ? 's' : ''} AGOTADO{alertas.agotados.length > 1 ? 'S' : ''} — Requiere compra urgente
              </p>
              <button
                onClick={() => onNavigate('entrada_insumos')}
                className="text-[11px] font-black text-rose-700 bg-rose-100 hover:bg-rose-200 border border-rose-300 px-2.5 py-1 rounded-lg shrink-0 transition-colors"
              >
                Registrar entrada <i className="fas fa-arrow-right ml-1 text-[10px]"></i>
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
                {alertas.stockBajo.length} insumo{alertas.stockBajo.length > 1 ? 's' : ''} con stock bajo del mínimo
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

// ═══════════════════════════════════════════════════════════════════════════════
export default function TrabajadorDashboard({ onNavigate }) {
  const cards = [
    {
      id: 'produccion',
      title: 'Producción',
      desc: 'Registra y finaliza órdenes de producción diaria.',
      icon: 'fa-industry',
      btnColor: 'hover:border-sky-300 hover:shadow-sky-100',
      iconBg: 'group-hover:bg-sky-500 group-hover:text-white',
    },
    {
      id: 'entrada_insumos',
      title: 'Entrada de Insumos',
      desc: 'Registra compras y recepciones de materia prima al almacén.',
      icon: 'fa-truck-ramp-box',
      btnColor: 'hover:border-emerald-300 hover:shadow-emerald-100',
      iconBg: 'group-hover:bg-emerald-500 group-hover:text-white',
    },
    {
      id: 'inventario_mp',
      title: 'Inventario MP',
      desc: 'Consulta gráficas de stock y trazabilidad de insumos.',
      icon: 'fa-chart-bar',
      btnColor: 'hover:border-teal-300 hover:shadow-teal-100',
      iconBg: 'group-hover:bg-teal-500 group-hover:text-white',
    },
    {
      id: 'lotes',
      title: 'Gestión de Lotes',
      desc: 'Registra lotes de botellas y asigna características de envases.',
      icon: 'fa-box-open',
      btnColor: 'hover:border-indigo-300 hover:shadow-indigo-100',
      iconBg: 'group-hover:bg-indigo-500 group-hover:text-white',
    },
    {
      id: 'inventario_prod',
      title: 'Inventario Productos',
      desc: 'Verifica stock terminado y listo para distribución.',
      icon: 'fa-cubes',
      btnColor: 'hover:border-amber-300 hover:shadow-amber-100',
      iconBg: 'group-hover:bg-amber-500 group-hover:text-white',
    },
  ];

  return (
    <div className="space-y-8 animate-fade font-outfit">
      {/* Welcome Banner */}
      <div className="glass-card rounded-[2.5rem] p-8 sm:p-10 border border-white/80 premium-shadow relative overflow-hidden flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="absolute top-0 right-0 -mr-10 -mt-10 w-64 h-64 bg-sky-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="text-center sm:text-left z-10">
          <div className="inline-block px-3 py-1 rounded-full bg-sky-50 border border-sky-100 text-sky-600 font-bold text-xs mb-3 shadow-sm">
            <i className="fas fa-hard-hat mr-1.5"></i>Área Operativa
          </div>
          <h2 className="text-2xl sm:text-4xl font-black text-slate-800 tracking-tight mb-2">
            Panel de Operaciones de <span className="premium-gradient-text">Planta</span>
          </h2>
          <p className="text-slate-500 text-sm sm:text-base font-medium max-w-xl">
            Gestiona producción, materia prima y control de inventario desde aquí.
          </p>
        </div>
        <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-br from-sky-400 to-indigo-600 text-white rounded-3xl flex items-center justify-center text-3xl shadow-lg shadow-sky-500/20 z-10 shrink-0">
          <i className="fas fa-flask"></i>
        </div>
      </div>

      {/* Alertas de stock */}
      <PanelAlertasStock onNavigate={onNavigate} />

      {/* Quick Action Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {cards.map((c) => (
          <button
            key={c.id}
            onClick={() => onNavigate(c.id)}
            className={`glass-card rounded-[2rem] p-8 border border-white/80 premium-shadow transition-all duration-300 group flex flex-col items-center text-center hover:-translate-y-2 ${c.btnColor}`}
          >
            <div
              className={`w-16 h-16 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center text-2xl font-bold mb-5 transition-all shadow-inner ${c.iconBg}`}
            >
              <i className={`fas ${c.icon}`}></i>
            </div>
            <h3 className="text-xl font-black text-slate-800 mb-2 font-outfit">
              {c.title}
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 font-medium">
              {c.desc}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}
