import React, { useState, useEffect } from 'react';
import api from '../../servicios/api';
import Modal from '../comunes/Modal';
import {
  confirmarAccion,
  alertaExito,
  alertaError,
  toastExito,
} from '../../servicios/notificaciones';

export default function LotesView() {
  const [lotes, setLotes] = useState([]);
  const [cargando, setCargando] = useState(true);

  // Modales
  const [modalCrearLote, setModalCrearLote] = useState(false);
  const [codigoLote, setCodigoLote] = useState('');

  // Detalles Modal
  const [modalDetalles, setModalDetalles] = useState(false);
  const [loteActual, setLoteActual] = useState(null);
  const [detalles, setDetalles] = useState([]);

  // Formulario nuevo detalle
  const [modalNuevoDetalle, setModalNuevoDetalle] = useState(false);
  const [detalleForm, setDetalleForm] = useState({
    unidades: '',
    tipo_envase: '',
    capacidad: '',
    proveedor: '',
  });

  const cargarLotes = async () => {
    try {
      const res = await api.get('/lotes?limit=50');
      if (res.ok) {
        setLotes(res.data || []);
      }
    } catch (err) {
      console.error(err);
      alertaError('Error', 'No se pudieron cargar los lotes.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarLotes();
  }, []);

  const handleCrearLote = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/lotes', { codigo_lote: codigoLote });
      setModalCrearLote(false);
      setCodigoLote('');
      cargarLotes();
      alertaExito('¡Lote Creado!', `Lote ${codigoLote} registrado con éxito.`);
      if (res.lote) {
        handleVerDetalles(res.lote);
      }
    } catch (err) {
      alertaError('Error al crear lote', err.message || 'Verifica el código de lote.');
    }
  };

  const handleVerDetalles = async (lote) => {
    setLoteActual(lote);
    try {
      const res = await api.get(`/lotes/${lote.id_lote}/detalles`);
      if (res.ok) {
        setDetalles(res.detalles || []);
        setModalDetalles(true);
      }
    } catch (err) {
      alertaError('Error al obtener detalles', err.message || 'No se pudieron cargar los detalles del lote.');
    }
  };

  const handleGuardarDetalle = async (e) => {
    e.preventDefault();
    try {
      await api.post('/lotes/detalles', {
        id_lote: loteActual.id_lote,
        unidades: Number(detalleForm.unidades),
        tipo_envase: detalleForm.tipo_envase,
        capacidad: detalleForm.capacidad,
        proveedor: detalleForm.proveedor,
      });
      setModalNuevoDetalle(false);
      setDetalleForm({ unidades: '', tipo_envase: '', capacidad: '', proveedor: '' });
      handleVerDetalles(loteActual);
      cargarLotes();
      alertaExito(
        'Detalle Añadido',
        'Se registraron los envases e ingresaron automáticamente a Materia Prima.'
      );
    } catch (err) {
      alertaError('Error al guardar detalle', err.message || 'Verifica los campos obligatorios.');
    }
  };

  const handleEliminarLote = async (id, codigo = 'este lote') => {
    const confirmado = await confirmarAccion({
      titulo: '¿Eliminar lote?',
      texto: `¿Deseas eliminar "${codigo}" y todos sus detalles asociados en cascada?`,
      icono: 'warning',
      textoConfirmar: 'Sí, eliminar',
      textoCancelar: 'Cancelar',
      esPeligroso: true,
    });

    if (!confirmado) return;

    try {
      await api.delete(`/lotes/${id}`);
      cargarLotes();
      toastExito('Lote eliminado correctamente.');
    } catch (err) {
      alertaError('Error al eliminar lote', err.message || 'No se pudo eliminar el lote.');
    }
  };

  return (
    <div className="space-y-8 animate-fade font-outfit">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <div className="inline-block px-3 py-1 rounded-full bg-sky-50 border border-sky-100 text-sky-600 font-bold text-xs mb-3 shadow-sm">
            <i className="fas fa-box-open mr-1.5"></i>Trazabilidad & Materia Prima
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-slate-800 tracking-tight leading-tight">
            Gestión de <span className="premium-gradient-text">Lotes</span>
          </h1>
          <p className="text-slate-500 mt-2 text-sm sm:text-base font-medium max-w-xl">
            Control de códigos de lote, recepción de envases de proveedores y trazabilidad.
          </p>
        </div>

        <button
          onClick={() => {
            setCodigoLote(`LOT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`);
            setModalCrearLote(true);
          }}
          className="water-gradient text-white px-6 py-4 rounded-2xl font-bold shadow-lg shadow-sky-500/30 hover:shadow-sky-500/50 transform hover:-translate-y-1 transition-all flex items-center gap-3 w-full sm:w-auto justify-center"
        >
          <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
            <i className="fas fa-plus text-lg"></i>
          </div>
          <div className="text-left">
            <div className="text-[10px] text-white/80 uppercase tracking-wider font-bold">
              Nuevo Registro
            </div>
            <div className="text-base">Crear Lote</div>
          </div>
        </button>
      </div>

      {/* Table Card */}
      <div className="glass-card rounded-[2rem] p-6 sm:p-8 border border-white/80 premium-shadow">
        <h2 className="text-xl font-black text-slate-800 tracking-tight mb-6">
          Lotes Registrados
        </h2>

        {cargando ? (
          <div className="py-16 text-center text-slate-400 font-bold">
            <i className="fas fa-spinner fa-spin text-3xl mb-3 text-sky-500"></i>
            <p>Cargando lotes...</p>
          </div>
        ) : lotes.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <p className="font-bold text-base text-slate-600">No hay lotes registrados</p>
          </div>
        ) : (
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-black text-slate-400 uppercase tracking-widest">
                  <th className="pb-3 px-4"># Lote</th>
                  <th className="pb-3 px-4">Código de Lote</th>
                  <th className="pb-3 px-4">Responsable</th>
                  <th className="pb-3 px-4">Detalles / Envases</th>
                  <th className="pb-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-sm font-medium text-slate-600">
                {lotes.map((l) => (
                  <tr key={l.id_lote} className="hover:bg-sky-50/40 transition-colors">
                    <td className="py-4 px-4 font-black text-sky-600">
                      #{l.id_lote}
                    </td>
                    <td className="py-4 px-4 font-black text-slate-800 text-base">
                      {l.codigo_lote}
                    </td>
                    <td className="py-4 px-4">
                      <div className="font-bold text-slate-700">{l.usuario_nombre}</div>
                    </td>
                    <td className="py-4 px-4">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-600 border border-indigo-100">
                        <i className="fas fa-box-archive text-[10px]"></i>
                        <span>{l.detalles_count || 0} línea(s)</span>
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleVerDetalles(l)}
                          className="px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-600 font-bold text-xs flex items-center gap-1.5 transition-colors"
                        >
                          <i className="fas fa-list-check"></i>
                          <span>Ver / Agregar Envases</span>
                        </button>
                        <button
                          onClick={() => handleEliminarLote(l.id_lote)}
                          className="w-8 h-8 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center transition-colors"
                          title="Eliminar lote"
                        >
                          <i className="fas fa-trash-can text-xs"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Crear Lote */}
      <Modal
        isOpen={modalCrearLote}
        onClose={() => setModalCrearLote(false)}
        title="Crear Nuevo Lote"
      >
        <form onSubmit={handleCrearLote} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
              Código de Lote *
            </label>
            <input
              type="text"
              required
              value={codigoLote}
              onChange={(e) => setCodigoLote(e.target.value)}
              placeholder="Ej: LOT-2026-001"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-bold"
            />
          </div>

          <div className="pt-4 flex gap-3">
            <button
              type="button"
              onClick={() => setModalCrearLote(false)}
              className="flex-1 py-3 rounded-xl bg-slate-100 font-bold text-slate-600"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 py-3 rounded-xl water-gradient text-white font-bold"
            >
              Crear Lote
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Detalles del Lote */}
      {loteActual && (
        <Modal
          isOpen={modalDetalles}
          onClose={() => setModalDetalles(false)}
          title={`Detalles del Lote: ${loteActual.codigo_lote}`}
          maxWidth="max-w-4xl"
        >
          <div className="space-y-6">
            <div className="flex justify-between items-center pb-2">
              <p className="text-xs text-slate-500 font-medium">
                Los detalles registrados ingresan automáticamente al inventario de Materia Prima.
              </p>
              <button
                onClick={() => setModalNuevoDetalle(true)}
                className="px-4 py-2 rounded-xl water-gradient text-white text-xs font-bold shadow-md flex items-center gap-2 shrink-0"
              >
                <i className="fas fa-plus"></i>
                <span>Nuevo Envase / Insumo</span>
              </button>
            </div>

            {detalles.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 rounded-2xl text-slate-400">
                <p className="font-bold text-slate-600">Este lote aún no tiene detalles de envases</p>
                <p className="text-xs mt-1">Haz clic en "Nuevo Envase / Insumo" para registrar unidades.</p>
              </div>
            ) : (
              <div className="border border-slate-100 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 font-bold text-slate-500 uppercase">
                    <tr>
                      <th className="p-3">Tipo Envase</th>
                      <th className="p-3">Capacidad</th>
                      <th className="p-3">Proveedor</th>
                      <th className="p-3 text-right">Unidades Recibidas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {detalles.map((d) => (
                      <tr key={d.id_detalles} className="hover:bg-slate-50/50">
                        <td className="p-3 font-bold text-slate-800">{d.tipo_envase}</td>
                        <td className="p-3 text-slate-600">{d.capacidad}</td>
                        <td className="p-3 text-slate-600">{d.proveedor || 'N/A'}</td>
                        <td className="p-3 text-right font-black text-sky-600 text-sm">
                          {d.unidades} u.
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Modal Registrar Nuevo Detalle */}
      <Modal
        isOpen={modalNuevoDetalle}
        onClose={() => setModalNuevoDetalle(false)}
        title="Añadir Envase a Lote"
      >
        <form onSubmit={handleGuardarDetalle} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
                Tipo de Envase *
              </label>
              <input
                type="text"
                required
                value={detalleForm.tipo_envase}
                onChange={(e) =>
                  setDetalleForm({ ...detalleForm, tipo_envase: e.target.value })
                }
                placeholder="Ej: Garrafon Policarbonato, Pet 600ml..."
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
                Capacidad
              </label>
              <input
                type="text"
                value={detalleForm.capacidad}
                onChange={(e) =>
                  setDetalleForm({ ...detalleForm, capacidad: e.target.value })
                }
                placeholder="Ej: 20L, 600ml, 1 Galón..."
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
                Proveedor
              </label>
              <input
                type="text"
                value={detalleForm.proveedor}
                onChange={(e) =>
                  setDetalleForm({ ...detalleForm, proveedor: e.target.value })
                }
                placeholder="Ej: Plasticos del Norte S.A.S"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
                Cantidad de Unidades *
              </label>
              <input
                type="number"
                min="1"
                required
                value={detalleForm.unidades}
                onChange={(e) =>
                  setDetalleForm({ ...detalleForm, unidades: e.target.value })
                }
                placeholder="Ej: 500"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-bold"
              />
            </div>
          </div>

          <div className="pt-4 flex gap-3">
            <button
              type="button"
              onClick={() => setModalNuevoDetalle(false)}
              className="flex-1 py-3 rounded-xl bg-slate-100 font-bold text-slate-600"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 py-3 rounded-xl water-gradient text-white font-bold"
            >
              Registrar Envases
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
