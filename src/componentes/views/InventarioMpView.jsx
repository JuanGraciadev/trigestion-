import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import api from '../../servicios/api';
import StatCard from '../comunes/StatCard';

// ─── Bar Chart via Chart.js CDN ───────────────────────────────────────────────
function BarChart({ data, labels }) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);

  useEffect(() => {
    if (!canvasRef.current || !data.length) return;
    const Chart = window.Chart;
    if (!Chart) return;
    if (chartRef.current) chartRef.current.destroy();
    chartRef.current = new Chart(canvasRef.current, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Existencias',
            data,
            backgroundColor: labels.map((_, i) =>
              `hsla(${160 + i * 35}, 68%, 55%, 0.8)`
            ),
            borderRadius: 10,
            borderSkipped: false,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0f172a',
            titleColor: '#94a3b8',
            bodyColor: '#fff',
            padding: 10,
            cornerRadius: 10,
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { font: { family: 'Outfit', weight: '700', size: 11 }, color: '#94a3b8' },
          },
          y: {
            grid: { color: 'rgba(148,163,184,0.08)' },
            ticks: { font: { family: 'Outfit', weight: '600', size: 11 }, color: '#94a3b8' },
          },
        },
      },
    });
    return () => {
      if (chartRef.current) chartRef.current.destroy();
    };
  }, [data, labels]);

  return <canvas ref={canvasRef} />;
}

