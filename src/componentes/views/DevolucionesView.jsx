import React, { useState, useEffect } from 'react';
import api from '../../servicios/api';
import StatCard from '../comunes/StatCard';
import Modal from '../comunes/Modal';
import {
  alertaExito,
  alertaError,
} from '../../servicios/notificaciones';

export default function DevolucionesView() {
  const [balances, setBalances]   = useState([]);
  const [historial, setHistorial] = useState([]);
  const [kpis, setKpis]           = useState({ totalEntregados: 0, totalDevueltos: 0, totalEnConsumo: 0 });
  const [cargando, setCargando]   = useState(true);

  // Solicitudes del cliente
  const [solicitudes, setSolicitudes]   = useState([]);
  const [noLeidas, setNoLeidas]         = useState(0);
  const [verSolicitudes, setVerSolicitudes] = useState(false);

  // Modal registrar devolución
  const [modalDevolucion, setModalDevolucion] = useState(false);
  const [formDev, setFormDev] = useState({
    id_usuario: '', id_producto: '', cantidad: '', bodega: 'Bodega Principal', estado_envase: 'bueno',
  });

  const cargarDatos = async () => {
    try {
      const res = await api.get('/devoluciones');
      if (res.ok) {
        setBalances(res.balances || []);
        if (res.historial) setHistorial(res.historial);
        if (res.kpis) setKpis(res.kpis);
      }
    } catch (err) {
      console.error(err);
      alertaError('Error', 'No se pudieron cargar los datos de devoluciones.');
    } finally {
      setCargando(false);
    }
  };

  const cargarSolicitudes = async () => {
    try {
      const res = await api.get('/solicitudes-devolucion');
      if (res.ok) {
        setSolicitudes(res.solicitudes || []);
        setNoLeidas(res.noLeidas || 0);
      }
    } catch {/* silencioso */}
  };

  useEffect(() => {
    cargarDatos();
    cargarSolicitudes();
  }, []);

  const marcarLeidas = async () => {
    try {
      await api.patch('/solicitudes-devolucion/marcar-leidas');
      setNoLeidas(0);
      setSolicitudes(prev => prev.map(s => ({ ...s, leida: true })));
    } catch {/* silencioso */}
  };

  const actualizarEstadoSolicitud = async (idSolicitud, nuevoEstado) => {
    try {
      await api.patch('/solicitudes-devolucion/estado', { id_solicitud: idSolicitud, estado: nuevoEstado });
      cargarSolicitudes();
      if (nuevoEstado === 'procesada') alertaExito('Listo', 'Solicitud marcada como procesada.');
    } catch (err) {
      alertaError('Error', err.message || 'No se pudo actualizar la solicitud.');
    }
  };

  const abrirPanelSolicitudes = () => {
    setVerSolicitudes(true);
    if (noLeidas > 0) marcarLeidas();
  };

  const handleRegistrar = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/devoluciones', {
        id_usuario: Number(formDev.id_usuario),
        id_producto: Number(formDev.id_producto),
        cantidad: Number(formDev.cantidad),
        bodega: formDev.bodega,
        estado_envase: formDev.estado_envase,
      });
      setModalDevolucion(false);
      setFormDev({
        id_usuario: '',
        id_producto: '',
        cantidad: '',
        bodega: 'Bodega Principal',
        estado_envase: 'bueno',
      });
      cargarDatos();
      alertaExito(
        '¡Devolución Registrada!',
        res.message || (formDev.estado_envase === 'danado'
          ? 'Los envases se registraron como dañados y no reingresaron al stock.'
          : 'Se recibieron los envases y reingresaron a Materia Prima exitosamente.')
      );
    } catch (err) {
      alertaError('Error al registrar devolución', err.message || 'Verifica la cantidad ingresada.');
    }
  };

  const abrirModalParaCliente = (b) => {
    setFormDev({
      id_usuario: b.id_usuario,
      id_producto: b.id_producto,
      cantidad: b.en_consumo,
      bodega: 'Bodega Principal',
      estado_envase: 'bueno',
    });
    setModalDevolucion(true);
  };

  return (
    <div className="space-y-8 animate-fade font-outfit">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <div className="inline-block px-3 py-1 rounded-full bg-rose-50 border border-rose-100 text-rose-600 font-bold text-xs mb-3 shadow-sm">
            <i className="fas fa-rotate-left mr-1.5"></i>Logística Inversa & Retornables
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-slate-800 tracking-tight leading-tight">
            Control de <span className="premium-gradient-text">Devoluciones</span>
          </h1>
          <p className="text-slate-500 mt-2 text-sm sm:text-base font-medium max-w-xl">
            Monitorea el balance de garrafones en manos de clientes y gestiona el reingreso de envases.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap sm:flex-nowrap">
          {/* Botón solicitudes de clientes */}
          <button
            onClick={abrirPanelSolicitudes}
            className="relative flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-violet-50 border border-violet-200 text-violet-700 font-bold text-sm hover:bg-violet-100 transition-all"
          >
            <i className="fas fa-bell"></i>
            <span>Solicitudes de clientes</span>
            {noLeidas > 0 && (
              <span className="absolute -top-2 -right-2 w-5 h-5 bg-rose-500 text-white text-[10px] font-black rounded-full flex items-center justify-center shadow border-2 border-white animate-pulse">
                {noLeidas}
              </span>
            )}
          </button>

          <button
            onClick={() => {
              setFormDev({
                id_usuario: '',
                id_producto: '',
                cantidad: '',
                bodega: 'Bodega Principal',
                estado_envase: 'bueno',
              });
              setModalDevolucion(true);
            }}
            className="water-gradient text-white px-6 py-4 rounded-2xl font-bold shadow-lg shadow-sky-500/30 hover:shadow-sky-500/50 transform hover:-translate-y-1 transition-all flex items-center gap-3 w-full sm:w-auto justify-center"
          >
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
              <i className="fas fa-rotate-left text-lg text-white"></i>
            </div>
            <div className="text-left">
              <div className="text-[10px] text-white/80 uppercase tracking-wider font-bold">Recepción</div>
              <div className="text-base">Registrar Devolución</div>
            </div>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <StatCard
          title="Total Entregados a Clientes"
          value={kpis.totalEntregados}
          icon="fa-truck-arrow-right"
          color="indigo"
          subtitle="Despachos"
        />
        <StatCard
          title="Total Devueltos"
          value={kpis.totalDevueltos}
          icon="fa-rotate-left"
          color="emerald"
          subtitle="Recuperados"
        />
        <StatCard
          title="En Consumo Pendientes"
          value={kpis.totalEnConsumo}
          icon="fa-hand-holding"
          color="rose"
          subtitle="En Manos del Cliente"
        />
      </div>

      {/* Balances Table Card */}
      <div className="glass-card rounded-[2rem] p-6 sm:p-8 border border-white/80 premium-shadow">
        <h2 className="text-xl font-black text-slate-800 tracking-tight mb-6">
          Balances de Envases por Cliente
        </h2>

        {cargando ? (
          <div className="py-16 text-center text-slate-400 font-bold">
            <i className="fas fa-spinner fa-spin text-3xl mb-3 text-sky-500"></i>
            <p>Cargando balances de retornables...</p>
          </div>
        ) : balances.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <p className="font-bold text-base text-slate-600">No hay balances registrados</p>
            <p className="text-xs text-slate-400 mt-1">Los balances se generan automáticamente tras ventas entregadas de productos retornables.</p>
          </div>
        ) : (
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-black text-slate-400 uppercase tracking-widest">
                  <th className="pb-3 px-4">Cliente</th>
                  <th className="pb-3 px-4">Producto Retornable</th>
                  <th className="pb-3 px-4 text-center">Entregados</th>
                  <th className="pb-3 px-4 text-center">Devueltos</th>
                  <th className="pb-3 px-4 text-center">En Consumo (Pendiente)</th>
                  <th className="pb-3 px-4 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-sm font-medium text-slate-600">
                {balances.map((b, idx) => (
                  <tr key={idx} className="hover:bg-sky-50/40 transition-colors">
                    <td className="py-4 px-4">
                      <div className="font-bold text-slate-800">{b.cliente_nombre}</div>
                      <div className="text-xs text-slate-400">Doc: {b.cliente_documento || 'N/A'}</div>
                    </td>
                    <td className="py-4 px-4 font-bold text-slate-800">
                      {b.producto_nombre}
                    </td>
                    <td className="py-4 px-4 text-center font-bold text-slate-700">
                      {b.total_entregado} u.
                    </td>
                    <td className="py-4 px-4 text-center font-bold text-emerald-600">
                      {b.total_devuelto} u.
                    </td>
                    <td className="py-4 px-4 text-center">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-xs font-black ${
                          b.en_consumo > 0
                            ? 'bg-rose-50 text-rose-600 border border-rose-200'
                            : 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                        }`}
                      >
                        {b.en_consumo} u.
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right">
                      {b.en_consumo > 0 ? (
                        <button
                          onClick={() => abrirModalParaCliente(b)}
                          className="px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-600 font-bold text-xs inline-flex items-center gap-1.5 transition-colors"
                        >
                          <i className="fas fa-arrow-down-to-bracket"></i>
                          <span>Recibir Envases</span>
                        </button>
                      ) : (
                        <span className="text-xs font-bold text-emerald-500">
                          <i className="fas fa-check mr-1"></i>Paz y Salvo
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

      {/* Historial de Devoluciones */}
      {historial.length > 0 && (
        <div className="glass-card rounded-[2rem] p-6 sm:p-8 border border-white/80 premium-shadow">
          <h3 className="text-lg font-black text-slate-800 tracking-tight mb-4">
            Historial de Devoluciones Recientes
          </h3>
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 font-bold text-slate-400 uppercase">
                  <th className="p-3"># Reg</th>
                  <th className="p-3">Fecha</th>
                  <th className="p-3">Cliente</th>
                  <th className="p-3">Producto</th>
                  <th className="p-3">Lote / Detalle</th>
                  <th className="p-3 text-center">Estado</th>
                  <th className="p-3 text-right">Cantidad</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-600 font-medium">
                {historial.map((h) => (
                  <tr key={h.id_retornables} className="hover:bg-sky-50/40 transition-colors">
                    <td className="p-3 font-bold text-sky-600">#{h.id_retornables}</td>
                    <td className="p-3">{h.fecha ? new Date(h.fecha).toLocaleDateString() : ''}</td>
                    <td className="p-3 font-bold text-slate-800">{h.usuario_nombre}</td>
                    <td className="p-3">{h.producto_nombre}</td>
                    <td className="p-3">
                      {h.codigo_lote ? (
                        <>
                          <div className="font-bold text-slate-700">{h.codigo_lote}</div>
                          {h.tipo_envase && <div className="text-[10px] text-slate-400 capitalize">{h.tipo_envase}</div>}
                        </>
                      ) : (
                        <span className="text-slate-400 text-[10px]">Sin lote</span>
                      )}
                    </td>
                    <td className="p-3 text-center">
                      <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-black ${
                        h.estado_envase === 'danado'
                          ? 'bg-rose-50 text-rose-600 border border-rose-200'
                          : 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                      }`}>
                        {h.estado_envase === 'danado'
                          ? <><i className="fas fa-triangle-exclamation mr-1"></i>Dañado / Baja</>
                          : <><i className="fas fa-check mr-1"></i>Reingresado</>}
                      </span>
                    </td>
                    <td className="p-3 text-right font-black text-emerald-600">{h.cantidad} u.</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Solicitudes de clientes */}
      <Modal
        isOpen={verSolicitudes}
        onClose={() => setVerSolicitudes(false)}
        title="Solicitudes de Devolución de Clientes"
      >
        <div className="space-y-3 max-h-[60vh] overflow-y-auto custom-scrollbar">
          {solicitudes.length === 0 ? (
            <div className="py-10 text-center text-slate-400">
              <i className="fas fa-bell-slash text-3xl mb-3 block"></i>
              <p className="font-bold">No hay solicitudes registradas</p>
            </div>
          ) : (
            solicitudes.map(s => (
              <div
                key={s.id_solicitud}
                className={`p-4 rounded-2xl border transition-all ${
                  s.estado === 'pendiente'
                    ? 'bg-violet-50 border-violet-200'
                    : s.estado === 'procesada'
                    ? 'bg-emerald-50 border-emerald-200'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-black text-slate-800 text-sm">{s.cliente_nombre}</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border capitalize ${
                        s.estado === 'pendiente' ? 'bg-amber-50 text-amber-600 border-amber-200' :
                        s.estado === 'procesada' ? 'bg-emerald-50 text-emerald-600 border-emerald-200' :
                        'bg-rose-50 text-rose-600 border-rose-200'
                      }`}>
                        {s.estado}
                      </span>
                      {!s.leida && s.estado === 'pendiente' && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500 text-white">Nueva</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 font-medium">
                      <span className="font-bold">{s.producto_nombre}</span> · {s.cantidad} u. · Venta #{s.id_venta}
                    </p>
                    {s.notas && <p className="text-xs text-slate-400 italic mt-0.5">"{s.notas}"</p>}
                    <p className="text-[11px] text-slate-400 mt-1">{new Date(s.createdAt).toLocaleString()}</p>
                  </div>
                  {s.estado === 'pendiente' && (
                    <div className="flex gap-2 shrink-0">
                      <button
                        onClick={() => actualizarEstadoSolicitud(s.id_solicitud, 'procesada')}
                        className="px-3 py-1.5 rounded-xl bg-emerald-500 text-white text-xs font-bold hover:bg-emerald-600 transition-colors"
                      >
                        <i className="fas fa-check mr-1"></i>Procesar
                      </button>
                      <button
                        onClick={() => actualizarEstadoSolicitud(s.id_solicitud, 'rechazada')}
                        className="px-3 py-1.5 rounded-xl bg-rose-100 text-rose-600 text-xs font-bold hover:bg-rose-200 transition-colors"
                      >
                        <i className="fas fa-xmark mr-1"></i>Rechazar
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </Modal>

      {/* Modal Registrar Devolución */}
      <Modal
        isOpen={modalDevolucion}
        onClose={() => setModalDevolucion(false)}
        title="Registrar Devolución de Envases"
      >
        <form onSubmit={handleRegistrar} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
              Seleccionar Registro de Balance *
            </label>
            <select
              required
              value={`${formDev.id_usuario}-${formDev.id_producto}`}
              onChange={(e) => {
                const [uid, pid] = e.target.value.split('-');
                const match = balances.find(
                  (b) => b.id_usuario === Number(uid) && b.id_producto === Number(pid)
                );
                setFormDev({
                  ...formDev,
                  id_usuario: Number(uid),
                  id_producto: Number(pid),
                  cantidad: match ? match.en_consumo : 1,
                });
              }}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
            >
              <option value="">Selecciona cliente y producto</option>
              {balances.map((b) => (
                <option
                  key={`${b.id_usuario}-${b.id_producto}`}
                  value={`${b.id_usuario}-${b.id_producto}`}
                >
                  {b.cliente_nombre} - {b.producto_nombre} (En consumo: {b.en_consumo} u.)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
                Cantidad a Devolver *
              </label>
              <input
                type="number"
                min="1"
                required
                value={formDev.cantidad}
                onChange={(e) =>
                  setFormDev({ ...formDev, cantidad: e.target.value })
                }
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
                Estado del Envase
              </label>
              <select
                value={formDev.estado_envase}
                onChange={(e) =>
                  setFormDev({ ...formDev, estado_envase: e.target.value })
                }
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
              >
                <option value="bueno">Buen Estado (Reutilizable - Ingresa a MP)</option>
                <option value="danado">Dañado / Roto (Baja - No ingresa a MP)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
              Bodega Destino
            </label>
            <input
              type="text"
              value={formDev.bodega}
              onChange={(e) => setFormDev({ ...formDev, bodega: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
            />
          </div>

          <div className="pt-4 flex gap-3">
            <button
              type="button"
              onClick={() => setModalDevolucion(false)}
              className="flex-1 py-3 rounded-xl bg-slate-100 font-bold text-slate-600"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 py-3 rounded-xl water-gradient text-white font-bold"
            >
              Confirmar Recepción
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
