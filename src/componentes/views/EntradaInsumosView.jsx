import React, { useState, useEffect, useCallback, useMemo } from 'react';
import api from '../../servicios/api';
import Modal from '../comunes/Modal';
import StatCard from '../comunes/StatCard';
import {
  alertaExito,
  alertaError,
  toastExito,
} from '../../servicios/notificaciones';

// ─── Panel de alertas de stock bajo ──────────────────────────────────────────
function AlertasStock({ materias }) {
  const criticas = materias.filter((m) => (m.stock || 0) <= 0);
  const bajas = materias.filter((m) => (m.stock || 0) > 0 && m.stock <= (m.stock_minimo || 10));

  if (criticas.length === 0 && bajas.length === 0) return null;

  return (
    <div className="space-y-3 animate-fade">
      {criticas.length > 0 && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 flex gap-4 items-start shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center shrink-0">
            <i className="fas fa-circle-xmark text-rose-600 text-lg"></i>
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-black text-rose-700 text-sm mb-1">
              ⚠️ {criticas.length} insumo{criticas.length > 1 ? 's' : ''} AGOTADO{criticas.length > 1 ? 'S' : ''} — Requiere compra urgente
            </p>
            <div className="flex flex-wrap gap-2 mt-1">
              {criticas.map((m) => (
                <span
                  key={m.id_materia_prima}
                  className="text-[11px] font-bold bg-rose-100 text-rose-700 border border-rose-200 px-2.5 py-0.5 rounded-full"
                >
                  {m.nombre} (0 {m.unidad_medida})
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {bajas.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex gap-4 items-start shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
            <i className="fas fa-triangle-exclamation text-amber-600 text-lg"></i>
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-black text-amber-700 text-sm mb-1">
              {bajas.length} insumo{bajas.length > 1 ? 's' : ''} con stock bajo del mínimo establecido
            </p>
            <div className="flex flex-wrap gap-2 mt-1">
              {bajas.map((m) => (
                <span
                  key={m.id_materia_prima}
                  className="text-[11px] font-bold bg-amber-100 text-amber-700 border border-amber-200 px-2.5 py-0.5 rounded-full"
                >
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
export default function EntradaInsumosView() {
  const [materias, setMaterias] = useState([]);
  const [kpis, setKpis] = useState({ totalItems: 0, sinStock: 0, stockBajo: 0, totalUnidades: 0 });
  const [cargando, setCargando] = useState(true);
  const [busquedaTexto, setBusquedaTexto] = useState('');

  // Modales
  const [modalCrear, setModalCrear] = useState(false);
  const [modalEditar, setModalEditar] = useState(false);
  const [modalEntrada, setModalEntrada] = useState(false);
  const [materiaSeleccionada, setMateriaSeleccionada] = useState(null);

  // Formulario nueva materia prima
  const [formMP, setFormMP] = useState({
    codigo: '',
    nombre: '',
    unidad_medida: 'unidades',
    stock: 0,
    stock_minimo: 10,
    costo_unitario: 0,
    bodega: 'Bodega Principal',
    descripcion: '',
  });

  // Formulario entrada de compra
  const [formEntrada, setFormEntrada] = useState({
    cantidad: 100,
    motivo: 'Recepción de compra de insumos',
    proveedor: '',
    numero_factura: '',
  });

  const cargarMateriasPrimas = useCallback(async () => {
    setCargando(true);
    try {
      const res = await api.get('/materias-primas?limit=200');
      if (res.ok) {
        setMaterias(res.data || []);
        if (res.kpis) setKpis(res.kpis);
      }
    } catch (err) {
      alertaError('Error', 'No se pudieron cargar los insumos.');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarMateriasPrimas();
  }, [cargarMateriasPrimas]);

  const materiasFiltradas = useMemo(() => {
    if (!busquedaTexto.trim()) return materias;
    const q = busquedaTexto.toLowerCase();
    return materias.filter(
      (m) =>
        m.nombre.toLowerCase().includes(q) ||
        m.codigo.toLowerCase().includes(q) ||
        (m.unidad_medida || '').toLowerCase().includes(q)
    );
  }, [materias, busquedaTexto]);

  // ── Crear nueva materia prima ──────────────────────────────────────────────
  const handleCrearMP = async (e) => {
    e.preventDefault();
    try {
      await api.post('/materias-primas', formMP);
      setModalCrear(false);
      setFormMP({
        codigo: '',
        nombre: '',
        unidad_medida: 'unidades',
        stock: 0,
        stock_minimo: 10,
        costo_unitario: 0,
        bodega: 'Bodega Principal',
        descripcion: '',
      });
      cargarMateriasPrimas();
      alertaExito('¡Insumo Registrado!', 'El nuevo insumo fue creado en el catálogo.');
    } catch (err) {
      alertaError('Error al crear insumo', err.message || 'Verifica los campos.');
    }
  };

  // ── Editar materia prima ──────────────────────────────────────────────────
  const handleEditarMP = async (e) => {
    e.preventDefault();
    if (!materiaSeleccionada) return;
    try {
      await api.put(`/materias-primas/${materiaSeleccionada.id_materia_prima}`, formMP);
      setModalEditar(false);
      cargarMateriasPrimas();
      toastExito('Insumo actualizado correctamente.');
    } catch (err) {
      alertaError('Error', err.message || 'No se pudo actualizar.');
    }
  };

  // ── Registrar entrada de compra ───────────────────────────────────────────
  const handleRegistrarEntrada = async (e) => {
    e.preventDefault();
    if (!materiaSeleccionada) return;
    try {
      const descripcion = [
        formEntrada.motivo,
        formEntrada.proveedor ? `Proveedor: ${formEntrada.proveedor}` : '',
        formEntrada.numero_factura ? `Factura: ${formEntrada.numero_factura}` : '',
      ]
        .filter(Boolean)
        .join(' | ');

      const res = await api.post(
        `/materias-primas/${materiaSeleccionada.id_materia_prima}/movimiento`,
        {
          tipo_movimiento: 'ENTRADA',
          cantidad: formEntrada.cantidad,
          motivo: descripcion,
        }
      );
      setModalEntrada(false);
      cargarMateriasPrimas();
      alertaExito(
        'Entrada Registrada',
        res.message || `Se ingresaron ${formEntrada.cantidad} ${materiaSeleccionada.unidad_medida} de ${materiaSeleccionada.nombre}.`
      );
    } catch (err) {
      alertaError('Error al registrar entrada', err.message || 'Verifica la información.');
    }
  };

  const abrirModalEditar = (m) => {
    setMateriaSeleccionada(m);
    setFormMP({
      codigo: m.codigo,
      nombre: m.nombre,
      unidad_medida: m.unidad_medida,
      stock: m.stock,
      stock_minimo: m.stock_minimo,
      costo_unitario: m.costo_unitario || 0,
      bodega: m.bodega || 'Bodega Principal',
      descripcion: m.descripcion || '',
    });
    setModalEditar(true);
  };

  const abrirModalEntrada = (m) => {
    setMateriaSeleccionada(m);
    setFormEntrada({
      cantidad: 100,
      motivo: 'Recepción de compra de insumos',
      proveedor: '',
      numero_factura: '',
    });
    setModalEntrada(true);
  };

  return (
    <div className="space-y-8 animate-fade font-outfit">
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <div className="inline-block px-3 py-1 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-600 font-bold text-xs mb-3 shadow-sm">
            <i className="fas fa-truck-ramp-box mr-1.5" />
            Abastecimiento de Insumos
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-slate-800 tracking-tight leading-tight">
            Entrada de <span className="premium-gradient-text">Insumos</span>
          </h1>
          <p className="text-slate-500 mt-2 text-sm sm:text-base font-medium max-w-xl">
            Registra las compras y recepciones de materia prima. Aquí gestionas el catálogo de insumos y sus ingresos al almacén.
          </p>
        </div>

        <button
          onClick={() => {
            setFormMP({
              codigo: `MP-${Math.floor(100 + Math.random() * 900)}`,
              nombre: '',
              unidad_medida: 'unidades',
              stock: 0,
              stock_minimo: 20,
              costo_unitario: 0,
              bodega: 'Bodega Principal',
              descripcion: '',
            });
            setModalCrear(true);
          }}
          className="water-gradient text-white px-6 py-4 rounded-2xl font-bold shadow-lg shadow-sky-500/30 hover:shadow-sky-500/50 transform hover:-translate-y-1 transition-all flex items-center gap-3 w-full sm:w-auto justify-center"
        >
          <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
            <i className="fas fa-plus text-lg"></i>
          </div>
          <div className="text-left">
            <div className="text-[10px] text-white/80 uppercase tracking-wider font-bold">Nuevo Insumo</div>
            <div className="text-base">Agregar al Catálogo</div>
          </div>
        </button>
      </div>

      {/* ── KPI Cards ──────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatCard
          title="Total Insumos"
          value={kpis.totalItems}
          icon="fa-box"
          color="emerald"
          subtitle="Tipos registrados"
        />
        <StatCard
          title="Unidades en Bodega"
          value={kpis.totalUnidades}
          icon="fa-cubes-stacked"
          color="sky"
          subtitle="Stock disponible"
        />
        <StatCard
          title="Stock Bajo Mínimo"
          value={kpis.stockBajo}
          icon="fa-triangle-exclamation"
          color="amber"
          subtitle="Requieren compra"
        />
        <StatCard
          title="Agotados"
          value={kpis.sinStock}
          icon="fa-circle-xmark"
          color="rose"
          subtitle="Sin existencias"
        />
      </div>

      {/* ── Panel de alertas ───────────────────────────────────────────────── */}
      {!cargando && <AlertasStock materias={materias} />}

      {/* ── Buscador + Tabla ───────────────────────────────────────────────── */}
      <div className="glass-card rounded-[2rem] p-6 sm:p-8 border border-white/80 premium-shadow">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <h2 className="text-xl font-black text-slate-800 tracking-tight">
            Catálogo de Insumos y Materiales
          </h2>
          <div className="relative w-full sm:w-72">
            <i className="fas fa-search absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
            <input
              type="text"
              placeholder="Buscar por código, nombre o unidad..."
              value={busquedaTexto}
              onChange={(e) => setBusquedaTexto(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 bg-white focus:ring-2 focus:ring-sky-400 outline-none"
            />
          </div>
        </div>

        {cargando ? (
          <div className="py-16 text-center text-slate-400 font-bold">
            <i className="fas fa-spinner fa-spin text-3xl mb-3 text-emerald-500"></i>
            <p>Cargando insumos...</p>
          </div>
        ) : materiasFiltradas.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <p className="font-bold text-base text-slate-600">No se encontraron insumos</p>
            <p className="text-xs text-slate-400 mt-1">
              Haz clic en "Agregar al Catálogo" para registrar el primero.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-black text-slate-400 uppercase tracking-widest">
                  <th className="pb-3 px-4">Código</th>
                  <th className="pb-3 px-4">Nombre del Insumo</th>
                  <th className="pb-3 px-4">Unidad</th>
                  <th className="pb-3 px-4">Stock Actual</th>
                  <th className="pb-3 px-4">Stock Mínimo</th>
                  <th className="pb-3 px-4">Estado</th>
                  <th className="pb-3 px-4">Bodega</th>
                  <th className="pb-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-sm font-medium text-slate-600">
                {materiasFiltradas.map((m) => {
                  const agotado = (m.stock || 0) <= 0;
                  const bajo = (m.stock || 0) > 0 && m.stock <= (m.stock_minimo || 10);

                  return (
                    <tr
                      key={m.id_materia_prima}
                      className={`transition-colors ${
                        agotado
                          ? 'bg-rose-50/40 hover:bg-rose-50/70'
                          : bajo
                          ? 'bg-amber-50/30 hover:bg-amber-50/60'
                          : 'hover:bg-emerald-50/30'
                      }`}
                    >
                      <td className="py-4 px-4 font-black text-emerald-600">{m.codigo}</td>
                      <td className="py-4 px-4 font-bold text-slate-800">{m.nombre}</td>
                      <td className="py-4 px-4 text-xs font-semibold text-slate-500">{m.unidad_medida}</td>
                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black ${
                            agotado
                              ? 'bg-rose-50 text-rose-600 border border-rose-200'
                              : bajo
                              ? 'bg-amber-50 text-amber-600 border border-amber-200'
                              : 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                          }`}
                        >
                          <i
                            className={`fas ${
                              agotado ? 'fa-circle-xmark' : bajo ? 'fa-triangle-exclamation' : 'fa-check'
                            } text-[10px]`}
                          />
                          {m.stock} {m.unidad_medida}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-xs font-bold text-slate-400">
                        {m.stock_minimo || 10} {m.unidad_medida}
                      </td>
                      <td className="py-4 px-4">
                        {agotado ? (
                          <span className="text-[11px] font-black text-rose-600 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-md">
                            AGOTADO
                          </span>
                        ) : bajo ? (
                          <span className="text-[11px] font-black text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                            STOCK BAJO
                          </span>
                        ) : (
                          <span className="text-[11px] font-black text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                            OK
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-4 text-xs font-semibold text-slate-500">
                        {m.bodega || 'Bodega Principal'}
                      </td>
                      <td className="py-4 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => abrirModalEntrada(m)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm shadow-emerald-500/30 transition-colors"
                            title="Registrar entrada de compra"
                          >
                            <i className="fas fa-truck-ramp-box text-[10px]"></i>
                            <span>Entrada</span>
                          </button>
                          <button
                            onClick={() => abrirModalEditar(m)}
                            className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors"
                            title="Editar insumo"
                          >
                            <i className="fas fa-pen text-xs"></i>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ══ Modal: Crear nuevo insumo ══════════════════════════════════════════ */}
      <Modal isOpen={modalCrear} onClose={() => setModalCrear(false)} title="Registrar Nuevo Insumo">
        <form onSubmit={handleCrearMP} className="space-y-4 font-outfit">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1">
                Código *
              </label>
              <input
                type="text"
                required
                placeholder="Ej: MP-BOT-01"
                value={formMP.codigo}
                onChange={(e) => setFormMP({ ...formMP, codigo: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold bg-white text-slate-800 focus:ring-2 focus:ring-sky-400 outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1">
                Unidad de Medida *
              </label>
              <select
                value={formMP.unidad_medida}
                onChange={(e) => setFormMP({ ...formMP, unidad_medida: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold bg-white text-slate-800"
              >
                <option value="unidades">Unidades</option>
                <option value="millar">Millar</option>
                <option value="rollo">Rollo</option>
                <option value="paquete">Paquete</option>
                <option value="kg">Kilogramos (kg)</option>
                <option value="bolsa">Bolsa</option>
                <option value="litros">Litros</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1">
              Nombre del Insumo *
            </label>
            <input
              type="text"
              required
              placeholder="Ej: Botellas PET 1L, Tapas rosca azul..."
              value={formMP.nombre}
              onChange={(e) => setFormMP({ ...formMP, nombre: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold bg-white text-slate-800 focus:ring-2 focus:ring-sky-400 outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1">
                Stock Inicial
              </label>
              <input
                type="number"
                min="0"
                value={formMP.stock}
                onChange={(e) => setFormMP({ ...formMP, stock: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-black text-emerald-600 bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1">
                Stock Mínimo
              </label>
              <input
                type="number"
                min="0"
                value={formMP.stock_minimo}
                onChange={(e) => setFormMP({ ...formMP, stock_minimo: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-700 bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1">
                Costo Unitario
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={formMP.costo_unitario}
                onChange={(e) => setFormMP({ ...formMP, costo_unitario: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-700 bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1">
              Bodega
            </label>
            <input
              type="text"
              value={formMP.bodega}
              onChange={(e) => setFormMP({ ...formMP, bodega: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold bg-white text-slate-800"
            />
          </div>

          <div className="pt-3 flex gap-3">
            <button
              type="button"
              onClick={() => setModalCrear(false)}
              className="flex-1 py-3 rounded-xl bg-slate-100 font-bold text-slate-600 text-xs"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 py-3 rounded-xl water-gradient text-white font-bold text-xs shadow-md shadow-sky-500/20"
            >
              Guardar Insumo
            </button>
          </div>
        </form>
      </Modal>

      {/* ══ Modal: Editar insumo ══════════════════════════════════════════════ */}
      <Modal isOpen={modalEditar} onClose={() => setModalEditar(false)} title="Editar Insumo">
        <form onSubmit={handleEditarMP} className="space-y-4 font-outfit">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1">
                Código *
              </label>
              <input
                type="text"
                required
                value={formMP.codigo}
                onChange={(e) => setFormMP({ ...formMP, codigo: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold bg-white text-slate-800"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1">
                Unidad de Medida *
              </label>
              <input
                type="text"
                required
                value={formMP.unidad_medida}
                onChange={(e) => setFormMP({ ...formMP, unidad_medida: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold bg-white text-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1">
              Nombre del Insumo *
            </label>
            <input
              type="text"
              required
              value={formMP.nombre}
              onChange={(e) => setFormMP({ ...formMP, nombre: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold bg-white text-slate-800"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1">
                Stock Mínimo de Alerta
              </label>
              <input
                type="number"
                min="0"
                value={formMP.stock_minimo}
                onChange={(e) => setFormMP({ ...formMP, stock_minimo: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-700 bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1">
                Bodega
              </label>
              <input
                type="text"
                value={formMP.bodega}
                onChange={(e) => setFormMP({ ...formMP, bodega: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-700 bg-white"
              />
            </div>
          </div>

          <div className="pt-3 flex gap-3">
            <button
              type="button"
              onClick={() => setModalEditar(false)}
              className="flex-1 py-3 rounded-xl bg-slate-100 font-bold text-slate-600 text-xs"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 py-3 rounded-xl water-gradient text-white font-bold text-xs shadow-md shadow-sky-500/20"
            >
              Actualizar Insumo
            </button>
          </div>
        </form>
      </Modal>

      {/* ══ Modal: Registrar entrada de compra ════════════════════════════════ */}
      <Modal
        isOpen={modalEntrada}
        onClose={() => setModalEntrada(false)}
        title={materiaSeleccionada ? `Entrada: ${materiaSeleccionada.nombre}` : 'Registrar Entrada'}
      >
        <form onSubmit={handleRegistrarEntrada} className="space-y-4 font-outfit">
          {/* Stock actual */}
          <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 flex justify-between items-center">
            <span className="text-xs font-bold text-emerald-700">Stock actual en bodega:</span>
            <span className="font-black text-emerald-800 text-sm">
              {materiaSeleccionada?.stock || 0} {materiaSeleccionada?.unidad_medida}
            </span>
          </div>

          {/* Alerta si está agotado o bajo */}
          {materiaSeleccionada && (materiaSeleccionada.stock || 0) <= 0 && (
            <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 text-xs font-bold text-rose-700 flex items-center gap-2">
              <i className="fas fa-circle-xmark"></i>
              Este insumo está agotado. Se recomienda ingresar stock urgente.
            </div>
          )}
          {materiaSeleccionada &&
            (materiaSeleccionada.stock || 0) > 0 &&
            materiaSeleccionada.stock <= (materiaSeleccionada.stock_minimo || 10) && (
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs font-bold text-amber-700 flex items-center gap-2">
                <i className="fas fa-triangle-exclamation"></i>
                Stock por debajo del mínimo ({materiaSeleccionada.stock_minimo} {materiaSeleccionada.unidad_medida}).
              </div>
            )}

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1">
              Cantidad a Ingresar *
            </label>
            <input
              type="number"
              min="1"
              required
              value={formEntrada.cantidad}
              onChange={(e) => setFormEntrada({ ...formEntrada, cantidad: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-black text-emerald-700 bg-white focus:ring-2 focus:ring-emerald-400 outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1">
                Proveedor
              </label>
              <input
                type="text"
                placeholder="Nombre del proveedor"
                value={formEntrada.proveedor}
                onChange={(e) => setFormEntrada({ ...formEntrada, proveedor: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold bg-white text-slate-700"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1">
                N° Factura / Remisión
              </label>
              <input
                type="text"
                placeholder="Ej: FAC-0012"
                value={formEntrada.numero_factura}
                onChange={(e) => setFormEntrada({ ...formEntrada, numero_factura: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold bg-white text-slate-700"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1">
              Observación *
            </label>
            <textarea
              rows={2}
              required
              placeholder="Ej: Recepción de compra de insumos"
              value={formEntrada.motivo}
              onChange={(e) => setFormEntrada({ ...formEntrada, motivo: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 bg-white"
            />
          </div>

          {/* Preview del nuevo stock */}
          {materiaSeleccionada && formEntrada.cantidad > 0 && (
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 flex justify-between">
              <span>Stock resultante:</span>
              <span className="text-emerald-700 font-black">
                {(materiaSeleccionada.stock || 0) + Number(formEntrada.cantidad)} {materiaSeleccionada.unidad_medida}
              </span>
            </div>
          )}

          <div className="pt-3 flex gap-3">
            <button
              type="button"
              onClick={() => setModalEntrada(false)}
              className="flex-1 py-3 rounded-xl bg-slate-100 font-bold text-slate-600 text-xs"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-500/30 transition-colors"
            >
              <i className="fas fa-truck-ramp-box mr-1.5"></i>
              Confirmar Entrada
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
