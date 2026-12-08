import React, { useState, useEffect } from 'react';
import api from '../../servicios/api';
import { useCart } from '../../contexto/CartContext';
import { alertaAdvertencia } from '../../servicios/notificaciones';

export default function CatalogoView() {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [filtroCat, setFiltroCat] = useState('todas');
  const [cargando, setCargando] = useState(true);
  const [cantidades, setCantidades] = useState({});

  const { agregarAlCarrito, toggleDrawer, totalItems } = useCart();

  useEffect(() => {
    async function cargarCatalogo() {
      try {
        const res = await api.get('/productos/catalogo');
        if (res.ok) {
          setProductos(res.productos || []);
          setCategorias(res.categorias || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setCargando(false);
      }
    }
    cargarCatalogo();
  }, []);

  const handleCantidadChange = (id, delta, maxStock) => {
    const actual = cantidades[id] || 1;
    const nueva = Math.max(1, Math.min(maxStock, actual + delta));
    setCantidades((prev) => ({ ...prev, [id]: nueva }));
  };

  const handleAgregar = async (prod) => {
    const cant = cantidades[prod.id_producto] || 1;
    try {
      await agregarAlCarrito(prod.id_producto, cant);
    } catch (err) {
      alertaAdvertencia('Disponibilidad de Stock', err.message || 'No hay stock suficiente para la cantidad solicitada.');
    }
  };

  const productosFiltrados =
    filtroCat === 'todas'
      ? productos
      : productos.filter((p) => String(p.id_categoria) === String(filtroCat));

  return (
    <div className="space-y-8 animate-fade font-outfit relative">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <div className="inline-block px-3 py-1 rounded-full bg-sky-50 border border-sky-100 text-sky-600 font-bold text-xs mb-3 shadow-sm">
            <i className="fas fa-store mr-1.5"></i>Tienda Oficial
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-slate-800 tracking-tight leading-tight">
            Catálogo de <span className="premium-gradient-text">Agua Purificada</span>
          </h1>
          <p className="text-slate-500 mt-2 text-sm sm:text-base font-medium max-w-xl">
            Selecciona la presentación que necesitas con entrega rápida y envases 100% higienizados.
          </p>
        </div>

        {/* Floating cart trigger */}
        <button
          onClick={toggleDrawer}
          className="water-gradient text-white px-6 py-3.5 rounded-2xl font-bold shadow-lg shadow-sky-500/30 hover:shadow-sky-500/50 transform hover:-translate-y-1 transition-all flex items-center gap-3 relative"
        >
          <i className="fas fa-shopping-cart text-lg"></i>
          <span>Mi Carrito</span>
          {totalItems > 0 && (
            <span className="bg-rose-500 text-white text-xs font-black px-2 py-0.5 rounded-full min-w-[1.2rem] text-center shadow-md animate-pulse">
              {totalItems}
            </span>
          )}
        </button>
      </div>

      {/* Category Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 custom-scrollbar">
        <button
          onClick={() => setFiltroCat('todas')}
          className={`px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm whitespace-nowrap transition-all ${
            filtroCat === 'todas'
              ? 'water-gradient text-white shadow-md shadow-sky-500/20 scale-105'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          Todos los Productos
        </button>
        {categorias.map((c) => (
          <button
            key={c.id_categoria}
            onClick={() => setFiltroCat(c.id_categoria)}
            className={`px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm whitespace-nowrap transition-all ${
              String(filtroCat) === String(c.id_categoria)
                ? 'water-gradient text-white shadow-md shadow-sky-500/20 scale-105'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            {c.nombre}
          </button>
        ))}
      </div>

      {/* Products Grid */}
      {cargando ? (
        <div className="py-24 text-center text-slate-400 font-bold">
          <i className="fas fa-spinner fa-spin text-3xl mb-3 text-sky-500"></i>
          <p>Cargando catálogo...</p>
        </div>
      ) : productosFiltrados.length === 0 ? (
        <div className="py-20 text-center text-slate-400 glass-card rounded-3xl p-8">
          <p className="font-bold text-lg text-slate-700">No hay productos en esta categoría</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {productosFiltrados.map((p) => {
            const cant = cantidades[p.id_producto] || 1;
            const tieneStock = p.stock > 0;

            return (
              <div
                key={p.id_producto}
                className="glass-card rounded-[2rem] p-6 border border-white/80 premium-shadow hover:border-sky-300 hover:shadow-2xl hover:shadow-sky-100 transition-all duration-300 flex flex-col justify-between group"
              >
                <div>
                  {/* Image & Badges */}
                  <div className="relative w-full h-48 rounded-2xl bg-gradient-to-br from-sky-50 to-indigo-50/50 flex items-center justify-center overflow-hidden mb-4 border border-sky-100/50">
                    {p.imagen ? (
                      <img
                        src={`http://localhost:5000/${p.imagen}`}
                        alt={p.nombre}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        onError={(e) => {
                          e.target.style.display = 'none';
                        }}
                      />
                    ) : (
                      <i className="fas fa-bottle-water text-5xl text-sky-400"></i>
                    )}

                    {/* Stock badge */}
                    <div className="absolute top-3 right-3">
                      {p.stock <= 0 ? (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-rose-50 text-rose-600 border border-rose-200 shadow-sm">
                          Agotado
                        </span>
                      ) : p.stock <= 5 ? (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-amber-50 text-amber-600 border border-amber-200 shadow-sm">
                          Últimas {p.stock}
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-emerald-50 text-emerald-600 border border-emerald-200 shadow-sm">
                          En Stock
                        </span>
                      )}
                    </div>

                    {p.retornable && (
                      <div className="absolute bottom-3 left-3 bg-white/90 backdrop-blur-md px-2.5 py-0.5 rounded-md text-[10px] font-bold text-sky-700 shadow-sm border border-sky-100">
                        <i className="fas fa-rotate-left mr-1"></i>Retornable
                      </div>
                    )}
                  </div>

                  <div className="text-[11px] font-bold text-sky-600 uppercase tracking-wider mb-1">
                    {p.categoria_nombre || 'Agua Pura'}
                  </div>
                  <h3 className="text-lg font-black text-slate-800 tracking-tight mb-2">
                    {p.nombre}
                  </h3>
                </div>

                <div className="pt-4 border-t border-slate-100 mt-4">
                  <div className="flex items-baseline justify-between mb-4">
                    <span className="text-xs text-slate-400 font-bold uppercase">Precio</span>
                    <span className="text-2xl font-black text-slate-800 font-outfit">
                      ${Number(p.precio).toFixed(2)}
                    </span>
                  </div>

                  {tieneStock ? (
                    <div className="space-y-3">
                      {/* Quantity Controls */}
                      <div className="flex items-center justify-between bg-slate-50 p-1.5 rounded-xl border border-slate-200">
                        <button
                          onClick={() =>
                            handleCantidadChange(p.id_producto, -1, p.stock)
                          }
                          className="w-8 h-8 rounded-lg bg-white text-slate-600 font-bold shadow-sm hover:bg-slate-100 flex items-center justify-center text-xs"
                        >
                          <i className="fas fa-minus"></i>
                        </button>
                        <span className="font-black text-sm text-slate-800">
                          {cant}
                        </span>
                        <button
                          onClick={() =>
                            handleCantidadChange(p.id_producto, 1, p.stock)
                          }
                          className="w-8 h-8 rounded-lg bg-white text-slate-600 font-bold shadow-sm hover:bg-slate-100 flex items-center justify-center text-xs"
                        >
                          <i className="fas fa-plus"></i>
                        </button>
                      </div>

                      <button
                        onClick={() => handleAgregar(p)}
                        className="w-full water-gradient text-white py-3 rounded-xl font-bold hover:shadow-lg hover:shadow-sky-300 transform active:scale-95 transition-all flex items-center justify-center gap-2 text-xs uppercase tracking-wider"
                      >
                        <i className="fas fa-cart-plus"></i>
                        <span>Añadir al Carrito</span>
                      </button>
                    </div>
                  ) : (
                    <button
                      disabled
                      className="w-full py-3 rounded-xl bg-slate-100 text-slate-400 font-bold text-xs uppercase cursor-not-allowed"
                    >
                      Sin existencias
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
