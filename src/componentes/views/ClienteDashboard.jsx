import React, { useState, useEffect } from 'react';
import api from '../../servicios/api';
import StatCard from '../comunes/StatCard';
import { useAuth } from '../../contexto/AuthContext';

export default function ClienteDashboard({ onNavigate }) {
  const { usuario } = useAuth();
  const [compras, setCompras] = useState([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    async function cargarCompras() {
      try {
        const res = await api.get('/ventas/mis-compras');
        if (res.ok) {
          setCompras(res.ventas || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setCargando(false);
      }
    }
    cargarCompras();
  }, []);

  const totalPedidos = compras.length;
  const totalGastado = compras.reduce(
    (sum, v) => sum + (Number(v.total) || 0),
    0
  );
  const pedidosEntregados = compras.filter((v) => v.estado === 'Entregado').length;
  const pedidosEnProceso = compras.filter((v) => v.estado === 'En Proceso').length;

  const ultimosPedidos = compras.slice(0, 5);

  return (
    <div className="space-y-8 animate-fade font-outfit">
      {/* Hero Welcome Banner */}
      <div className="relative rounded-[2.5rem] overflow-hidden bg-gradient-to-br from-sky-500 via-indigo-600 to-indigo-700 p-8 sm:p-12 text-white shadow-2xl shadow-sky-500/20">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-white/10 rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 left-10 w-64 h-64 bg-white/5 rounded-full blur-2xl"></div>
        </div>

        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <div className="inline-block px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-white font-bold text-xs mb-4">
              <i className="fas fa-droplet mr-1.5 text-sky-200"></i>Agua Purificada de Máxima Calidad
            </div>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
              ¡Hola, {usuario?.nombres || 'Cliente'}!
            </h1>
            <p className="text-sky-100 text-sm sm:text-base mt-2 max-w-lg font-medium opacity-90">
              Bienvenido a tu panel de cliente. Monitorea el estado de tus
              pedidos y solicita nuevos garrafones o botellas cuando lo desees.
            </p>
          </div>

          <button
            onClick={() => onNavigate('catalogo')}
            className="px-8 py-4 rounded-2xl bg-white text-indigo-700 font-black shadow-xl hover:bg-sky-50 transform hover:-translate-y-1 transition-all flex items-center gap-3 shrink-0 text-base"
          >
            <i className="fas fa-cart-shopping text-sky-600"></i>
            <span>Comprar Ahora</span>
          </button>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatCard
          title="Pedidos Realizados"
          value={totalPedidos}
          icon="fa-bag-shopping"
          color="sky"
          subtitle="Historial"
        />
        <StatCard
          title="Total Invertido"
          value={`$${totalGastado.toFixed(2)}`}
          icon="fa-receipt"
          color="indigo"
          subtitle="Compras"
        />
        <StatCard
          title="Entregados"
          value={pedidosEntregados}
          icon="fa-circle-check"
          color="emerald"
          subtitle="Completados"
        />
        <StatCard
          title="En Camino"
          value={pedidosEnProceso}
          icon="fa-truck-fast"
          color="amber"
          subtitle="En Proceso"
        />
      </div>

      {/* Recent Orders Card */}
      <div className="glass-card rounded-[2rem] p-6 sm:p-8 border border-white/80 premium-shadow">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-black text-slate-800 tracking-tight">
            Pedidos Recientes
          </h2>
          <button
            onClick={() => onNavigate('mis_compras')}
            className="text-xs font-bold text-sky-600 hover:text-sky-700 hover:underline"
          >
            Ver todos los pedidos <i className="fas fa-arrow-right ml-1"></i>
          </button>
        </div>

        {cargando ? (
          <div className="py-12 text-center text-slate-400 font-bold">
            <i className="fas fa-spinner fa-spin text-2xl text-sky-500 mb-2"></i>
            <p>Cargando tus pedidos...</p>
          </div>
        ) : ultimosPedidos.length === 0 ? (
          <div className="py-12 text-center text-slate-400">
            <div className="w-16 h-16 rounded-full bg-sky-50 text-sky-400 flex items-center justify-center text-2xl mx-auto mb-3">
              <i className="fas fa-bag-shopping"></i>
            </div>
            <p className="font-bold text-slate-700">Aún no has realizado pedidos</p>
            <p className="text-xs text-slate-400 mt-1">
              Visita el catálogo para solicitar tus productos de agua pura.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {ultimosPedidos.map((p) => (
              <div
                key={p.id_venta}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center font-bold text-sm">
                    #{p.id_venta}
                  </div>
                  <div>
                    <div className="font-bold text-slate-800 text-sm">
                      {p.productos_lista || 'Pedido de productos'}
                    </div>
                    <div className="text-xs text-slate-400">
                      {p.fecha ? new Date(p.fecha).toLocaleDateString() : ''} •{' '}
                      {p.metodo_pago}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <div className="text-sm font-black text-slate-800">
                    ${Number(p.total).toFixed(2)}
                  </div>
                  <span
                    className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                      p.estado === 'Entregado'
                        ? 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                        : p.estado === 'En Proceso'
                        ? 'bg-amber-50 text-amber-600 border border-amber-100'
                        : p.estado === 'Cancelado'
                        ? 'bg-rose-50 text-rose-600 border border-rose-100'
                        : 'bg-sky-50 text-sky-600 border border-sky-100'
                    }`}
                  >
                    {p.estado}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