// ─── Línea de alerta de stock bajo ────────────────────────────────────────────
function BannerAlertasStock({ kpis }) {
  if (kpis.sinStock === 0 && kpis.stockBajo === 0) return null;
  return (
    <div className="flex flex-wrap gap-3">
      {kpis.sinStock > 0 && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-rose-50 border border-rose-200 shadow-sm">
          <i className="fas fa-circle-xmark text-rose-500"></i>
          <span className="text-xs font-black text-rose-700">
            {kpis.sinStock} insumo{kpis.sinStock > 1 ? 's' : ''} AGOTADO{kpis.sinStock > 1 ? 'S' : ''}
          </span>
        </div>
      )}
      {kpis.stockBajo > 0 && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-amber-50 border border-amber-200 shadow-sm">
          <i className="fas fa-triangle-exclamation text-amber-500"></i>
          <span className="text-xs font-black text-amber-700">
            {kpis.stockBajo} insumo{kpis.stockBajo > 1 ? 's' : ''} bajo el mínimo
          </span>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
export default function InventarioMpView() {
  const [tabActiva, setTabActiva] = useState('resumen'); // 'resumen' | 'movimientos'

  // Datos materias primas
  const [materias, setMaterias] = useState([]);
  const [kpisMP, setKpisMP] = useState({ totalItems: 0, sinStock: 0, stockBajo: 0, totalUnidades: 0 });
  const [cargandoMP, setCargandoMP] = useState(true);

  // Movimientos
  const [movimientos, setMovimientos] = useState([]);
  const [cargandoMovs, setCargandoMovs] = useState(false);
  const [filtroOrigen, setFiltroOrigen] = useState('');
  const [filtroTipo, setFiltroTipo] = useState('');

  // Cargar catálogo para KPIs y gráfico
  const cargarMateriasPrimas = useCallback(async () => {
    setCargandoMP(true);
    try {
      const res = await api.get('/materias-primas?limit=200');
      if (res.ok) {
        setMaterias(res.data || []);
        if (res.kpis) setKpisMP(res.kpis);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCargandoMP(false);
    }
  }, []);

  // Cargar movimientos
  const cargarMovimientos = useCallback(async () => {
    setCargandoMovs(true);
    try {
      const params = new URLSearchParams({ tipo_recurso: 'MATERIA_PRIMA', limit: '150' });
      if (filtroOrigen) params.set('origen', filtroOrigen);
      if (filtroTipo) params.set('tipo_movimiento', filtroTipo);
      const res = await api.get(`/movimientos-inventario?${params.toString()}`);
      if (res.ok) setMovimientos(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setCargandoMovs(false);
    }
  }, [filtroOrigen, filtroTipo]);

  useEffect(() => {
    cargarMateriasPrimas();
  }, [cargarMateriasPrimas]);

  useEffect(() => {
    if (tabActiva === 'movimientos') {
      cargarMovimientos();
    }
  }, [tabActiva, cargarMovimientos]);

  // Datos para el gráfico — top 8 por stock disponible
  const chartData = useMemo(() => {
    const list = [...materias].sort((a, b) => (b.stock || 0) - (a.stock || 0)).slice(0, 8);
    return {
      labels: list.map((m) => (m.nombre.length > 14 ? m.nombre.slice(0, 14) + '…' : m.nombre)),
      data: list.map((m) => m.stock || 0),
    };
  }, [materias]);

  // Materias con stock crítico o bajo para el listado de estado
  const materiasAlerta = useMemo(
    () => materias.filter((m) => (m.stock || 0) <= (m.stock_minimo || 10)),
    [materias]
  );

  return (
    <div className="space-y-8 animate-fade font-outfit">
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div>
        <div className="inline-block px-3 py-1 rounded-full bg-sky-50 border border-sky-100 text-sky-600 font-bold text-xs mb-3 shadow-sm">
          <i className="fas fa-chart-bar mr-1.5" />
          Análisis y Trazabilidad
        </div>
        <h1 className="text-3xl sm:text-5xl font-black text-slate-800 tracking-tight leading-tight">
          Inventario de <span className="premium-gradient-text">Materia Prima</span>
        </h1>
        <p className="text-slate-500 mt-2 text-sm sm:text-base font-medium max-w-xl">
          Visualiza el estado de stock, gráficas de existencias y el historial completo de movimientos de insumos.
        </p>
      </div>

      {/* ── KPI Cards ──────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatCard
          title="Total Insumos"
          value={kpisMP.totalItems}
          icon="fa-box"
          color="emerald"
          subtitle="Tipos de insumo"
        />
        <StatCard
          title="Unidades en Bodega"
          value={kpisMP.totalUnidades}
          icon="fa-cubes-stacked"
          color="sky"
          subtitle="Stock disponible"
        />
        <StatCard
          title="Stock Bajo Mínimo"
          value={kpisMP.stockBajo}
          icon="fa-triangle-exclamation"
          color="amber"
          subtitle="Requieren compra"
        />
        <StatCard
          title="Agotados"
          value={kpisMP.sinStock}
          icon="fa-circle-xmark"
          color="rose"
          subtitle="Sin existencias"
        />
      </div>

      {/* ── Alertas de stock ───────────────────────────────────────────────── */}
      {!cargandoMP && <BannerAlertasStock kpis={kpisMP} />}

      {/* ── Pestañas ───────────────────────────────────────────────────────── */}
      <div className="flex border-b border-slate-200 gap-6 text-sm font-bold">
        <button
          onClick={() => setTabActiva('resumen')}
          className={`pb-3 flex items-center gap-2 border-b-2 transition-all ${
            tabActiva === 'resumen'
              ? 'border-sky-600 text-sky-600'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <i className="fas fa-chart-bar"></i>
          <span>Resumen y Gráficas</span>
        </button>
        <button
          onClick={() => setTabActiva('movimientos')}
          className={`pb-3 flex items-center gap-2 border-b-2 transition-all ${
            tabActiva === 'movimientos'
              ? 'border-sky-600 text-sky-600'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <i className="fas fa-clock-rotate-left"></i>
          <span>Historial de Movimientos</span>
        </button>
      </div>

      {/* ══ TAB 1: RESUMEN Y GRÁFICAS ══════════════════════════════════════════ */}
      {tabActiva === 'resumen' && (
        <div className="space-y-6">
          {/* Gráfico de barras */}
          <div className="glass-card rounded-[2rem] p-6 sm:p-8 border border-white/80 premium-shadow">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-black text-slate-800 text-base">
                Top Disponibilidad — Existencias por Insumo
              </h3>
              <span className="text-xs font-bold text-slate-400">Unidades en stock</span>
            </div>
            {cargandoMP ? (
              <div className="h-64 flex items-center justify-center text-slate-400 font-bold">
                <i className="fas fa-spinner fa-spin text-2xl mr-2 text-sky-500"></i>
                Cargando...
              </div>
            ) : materias.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-slate-400 font-bold text-sm">
                No hay insumos registrados.
              </div>
            ) : (
              <div className="h-64">
                <BarChart data={chartData.data} labels={chartData.labels} />
              </div>
            )}
          </div>

          {/* Tabla de estado de insumos */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Insumos con alerta */}
            <div className="glass-card rounded-[2rem] p-6 border border-white/80 premium-shadow">
              <h3 className="font-black text-slate-800 text-sm mb-4 flex items-center gap-2">
                <i className="fas fa-triangle-exclamation text-amber-500"></i>
                Insumos en Alerta de Stock
                {materiasAlerta.length > 0 && (
                  <span className="ml-auto bg-amber-100 text-amber-700 text-[11px] font-black px-2 py-0.5 rounded-full">
                    {materiasAlerta.length}
                  </span>
                )}
              </h3>
              {cargandoMP ? (
                <p className="text-xs text-slate-400 font-bold">Cargando...</p>
              ) : materiasAlerta.length === 0 ? (
                <div className="text-center py-8">
                  <i className="fas fa-circle-check text-emerald-400 text-3xl mb-2"></i>
                  <p className="text-sm font-bold text-emerald-600">Todos los insumos tienen stock suficiente</p>
                </div>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto custom-scrollbar">
                  {materiasAlerta.map((m) => {
                    const agotado = (m.stock || 0) <= 0;
                    return (
                      <div
                        key={m.id_materia_prima}
                        className={`flex items-center justify-between p-3 rounded-xl text-xs font-bold ${
                          agotado
                            ? 'bg-rose-50 border border-rose-200 text-rose-800'
                            : 'bg-amber-50 border border-amber-200 text-amber-800'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <i
                            className={`fas ${agotado ? 'fa-circle-xmark text-rose-500' : 'fa-triangle-exclamation text-amber-500'}`}
                          />
                          <span className="truncate max-w-[160px]">{m.nombre}</span>
                        </div>
                        <span className="font-black shrink-0">
                          {m.stock}/{m.stock_minimo} {m.unidad_medida}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Distribución de estado */}
            <div className="glass-card rounded-[2rem] p-6 border border-white/80 premium-shadow">
              <h3 className="font-black text-slate-800 text-sm mb-4 flex items-center gap-2">
                <i className="fas fa-chart-pie text-sky-500"></i>
                Distribución del Estado de Stock
              </h3>
              {cargandoMP ? (
                <p className="text-xs text-slate-400 font-bold">Cargando...</p>
              ) : (
                <div className="space-y-3">
                  {/* OK */}
                  {(() => {
                    const ok = kpisMP.totalItems - kpisMP.sinStock - kpisMP.stockBajo;
                    const pct = kpisMP.totalItems > 0 ? Math.round((ok / kpisMP.totalItems) * 100) : 0;
                    return (
                      <div>
                        <div className="flex justify-between text-xs font-black text-slate-600 mb-1">
                          <span className="flex items-center gap-1.5">
                            <i className="fas fa-check text-emerald-500"></i> Stock OK
                          </span>
                          <span>{ok} ({pct}%)</span>
                        </div>
                        <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 rounded-full transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })()}
                  {/* Stock bajo */}
                  {(() => {
                    const pct = kpisMP.totalItems > 0 ? Math.round((kpisMP.stockBajo / kpisMP.totalItems) * 100) : 0;
                    return (
                      <div>
                        <div className="flex justify-between text-xs font-black text-slate-600 mb-1">
                          <span className="flex items-center gap-1.5">
                            <i className="fas fa-triangle-exclamation text-amber-500"></i> Stock Bajo
                          </span>
                          <span>{kpisMP.stockBajo} ({pct}%)</span>
                        </div>
                        <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-amber-500 rounded-full transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })()}
                  {/* Agotados */}
                  {(() => {
                    const pct = kpisMP.totalItems > 0 ? Math.round((kpisMP.sinStock / kpisMP.totalItems) * 100) : 0;
                    return (
                      <div>
                        <div className="flex justify-between text-xs font-black text-slate-600 mb-1">
                          <span className="flex items-center gap-1.5">
                            <i className="fas fa-circle-xmark text-rose-500"></i> Agotados
                          </span>
                          <span>{kpisMP.sinStock} ({pct}%)</span>
                        </div>
                        <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-rose-500 rounded-full transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* Tabla simple de todos los insumos con estado */}
              <div className="mt-5 pt-4 border-t border-slate-100">
                <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-3">
                  Estado general
                </p>
                <div className="space-y-1.5 max-h-52 overflow-y-auto custom-scrollbar">
                  {materias.map((m) => {
                    const agotado = (m.stock || 0) <= 0;
                    const bajo = (m.stock || 0) > 0 && m.stock <= (m.stock_minimo || 10);
                    return (
                      <div key={m.id_materia_prima} className="flex justify-between items-center text-xs">
                        <span className="font-bold text-slate-600 truncate max-w-[55%]">{m.nombre}</span>
                        <span
                          className={`font-black px-2 py-0.5 rounded-md text-[10px] ${
                            agotado
                              ? 'bg-rose-50 text-rose-600 border border-rose-200'
                              : bajo
                              ? 'bg-amber-50 text-amber-600 border border-amber-200'
                              : 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                          }`}
                        >
                          {m.stock} {m.unidad_medida}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══ TAB 2: HISTORIAL DE MOVIMIENTOS ════════════════════════════════════ */}
      {tabActiva === 'movimientos' && (
        <div className="glass-card rounded-[2rem] p-6 sm:p-8 border border-white/80 premium-shadow">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <h2 className="text-xl font-black text-slate-800 tracking-tight">
              Historial de Movimientos de Materia Prima
            </h2>
            <div className="flex flex-wrap gap-2 items-center">
              {/* Filtro tipo */}
              <select
                value={filtroTipo}
                onChange={(e) => setFiltroTipo(e.target.value)}
                className="px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 bg-white text-slate-700"
              >
                <option value="">Todos los tipos</option>
                <option value="ENTRADA">Solo Entradas</option>
                <option value="SALIDA">Solo Salidas</option>
                <option value="AJUSTE">Solo Ajustes</option>
              </select>
              {/* Filtro origen */}
              <select
                value={filtroOrigen}
                onChange={(e) => setFiltroOrigen(e.target.value)}
                className="px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 bg-white text-slate-700"
              >
                <option value="">Todos los orígenes</option>
                <option value="ENTRADA_MANUAL">Entradas manuales</option>
                <option value="SALIDA_MANUAL">Salidas manuales</option>
                <option value="PRODUCCION">Producción</option>
                <option value="INICIAL">Inventario inicial</option>
                <option value="AJUSTE">Ajustes</option>
              </select>
              <button
                onClick={cargarMovimientos}
                className="text-xs font-bold text-sky-600 hover:text-sky-700 flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-50 border border-sky-200"
              >
                <i className="fas fa-rotate"></i>
                Refrescar
              </button>
            </div>
          </div>

          {cargandoMovs ? (
            <div className="py-16 text-center text-slate-400 font-bold">
              <i className="fas fa-spinner fa-spin text-3xl mb-3 text-sky-500"></i>
              <p>Cargando trazabilidad...</p>
            </div>
          ) : movimientos.length === 0 ? (
            <div className="py-16 text-center text-slate-400">
              <i className="fas fa-inbox text-3xl mb-3 text-slate-300"></i>
              <p className="font-bold text-base text-slate-600">No hay movimientos registrados</p>
              <p className="text-xs text-slate-400 mt-1">
                Los consumos en producción y las entradas de insumos aparecerán aquí.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-left border-collapse min-w-[780px]">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-black text-slate-400 uppercase tracking-widest">
                    <th className="pb-3 px-4">Fecha</th>
                    <th className="pb-3 px-4">Insumo</th>
                    <th className="pb-3 px-4">Tipo</th>
                    <th className="pb-3 px-4">Cantidad</th>
                    <th className="pb-3 px-4">Stock Anterior</th>
                    <th className="pb-3 px-4">Stock Resultante</th>
                    <th className="pb-3 px-4">Origen</th>
                    <th className="pb-3 px-4">Detalle</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 text-sm font-medium text-slate-600">
                  {movimientos.map((mov) => {
                    const esEntrada = mov.tipo_movimiento === 'ENTRADA';
                    const esAjuste = mov.tipo_movimiento === 'AJUSTE';
                    return (
                      <tr key={mov.id_movimiento} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3 px-4 text-xs font-semibold text-slate-500 whitespace-nowrap">
                          {new Date(mov.fecha).toLocaleString('es-CO')}
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-800 max-w-[160px] truncate">
                          {mov.nombre_recurso}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-black ${
                              esEntrada
                                ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                                : esAjuste
                                ? 'bg-sky-50 text-sky-600 border border-sky-200'
                                : 'bg-rose-50 text-rose-600 border border-rose-200'
                            }`}
                          >
                            {esEntrada ? '↑ ENTRADA' : esAjuste ? '⇄ AJUSTE' : '↓ SALIDA'}
                          </span>
                        </td>
                        <td
                          className={`py-3 px-4 font-black ${
                            esEntrada ? 'text-emerald-600' : esAjuste ? 'text-sky-600' : 'text-rose-600'
                          }`}
                        >
                          {esEntrada ? `+${mov.cantidad}` : esAjuste ? `=${mov.cantidad}` : `-${mov.cantidad}`}
                        </td>
                        <td className="py-3 px-4 text-xs font-bold text-slate-400">{mov.stock_anterior}</td>
                        <td className="py-3 px-4 text-xs font-bold text-slate-700">{mov.stock_nuevo}</td>
                        <td className="py-3 px-4 text-xs font-semibold text-slate-600">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-bold">
                            {mov.origen}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-500 max-w-[180px] truncate">
                          {mov.descripcion || '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
