import React, { useState, useEffect } from 'react';
import api from '../../servicios/api';
import Modal from '../comunes/Modal';
import FacturaModal from '../comunes/FacturaModal';
import { alertaError, alertaExito } from '../../servicios/notificaciones';

export default function MisComprasView() {
  const [compras, setCompras]           = useState([]);
  const [cargando, setCargando]         = useState(true);
  const [facturaData, setFacturaData]   = useState(null);
  const [modalFactura, setModalFactura] = useState(false);

  // Solicitud de devolución
  const [modalDevolucion, setModalDevolucion]     = useState(false);
  const [ventaSeleccionada, setVentaSeleccionada] = useState(null);
  const [itemRetornable, setItemRetornable]       = useState(null);
  const [cantidadDev, setCantidadDev]             = useState(1);
  const [notasDev, setNotasDev]                   = useState('');
  const [enviando, setEnviando]                   = useState(false);

  // Mis solicitudes enviadas
  const [misSolicitudes, setMisSolicitudes] = useState([]);

  const cargarCompras = async () => {
    try {
      const res = await api.get('/ventas/mis-compras');
      if (res.ok) setCompras(res.ventas || []);
    } catch (err) {
      alertaError('Error', 'No se pudieron cargar tus compras.');
    } finally {
      setCargando(false);
    }
  };

  const cargarMisSolicitudes = async () => {
    try {
      const res = await api.get('/solicitudes-devolucion/mis-solicitudes');
      if (res.ok) setMisSolicitudes(res.solicitudes || []);
    } catch {/* silencioso */}
  };

  useEffect(() => {
    cargarCompras();
    cargarMisSolicitudes();
  }, []);

  const handleVerFactura = async (idVenta) => {
    try {
      const res = await api.get(`/ventas/factura/${idVenta}`);
      if (res.ok && res.factura) {
        setFacturaData(res.factura);
        setModalFactura(true);
      }
    } catch (err) {
      alertaError('Error', err.message || 'No se pudo obtener la factura.');
    }
  };

  // Determinar si una venta tiene ítems retornables y el pedido está entregado
  const retornableDeVenta = (compra) => {
    if (compra.estado !== 'Entregado') return null;
    return (compra.detalles || []).find(d => d.retornable);
  };

  const tieneSolicitudPendiente = (idVenta, idProducto) =>
    misSolicitudes.some(
      s => s.id_venta === idVenta && s.id_producto === idProducto && s.estado === 'pendiente'
    );

  const abrirModalDevolucion = (compra, item) => {
    setVentaSeleccionada(compra);
    setItemRetornable(item);
    setCantidadDev(1);
    setNotasDev('');
    setModalDevolucion(true);
  };

  const handleSolicitarDevolucion = async (e) => {
    e.preventDefault();
    if (!ventaSeleccionada || !itemRetornable) return;
    setEnviando(true);
    try {
      await api.post('/solicitudes-devolucion/solicitar', {
        id_producto: itemRetornable.id_producto,
        id_venta:    ventaSeleccionada.id_venta,
        cantidad:    cantidadDev,
        notas:       notasDev
      });
      setModalDevolucion(false);
      alertaExito('¡Solicitud enviada!', 'El equipo recibirá tu solicitud y procesará la devolución pronto.');
      cargarMisSolicitudes();
    } catch (err) {
      alertaError('Error', err.message || 'No se pudo enviar la solicitud.');
    } finally {
      setEnviando(false);
    }
  };

  const estadoBadge = (estado) => {
    const map = {
      pendiente:  'bg-amber-50 text-amber-600 border-amber-200',
      procesada:  'bg-emerald-50 text-emerald-600 border-emerald-200',
      rechazada:  'bg-rose-50 text-rose-600 border-rose-200',
    };
    return map[estado] || 'bg-slate-50 text-slate-600 border-slate-200';
  };

  return (
    <div className="space-y-8 animate-fade font-outfit">
      {/* Header */}
      <div>
        <div className="inline-block px-3 py-1 rounded-full bg-sky-50 border border-sky-100 text-sky-600 font-bold text-xs mb-3 shadow-sm">
          <i className="fas fa-shopping-bag mr-1.5"></i>Historial de Pedidos
        </div>
        <h1 className="text-3xl sm:text-5xl font-black text-slate-800 tracking-tight leading-tight">
          Mis <span className="premium-gradient-text">Compras</span>
        </h1>
        <p className="text-slate-500 mt-2 text-sm sm:text-base font-medium max-w-xl">
          Revisa el estado de cada solicitud, fechas de entrega y descarga tus comprobantes.
          Si compraste un producto retornable entregado, puedes solicitar la devolución del envase.
        </p>
      </div>

      {/* Tabla de compras */}
      <div className="glass-card rounded-[2rem] p-6 sm:p-8 border border-white/80 premium-shadow">
        {cargando ? (
          <div className="py-16 text-center text-slate-400 font-bold">
            <i className="fas fa-spinner fa-spin text-3xl mb-3 text-sky-500"></i>
            <p>Cargando tus compras...</p>
          </div>
        ) : compras.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <div className="w-16 h-16 rounded-full bg-slate-50 text-slate-300 flex items-center justify-center text-2xl mx-auto mb-3">
              <i className="fas fa-receipt"></i>
            </div>
            <p className="font-bold text-slate-600 text-base">Aún no tienes compras registradas</p>
          </div>
        ) : (
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-black text-slate-400 uppercase tracking-widest">
                  <th className="pb-3 px-4"># Pedido</th>
                  <th className="pb-3 px-4">Fecha</th>
                  <th className="pb-3 px-4">Productos</th>
                  <th className="pb-3 px-4">Método</th>
                  <th className="pb-3 px-4">Total</th>
                  <th className="pb-3 px-4">Estado</th>
                  <th className="pb-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-sm font-medium text-slate-600">
                {compras.map((c) => {
                  const itemRet = retornableDeVenta(c);
                  const yaSolicitado = itemRet && tieneSolicitudPendiente(c.id_venta, itemRet.id_producto);
                  return (
                    <tr key={c.id_venta} className="hover:bg-sky-50/40 transition-colors">
                      <td className="py-4 px-4 font-black text-sky-600">#{c.id_venta}</td>
                      <td className="py-4 px-4">{c.fecha ? new Date(c.fecha).toLocaleDateString() : ''}</td>
                      <td className="py-4 px-4 max-w-xs font-bold text-slate-800">
                        <span className="truncate block">{c.productos_lista || 'Varios productos'}</span>
                        {itemRet && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-violet-600 bg-violet-50 border border-violet-100 px-2 py-0.5 rounded-full mt-1">
                            <i className="fas fa-recycle text-[9px]"></i> Retornable
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-4 text-xs font-semibold">{c.metodo_pago || 'Efectivo'}</td>
                      <td className="py-4 px-4 font-black text-slate-800">${Number(c.total).toFixed(2)}</td>
                      <td className="py-4 px-4">
                        <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold border ${
                          c.estado === 'Entregado'   ? 'bg-emerald-50 text-emerald-600 border-emerald-200' :
                          c.estado === 'En Proceso'  ? 'bg-amber-50 text-amber-600 border-amber-200' :
                          c.estado === 'Cancelado'   ? 'bg-rose-50 text-rose-600 border-rose-200' :
                                                       'bg-sky-50 text-sky-600 border-sky-200'
                        }`}>
                          {c.estado}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-right">
                        <div className="flex items-center justify-end gap-2 flex-wrap">
                          <button
                            onClick={() => handleVerFactura(c.id_venta)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-sky-50 text-slate-600 hover:text-sky-600 font-bold text-xs transition-colors"
                          >
                            <i className="fas fa-file-invoice"></i> Factura
                          </button>
                          {/* Botón devolver envase */}
                          {itemRet && (
                            yaSolicitado ? (
                              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 font-bold text-xs">
                                <i className="fas fa-clock"></i> Solicitud pendiente
                              </span>
                            ) : (
                              <button
                                onClick={() => abrirModalDevolucion(c, itemRet)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-50 hover:bg-violet-100 border border-violet-200 text-violet-600 font-bold text-xs transition-colors"
                              >
                                <i className="fas fa-recycle"></i> Devolver envase
                              </button>
                            )
                          )}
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

      {/* Mis solicitudes de devolución */}
      {misSolicitudes.length > 0 && (
        <div className="glass-card rounded-[2rem] p-6 sm:p-8 border border-white/80 premium-shadow">
          <h2 className="text-lg font-black text-slate-800 mb-5 flex items-center gap-2">
            <i className="fas fa-recycle text-violet-500"></i>
            Mis Solicitudes de Devolución
          </h2>
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-black text-slate-400 uppercase tracking-widest">
                  <th className="pb-3 px-4">#</th>
                  <th className="pb-3 px-4">Producto</th>
                  <th className="pb-3 px-4">Venta</th>
                  <th className="pb-3 px-4 text-center">Cantidad</th>
                  <th className="pb-3 px-4">Fecha</th>
                  <th className="pb-3 px-4">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 font-medium text-slate-600">
                {misSolicitudes.map(s => (
                  <tr key={s.id_solicitud} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3 px-4 font-black text-violet-600">#{s.id_solicitud}</td>
                    <td className="py-3 px-4 font-bold text-slate-800">{s.producto_nombre}</td>
                    <td className="py-3 px-4 text-sky-600 font-bold">#{s.id_venta}</td>
                    <td className="py-3 px-4 text-center font-bold">{s.cantidad} u.</td>
                    <td className="py-3 px-4 text-xs">{new Date(s.createdAt).toLocaleDateString()}</td>
                    <td className="py-3 px-4">
                      <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold border capitalize ${estadoBadge(s.estado)}`}>
                        {s.estado}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Factura */}
      {facturaData && modalFactura && (
        <FacturaModal
          factura={facturaData}
          onClose={() => setModalFactura(false)}
        />
      )}

      {/* Modal Solicitar Devolución */}
      <Modal
        isOpen={modalDevolucion}
        onClose={() => setModalDevolucion(false)}
        title="Solicitar Devolución de Envase"
      >
        {ventaSeleccionada && itemRetornable && (
          <form onSubmit={handleSolicitarDevolucion} className="space-y-5">
            {/* Resumen */}
            <div className="p-4 bg-violet-50 rounded-2xl border border-violet-100 flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-violet-100 text-violet-600 flex items-center justify-center shrink-0">
                <i className="fas fa-recycle"></i>
              </div>
              <div>
                <p className="font-bold text-slate-800 text-sm">{itemRetornable.producto_nombre}</p>
                <p className="text-xs text-slate-500 mt-0.5">Pedido #{ventaSeleccionada.id_venta} · {new Date(ventaSeleccionada.fecha).toLocaleDateString()}</p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
                Cantidad de envases a devolver *
              </label>
              <input
                type="number"
                min="1"
                max={itemRetornable.cantidad}
                value={cantidadDev}
                onChange={e => setCantidadDev(Number(e.target.value))}
                required
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-bold focus:border-violet-400 focus:ring-2 focus:ring-violet-100 outline-none"
              />
              <p className="text-[11px] text-slate-400 mt-1">Máximo: {itemRetornable.cantidad} unidad(es)</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
                Notas (opcional)
              </label>
              <textarea
                rows={3}
                value={notasDev}
                onChange={e => setNotasDev(e.target.value)}
                placeholder="Ej: El envase está en buen estado..."
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm resize-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100 outline-none"
              />
            </div>

            <div className="p-3 bg-amber-50 border border-amber-100 rounded-xl text-xs text-amber-700 font-medium flex gap-2">
              <i className="fas fa-circle-info mt-0.5 shrink-0"></i>
              <span>Tu solicitud será recibida por el equipo. Te informaremos cuando sea procesada.</span>
            </div>

            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setModalDevolucion(false)} className="flex-1 py-3 rounded-xl bg-slate-100 font-bold text-slate-600 hover:bg-slate-200 transition-colors">
                Cancelar
              </button>
              <button type="submit" disabled={enviando} className="flex-1 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-purple-700 text-white font-bold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2">
                {enviando ? <><i className="fas fa-spinner fa-spin"></i> Enviando...</> : <><i className="fas fa-paper-plane"></i> Enviar Solicitud</>}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
