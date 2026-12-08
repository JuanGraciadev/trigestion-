import React, { useState, useEffect, useCallback } from 'react';
import api from '../../servicios/api';
import Modal from '../comunes/Modal';
import {
  alertaExito,
  alertaError,
  confirmarAccion,
  toastExito,
} from '../../servicios/notificaciones';

export default function PresentacionesModal({ isOpen, onClose, producto }) {
  const [presentaciones, setPresentaciones] = useState([]);
  const [materiasPrimas, setMateriasPrimas] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [modoCrear, setModoCrear] = useState(false);
  const [editandoId, setEditandoId] = useState(null);

  // Formulario de presentación
  const [formNombre, setFormNombre] = useState('');
  const [formUnidadesPorPaca, setFormUnidadesPorPaca] = useState(15);
  const [formPrecioPaca, setFormPrecioPaca] = useState('');
  // Insumos por unidad: [{ id_materia_prima, cantidad }]
  const [materialesUnidad, setMaterialesUnidad] = useState([]);
  // Insumos por paca: [{ id_materia_prima, cantidad }]
  const [materialesPaca, setMaterialesPaca] = useState([]);

  const cargarDatos = useCallback(async () => {
    if (!producto) return;
    setCargando(true);
    try {
      const [resPres, resMp] = await Promise.all([
        api.get(`/presentaciones?id_producto=${producto.id_producto}`),
        api.get('/materias-primas?limit=200')
      ]);

      if (resPres.ok) setPresentaciones(resPres.data || []);
      if (resMp.ok) setMateriasPrimas(resMp.data || []);
    } catch (err) {
      console.error(err);
      alertaError('Error', 'No se pudieron cargar las presentaciones.');
    } finally {
      setCargando(false);
    }
  }, [producto]);

  useEffect(() => {
    if (isOpen && producto) {
      setModoCrear(false);
      setEditandoId(null);
      cargarDatos();
    }
  }, [isOpen, producto, cargarDatos]);

  const abrirFormularioNuevo = () => {
    setEditandoId(null);
    setFormNombre(`Paca x 15 de ${producto.nombre}`);
    setFormUnidadesPorPaca(15);
    setFormPrecioPaca(producto.precio ? Number(producto.precio) * 15 : '');

    // Intentar preseleccionar insumos si existen
    const bot = materiasPrimas.find(m => /botella|bolsa/i.test(m.nombre));
    const tap = materiasPrimas.find(m => /tapa/i.test(m.nombre));
    const eti = materiasPrimas.find(m => /etiqueta/i.test(m.nombre));
    const ext = materiasPrimas.find(m => /exterior|empaque|plastico|funda/i.test(m.nombre));

    const inicialesUnidad = [];
    if (bot) inicialesUnidad.push({ id_materia_prima: bot.id_materia_prima, cantidad: 1 });
    if (tap) inicialesUnidad.push({ id_materia_prima: tap.id_materia_prima, cantidad: 1 });
    if (eti) inicialesUnidad.push({ id_materia_prima: eti.id_materia_prima, cantidad: 1 });

    const inicialesPaca = [];
    if (ext) inicialesPaca.push({ id_materia_prima: ext.id_materia_prima, cantidad: 1 });

    setMaterialesUnidad(inicialesUnidad.length ? inicialesUnidad : materiasPrimas.slice(0, 1).map(m => ({ id_materia_prima: m.id_materia_prima, cantidad: 1 })));
    setMaterialesPaca(inicialesPaca);
    setModoCrear(true);
  };

  const abrirFormularioEditar = (p) => {
    setEditandoId(p.id_presentacion);
    setFormNombre(p.nombre);
    setFormUnidadesPorPaca(p.unidades_por_paca);
    setFormPrecioPaca(p.precio_paca || '');
    setMaterialesUnidad((p.materiales_por_unidad || []).map(m => ({
      id_materia_prima: m.id_materia_prima,
      cantidad: m.cantidad
    })));
    setMaterialesPaca((p.materiales_por_paca || []).map(m => ({
      id_materia_prima: m.id_materia_prima,
      cantidad: m.cantidad
    })));
    setModoCrear(true);
  };

  const agregarFilaMaterialUnidad = () => {
    const primerMp = materiasPrimas[0]?.id_materia_prima || '';
    setMaterialesUnidad([...materialesUnidad, { id_materia_prima: primerMp, cantidad: 1 }]);
  };

  const eliminarFilaMaterialUnidad = (index) => {
    setMaterialesUnidad(materialesUnidad.filter((_, i) => i !== index));
  };

  const cambiarMaterialUnidad = (index, field, val) => {
    const list = [...materialesUnidad];
    list[index][field] = field === 'cantidad' ? Math.max(0.001, Number(val) || 0) : Number(val);
    setMaterialesUnidad(list);
  };

  const agregarFilaMaterialPaca = () => {
    const primerMp = materiasPrimas[0]?.id_materia_prima || '';
    setMaterialesPaca([...materialesPaca, { id_materia_prima: primerMp, cantidad: 1 }]);
  };

  const eliminarFilaMaterialPaca = (index) => {
    setMaterialesPaca(materialesPaca.filter((_, i) => i !== index));
  };

  const cambiarMaterialPaca = (index, field, val) => {
    const list = [...materialesPaca];
    list[index][field] = field === 'cantidad' ? Math.max(0.001, Number(val) || 0) : Number(val);
    setMaterialesPaca(list);
  };

  const handleGuardar = async (e) => {
    e.preventDefault();
    if (!formNombre.trim()) {
      alertaError('Campo requerido', 'Ingresa un nombre para la presentación.');
      return;
    }
    const unids = Number(formUnidadesPorPaca);
    if (isNaN(unids) || unids <= 0) {
      alertaError('Cantidad inválida', 'Las unidades por paca deben ser un entero positivo.');
      return;
    }

    const payload = {
      id_producto: producto.id_producto,
      nombre: formNombre.trim(),
      unidades_por_paca: unids,
      precio_paca: formPrecioPaca ? Number(formPrecioPaca) : Number(producto.precio) * unids,
      materiales_por_unidad: materialesUnidad.filter(m => m.id_materia_prima && m.cantidad > 0),
      materiales_por_paca: materialesPaca.filter(m => m.id_materia_prima && m.cantidad > 0)
    };

    try {
      if (editandoId) {
        await api.put(`/presentaciones/${editandoId}`, payload);
        toastExito('Presentación actualizada.');
      } else {
        await api.post('/presentaciones', payload);
        alertaExito('¡Presentación Creada!', `La presentación "${payload.nombre}" ha sido guardada.`);
      }
      setModoCrear(false);
      setEditandoId(null);
      cargarDatos();
    } catch (err) {
      alertaError('Error', err.message || 'No se pudo guardar la presentación.');
    }
  };

  const handleEliminar = async (idPres, nombre) => {
    const confirmado = await confirmarAccion({
      titulo: '¿Eliminar presentación?',
      texto: `¿Deseas deshabilitar la presentación "${nombre}"?`,
      icono: 'warning',
      textoConfirmar: 'Sí, eliminar',
      textoCancelar: 'Cancelar',
      esPeligroso: true
    });
    if (!confirmado) return;

    try {
      await api.delete(`/presentaciones/${idPres}`);
      toastExito('Presentación eliminada.');
      cargarDatos();
    } catch (err) {
      alertaError('Error', err.message || 'No se pudo eliminar la presentación.');
    }
  };

  if (!producto) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Presentaciones y Pacas: ${producto.nombre}`}
      maxWidth="max-w-4xl"
    >
      <div className="space-y-6 font-outfit">
        {/* Banner de Producto */}
        <div className="p-4 rounded-2xl bg-sky-50 border border-sky-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500 text-white flex items-center justify-center font-bold text-lg shadow-md shadow-sky-500/20">
              <i className="fas fa-boxes-stacked"></i>
            </div>
            <div>
              <div className="text-[11px] font-bold text-sky-600 uppercase tracking-widest">
                Configuración Comercial &amp; BOM
              </div>
              <div className="text-base font-black text-slate-800">
                {producto.nombre} <span className="text-slate-500 font-medium text-xs">(${Number(producto.precio).toFixed(2)} / unidad)</span>
              </div>
            </div>
          </div>

          {!modoCrear && (
            <button
              onClick={abrirFormularioNuevo}
              className="water-gradient text-white px-4 py-2 rounded-xl font-bold text-xs shadow-md shadow-sky-500/20 hover:scale-105 transition-all flex items-center gap-1.5"
            >
              <i className="fas fa-plus"></i>
              <span>Nueva Presentación / Paca</span>
            </button>
          )}
        </div>

        {/* Formulario Crear/Editar */}
        {modoCrear ? (
          <form onSubmit={handleGuardar} className="space-y-5 bg-slate-50/70 p-5 rounded-2xl border border-slate-200">
            <div className="flex justify-between items-center border-b border-slate-200 pb-3">
              <h3 className="font-black text-slate-800 text-sm flex items-center gap-2">
                <i className="fas fa-sliders text-sky-500"></i>
                {editandoId ? 'Editar Presentación Comercial' : 'Nueva Presentación en Paca / Agrupación'}
              </h3>
              <button
                type="button"
                onClick={() => setModoCrear(false)}
                className="text-xs font-bold text-slate-400 hover:text-slate-600"
              >
                Volver a la lista
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1">
                  Nombre de la Presentación *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Paca de 15 botellas, Paca de 18 bolsas..."
                  value={formNombre}
                  onChange={(e) => setFormNombre(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1">
                  Unidades por Paca *
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={formUnidadesPorPaca}
                  onChange={(e) => {
                    const u = parseInt(e.target.value, 10) || 1;
                    setFormUnidadesPorPaca(u);
                    if (!formPrecioPaca || formPrecioPaca === Number(producto.precio) * formUnidadesPorPaca) {
                      setFormPrecioPaca(Number(producto.precio) * u);
                    }
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-black text-sky-600"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1">
                  Precio de Venta por Paca ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="Dejar vacío para cálculo automático"
                  value={formPrecioPaca}
                  onChange={(e) => setFormPrecioPaca(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-800"
                />
                <span className="text-[10px] text-slate-400">
                  {formPrecioPaca && formUnidadesPorPaca ? `Equivale a $${(Number(formPrecioPaca) / Number(formUnidadesPorPaca)).toFixed(2)} por unidad.` : ''}
                </span>
              </div>
            </div>

            {/* SECCIÓN 1: Insumos consumidos por unidad fabricada */}
            <div className="pt-2">
              <div className="flex justify-between items-center mb-2">
                <div>
                  <h4 className="text-xs font-black text-slate-700 uppercase tracking-wide">
                    1. Insumos consumidos por cada UNIDAD fabricada
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    Se multiplicará por las unidades totales fabricadas (Ej: 1 botella, 1 tapa, 1 etiqueta).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={agregarFilaMaterialUnidad}
                  className="px-2.5 py-1 rounded-lg bg-sky-100 hover:bg-sky-200 text-sky-700 text-xs font-bold transition-colors"
                >
                  <i className="fas fa-plus mr-1"></i>Añadir Insumo
                </button>
              </div>

              {materialesUnidad.length === 0 ? (
                <div className="p-3 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                  Sin insumos por unidad configurados. Haz clic en "Añadir Insumo".
                </div>
              ) : (
                <div className="space-y-2">
                  {materialesUnidad.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3 bg-white p-2.5 rounded-xl border border-slate-200">
                      <div className="flex-1">
                        <select
                          value={item.id_materia_prima}
                          onChange={(e) => cambiarMaterialUnidad(idx, 'id_materia_prima', e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700"
                        >
                          <option value="">Selecciona materia prima...</option>
                          {materiasPrimas.map(m => (
                            <option key={m.id_materia_prima} value={m.id_materia_prima}>
                              {m.nombre} ({m.stock} {m.unidad_medida} en stock)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="w-32 flex items-center gap-1.5">
                        <input
                          type="number"
                          step="0.001"
                          min="0.001"
                          value={item.cantidad}
                          onChange={(e) => cambiarMaterialUnidad(idx, 'cantidad', e.target.value)}
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-center"
                        />
                        <span className="text-[11px] text-slate-400 font-medium">u/prod</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => eliminarFilaMaterialUnidad(idx)}
                        className="w-8 h-8 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 flex items-center justify-center transition-colors"
                      >
                        <i className="fas fa-trash-can text-xs"></i>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* SECCIÓN 2: Insumos consumidos por cada PACA empacada */}
            <div className="pt-2">
              <div className="flex justify-between items-center mb-2">
                <div>
                  <h4 className="text-xs font-black text-slate-700 uppercase tracking-wide">
                    2. Insumos adicionales por cada PACA empacada
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    Materiales de empaque exterior por bulto (Ej: 1 bolsa exterior, plástico termoencogible).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={agregarFilaMaterialPaca}
                  className="px-2.5 py-1 rounded-lg bg-indigo-100 hover:bg-indigo-200 text-indigo-700 text-xs font-bold transition-colors"
                >
                  <i className="fas fa-plus mr-1"></i>Añadir Empaque Paca
                </button>
              </div>

              {materialesPaca.length === 0 ? (
                <div className="p-3 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                  Sin insumos por paca. Si se requiere bolsa exterior o funda, haz clic en "Añadir Empaque Paca".
                </div>
              ) : (
                <div className="space-y-2">
                  {materialesPaca.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3 bg-white p-2.5 rounded-xl border border-slate-200">
                      <div className="flex-1">
                        <select
                          value={item.id_materia_prima}
                          onChange={(e) => cambiarMaterialPaca(idx, 'id_materia_prima', e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700"
                        >
                          <option value="">Selecciona material de empaque...</option>
                          {materiasPrimas.map(m => (
                            <option key={m.id_materia_prima} value={m.id_materia_prima}>
                              {m.nombre} ({m.stock} {m.unidad_medida} en stock)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="w-32 flex items-center gap-1.5">
                        <input
                          type="number"
                          step="0.001"
                          min="0.001"
                          value={item.cantidad}
                          onChange={(e) => cambiarMaterialPaca(idx, 'cantidad', e.target.value)}
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-center"
                        />
                        <span className="text-[11px] text-slate-400 font-medium">u/paca</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => eliminarFilaMaterialPaca(idx)}
                        className="w-8 h-8 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 flex items-center justify-center transition-colors"
                      >
                        <i className="fas fa-trash-can text-xs"></i>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-3 flex gap-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setModoCrear(false)}
                className="flex-1 py-2.5 rounded-xl bg-white border border-slate-200 font-bold text-slate-600 text-xs hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl water-gradient text-white font-bold text-xs shadow-md shadow-sky-500/20 hover:scale-[1.01]"
              >
                {editandoId ? 'Actualizar Presentación' : 'Guardar Presentación'}
              </button>
            </div>
          </form>
        ) : (
          /* Lista de Presentaciones Existentes */
          <div>
            {cargando ? (
              <div className="py-12 text-center text-slate-400 font-bold">
                <i className="fas fa-spinner fa-spin text-2xl mb-2 text-sky-500"></i>
                <p>Cargando configuraciones...</p>
              </div>
            ) : presentaciones.length === 0 ? (
              <div className="py-10 text-center text-slate-400 border border-dashed border-slate-200 rounded-2xl p-6">
                <i className="fas fa-box-open text-3xl mb-3 text-slate-300"></i>
                <p className="font-bold text-slate-600 text-sm">No hay presentaciones por paca configuradas para este producto</p>
                <p className="text-xs text-slate-400 mt-1">
                  Define pacas comerciales (ej: Paca de 15, 18, 24 unidades) con sus recetas de insumos.
                </p>
                <button
                  onClick={abrirFormularioNuevo}
                  className="mt-4 px-4 py-2 rounded-xl bg-sky-50 text-sky-600 font-bold text-xs hover:bg-sky-100 transition-colors"
                >
                  <i className="fas fa-plus mr-1.5"></i>Configurar Primera Presentación
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {presentaciones.map((p) => (
                  <div
                    key={p.id_presentacion}
                    className="p-5 rounded-2xl bg-white border border-slate-100 shadow-sm hover:border-sky-200 transition-all flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="font-black text-slate-800 text-base">{p.nombre}</span>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-sky-50 text-sky-700 border border-sky-100">
                          {p.unidades_por_paca} unidades / paca
                        </span>
                        {p.precio_paca > 0 && (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-emerald-50 text-emerald-700 border border-emerald-100">
                            ${Number(p.precio_paca).toFixed(2)} por paca
                          </span>
                        )}
                      </div>

                      {/* Resumen de Insumos */}
                      <div className="text-xs text-slate-500 space-y-1">
                        <div>
                          <strong className="text-slate-700">Insumos por unidad:</strong>{' '}
                          {(p.materiales_por_unidad || []).length > 0 ? (
                            p.materiales_por_unidad.map(m => `${m.cantidad} ${m.nombre}`).join(', ')
                          ) : (
                            <span className="text-slate-400 italic">Ninguno especificado</span>
                          )}
                        </div>
                        <div>
                          <strong className="text-slate-700">Empaque por paca:</strong>{' '}
                          {(p.materiales_por_paca || []).length > 0 ? (
                            p.materiales_por_paca.map(m => `${m.cantidad} ${m.nombre}`).join(', ')
                          ) : (
                            <span className="text-slate-400 italic">Sin empaque adicional</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <button
                        onClick={() => abrirFormularioEditar(p)}
                        className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-600 font-bold text-xs border border-slate-200 transition-colors flex items-center gap-1.5"
                      >
                        <i className="fas fa-pen text-[10px]"></i>
                        <span>Editar</span>
                      </button>
                      <button
                        onClick={() => handleEliminar(p.id_presentacion, p.nombre)}
                        className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold text-xs border border-rose-200 transition-colors flex items-center gap-1.5"
                      >
                        <i className="fas fa-trash text-[10px]"></i>
                        <span>Eliminar</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
