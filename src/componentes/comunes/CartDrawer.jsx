import React, { useState } from 'react';
import { useCart } from '../../contexto/CartContext';
import { useAuth } from '../../contexto/AuthContext';
import Modal from './Modal';
import { alertaExito, alertaError, alertaAdvertencia } from '../../servicios/notificaciones';

export default function CartDrawer() {
  const {
    carrito,
    isDrawerOpen,
    toggleDrawer,
    actualizarCantidad,
    eliminarDelCarrito,
    totalMonto,
    totalItems,
    finalizarCompra,
  } = useCart();

  const { usuario } = useAuth();
  const [modalCheckout, setModalCheckout] = useState(false);
  const [notas, setNotas] = useState('');
  const [metodoPago, setMetodoPago] = useState('Efectivo');
  const [procesando, setProcesando] = useState(false);

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!usuario) {
      alertaAdvertencia('Sesión requerida', 'Debes iniciar sesión para finalizar tu pedido.');
      return;
    }

    setProcesando(true);
    try {
      const res = await finalizarCompra(notas, metodoPago);
      setModalCheckout(false);
      alertaExito(
        '¡Pedido Realizado!',
        `Tu pedido #${res.id_venta} ha sido registrado exitosamente. Total: $${res.total.toFixed(2)}`
      );
    } catch (err) {
      alertaError('Error en la compra', err.message || 'No se pudo procesar el pedido.');
    } finally {
      setProcesando(false);
    }
  };

  return (
    <>
      {/* Overlay */}
      {isDrawerOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 transition-opacity animate-fade"
          onClick={toggleDrawer}
        ></div>
      )}

      {/* Cart Drawer Panel */}
      <aside
        className={`fixed top-0 right-0 h-full w-full max-w-md bg-white/95 backdrop-blur-xl z-50 shadow-2xl border-l border-slate-100 flex flex-col transition-transform duration-300 ease-in-out ${
          isDrawerOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Drawer Header */}
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center font-bold">
              <i className="fas fa-cart-shopping text-lg"></i>
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-800 font-outfit">
                Tu Carrito
              </h3>
              <p className="text-xs text-slate-400 font-medium">
                {totalItems} producto(s) añadido(s)
              </p>
            </div>
          </div>
          <button
            onClick={toggleDrawer}
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors"
          >
            <i className="fas fa-times"></i>
          </button>
        </div>

        {/* Drawer Items List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
          {carrito.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-400">
              <div className="w-20 h-20 rounded-full bg-slate-50 flex items-center justify-center text-3xl mb-4 text-slate-300">
                <i className="fas fa-cart-arrow-down"></i>
              </div>
              <p className="font-bold text-slate-600 text-base mb-1">
                El carrito está vacío
              </p>
              <p className="text-xs text-slate-400">
                Explora el catálogo y añade productos de agua purificada.
              </p>
            </div>
          ) : (
            carrito.map((item) => (
              <div
                key={item.id_producto}
                className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50/80 border border-slate-100 hover:border-sky-200 transition-all"
              >
                <div className="w-14 h-14 rounded-xl bg-sky-100/50 flex items-center justify-center text-sky-500 text-2xl shrink-0 overflow-hidden border border-sky-100">
                  {item.img ? (
                    <img
                      src={`http://localhost:5000/${item.img}`}
                      alt={item.nombre}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.target.style.display = 'none';
                      }}
                    />
                  ) : (
                    <i className="fas fa-bottle-water"></i>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-bold text-slate-800 truncate">
                    {item.nombre}
                  </h4>
                  <div className="text-xs font-bold text-sky-600 mb-2">
                    ${Number(item.precio_unitario).toFixed(2)} c/u
                  </div>

                  {/* Cantidad controles */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        actualizarCantidad(
                          item.id_producto,
                          item.cantidad - 1
                        )
                      }
                      className="w-7 h-7 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 flex items-center justify-center font-bold text-xs"
                    >
                      <i className="fas fa-minus"></i>
                    </button>
                    <span className="text-xs font-black text-slate-800 w-6 text-center">
                      {item.cantidad}
                    </span>
                    <button
                      onClick={() =>
                        actualizarCantidad(
                          item.id_producto,
                          item.cantidad + 1
                        )
                      }
                      className="w-7 h-7 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 flex items-center justify-center font-bold text-xs"
                    >
                      <i className="fas fa-plus"></i>
                    </button>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-sm font-black text-slate-800 mb-2">
                    ${(item.precio_unitario * item.cantidad).toFixed(2)}
                  </div>
                  <button
                    onClick={() => eliminarDelCarrito(item.id_producto)}
                    className="text-xs text-rose-500 hover:text-rose-700 transition-colors p-1"
                    title="Eliminar"
                  >
                    <i className="fas fa-trash-can"></i>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Drawer Footer */}
        {carrito.length > 0 && (
          <div className="p-6 border-t border-slate-100 bg-white space-y-4">
            <div className="flex justify-between items-center text-slate-600">
              <span className="text-sm font-bold">Subtotal:</span>
              <span className="text-xl font-black text-slate-800 font-outfit">
                ${totalMonto.toFixed(2)}
              </span>
            </div>

            <button
              onClick={() => setModalCheckout(true)}
              className="w-full water-gradient text-white font-bold py-3.5 rounded-xl sm:rounded-2xl hover:shadow-lg hover:shadow-sky-300 transform active:scale-95 transition-all flex items-center justify-center gap-2 text-sm"
            >
              <span>Proceder al Pago</span>
              <i className="fas fa-arrow-right"></i>
            </button>
          </div>
        )}
      </aside>

      {/* Modal de Checkout */}
      <Modal
        isOpen={modalCheckout}
        onClose={() => setModalCheckout(false)}
        title="Confirmar y Finalizar Pedido"
      >
        <form onSubmit={handleCheckout} className="space-y-4">
          <div className="p-4 rounded-xl bg-sky-50 border border-sky-100 flex justify-between items-center mb-4">
            <div>
              <div className="text-xs text-slate-500 font-bold uppercase">
                Total a Pagar
              </div>
              <div className="text-2xl font-black text-sky-600 font-outfit">
                ${totalMonto.toFixed(2)}
              </div>
            </div>
            <div className="text-xs text-slate-500 font-bold">
              {totalItems} unidades
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">
              Método de Pago
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[
                { value: 'Efectivo',      label: 'Efectivo',      bg: 'bg-emerald-500',  emoji: true,  icon: '💵',  svgColor: '',       letra: '' },
                { value: 'Nequi',         label: 'Nequi',         bg: 'bg-[#7C3AED]',    emoji: false, icon: null,  svgColor: '#fff',   letra: 'N'   },
                { value: 'Bancolombia',   label: 'Bancolombia',   bg: 'bg-[#FDDA24]',    emoji: false, icon: null,  svgColor: '#1A1A2E',letra: 'B'   },
                { value: 'Daviplata',     label: 'Daviplata',     bg: 'bg-[#E40046]',    emoji: false, icon: null,  svgColor: '#fff',   letra: 'D'   },
                { value: 'Nu',            label: 'Nu',            bg: 'bg-[#820AD1]',    emoji: false, icon: null,  svgColor: '#fff',   letra: 'Nu'  },
                { value: 'PSE',           label: 'PSE',           bg: 'bg-[#003DA5]',    emoji: false, icon: null,  svgColor: '#fff',   letra: 'PSE' },
                { value: 'Tarjeta',       label: 'Tarjeta',       bg: 'bg-slate-700',    emoji: true,  icon: '💳',  svgColor: '',       letra: ''    },
                { value: 'Transferencia', label: 'Transferencia', bg: 'bg-sky-500',       emoji: true,  icon: '📲',  svgColor: '',       letra: ''    },
              ].map((m) => {
                const activo = metodoPago === m.value;
                return (
                  <button
                    key={m.value}
                    type="button"
                    onClick={() => setMetodoPago(m.value)}
                    className={`flex flex-col items-center gap-1.5 p-2.5 rounded-2xl border-2 transition-all font-bold text-[10px] ${
                      activo
                        ? 'border-sky-500 bg-sky-50 text-sky-700 shadow-md shadow-sky-200 scale-[1.04]'
                        : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-sm font-black shadow-sm ${m.bg}`}>
                      {m.emoji
                        ? m.icon
                        : <span className="text-[11px] font-black" style={{ color: m.svgColor }}>{m.letra}</span>
                      }
                    </div>
                    <span className="truncate w-full text-center leading-tight">{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">
              Notas o Indicaciones de Entrega
            </label>
            <textarea
              rows={3}
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              placeholder="Ej: Dejar en portería, timbre 301, garrafón de intercambio listo..."
              className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white font-medium text-slate-700 focus:outline-none focus:border-sky-500"
            ></textarea>
          </div>

          <div className="pt-4 flex gap-3">
            <button
              type="button"
              onClick={() => setModalCheckout(false)}
              className="flex-1 py-3 rounded-xl bg-slate-100 text-slate-600 font-bold hover:bg-slate-200 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={procesando}
              className="flex-1 py-3 rounded-xl water-gradient text-white font-bold hover:shadow-lg hover:shadow-sky-300 transition-all flex items-center justify-center gap-2"
            >
              {procesando ? (
                <>
                  <i className="fas fa-spinner fa-spin"></i>
                  <span>Procesando...</span>
                </>
              ) : (
                <>
                  <i className="fas fa-check"></i>
                  <span>Confirmar Pedido</span>
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
