import React, { useState, useEffect, useCallback } from 'react';
import api from '../../servicios/api';
import Modal from '../comunes/Modal';
import {
  confirmarAccion,
  alertaExito,
  alertaError,
  toastExito,
} from '../../servicios/notificaciones';

export default function ProduccionView() {
  const [producciones, setProducciones] = useState([]);
  const [productos, setProductos] = useState([]);
  const [presentaciones, setPresentaciones] = useState([]);
  const [materiasPrimas, setMateriasPrimas] = useState([]);
  const [cargando, setCargando] = useState(true);

  // Modal Crear
  const [modalCrear, setModalCrear] = useState(false);
  const [modalidad, setModalidad] = useState('PACAS'); // 'PACAS' | 'UNIDADES'
  const [formData, setFormData] = useState({
    lote_produccion: '',
    id_producto: '',
    id_presentacion: '',
    cantidad_pacas: 5,
    cantidad_unidades: 10,
    descripcion: '',
    finalizar_inmediatamente: false,
  });

  // Estado del cálculo en tiempo real de requerimientos de insumos
  const [calculoInsumos, setCalculoInsumos] = useState(null);
  const [calculando, setCalculando] = useState(false);

  const cargarProduccion = useCallback(async () => {
    try {
      const res = await api.get('/produccion?limit=60');
      if (res.ok) {
        setProducciones(res.data || []);
        if (res.productos) setProductos(res.productos);
        if (res.presentaciones) setPresentaciones(res.presentaciones);
        if (res.materiasPrimas) setMateriasPrimas(res.materiasPrimas);
      }
    } catch (err) {
      console.error(err);
      alertaError('Error', 'No se pudieron cargar las órdenes de producción.');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarProduccion();
  }, [cargarProduccion]);

  // Presentaciones filtradas para el producto seleccionado
  const presentacionesProducto = presentaciones.filter(
    (p) => String(p.id_producto) === String(formData.id_producto)
  );

  // Calcular requerimientos de insumos en tiempo real
  const calcularRequerimientos = useCallback(async () => {
    if (!formData.id_producto) {
      setCalculoInsumos(null);
      return;
    }

    setCalculando(true);
    try {
      const res = await api.post('/produccion/calcular-requerimientos', {
        id_producto: Number(formData.id_producto),
        modalidad,
        cantidad_pacas: Number(formData.cantidad_pacas) || 1,
        cantidad_unidades: Number(formData.cantidad_unidades) || 1,
        id_presentacion: formData.id_presentacion ? Number(formData.id_presentacion) : undefined,
      });

      if (res.ok && res.data) {
        setCalculoInsumos(res.data);
      }
    } catch (err) {
      setCalculoInsumos(null);
    } finally {
      setCalculando(false);
    }
  }, [formData.id_producto, formData.id_presentacion, formData.cantidad_pacas, formData.cantidad_unidades, modalidad]);

  useEffect(() => {
    if (modalCrear) {
      calcularRequerimientos();
    }
  }, [modalCrear, calcularRequerimientos]);

  const abrirModalCrear = () => {
    const primerProd = productos[0]?.id_producto || '';
    const presPrimerProd = presentaciones.filter((p) => String(p.id_producto) === String(primerProd));

    setModalidad(presPrimerProd.length > 0 ? 'PACAS' : 'UNIDADES');
    setFormData({
      lote_produccion: `PROD-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`,
      id_producto: primerProd,
      id_presentacion: presPrimerProd[0]?.id_presentacion || '',
      cantidad_pacas: 5,
      cantidad_unidades: 15,
      descripcion: '',
      finalizar_inmediatamente: true,
    });
    setModalCrear(true);
  };

  const handleProductoChange = (idProd) => {
    const pres = presentaciones.filter((p) => String(p.id_producto) === String(idProd));
    setFormData((prev) => ({
      ...prev,
      id_producto: idProd,
      id_presentacion: pres[0]?.id_presentacion || '',
    }));
    if (pres.length === 0 && modalidad === 'PACAS') {
      setModalidad('UNIDADES');
    }
  };

  const handleCrear = async (e) => {
    e.preventDefault();

    if (calculoInsumos && !calculoInsumos.suficiente) {
      alertaError(
        'Insumos Insuficientes',
        'No hay existencias suficientes de materias primas para fabricar esta orden. Revisa la disponibilidad de insumos.'
      );
      return;
    }

    try {
      const payload = {
        lote_produccion: formData.lote_produccion,
        id_producto: Number(formData.id_producto),
        modalidad,
        cantidad_pacas: modalidad === 'PACAS' ? Number(formData.cantidad_pacas) : undefined,
        cantidad: modalidad === 'PACAS'
          ? (calculoInsumos ? calculoInsumos.unidades_fabricadas : Number(formData.cantidad_pacas) * 15)
          : Number(formData.cantidad_unidades),
        id_presentacion: modalidad === 'PACAS' && formData.id_presentacion ? Number(formData.id_presentacion) : undefined,
        descripcion: formData.descripcion,
        finalizar_inmediatamente: formData.finalizar_inmediatamente,
      };

      const res = await api.post('/produccion', payload);
      setModalCrear(false);
      cargarProduccion();

      if (formData.finalizar_inmediatamente) {
        alertaExito(
          '¡Producción Fabricada e Ingresada!',
          `Se fabricaron ${res.unidades_fabricadas || payload.cantidad} unidades terminadas, ingresadas directamente al inventario con descuento automático de materias primas.`
        );
      } else {
        alertaExito(
          'Orden Iniciada',
          'La orden de producción se encuentra en curso en la planta.'
        );
      }
    } catch (err) {
      alertaError('Error en producción', err.message || 'Verifica los insumos disponibles.');
    }
  };

  const handleFinalizar = async (idProduccion) => {
    const confirmado = await confirmarAccion({
      titulo: '¿Finalizar orden de producción?',
      texto: 'Esto ingresará las unidades fabricadas al inventario de productos terminados y descontará automáticamente las materias primas consumidas.',
      icono: 'question',
      textoConfirmar: 'Sí, finalizar y descontar insumos',
      textoCancelar: 'Cancelar',
      colorConfirmar: '#10b981',
    });

    if (!confirmado) return;

    try {
      const res = await api.patch(`/produccion/${idProduccion}/finalizar`);
      cargarProduccion();
      alertaExito(
        '¡Producción Finalizada con Éxito!',
        res.message || 'Se sumaron las unidades al inventario y se descontaron las materias primas consumidas.'
      );
    } catch (err) {
      alertaError('Error al finalizar producción', err.message || 'No se pudo procesar la finalización.');
    }
  };

  return (
    <div className="space-y-8 animate-fade font-outfit">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <div className="inline-block px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-600 font-bold text-xs mb-3 shadow-sm">
            <i className="fas fa-industry mr-1.5"></i>Planta, Fabricación &amp; Pacas
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-slate-800 tracking-tight leading-tight">
            Control de <span className="premium-gradient-text">Producción</span>
          </h1>
          <p className="text-slate-500 mt-2 text-sm sm:text-base font-medium max-w-xl">
            Fabrica productos en unidades individuales o por pacas con cálculo y descuento automático de materias primas.
          </p>
        </div>

        <button
          onClick={abrirModalCrear}
          className="water-gradient text-white px-6 py-4 rounded-2xl font-bold shadow-lg shadow-sky-500/30 hover:shadow-sky-500/50 transform hover:-translate-y-1 transition-all flex items-center gap-3 w-full sm:w-auto justify-center"
        >
          <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
            <i className="fas fa-play text-lg"></i>
          </div>
          <div className="text-left">
            <div className="text-[10px] text-white/80 uppercase tracking-wider font-bold">
              Nueva Fabricación
            </div>
            <div className="text-base">Iniciar Producción</div>
          </div>
        </button>
      </div>

      {/* Tabla de Órdenes */}
      <div className="glass-card rounded-[2rem] p-6 sm:p-8 border border-white/80 premium-shadow">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-black text-slate-800 tracking-tight">
            Historial de Órdenes de Producción
          </h2>
          <span className="text-xs font-bold text-slate-400">
            Total: {producciones.length} órdenes registradas
          </span>
        </div>

        {cargando ? (
          <div className="py-16 text-center text-slate-400 font-bold">
            <i className="fas fa-spinner fa-spin text-3xl mb-3 text-sky-500"></i>
            <p>Cargando órdenes de producción...</p>
          </div>
        ) : producciones.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <i className="fas fa-industry text-4xl mb-3 text-slate-300"></i>
            <p className="font-bold text-base text-slate-600">No hay órdenes de producción registradas</p>
            <p className="text-xs text-slate-400 mt-1">Haz clic en "Iniciar Producción" para registrar el primer lote.</p>
          </div>
        ) : (
          <div className="overflow-x-auto custom-scrollbar w-full">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-black text-slate-400 uppercase tracking-widest">
                  <th className="pb-3 px-4"># Orden</th>
                  <th className="pb-3 px-4">Lote</th>
                  <th className="pb-3 px-4">Producto Terminado</th>
                  <th className="pb-3 px-4">Modalidad</th>
                  <th className="pb-3 px-4">Unidades Fabricadas</th>
                  <th className="pb-3 px-4">Insumos Descontados</th>
                  <th className="pb-3 px-4">Operario</th>
                  <th className="pb-3 px-4">Estado</th>
                  <th className="pb-3 px-4 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-sm font-medium text-slate-600">
                {producciones.map((p) => (
                  <tr key={p.id_produccion} className="hover:bg-sky-50/40 transition-colors">
                    <td className="py-4 px-4 font-black text-sky-600">
                      #{p.id_produccion}
                    </td>
                    <td className="py-4 px-4 font-bold text-slate-800">
                      {p.lote_produccion}
                    </td>
                    <td className="py-4 px-4 font-bold text-slate-800">
                      {p.producto_nombre}
                    </td>
                    <td className="py-4 px-4">
                      {p.modalidad === 'PACAS' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                          <i className="fas fa-cubes text-[10px]"></i>
                          <span>{p.cantidad_pacas || Math.ceil((p.unidades_fabricadas || p.cantidad) / (p.unidades_por_paca || 1))} pacas ({p.unidades_por_paca || 15} u/p)</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600">
                          <i className="fas fa-bottle-water text-[10px]"></i>
                          <span>Unidades sueltas</span>
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-4 font-black text-slate-800">
                      {p.unidades_fabricadas || p.cantidad} unidades
                    </td>
                    <td className="py-4 px-4 text-xs">
                      {p.materiales_consumidos && p.materiales_consumidos.length > 0 ? (
                        <div className="space-y-0.5">
                          {p.materiales_consumidos.slice(0, 2).map((m, idx) => (
                            <div key={idx} className="text-slate-500 font-medium truncate max-w-[180px]">
                              • {m.cantidad} {m.unidad_medida} {m.nombre}
                            </div>
                          ))}
                          {p.materiales_consumidos.length > 2 && (
                            <span className="text-[10px] text-sky-600 font-bold">
                              +{p.materiales_consumidos.length - 2} insumos más
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">Descuento estándar</span>
                      )}
                    </td>
                    <td className="py-4 px-4 text-xs font-semibold">
                      {p.usuario_nombre}
                    </td>
                    <td className="py-4 px-4">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                          p.estado === 'Finalizada'
                            ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                            : 'bg-amber-50 text-amber-600 border border-amber-200 animate-pulse'
                        }`}
                      >
                        {p.estado}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right">
                      {p.estado !== 'Finalizada' ? (
                        <button
                          onClick={() => handleFinalizar(p.id_produccion)}
                          className="px-3.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs inline-flex items-center gap-1.5 border border-emerald-200 transition-colors shadow-sm"
                        >
                          <i className="fas fa-check"></i>
                          <span>Finalizar</span>
                        </button>
                      ) : (
                        <span className="text-xs font-bold text-slate-400 inline-flex items-center gap-1">
                          <i className="fas fa-check-double text-emerald-500"></i>Completada
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Iniciar / Fabricar Producción */}
      <Modal
        isOpen={modalCrear}
        onClose={() => setModalCrear(false)}
        title="Registrar Orden de Producción"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleCrear} className="space-y-5">
          {/* Selector de Modalidad: Pacas vs Unidades */}
          <div className="flex p-1.5 rounded-2xl bg-slate-100 border border-slate-200 gap-1">
            <button
              type="button"
              onClick={() => setModalidad('PACAS')}
              className={`flex-1 py-2.5 rounded-xl font-black text-xs transition-all flex items-center justify-center gap-2 ${
                modalidad === 'PACAS'
                  ? 'bg-white text-indigo-600 shadow-sm border border-slate-200/60'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <i className="fas fa-cubes"></i>
              <span>Fabricación por Pacas / Bultos</span>
            </button>
            <button
              type="button"
              onClick={() => setModalidad('UNIDADES')}
              className={`flex-1 py-2.5 rounded-xl font-black text-xs transition-all flex items-center justify-center gap-2 ${
                modalidad === 'UNIDADES'
                  ? 'bg-white text-sky-600 shadow-sm border border-slate-200/60'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <i className="fas fa-bottle-water"></i>
              <span>Fabricación por Unidades Individuales</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1">
                Lote de Producción *
              </label>
              <input
                type="text"
                required
                value={formData.lote_produccion}
                onChange={(e) => setFormData({ ...formData, lote_produccion: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1">
                Producto a Fabricar *
              </label>
              <select
                required
                value={formData.id_producto}
                onChange={(e) => handleProductoChange(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800"
              >
                <option value="">Selecciona el producto...</option>
                {productos.map((p) => (
                  <option key={p.id_producto} value={p.id_producto}>
                    {p.nombre}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Campos específicos por modalidad */}
          {modalidad === 'PACAS' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100">
              <div>
                <label className="block text-[11px] font-bold text-indigo-900 uppercase tracking-widest mb-1">
                  Presentación de Paca Comercial *
                </label>
                <select
                  required
                  value={formData.id_presentacion}
                  onChange={(e) => setFormData({ ...formData, id_presentacion: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-white text-xs font-bold text-slate-800"
                >
                  <option value="">Selecciona la presentación...</option>
                  {presentacionesProducto.map((pr) => (
                    <option key={pr.id_presentacion} value={pr.id_presentacion}>
                      {pr.nombre} ({pr.unidades_por_paca} unidades / paca)
                    </option>
                  ))}
                </select>
                {presentacionesProducto.length === 0 && (
                  <p className="text-[11px] text-amber-600 font-bold mt-1">
                    Este producto no tiene pacas configuradas. Configúralas en la sección "Productos".
                  </p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-indigo-900 uppercase tracking-widest mb-1">
                  Cantidad de Pacas a Fabricar *
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={formData.cantidad_pacas}
                  onChange={(e) => setFormData({ ...formData, cantidad_pacas: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-white text-sm font-black text-indigo-600"
                />
              </div>

              <div className="sm:col-span-2 p-3 bg-white rounded-xl border border-indigo-100 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-600">Equivalencia a ingresar en inventario terminado:</span>
                <span className="text-sm font-black text-indigo-600">
                  {calculoInsumos ? calculoInsumos.unidades_fabricadas : Number(formData.cantidad_pacas || 0) * 15} unidades individuales
                </span>
              </div>
            </div>
          ) : (
            <div className="bg-sky-50/50 p-4 rounded-2xl border border-sky-100">
              <label className="block text-[11px] font-bold text-sky-900 uppercase tracking-widest mb-1">
                Cantidad de Unidades Individuales a Fabricar *
              </label>
              <input
                type="number"
                min="1"
                required
                value={formData.cantidad_unidades}
                onChange={(e) => setFormData({ ...formData, cantidad_unidades: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 bg-white text-sm font-black text-sky-600"
              />
            </div>
          )}

          {/* TABLA DE ANÁLISIS Y VALIDACIÓN DE MATERIAS PRIMAS */}
          <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/70 space-y-3">
            <div className="flex justify-between items-center">
              <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <i className="fas fa-clipboard-check text-sky-500"></i>
                Insumos Requeridos vs. Existencias Disponibles
              </h4>
              {calculando && (
                <span className="text-[11px] text-sky-600 font-bold flex items-center gap-1">
                  <i className="fas fa-spinner fa-spin"></i>Verificando stock...
                </span>
              )}
            </div>

            {calculoInsumos && calculoInsumos.requerimientos && calculoInsumos.requerimientos.length > 0 ? (
              <div className="space-y-2">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-[10px] font-black text-slate-400 uppercase tracking-wider">
                        <th className="pb-1.5">Materia Prima</th>
                        <th className="pb-1.5 text-center">Consumo Requerido</th>
                        <th className="pb-1.5 text-center">Disponible</th>
                        <th className="pb-1.5 text-right">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {calculoInsumos.requerimientos.map((r) => (
                        <tr key={r.id_materia_prima} className="py-2">
                          <td className="py-2 font-bold text-slate-800">{r.nombre}</td>
                          <td className="py-2 text-center font-black text-slate-700">
                            {r.requerido} {r.unidad_medida}
                          </td>
                          <td className="py-2 text-center font-bold text-slate-600">
                            {r.disponible} {r.unidad_medida}
                          </td>
                          <td className="py-2 text-right">
                            {r.suficiente ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-600 border border-emerald-200">
                                <i className="fas fa-check mr-1"></i>Suficiente
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-50 text-rose-600 border border-rose-200">
                                <i className="fas fa-triangle-exclamation mr-1"></i>Faltan {r.faltante}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {!calculoInsumos.suficiente && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-start gap-2">
                    <i className="fas fa-circle-exclamation text-rose-500 mt-0.5"></i>
                    <div>
                      <strong className="block font-bold">¡Inventario de materias primas insuficiente!</strong>
                      <span>
                        Faltan insumos para completar esta orden. Ajusta la cantidad o abastece la materia prima antes de fabricar.
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">
                Selecciona un producto y cantidad para analizar los insumos que se consumirán.
              </p>
            )}
          </div>

          {/* Checkbox de Finalización Inmediata */}
          <div className="flex items-center gap-2 p-3 bg-emerald-50/60 rounded-xl border border-emerald-100">
            <input
              type="checkbox"
              id="finalizarCheck"
              checked={formData.finalizar_inmediatamente}
              onChange={(e) => setFormData({ ...formData, finalizar_inmediatamente: e.target.checked })}
              className="w-4 h-4 text-emerald-600 rounded"
            />
            <label htmlFor="finalizarCheck" className="text-xs font-bold text-emerald-900 cursor-pointer">
              Finalizar orden e ingresar unidades al inventario inmediatamente (descuenta insumos al instante).
            </label>
          </div>

          <div className="pt-2 flex gap-3">
            <button
              type="button"
              onClick={() => setModalCrear(false)}
              className="flex-1 py-3 rounded-xl bg-slate-100 font-bold text-slate-600 text-xs"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={calculoInsumos && !calculoInsumos.suficiente}
              className={`flex-1 py-3 rounded-xl font-bold text-xs text-white shadow-md transition-all ${
                calculoInsumos && !calculoInsumos.suficiente
                  ? 'bg-slate-300 cursor-not-allowed shadow-none'
                  : 'water-gradient shadow-sky-500/20 hover:scale-[1.01]'
              }`}
            >
              {formData.finalizar_inmediatamente ? 'Fabricar y Finalizar' : 'Iniciar Producción'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
