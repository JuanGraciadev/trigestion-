import React, { useState, useEffect } from 'react';
import api from '../../servicios/api';
import StatCard from '../comunes/StatCard';

export default function ReportesView() {
  const [filtro, setFiltro] = useState('30dias');
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [reporteData, setReporteData] = useState(null);
  const [cargando, setCargando] = useState(true);

  const cargarReporte = async () => {
    setCargando(true);
    try {
      let query = `/reportes?filtro=${filtro}`;
      if (filtro === 'personalizado' && fechaInicio && fechaFin) {
        query += `&fecha_inicio=${fechaInicio}&fecha_fin=${fechaFin}`;
      }
      const res = await api.get(query);
      if (res.ok) {
        setReporteData(res);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarReporte();
  }, [filtro]);

  const kpis = reporteData?.kpis || {
    total_ventas: 0,
    total_pedidos: 0,
    pedidos_completados: 0,
    ticket_promedio: 0,
  };

  const topProductos = reporteData?.topProductos || [];
  const ventasPorDia = reporteData?.ventasPorDia || [];
  const ventasEstado = reporteData?.ventasPorEstado || {};
  const metodoPago = reporteData?.ventasMetodoPago || [];
  const ventasCat = reporteData?.ventasCategoria || [];
  const estadoInv = reporteData?.estadoInventario || null;

  return (
    <div className="space-y-8 animate-fade font-outfit">
      {/* Header & Date Filters */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6">
        <div>
          <div className="inline-block px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-600 font-bold text-xs mb-3 shadow-sm">
            <i className="fas fa-chart-line mr-1.5"></i>Inteligencia de Negocio
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-slate-800 tracking-tight leading-tight">
            Reportes y <span className="premium-gradient-text">Analíticas</span>
          </h1>
          <p className="text-slate-500 mt-2 text-sm sm:text-base font-medium max-w-xl">
            Métricas de facturación, desempeño de ventas, rotación de productos y balance de planta.
          </p>
        </div>

        {/* Date Filter Controls */}
        <div className="flex flex-wrap items-center gap-2 bg-white/80 p-2 rounded-2xl border border-slate-200 shadow-sm">
          {[
            { id: 'hoy', label: 'Hoy' },
            { id: '7dias', label: '7 Días' },
            { id: '30dias', label: '30 Días' },
            { id: 'este_mes', label: 'Este Mes' },
            { id: 'este_ano', label: 'Este Año' },
            { id: 'personalizado', label: 'Personalizado' },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setFiltro(f.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                filtro === f.id
                  ? 'water-gradient text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Custom Date Pickers */}
      {filtro === 'personalizado' && (
        <div className="glass-card rounded-2xl p-4 flex flex-wrap items-center gap-4 border border-slate-200">
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
              Fecha Desde
            </label>
            <input
              type="date"
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
              Fecha Hasta
            </label>
            <input
              type="date"
              value={fechaFin}
              onChange={(e) => setFechaFin(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold"
            />
          </div>
          <button
            onClick={cargarReporte}
            className="mt-4 px-4 py-2 rounded-xl water-gradient text-white text-xs font-bold shadow-md"
          >
            Aplicar Rango
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatCard
          title="Facturación Total"
          value={`$${Number(kpis.total_ventas).toFixed(2)}`}
          icon="fa-coins"
          color="emerald"
          subtitle="Ingresos"
        />
        <StatCard
          title="Total Pedidos"
          value={kpis.total_pedidos}
          icon="fa-receipt"
          color="sky"
          subtitle="Transacciones"
        />
        <StatCard
          title="Pedidos Completados"
          value={kpis.pedidos_completados}
          icon="fa-circle-check"
          color="indigo"
          subtitle="Entregados"
        />
        <StatCard
          title="Ticket Promedio"
          value={`$${Number(kpis.ticket_promedio).toFixed(2)}`}
          icon="fa-calculator"
          color="amber"
          subtitle="Por Pedido"
        />
      </div>

      {cargando ? (
        <div className="py-24 text-center text-slate-400 font-bold">
          <i className="fas fa-spinner fa-spin text-3xl mb-3 text-sky-500"></i>
          <p>Generando analíticas del período...</p>
        </div>
      ) : (
        <>
          {/* Main Visualizations Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Top Productos Más Vendidos */}
            <div className="glass-card rounded-[2rem] p-6 sm:p-8 border border-white/80 premium-shadow lg:col-span-2">
              <h2 className="text-xl font-black text-slate-800 tracking-tight mb-6">
                Top Productos Más Vendidos
              </h2>
              {topProductos.length === 0 ? (
                <div className="py-12 text-center text-slate-400">
                  <p className="font-bold">No hay ventas registradas en este período</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {topProductos.map((p, idx) => {
                    const maxCant = topProductos[0]?.cantidad || 1;
                    const pct = Math.round((p.cantidad / maxCant) * 100);

                    return (
                      <div key={idx} className="space-y-1.5">
                        <div className="flex justify-between items-center text-sm">
                          <span className="font-bold text-slate-800">
                            #{idx + 1} {p.nombre}
                          </span>
                          <span className="font-black text-sky-600">
                            {p.cantidad} unidades (${Number(p.total).toFixed(2)})
                          </span>
                        </div>
                        <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full water-gradient transition-all duration-700"
                            style={{ width: `${pct}%` }}
                          ></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Ventas por Estado */}
            <div className="glass-card rounded-[2rem] p-6 sm:p-8 border border-white/80 premium-shadow">
              <h2 className="text-xl font-black text-slate-800 tracking-tight mb-6">
                Estado de Pedidos
              </h2>
              <div className="space-y-3">
                {[
                  { key: 'Entregado', label: 'Entregados', color: 'emerald', icon: 'fa-check' },
                  { key: 'En Proceso', label: 'En Proceso', color: 'amber', icon: 'fa-truck' },
                  { key: 'Pendiente', label: 'Pendientes', color: 'sky', icon: 'fa-clock' },
                  { key: 'Cancelado', label: 'Cancelados', color: 'rose', icon: 'fa-times' },
                ].map((s) => (
                  <div
                    key={s.key}
                    className="flex justify-between items-center p-3 rounded-xl bg-slate-50/80 border border-slate-100"
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${
                          s.color === 'emerald'
                            ? 'bg-emerald-100 text-emerald-700'
                            : s.color === 'amber'
                            ? 'bg-amber-100 text-amber-700'
                            : s.color === 'sky'
                            ? 'bg-sky-100 text-sky-700'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        <i className={`fas ${s.icon}`}></i>
                      </div>
                      <span className="text-sm font-bold text-slate-700">
                        {s.label}
                      </span>
                    </div>
                    <span className="text-sm font-black text-slate-900">
                      {ventasEstado[s.key] || 0}
                    </span>
                  </div>
                ))}
              </div>

              {/* Métodos de Pago */}
              <div className="pt-6 mt-6 border-t border-slate-100">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">
                  Métodos de Pago
                </h3>
                <div className="space-y-2">
                  {metodoPago.map((m, idx) => (
                    <div
                      key={idx}
                      className="flex justify-between items-center text-xs font-bold"
                    >
                      <span className="text-slate-600">{m.metodo}</span>
                      <span className="text-slate-900 font-black">
                        ${Number(m.total).toFixed(2)} ({m.cantidad})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Inventario & Balance Resumen */}
          {estadoInv && (
            <div className="glass-card rounded-[2rem] p-6 sm:p-8 border border-white/80 premium-shadow">
              <h2 className="text-xl font-black text-slate-800 tracking-tight mb-6">
                Balance de Almacén e Inventarios
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-100">
                  <div className="text-xs font-bold text-sky-600 uppercase">Materia Prima</div>
                  <div className="text-2xl font-black text-slate-800 font-outfit mt-1">
                    {estadoInv.materia_prima?.total_unidades || 0} u.
                  </div>
                  <div className="text-[11px] text-slate-400 font-semibold mt-0.5">
                    Envases en bodega
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-100">
                  <div className="text-xs font-bold text-emerald-600 uppercase">
                    Productos Terminados
                  </div>
                  <div className="text-2xl font-black text-slate-800 font-outfit mt-1">
                    {estadoInv.productos?.total_unidades || 0} u.
                  </div>
                  <div className="text-[11px] text-slate-400 font-semibold mt-0.5">
                    Llenados y disponibles
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-100">
                  <div className="text-xs font-bold text-indigo-600 uppercase">
                    Catálogo Activo
                  </div>
                  <div className="text-2xl font-black text-slate-800 font-outfit mt-1">
                    {estadoInv.productos?.total_catalogo || 0} líneas
                  </div>
                  <div className="text-[11px] text-slate-400 font-semibold mt-0.5">
                    Presentaciones
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-purple-50/70 border border-purple-100">
                  <div className="text-xs font-bold text-purple-600 uppercase">
                    Ventas por Día
                  </div>
                  <div className="text-2xl font-black text-slate-800 font-outfit mt-1">
                    {ventasPorDia.length} días
                  </div>
                  <div className="text-[11px] text-slate-400 font-semibold mt-0.5">
                    Con actividad en el rango
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
