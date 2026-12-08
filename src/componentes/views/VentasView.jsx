import React, { useState, useEffect, useMemo, useCallback } from 'react';
import api from '../../servicios/api';
import StatCard from '../comunes/StatCard';
import Modal from '../comunes/Modal';
import FacturaModal from '../comunes/FacturaModal';
import {
  confirmarAccion,
  alertaExito,
  alertaError,
  alertaAdvertencia,
  toastExito,
} from '../../servicios/notificaciones';

export default function VentasView({ onActualizarPendientes }) {
  const [ventas, setVentas] = useState([]);
  const [stats, setStats] = useState({
    Pendiente: 0,
    'En Proceso': 0,
    Entregado: 0,
    Cancelado: 0,
    total_ingresos: 0,
  });
  const [productosActivos, setProductosActivos] = useState([]);
  const [presentaciones, setPresentaciones] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [busqueda, setBusqueda] = useState('');

  // Modales
  const [modalPOS, setModalPOS] = useState(false);
  const [modalFactura, setModalFactura] = useState(false);
  const [facturaData, setFacturaData] = useState(null);
  const [guardandoPOS, setGuardandoPOS] = useState(false);

  // POS Form
  const [tipoCliente, setTipoCliente] = useState('mostrador'); // 'mostrador' | 'registrado'
  const [posClienteId, setPosClienteId] = useState('');
  const [posClienteNombre, setPosClienteNombre] = useState('');
  const [posMetodo, setPosMetodo] = useState('Efectivo');
  const [posNotas, setPosNotas] = useState('');
  const [posEfectivoRecibido, setPosEfectivoRecibido] = useState('');
  const [posItems, setPosItems] = useState([{ id_producto: '', tipo_venta: 'UNIDAD', id_presentacion: '', cantidad_pacas: 1, cantidad: 1 }]);

  const cargarVentas = useCallback(async () => {
    try {
      const res = await api.get('/ventas?limit=60');
      if (res.ok) {
        setVentas(res.data || []);
        if (res.stats) {
          setStats(res.stats);
          if (onActualizarPendientes) onActualizarPendientes(res.stats.Pendiente || 0);
        }
        const prods = res.productosActivos || res.productos || [];
        setProductosActivos(prods);
        if (res.presentaciones) {
          setPresentaciones(res.presentaciones);
        } else {
          api.get('/presentaciones').then(r => { if (r.ok) setPresentaciones(r.data || []); }).catch(() => {});
        }
        if (res.clientes) setClientes(res.clientes);
      }
    } catch (err) {
      console.error(err);
      alertaError('Error', 'No se pudieron cargar las ventas.');
    } finally {
      setCargando(false);
    }
  }, [onActualizarPendientes]);

  useEffect(() => {
    cargarVentas();
  }, [cargarVentas]);

  const handleCambiarEstado = async (idVenta, nuevoEstado) => {
    if (nuevoEstado === 'Cancelado') {
      const confirmado = await confirmarAccion({
        titulo: '¿Cancelar pedido?',
        texto: `¿Estás seguro de cancelar la venta #${idVenta}? El inventario reservado se restablecerá.`,
        icono: 'warning',
        textoConfirmar: 'Sí, cancelar pedido',
        textoCancelar: 'Volver',
        esPeligroso: true,
      });
      if (!confirmado) return;
    }

    try {
      await api.post('/ventas/cambiar-estado', { id_venta: idVenta, estado: nuevoEstado });
      await cargarVentas();
      toastExito(`Pedido #${idVenta} marcado como "${nuevoEstado}".`);
    } catch (err) {
      alertaError('Error al cambiar estado', err.message || 'No se pudo actualizar el estado de la venta.');
    }
  };

  const handleVerFactura = async (idVenta) => {
    try {
      const res = await api.get(`/ventas/factura/${idVenta}`);
      if (res.ok && res.factura) {
        setFacturaData(res.factura);
        setModalFactura(true);
      }
    } catch (err) {
      alertaError('Error al cargar factura', err.message || 'No se pudo obtener el comprobante.');
    }
  };

  // Abrir Modal POS inicializando primer producto con stock
  const handleAbrirPOS = () => {
    const primerConStock = productosActivos.find((p) => (p.stock || 0) > 0);
    const primerPres = primerConStock
      ? presentaciones.find((pr) => pr.id_producto === primerConStock.id_producto)
      : null;

    setTipoCliente('mostrador');
    setPosClienteId(clientes[0]?.id_usuario || '');
    setPosClienteNombre('');
    setPosMetodo('Efectivo');
    setPosNotas('');
    setPosEfectivoRecibido('');
    setPosItems([
      {
        id_producto: primerConStock ? primerConStock.id_producto : '',
        tipo_venta: primerPres ? 'PACA' : 'UNIDAD',
        id_presentacion: primerPres ? primerPres.id_presentacion : '',
        cantidad_pacas: 1,
        cantidad: 1,
      },
    ]);
    setModalPOS(true);
  };

  const handleAddItemPOS = () => {
    const disponibles = productosActivos.filter((p) => (p.stock || 0) > 0);
    const primer = disponibles[0]?.id_producto || '';
    const primerPres = presentaciones.find((pr) => pr.id_producto === primer);

    setPosItems([
      ...posItems,
      {
        id_producto: primer,
        tipo_venta: primerPres ? 'PACA' : 'UNIDAD',
        id_presentacion: primerPres ? primerPres.id_presentacion : '',
        cantidad_pacas: 1,
        cantidad: 1,
      },
    ]);
  };

  const handleRemoveItemPOS = (index) => {
    if (posItems.length <= 1) return;
    setPosItems(posItems.filter((_, i) => i !== index));
  };

  const handleItemChange = (index, field, value) => {
    const updated = [...posItems];
    updated[index][field] = value;

    if (field === 'id_producto') {
      const pid = Number(value);
      const pres = presentaciones.find((pr) => pr.id_producto === pid);
      if (pres) {
        updated[index].id_presentacion = pres.id_presentacion;
      } else {
        updated[index].id_presentacion = '';
        updated[index].tipo_venta = 'UNIDAD';
      }
    }

    setPosItems(updated);
  };

  // Cálculos en tiempo real del POS (soporte de Unidades y Pacas sobre inventario compartido)
  const resumenPOS = useMemo(() => {
    let total = 0;
    let totalUnidadesIndividuales = 0;
    const acumuladoPorProducto = {};

    const itemsValidados = posItems.map((item) => {
      const pid = Number(item.id_producto);
      const prod = productosActivos.find((p) => p.id_producto === pid);
      const stockDisponible = prod ? prod.stock || 0 : 0;
      const esPaca = item.tipo_venta === 'PACA';

      let unidadesTotales = 0;
      let precioLinea = 0;
      let subtotal = 0;
      let nombrePres = '';

      if (esPaca) {
        const pres = presentaciones.find(
          (pr) => pr.id_presentacion === Number(item.id_presentacion)
        ) || presentaciones.find((pr) => pr.id_producto === pid);

        const unidsPorPaca = pres ? pres.unidades_por_paca : 15;
        const cantPacas = Math.max(1, parseInt(item.cantidad_pacas, 10) || 1);
        unidadesTotales = cantPacas * unidsPorPaca;
        nombrePres = pres ? pres.nombre : `Paca x ${unidsPorPaca}`;

        const precioPorPaca = pres && pres.precio_paca > 0
          ? Number(pres.precio_paca)
          : (prod ? Number(prod.precio) * unidsPorPaca : 0);

        precioLinea = precioPorPaca;
        subtotal = precioPorPaca * cantPacas;
      } else {
        unidadesTotales = Math.max(1, parseInt(item.cantidad, 10) || 1);
        precioLinea = prod ? Number(prod.precio) : 0;
        subtotal = precioLinea * unidadesTotales;
      }

      acumuladoPorProducto[pid] = (acumuladoPorProducto[pid] || 0) + unidadesTotales;
      const tieneStock = stockDisponible >= acumuladoPorProducto[pid];

      total += subtotal;
      totalUnidadesIndividuales += unidadesTotales;

      return {
        ...item,
        nombre: prod ? prod.nombre : 'Seleccionar producto...',
        precio: precioLinea,
        stock: stockDisponible,
        unidadesTotales,
        nombrePres,
        subtotal,
        tieneStock,
      };
    });

    const efectivo = parseFloat(posEfectivoRecibido) || 0;
    const cambio = efectivo >= total ? efectivo - total : 0;
    const todoTieneStock = itemsValidados.every((i) => i.tieneStock);

    return {
      items: itemsValidados,
      total,
      totalUnidades: totalUnidadesIndividuales,
      cambio,
      todoTieneStock,
      esSuficienteEfectivo:
        posMetodo === 'Efectivo' ? (efectivo >= total || !posEfectivoRecibido) : true,
    };
  }, [posItems, productosActivos, presentaciones, posEfectivoRecibido, posMetodo]);

  const handleCrearPOS = async (e) => {
    e.preventDefault();

    // Validar productos y disponibilidad
    if (!resumenPOS.items.length) {
      alertaAdvertencia('Sin productos', 'Debes agregar al menos un producto a la venta.');
      return;
    }

    const itemSinStock = resumenPOS.items.find((i) => !i.tieneStock);
    if (itemSinStock) {
      alertaAdvertencia(
        'Stock insuficiente',
        `El producto "${itemSinStock.nombre}" solo tiene ${itemSinStock.stock} unidades disponibles (solicitas ${itemSinStock.unidadesTotales} unidades en total).`
      );
      return;
    }

    const payload = {
      id_cliente: tipoCliente === 'registrado' ? Number(posClienteId) : null,
      cliente_nombre: tipoCliente === 'mostrador' ? (posClienteNombre.trim() || 'Cliente Mostrador') : null,
      items: posItems.map((item) => ({
        id_producto: Number(item.id_producto),
        tipo_venta: item.tipo_venta || 'UNIDAD',
        id_presentacion: item.id_presentacion ? Number(item.id_presentacion) : undefined,
        cantidad_pacas: item.tipo_venta === 'PACA' ? Number(item.cantidad_pacas || 1) : undefined,
        cantidad: item.tipo_venta === 'PACA' ? undefined : Number(item.cantidad || 1),
      })),
      notas: posNotas,
      metodo_pago: posMetodo,
    };

    setGuardandoPOS(true);
    try {
      const res = await api.post('/ventas/crear-pos', payload);
      if (res.ok) {
        setModalPOS(false);
        await cargarVentas();

        const idVentaCreada = res.id_venta || res.venta?.id_venta;

        alertaExito(
          '¡Venta Registrada con Éxito!',
          `Se procesó la Venta POS #${idVentaCreada} por $${Number(resumenPOS.total).toFixed(2)}. Se descontaron ${resumenPOS.totalUnidades} unidades del inventario compartido.`
        );

        if (idVentaCreada) {
          handleVerFactura(idVentaCreada);
        }
      } else {
        alertaError('Error', res.message || 'No se pudo registrar la venta.');
      }
    } catch (err) {
      alertaError('Error al registrar venta POS', err.message || 'Verifica el stock disponible.');
    } finally {
      setGuardandoPOS(false);
    }
  };

  const handleImprimir = () => {
    window.print();
  };

  // Filtrado de pedidos
  const ventasFiltradas = useMemo(() => {
    let list = [...ventas];
    if (filtroEstado !== 'todos') {
      list = list.filter((v) => v.estado === filtroEstado);
    }
    if (busqueda.trim()) {
      const q = busqueda.toLowerCase();
      list = list.filter(
        (v) =>
          String(v.id_venta).includes(q) ||
          (v.cliente_nombre || '').toLowerCase().includes(q) ||
          (v.cliente_telefono || '').includes(q) ||
          (v.metodo_pago || '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [ventas, filtroEstado, busqueda]);

  return (
    <div className="space-y-8 animate-fade font-outfit">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <div className="inline-block px-3 py-1 rounded-full bg-sky-50 border border-sky-100 text-sky-600 font-bold text-xs mb-3 shadow-sm">
            <i className="fas fa-cash-register mr-1.5"></i>Punto de Venta y Despachos
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-slate-800 tracking-tight leading-tight">
            Ventas y <span className="premium-gradient-text">Punto de Venta</span>
          </h1>
          <p className="text-slate-500 mt-2 text-sm sm:text-base font-medium max-w-xl">
            Registra ventas en mostrador (POS) con descuento automático de inventario y monitorea pedidos en tiempo real.
          </p>
        </div>

        {/* Botón Principal Registrar Venta POS */}
        <button
          onClick={handleAbrirPOS}
          id="btn-nueva-venta-pos"
          className="water-gradient text-white px-6 py-4 rounded-2xl font-bold shadow-lg shadow-sky-500/30 hover:shadow-sky-500/50 transform hover:-translate-y-1 transition-all flex items-center gap-3 w-full sm:w-auto justify-center cursor-pointer group"
        >
          <div className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center group-hover:scale-110 transition-transform">
            <i className="fas fa-cash-register text-xl"></i>
          </div>
          <div className="text-left">
            <div className="text-[10px] text-white/80 uppercase tracking-widest font-black">
              Caja / Despacho
            </div>
            <div className="text-base font-extrabold flex items-center gap-1.5">
              <span>Nueva Venta POS</span>
              <i className="fas fa-arrow-right text-xs opacity-75"></i>
            </div>
          </div>
        </button>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-6">
        <StatCard
          title="Pendientes"
          value={stats.Pendiente}
          icon="fa-clock"
          color="amber"
          subtitle="Por Despachar"
        />
        <StatCard
          title="En Proceso"
          value={stats['En Proceso']}
          icon="fa-truck-fast"
          color="indigo"
          subtitle="En Ruta"
        />
        <StatCard
          title="Entregados / POS"
          value={stats.Entregado}
          icon="fa-circle-check"
          color="emerald"
          subtitle="Completados"
        />
        <StatCard
          title="Cancelados"
          value={stats.Cancelado}
          icon="fa-ban"
          color="rose"
          subtitle="Anulados"
        />
        <StatCard
          title="Ingresos Totales"
          value={`$${Number(stats.total_ingresos).toFixed(2)}`}
          icon="fa-coins"
          color="sky"
          subtitle="Facturación Activa"
        />
      </div>

      {/* Table Card */}
      <div className="glass-card rounded-[2rem] p-6 sm:p-8 border border-white/80 premium-shadow">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h2 className="text-xl font-black text-slate-800 tracking-tight">
              Historial de Ventas y Pedidos
            </h2>
            <p className="text-xs text-slate-400 font-medium mt-0.5">
              Registro cronológico de pedidos online y ventas presenciales en mostrador
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            {/* Buscador */}
            <div className="relative flex-1 md:flex-initial">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 pointer-events-none">
                <i className="fas fa-magnifying-glass text-xs" />
              </span>
              <input
                type="text"
                placeholder="Buscar venta, cliente, #"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="pl-9 pr-4 py-2 text-xs font-semibold border border-slate-200 rounded-xl focus:outline-none focus:border-sky-400 bg-white/90 text-slate-700 w-full md:w-56"
              />
            </div>

            {/* Filtro Status Tabs */}
            <div className="flex items-center gap-1 overflow-x-auto pb-1 custom-scrollbar">
              {['todos', 'Pendiente', 'En Proceso', 'Entregado', 'Cancelado'].map((est) => (
                <button
                  key={est}
                  onClick={() => setFiltroEstado(est)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                    filtroEstado === est
                      ? 'water-gradient text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {est === 'todos' ? 'Todos' : est}
                </button>
              ))}
            </div>
          </div>
        </div>

        {cargando ? (
          <div className="py-16 text-center text-slate-400 font-bold">
            <i className="fas fa-spinner fa-spin text-3xl mb-3 text-sky-500"></i>
            <p>Cargando pedidos y stock...</p>
          </div>
        ) : ventasFiltradas.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <i className="fas fa-receipt text-4xl mb-3 text-slate-300 block"></i>
            <p className="font-bold text-base text-slate-600">No se encontraron ventas coincidentes</p>
            <p className="text-xs text-slate-400 mt-1">Registra una nueva venta POS usando el botón superior.</p>
          </div>
        ) : (
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-black text-slate-400 uppercase tracking-widest">
                  <th className="pb-3 px-4"># Venta</th>
                  <th className="pb-3 px-4">Cliente</th>
                  <th className="pb-3 px-4">Productos / Cant.</th>
                  <th className="pb-3 px-4">Fecha</th>
                  <th className="pb-3 px-4">Método</th>
                  <th className="pb-3 px-4">Total</th>
                  <th className="pb-3 px-4">Estado</th>
                  <th className="pb-3 px-4 text-right">Comprobante</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-sm font-medium text-slate-600">
                {ventasFiltradas.map((v) => (
                  <tr key={v.id_venta} className="hover:bg-sky-50/40 transition-colors">
                    <td className="py-4 px-4 font-black text-sky-600">
                      #{v.id_venta}
                    </td>
                    <td className="py-4 px-4">
                      <div className="font-bold text-slate-800">{v.cliente_nombre}</div>
                      <div className="text-[11px] text-slate-400">
                        {v.cliente_telefono || v.cliente_email || 'Venta directa en tienda'}
                      </div>
                    </td>
                    <td className="py-4 px-4 text-xs">
                      {v.detalles && v.detalles.length > 0 ? (
                        <div className="space-y-0.5">
                          {v.detalles.slice(0, 2).map((d, idx) => (
                            <div key={idx} className="font-medium text-slate-700">
                              <span className="font-bold text-sky-600">{d.cantidad}x</span> {d.producto_nombre}
                            </div>
                          ))}
                          {v.detalles.length > 2 && (
                            <span className="text-[10px] text-slate-400 font-bold">
                              +{v.detalles.length - 2} producto(s) más
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400">Detalles no disp.</span>
                      )}
                    </td>
                    <td className="py-4 px-4 text-xs font-semibold text-slate-500">
                      {v.fecha ? new Date(v.fecha).toLocaleDateString('es-CO') : ''}
                    </td>
                    <td className="py-4 px-4 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
                        {v.metodo_pago === 'Efectivo'      && <i className="fas fa-money-bill-wave text-emerald-500 text-[10px]"></i>}
                        {v.metodo_pago === 'Nequi'         && <span className="w-3.5 h-3.5 rounded bg-[#7C3AED] text-white text-[8px] font-black flex items-center justify-center">N</span>}
                        {v.metodo_pago === 'Bancolombia'   && <span className="w-3.5 h-3.5 rounded bg-[#FDDA24] text-[#1A1A2E] text-[8px] font-black flex items-center justify-center">B</span>}
                        {v.metodo_pago === 'Daviplata'     && <span className="w-3.5 h-3.5 rounded bg-[#E40046] text-white text-[8px] font-black flex items-center justify-center">D</span>}
                        {v.metodo_pago === 'Nu'            && <span className="w-3.5 h-3.5 rounded bg-[#820AD1] text-white text-[8px] font-black flex items-center justify-center">N</span>}
                        {v.metodo_pago === 'PSE'           && <span className="w-3.5 h-3.5 rounded bg-[#003DA5] text-white text-[8px] font-black flex items-center justify-center">P</span>}
                        {v.metodo_pago === 'Tarjeta'       && <i className="fas fa-credit-card text-sky-500 text-[10px]"></i>}
                        {v.metodo_pago === 'Transferencia' && <i className="fas fa-mobile-screen text-sky-500 text-[10px]"></i>}
                        {!['Efectivo','Nequi','Bancolombia','Daviplata','Nu','PSE','Tarjeta','Transferencia'].includes(v.metodo_pago) && <i className="fas fa-circle-dollar-to-slot text-slate-400 text-[10px]"></i>}
                        {v.metodo_pago || 'Efectivo'}
                      </span>
                    </td>
                    <td className="py-4 px-4 font-black text-slate-800">
                      ${Number(v.total).toFixed(2)}
                    </td>
                    <td className="py-4 px-4">
                      <select
                        value={v.estado}
                        onChange={(e) => handleCambiarEstado(v.id_venta, e.target.value)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold border focus:outline-none cursor-pointer ${
                          v.estado === 'Entregado'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : v.estado === 'En Proceso'
                            ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                            : v.estado === 'Cancelado'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        <option value="Pendiente">Pendiente</option>
                        <option value="En Proceso">En Proceso</option>
                        <option value="Entregado">Entregado</option>
                        <option value="Cancelado">Cancelado</option>
                      </select>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <button
                        onClick={() => handleVerFactura(v.id_venta)}
                        className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-sky-100 hover:text-sky-600 text-slate-600 inline-flex items-center justify-center transition-colors shadow-sm cursor-pointer"
                        title="Ver comprobante de venta"
                      >
                        <i className="fas fa-receipt text-sm"></i>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL PUNTO DE VENTA DIRECTO (POS) */}
      <Modal
        isOpen={modalPOS}
        onClose={() => setModalPOS(false)}
        title="Punto de Venta Directo (POS)"
        maxWidth="max-w-4xl"
      >
        <form onSubmit={handleCrearPOS} className="space-y-6">
          {/* Alerta Informativa */}
          <div className="bg-sky-50 border border-sky-100 rounded-2xl p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-sky-500 text-white flex items-center justify-center shrink-0">
              <i className="fas fa-boxes-packing text-sm"></i>
            </div>
            <div className="text-xs text-sky-800">
              <span className="font-bold">Descuento de inventario automático:</span> Cada unidad agregada en este Punto de Venta se descuenta inmediatamente del stock de productos terminados.
            </div>
          </div>

          {/* Sección de Cliente */}
          <div className="glass-card p-5 rounded-2xl border border-slate-200/80 bg-slate-50/50 space-y-4">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
              <label className="text-xs font-black text-slate-700 uppercase tracking-widest flex items-center gap-2">
                <i className="fas fa-user text-sky-500"></i> Información del Cliente
              </label>

              {/* Selector Tipo Cliente */}
              <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => setTipoCliente('mostrador')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    tipoCliente === 'mostrador'
                      ? 'water-gradient text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  ⚡ Venta Mostrador (Rápida)
                </button>
                <button
                  type="button"
                  onClick={() => setTipoCliente('registrado')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    tipoCliente === 'registrado'
                      ? 'water-gradient text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  👤 Cliente Registrado
                </button>
              </div>
            </div>

            {tipoCliente === 'mostrador' ? (
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Nombre del Cliente / Empresa (Opcional)
                </label>
                <input
                  type="text"
                  value={posClienteNombre}
                  onChange={(e) => setPosClienteNombre(e.target.value)}
                  placeholder="Ej: Consumidor Final, Juan Pérez, Tienda La Esquina..."
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-sky-400"
                />
              </div>
            ) : (
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Seleccionar Cliente del Sistema *
                </label>
                <select
                  required
                  value={posClienteId}
                  onChange={(e) => setPosClienteId(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-sky-400"
                >
                  <option value="">-- Elige un cliente registrado --</option>
                  {clientes.map((c) => (
                    <option key={c.id_usuario} value={c.id_usuario}>
                      {c.nombres} ({c.correo_electronico || c.telefono || 'Sin datos'})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Sección de Productos */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <label className="text-xs font-black text-slate-700 uppercase tracking-widest flex items-center gap-2">
                <i className="fas fa-bottle-water text-emerald-500"></i> Productos a Facturar y Despachar
              </label>
              <button
                type="button"
                onClick={handleAddItemPOS}
                className="text-xs font-bold text-sky-600 hover:text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-100 px-3 py-1.5 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <i className="fas fa-plus text-[10px]"></i> Añadir otra línea
              </button>
            </div>

            <div className="space-y-3">
              {posItems.map((item, idx) => {
                const prodSeleccionado = productosActivos.find((p) => p.id_producto === Number(item.id_producto));
                const stockDisponible = prodSeleccionado ? prodSeleccionado.stock || 0 : 0;
                const esPaca = item.tipo_venta === 'PACA';
                const presProducto = presentaciones.filter(pr => pr.id_producto === Number(item.id_producto));
                const presActual = presentaciones.find(pr => pr.id_presentacion === Number(item.id_presentacion)) || presProducto[0];
                const unidsPorPaca = presActual ? presActual.unidades_por_paca : 15;
                const cantPacas = Number(item.cantidad_pacas) || 1;
                const unidadesTotales = esPaca ? (cantPacas * unidsPorPaca) : (Number(item.cantidad) || 1);
                const precioPorPaca = (presActual && presActual.precio_paca > 0)
                  ? Number(presActual.precio_paca)
                  : (prodSeleccionado ? Number(prodSeleccionado.precio) * unidsPorPaca : 0);
                const subtotal = esPaca
                  ? precioPorPaca * cantPacas
                  : (prodSeleccionado ? Number(prodSeleccionado.precio) * unidadesTotales : 0);
                const tieneStock = stockDisponible >= unidadesTotales;

                return (
                  <div
                    key={idx}
                    className="p-3.5 bg-white rounded-2xl border border-slate-200/90 shadow-xs space-y-2.5"
                  >
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                      {/* Selector de Producto */}
                      <div className="flex-1">
                        <select
                          required
                          value={item.id_producto}
                          onChange={(e) => handleItemChange(idx, 'id_producto', e.target.value)}
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50/50 text-xs sm:text-sm font-bold text-slate-800 focus:outline-none focus:border-sky-400"
                        >
                          <option value="">-- Selecciona producto --</option>
                          {productosActivos.map((p) => {
                            const disponible = (p.stock || 0) > 0;
                            return (
                              <option
                                key={p.id_producto}
                                value={p.id_producto}
                                disabled={!disponible}
                              >
                                {p.nombre} — ${Number(p.precio).toFixed(2)} {disponible ? `[Stock: ${p.stock} u.]` : '(AGOTADO)'}
                              </option>
                            );
                          })}
                        </select>
                      </div>

                      {/* Modalidad: Unidades o Pacas */}
                      <div className="flex rounded-xl bg-slate-100 p-0.5 border border-slate-200 text-xs font-bold shrink-0">
                        <button
                          type="button"
                          onClick={() => handleItemChange(idx, 'tipo_venta', 'UNIDAD')}
                          className={`px-2.5 py-1.5 rounded-lg transition-all ${
                            !esPaca ? 'bg-white text-sky-600 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          Unidades
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            handleItemChange(idx, 'tipo_venta', 'PACA');
                            if (!item.id_presentacion && presProducto.length > 0) {
                              handleItemChange(idx, 'id_presentacion', presProducto[0].id_presentacion);
                            }
                          }}
                          className={`px-2.5 py-1.5 rounded-lg transition-all flex items-center gap-1 ${
                            esPaca ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          <i className="fas fa-boxes-stacked text-[10px]"></i>
                          <span>Pacas</span>
                        </button>
                      </div>

                      {/* Selector de Cantidad según modalidad */}
                      <div className="flex items-center gap-2">
                        {esPaca ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min="1"
                              value={item.cantidad_pacas || 1}
                              onChange={(e) => handleItemChange(idx, 'cantidad_pacas', Math.max(1, parseInt(e.target.value, 10) || 1))}
                              className="w-16 px-2 py-1.5 rounded-lg border border-indigo-200 text-center font-black text-indigo-700 text-sm focus:outline-none"
                            />
                            <span className="text-xs font-bold text-slate-500">pacas</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleItemChange(idx, 'cantidad', Math.max(1, (Number(item.cantidad) || 1) - 1))}
                              className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-sm"
                            >
                              -
                            </button>
                            <input
                              type="number"
                              min="1"
                              value={item.cantidad || 1}
                              onChange={(e) => handleItemChange(idx, 'cantidad', Math.max(1, parseInt(e.target.value, 10) || 1))}
                              className="w-14 px-2 py-1.5 rounded-lg border border-slate-200 text-center font-black text-slate-800 text-sm focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleItemChange(idx, 'cantidad', (Number(item.cantidad) || 1) + 1)}
                              className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-sm"
                            >
                              +
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Subtotal */}
                      <div className="text-right sm:w-24">
                        <div className="text-[10px] text-slate-400 font-bold uppercase">Subtotal</div>
                        <div className="text-sm font-black text-slate-800">
                          ${subtotal.toFixed(2)}
                        </div>
                      </div>

                      {/* Botón Eliminar fila */}
                      {posItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveItemPOS(idx)}
                          className="w-7 h-7 rounded-lg text-rose-500 hover:bg-rose-50 flex items-center justify-center transition-colors cursor-pointer"
                          title="Quitar producto"
                        >
                          <i className="fas fa-trash-can text-xs"></i>
                        </button>
                      )}
                    </div>

                    {/* Sub-fila para detalles de Paca y disponibilidad de inventario compartido */}
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center text-xs pt-1.5 border-t border-slate-100 text-slate-500 gap-2">
                      {esPaca ? (
                        <div className="flex items-center gap-2">
                          {presProducto.length > 0 ? (
                            <select
                              value={item.id_presentacion || presProducto[0]?.id_presentacion}
                              onChange={(e) => handleItemChange(idx, 'id_presentacion', e.target.value)}
                              className="px-2 py-0.5 rounded-md border border-slate-200 text-xs font-bold text-slate-700 bg-slate-50"
                            >
                              {presProducto.map(pr => (
                                <option key={pr.id_presentacion} value={pr.id_presentacion}>
                                  {pr.nombre} ({pr.unidades_por_paca} u/paca - ${Number(pr.precio_paca || 0).toFixed(2)})
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="text-xs text-amber-600 font-bold">
                              Paca x {unidsPorPaca} u.
                            </span>
                          )}
                          <span className="text-[11px] font-bold text-indigo-600">
                            = {unidadesTotales} unidades descontadas del inventario
                          </span>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400">
                          Venta por unidad individual
                        </span>
                      )}

                      <div>
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-black ${
                            tieneStock
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {tieneStock
                            ? `Stock disponible: ${stockDisponible} u.`
                            : `Stock insuficiente: ${stockDisponible} u. (faltan ${unidadesTotales - stockDisponible} u.)`}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Método de Pago y Vueltas */}
          <div className="space-y-4 pt-2">
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-widest mb-3">
                Método de Pago
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {[
                  { value: 'Efectivo',     label: 'Efectivo',     bg: 'bg-emerald-500',   icon: '💵',  emoji: true },
                  { value: 'Nequi',        label: 'Nequi',        bg: 'bg-[#7C3AED]',     icon: null,  emoji: false, svgColor: '#fff', letra: 'N' },
                  { value: 'Bancolombia',  label: 'Bancolombia',  bg: 'bg-[#FDDA24]',     icon: null,  emoji: false, svgColor: '#1A1A2E', letra: 'B' },
                  { value: 'Daviplata',    label: 'Daviplata',    bg: 'bg-[#E40046]',     icon: null,  emoji: false, svgColor: '#fff', letra: 'D' },
                  { value: 'Nu',           label: 'Nu',           bg: 'bg-[#820AD1]',     icon: null,  emoji: false, svgColor: '#fff', letra: 'Nu' },
                  { value: 'PSE',          label: 'PSE',          bg: 'bg-[#003DA5]',     icon: null,  emoji: false, svgColor: '#fff', letra: 'PSE' },
                  { value: 'Tarjeta',      label: 'Tarjeta',      bg: 'bg-slate-700',     icon: '💳',  emoji: true },
                  { value: 'Transferencia',label: 'Transferencia',bg: 'bg-sky-500',        icon: '📲',  emoji: true },
                ].map((metodo) => {
                  const activo = posMetodo === metodo.value;
                  return (
                    <button
                      key={metodo.value}
                      type="button"
                      onClick={() => setPosMetodo(metodo.value)}
                      className={`flex flex-col items-center gap-1.5 p-3 rounded-2xl border-2 transition-all font-bold text-[11px] ${
                        activo
                          ? 'border-sky-500 bg-sky-50 text-sky-700 shadow-md shadow-sky-200 scale-[1.04]'
                          : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-base font-black shadow-sm ${metodo.bg} ${metodo.emoji ? '' : 'text-white'}`}>
                        {metodo.emoji
                          ? metodo.icon
                          : <span className="text-xs font-black" style={{ color: metodo.svgColor }}>{metodo.letra}</span>
                        }
                      </div>
                      <span className="truncate w-full text-center leading-tight">{metodo.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Campo efectivo recibido + cambio */}
            {posMetodo === 'Efectivo' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-widest mb-1">
                    Efectivo Recibido ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={posEfectivoRecibido}
                    onChange={(e) => setPosEfectivoRecibido(e.target.value)}
                    placeholder="Monto entregado"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-800"
                  />
                </div>
                {posEfectivoRecibido && (
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-widest mb-1">
                      Cambio / Vueltas
                    </label>
                    <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-700 font-black text-sm">
                      ${resumenPOS.cambio.toFixed(2)}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Notas */}
          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase tracking-widest mb-1">
              Notas / Observaciones del Despacho
            </label>
            <input
              type="text"
              value={posNotas}
              onChange={(e) => setPosNotas(e.target.value)}
              placeholder="Ej: Retorna 2 botellones vacíos, despacho en taquilla..."
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
            />
          </div>

          {/* Panel de Resumen Total */}
          <div className="bg-slate-900 text-white rounded-2xl p-5 flex flex-col sm:flex-row justify-between items-center gap-4">
            <div>
              <div className="text-xs text-slate-400 font-bold uppercase tracking-widest">Total a Cobrar</div>
              <div className="text-xs text-sky-400 font-semibold mt-0.5">
                {resumenPOS.totalUnidades} unidad(es) listas para entrega y descuento de inventario
              </div>
            </div>
            <div className="text-3xl sm:text-4xl font-black text-emerald-400 font-outfit">
              ${resumenPOS.total.toFixed(2)}
            </div>
          </div>

          {/* Botones de Acción */}
          <div className="pt-2 flex gap-3">
            <button
              type="button"
              disabled={guardandoPOS}
              onClick={() => setModalPOS(false)}
              className="flex-1 py-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-slate-600 transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardandoPOS || resumenPOS.total <= 0}
              className="flex-2 py-3.5 rounded-xl water-gradient text-white font-black text-base shadow-lg shadow-sky-500/30 hover:shadow-sky-500/50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-all flex items-center justify-center gap-2"
            >
              {guardandoPOS ? (
                <>
                  <i className="fas fa-spinner fa-spin"></i>
                  <span>Procesando venta y descontando stock...</span>
                </>
              ) : (
                <>
                  <i className="fas fa-check-circle"></i>
                  <span>Cobrar y Registrar Venta POS (${resumenPOS.total.toFixed(2)})</span>
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL FACTURA / COMPROBANTE */}
      {facturaData && modalFactura && (
        <FacturaModal
          factura={facturaData}
          onClose={() => setModalFactura(false)}
        />
      )}
    </div>
  );
}
