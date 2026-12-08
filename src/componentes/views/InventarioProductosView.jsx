import React, { useState, useEffect, useRef, useMemo } from 'react';
import api from '../../servicios/api';
import StatCard from '../comunes/StatCard';

const ITEMS_PER_PAGE = 10;

// ─── Bar Chart via Chart.js CDN ───────────────────────────────────────────────
function BarChart({ data, labels }) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);

  useEffect(() => {
    if (!canvasRef.current || !data || !data.length) return;
    const Chart = window.Chart;
    if (!Chart) return;
    if (chartRef.current) chartRef.current.destroy();

    chartRef.current = new Chart(canvasRef.current, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Stock Disponible (u.)',
            data,
            backgroundColor: labels.map((_, i) => `hsla(${160 + i * 35}, 70%, 50%, 0.85)`),
            borderRadius: 12,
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
            padding: 12,
            cornerRadius: 12,
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              font: { family: 'Outfit', weight: '700', size: 11 },
              color: '#64748b',
            },
          },
          y: {
            grid: { color: 'rgba(148, 163, 184, 0.08)' },
            ticks: {
              font: { family: 'Outfit', weight: '600', size: 11 },
              color: '#94a3b8',
            },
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

// ─── Doughnut Chart via Chart.js CDN ──────────────────────────────────────────
function DoughnutChart({ data, labels }) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);

  useEffect(() => {
    if (!canvasRef.current || !data || !data.length) return;
    const Chart = window.Chart;
    if (!Chart) return;
    if (chartRef.current) chartRef.current.destroy();

    chartRef.current = new Chart(canvasRef.current, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [
          {
            data,
            backgroundColor: labels.map((_, i) => `hsla(${190 + i * 45}, 75%, 55%, 0.85)`),
            borderWidth: 2,
            borderColor: '#ffffff',
            hoverOffset: 8,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '68%',
        plugins: {
          legend: {
            position: 'right',
            labels: {
              font: { family: 'Outfit', weight: '700', size: 11 },
              color: '#64748b',
              padding: 14,
              usePointStyle: true,
              pointStyleWidth: 8,
            },
          },
          tooltip: {
            backgroundColor: '#0f172a',
            bodyColor: '#fff',
            padding: 12,
            cornerRadius: 12,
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

// ─── Paginación ───────────────────────────────────────────────────────────────
function Paginacion({ pagina, totalPaginas, onChange }) {
  if (totalPaginas <= 1) return null;
  const pages = Array.from({ length: totalPaginas }, (_, i) => i + 1);
  const visible = pages.filter((p) => p === 1 || p === totalPaginas || Math.abs(p - pagina) <= 1);

  return (
    <div className="flex items-center justify-center gap-1.5 pt-6 border-t border-slate-100">
      <button
        onClick={() => onChange(pagina - 1)}
        disabled={pagina === 1}
        className="w-9 h-9 flex items-center justify-center rounded-xl text-slate-500 hover:bg-sky-50 hover:text-sky-600 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
      >
        <i className="fas fa-chevron-left text-xs" />
      </button>
      {visible.map((p, idx) => {
        const prev = visible[idx - 1];
        return (
          <React.Fragment key={p}>
            {prev && p - prev > 1 && <span className="px-1 text-slate-400 text-xs">…</span>}
            <button
              onClick={() => onChange(p)}
              className={`w-9 h-9 rounded-xl font-bold text-xs transition-all ${
                p === pagina
                  ? 'bg-sky-500 text-white shadow-md shadow-sky-500/20'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {p}
            </button>
          </React.Fragment>
        );
      })}
      <button
        onClick={() => onChange(pagina + 1)}
        disabled={pagina === totalPaginas}
        className="w-9 h-9 flex items-center justify-center rounded-xl text-slate-500 hover:bg-sky-50 hover:text-sky-600 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
      >
        <i className="fas fa-chevron-right text-xs" />
      </button>
    </div>
  );
}

export default function InventarioProductosView() {
  const [inventario, setInventario] = useState([]);
  const [salidas, setSalidas] = useState([]);
  const [resumenProductos, setResumenProductos] = useState([]);
  const [kpis, setKpis] = useState({
    totalUnidades: 0,
    totalIngresado: 0,
    totalVendido: 0,
    totalEntradas: 0,
    productosConStock: 0,
    stockPorProducto: {},
  });
  const [cargando, setCargando] = useState(true);
  const [pestanaActiva, setPestanaActiva] = useState('existencias'); // 'existencias' | 'entradas' | 'salidas'
  const [busqueda, setBusqueda] = useState('');
  const [filtroBodega, setFiltroBodega] = useState('');
  const [pagina, setPagina] = useState(1);

  const cargarInventario = async () => {
    try {
      const res = await api.get('/inventario-productos?limit=500');
      if (res.ok) {
        setInventario(res.data || []);
        if (res.salidas) setSalidas(res.salidas);
        if (res.resumenProductos) setResumenProductos(res.resumenProductos);
        if (res.kpis) setKpis(res.kpis);
      }
    } catch (err) {
      console.error('Error cargando inventario de productos:', err);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarInventario();
  }, []);

  const bodegas = useMemo(() => {
    const set = new Set(inventario.map((i) => i.bodega || 'Principal'));
    return Array.from(set);
  }, [inventario]);

  // Datos para gráfica de barras (Stock Disponible Real por Producto)
  const chartBarData = useMemo(() => {
    if (resumenProductos.length > 0) {
      const labels = resumenProductos.map((p) => p.nombre).slice(0, 8);
      const data = resumenProductos.map((p) => p.disponible).slice(0, 8);
      return { labels, data };
    }
    const map = {};
    inventario.forEach((i) => {
      const nombre = i.producto_nombre || 'Producto General';
      map[nombre] = (map[nombre] || 0) + (Number(i.cantidad) || 0);
    });
    const labels = Object.keys(map).slice(0, 8);
    return { labels, data: labels.map((l) => map[l]) };
  }, [resumenProductos, inventario]);

  // Datos para gráfica de dona (Participación del Stock Disponible)
  const chartDonutData = useMemo(() => {
    if (resumenProductos.length > 0) {
      const labels = resumenProductos.filter((p) => p.disponible > 0).map((p) => p.nombre);
      const data = resumenProductos.filter((p) => p.disponible > 0).map((p) => p.disponible);
      if (labels.length > 0) {
        return { labels, data };
      }
    }
    const map = {};
    inventario.forEach((i) => {
      const p = i.producto_nombre || 'General';
      map[p] = (map[p] || 0) + (Number(i.cantidad) || 0);
    });
    return { labels: Object.keys(map), data: Object.values(map) };
  }, [resumenProductos, inventario]);

  // Filtrado según pestaña
  const filtradosPestana = useMemo(() => {
    const q = busqueda.toLowerCase().trim();

    if (pestanaActiva === 'existencias') {
      let list = [...resumenProductos];
      if (q) {
        list = list.filter(
          (p) =>
            p.nombre.toLowerCase().includes(q) ||
            p.categoria.toLowerCase().includes(q)
        );
      }
      return list;
    }

    if (pestanaActiva === 'salidas') {
      let list = [...salidas];
      if (q) {
        list = list.filter(
          (s) =>
            String(s.id_venta).includes(q) ||
            (s.producto_nombre || '').toLowerCase().includes(q) ||
            (s.cliente_nombre || '').toLowerCase().includes(q) ||
            (s.metodo_pago || '').toLowerCase().includes(q)
        );
      }
      return list;
    }

    // Entradas
    let list = [...inventario];
    if (q) {
      list = list.filter(
        (i) =>
          (i.producto_nombre || '').toLowerCase().includes(q) ||
          (i.lote_produccion || '').toLowerCase().includes(q) ||
          (i.usuario_nombre || '').toLowerCase().includes(q) ||
          (i.bodega || '').toLowerCase().includes(q)
      );
    }
    if (filtroBodega) {
      list = list.filter((i) => (i.bodega || 'Principal') === filtroBodega);
    }
    return list;
  }, [pestanaActiva, resumenProductos, salidas, inventario, busqueda, filtroBodega]);

  const totalPaginas = Math.max(1, Math.ceil(filtradosPestana.length / ITEMS_PER_PAGE));
  const paginaActual = Math.min(pagina, totalPaginas);
  const paginados = filtradosPestana.slice(
    (paginaActual - 1) * ITEMS_PER_PAGE,
    paginaActual * ITEMS_PER_PAGE
  );

  return (
    <div className="space-y-8 animate-fade font-outfit">
      {/* Header */}
      <div>
        <div className="inline-block px-3 py-1 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-600 font-bold text-xs mb-3 shadow-sm">
          <i className="fas fa-boxes-stacked mr-1.5"></i>Control Central de Stock
        </div>
        <h1 className="text-3xl sm:text-5xl font-black text-slate-800 tracking-tight leading-tight">
          Inventario de <span className="premium-gradient-text">Productos Terminados</span>
        </h1>
        <p className="text-slate-500 mt-2 text-sm sm:text-base font-medium max-w-xl">
          Control de existencias en tiempo real con descuento automático de unidades vendidas en punto de venta y pedidos.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatCard
          title="Stock Disponible Neto"
          value={kpis.totalUnidades}
          icon="fa-bottle-water"
          color="emerald"
          subtitle="Unidades Listas"
        />
        <StatCard
          title="Total Producido"
          value={kpis.totalIngresado || kpis.totalUnidades}
          icon="fa-industry"
          color="indigo"
          subtitle="Ingresos Históricos"
        />
        <StatCard
          title="Total Vendido / Despachado"
          value={kpis.totalVendido || 0}
          icon="fa-cart-arrow-down"
          color="amber"
          subtitle="Descontado en Ventas"
        />
        <StatCard
          title="Productos con Stock"
          value={kpis.productosConStock}
          icon="fa-cubes"
          color="sky"
          subtitle="En Catálogo"
        />
      </div>

      {/* Gráficas Estadísticas */}
      {!cargando && (resumenProductos.length > 0 || inventario.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Gráfica de Barras: Stock Disponible Real por Producto */}
          <div className="lg:col-span-3 glass-card rounded-[2rem] p-6 sm:p-7 border border-white/80 premium-shadow flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base sm:text-lg font-black text-slate-800 tracking-tight">
                    Stock Disponible por Producto
                  </h2>
                  <p className="text-xs text-slate-400 font-medium mt-0.5">
                    Unidades netas en bodega tras descontar ventas y despachos
                  </p>
                </div>
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-lg shadow-sm">
                  <i className="fas fa-chart-bar" />
                </div>
              </div>
            </div>
            <div className="h-64 mt-2">
              <BarChart data={chartBarData.data} labels={chartBarData.labels} />
            </div>
          </div>

          {/* Gráfica de Dona: Distribución */}
          <div className="lg:col-span-2 glass-card rounded-[2rem] p-6 sm:p-7 border border-white/80 premium-shadow flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base sm:text-lg font-black text-slate-800 tracking-tight">
                    Participación de Stock
                  </h2>
                  <p className="text-xs text-slate-400 font-medium mt-0.5">
                    Proporción de existencias disponibles
                  </p>
                </div>
                <div className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center text-lg shadow-sm">
                  <i className="fas fa-chart-pie" />
                </div>
              </div>
            </div>
            <div className="h-64 mt-2">
              <DoughnutChart data={chartDonutData.data} labels={chartDonutData.labels} />
            </div>
          </div>
        </div>
      )}

      {/* Table Card con Tabs */}
      <div className="glass-card rounded-[2rem] p-6 sm:p-8 border border-white/80 premium-shadow space-y-6">
        {/* Selector de Pestañas (Tabs) */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2 bg-slate-100/80 p-1.5 rounded-2xl text-xs font-bold w-full sm:w-auto overflow-x-auto">
            <button
              onClick={() => {
                setPestanaActiva('existencias');
                setPagina(1);
              }}
              className={`px-4 py-2 rounded-xl transition-all whitespace-nowrap cursor-pointer flex items-center gap-2 ${
                pestanaActiva === 'existencias'
                  ? 'bg-white text-emerald-700 shadow-sm font-black'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <i className="fas fa-cubes text-sm"></i>
              <span>Existencias por Producto</span>
            </button>

            <button
              onClick={() => {
                setPestanaActiva('salidas');
                setPagina(1);
              }}
              className={`px-4 py-2 rounded-xl transition-all whitespace-nowrap cursor-pointer flex items-center gap-2 ${
                pestanaActiva === 'salidas'
                  ? 'bg-white text-amber-700 shadow-sm font-black'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <i className="fas fa-cart-arrow-down text-sm"></i>
              <span>Salidas por Ventas (POS)</span>
            </button>

            <button
              onClick={() => {
                setPestanaActiva('entradas');
                setPagina(1);
              }}
              className={`px-4 py-2 rounded-xl transition-all whitespace-nowrap cursor-pointer flex items-center gap-2 ${
                pestanaActiva === 'entradas'
                  ? 'bg-white text-indigo-700 shadow-sm font-black'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <i className="fas fa-arrow-down-long text-sm"></i>
              <span>Entradas (Producción)</span>
            </button>
          </div>

          {/* Filtros */}
          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:flex-initial">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 pointer-events-none">
                <i className="fas fa-magnifying-glass text-xs" />
              </span>
              <input
                type="text"
                placeholder={
                  pestanaActiva === 'existencias'
                    ? 'Buscar producto...'
                    : pestanaActiva === 'salidas'
                    ? 'Buscar venta, cliente...'
                    : 'Buscar lote, bodega...'
                }
                value={busqueda}
                onChange={(e) => {
                  setBusqueda(e.target.value);
                  setPagina(1);
                }}
                className="pl-9 pr-4 py-2 text-xs font-semibold border border-slate-200 rounded-xl focus:outline-none focus:border-sky-400 bg-white text-slate-700 w-full sm:w-60"
              />
            </div>

            {pestanaActiva === 'entradas' && (
              <select
                value={filtroBodega}
                onChange={(e) => {
                  setFiltroBodega(e.target.value);
                  setPagina(1);
                }}
                className="py-2 px-3 text-xs font-semibold border border-slate-200 rounded-xl focus:outline-none focus:border-sky-400 bg-white text-slate-600"
              >
                <option value="">Todas las bodegas</option>
                {bodegas.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {cargando ? (
          <div className="py-16 text-center text-slate-400 font-bold">
            <i className="fas fa-spinner fa-spin text-3xl mb-3 text-sky-500"></i>
            <p>Cargando información de inventario...</p>
          </div>
        ) : filtradosPestana.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <i className="fas fa-box-open text-4xl mb-3 text-slate-300 block" />
            <p className="font-bold text-base text-slate-600">No hay registros coincidentes</p>
            <p className="text-xs text-slate-400 mt-1">Prueba cambiando los términos de búsqueda o filtros.</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto custom-scrollbar">
              {/* TAB 1: EXISTENCIAS POR PRODUCTO */}
              {pestanaActiva === 'existencias' && (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-black text-slate-400 uppercase tracking-widest">
                      <th className="pb-3 px-4">Producto</th>
                      <th className="pb-3 px-4">Categoría</th>
                      <th className="pb-3 px-4 text-center">Producido (+)</th>
                      <th className="pb-3 px-4 text-center">Vendido (-)</th>
                      <th className="pb-3 px-4 text-center">Stock Disponible (=)</th>
                      <th className="pb-3 px-4 text-right">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 text-sm font-medium text-slate-600">
                    {paginados.map((p) => (
                      <tr key={p.id_producto} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-4 px-4">
                          <div className="font-extrabold text-slate-800">{p.nombre}</div>
                          <div className="text-xs text-slate-400">Precio: ${Number(p.precio).toFixed(2)}</div>
                        </td>
                        <td className="py-4 px-4 text-xs font-semibold text-slate-600">
                          {p.categoria}
                        </td>
                        <td className="py-4 px-4 text-center">
                          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-black bg-indigo-50 text-indigo-600 border border-indigo-100">
                            +{p.producido} u.
                          </span>
                        </td>
                        <td className="py-4 px-4 text-center">
                          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-black bg-amber-50 text-amber-700 border border-amber-100">
                            -{p.vendido} u.
                          </span>
                        </td>
                        <td className="py-4 px-4 text-center">
                          <span
                            className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl text-sm font-black ${
                              p.disponible > 10
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : p.disponible > 0
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                          >
                            <i className="fas fa-boxes-stacked text-xs"></i>
                            <span>{p.disponible} unidades</span>
                          </span>
                        </td>
                        <td className="py-4 px-4 text-right">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-black ${
                              p.disponible > 10
                                ? 'bg-emerald-100 text-emerald-800'
                                : p.disponible > 0
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {p.disponible > 10 ? 'Óptimo' : p.disponible > 0 ? 'Bajo Stock' : 'Agotado'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {/* TAB 2: SALIDAS POR VENTAS */}
              {pestanaActiva === 'salidas' && (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-black text-slate-400 uppercase tracking-widest">
                      <th className="pb-3 px-4"># Venta</th>
                      <th className="pb-3 px-4">Fecha</th>
                      <th className="pb-3 px-4">Producto Descontado</th>
                      <th className="pb-3 px-4 text-center">Cantidad Vendida</th>
                      <th className="pb-3 px-4">Cliente</th>
                      <th className="pb-3 px-4 text-right">Método</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 text-sm font-medium text-slate-600">
                    {paginados.map((s, idx) => (
                      <tr key={idx} className="hover:bg-amber-50/40 transition-colors">
                        <td className="py-4 px-4 font-black text-amber-600">
                          #{s.id_venta}
                        </td>
                        <td className="py-4 px-4 text-xs font-semibold">
                          {s.fecha ? new Date(s.fecha).toLocaleDateString('es-CO') : ''}
                        </td>
                        <td className="py-4 px-4 font-bold text-slate-800">
                          {s.producto_nombre}
                        </td>
                        <td className="py-4 px-4 text-center">
                          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-black bg-rose-50 text-rose-600 border border-rose-100">
                            <i className="fas fa-minus text-[10px]"></i>
                            <span>{s.cantidad} u.</span>
                          </span>
                        </td>
                        <td className="py-4 px-4 text-xs font-semibold text-slate-700">
                          {s.cliente_nombre}
                        </td>
                        <td className="py-4 px-4 text-right text-xs">
                          <span className="font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
                            {s.metodo_pago || 'Efectivo'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {/* TAB 3: ENTRADAS DE PRODUCCION */}
              {pestanaActiva === 'entradas' && (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-black text-slate-400 uppercase tracking-widest">
                      <th className="pb-3 px-4"># Entrada</th>
                      <th className="pb-3 px-4">Fecha</th>
                      <th className="pb-3 px-4">Producto Terminado</th>
                      <th className="pb-3 px-4">Lote Producción</th>
                      <th className="pb-3 px-4">Responsable</th>
                      <th className="pb-3 px-4">Bodega</th>
                      <th className="pb-3 px-4 text-right">Cantidad Ingresada</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 text-sm font-medium text-slate-600">
                    {paginados.map((item) => (
                      <tr key={item.id_inventario} className="hover:bg-sky-50/40 transition-colors">
                        <td className="py-4 px-4 font-black text-sky-600">
                          #{item.id_inventario}
                        </td>
                        <td className="py-4 px-4 text-xs font-semibold">
                          {item.fecha ? new Date(item.fecha).toLocaleDateString() : ''}
                        </td>
                        <td className="py-4 px-4">
                          <div className="font-bold text-slate-800">{item.producto_nombre}</div>
                        </td>
                        <td className="py-4 px-4">
                          <span className="font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-lg text-xs">
                            {item.lote_produccion}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-xs text-slate-500 font-semibold">
                          {item.usuario_nombre}
                        </td>
                        <td className="py-4 px-4 text-xs text-slate-500 font-semibold">
                          <span className="bg-indigo-50 text-indigo-600 border border-indigo-100 px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1">
                            <i className="fas fa-warehouse text-[10px]" />
                            {item.bodega || 'Principal'}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-right">
                          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-black bg-emerald-50 text-emerald-600 border border-emerald-100">
                            <i className="fas fa-plus text-[10px]"></i>
                            <span>{item.cantidad} u.</span>
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <Paginacion
              pagina={paginaActual}
              totalPaginas={totalPaginas}
              onChange={(p) => setPagina(p)}
            />
          </>
        )}
      </div>
    </div>
  );
}
