import React, { useState, useEffect } from 'react';
import api from '../../servicios/api';
import StatCard from '../comunes/StatCard';
import Modal from '../comunes/Modal';
import PresentacionesModal from './PresentacionesModal';
import {
  confirmarAccion,
  alertaExito,
  alertaError,
  toastExito,
} from '../../servicios/notificaciones';

export default function ProductosView() {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [kpis, setKpis] = useState({ totalProductos: 0, activos: 0, inactivos: 0, totalCategorias: 0 });
  const [cargando, setCargando] = useState(true);
  const [filtroCat, setFiltroCat] = useState('todas');

  // Modales
  const [modalCrear, setModalCrear] = useState(false);
  const [modalEditar, setModalEditar] = useState(false);
  const [productoSeleccionado, setProductoSeleccionado] = useState(null);
  const [modalPresentaciones, setModalPresentaciones] = useState(false);
  const [productoPresentaciones, setProductoPresentaciones] = useState(null);

  // Formulario Crear
  const [formData, setFormData] = useState({
    nombre: '',
    precio: '',
    id_categoria: '',
    retornable: false,
  });
  const [archivoImg, setArchivoImg] = useState(null);

  const cargarProductos = async () => {
    try {
      const res = await api.get('/productos?limit=50');
      if (res.ok) {
        setProductos(res.data || []);
        if (res.categorias) setCategorias(res.categorias);
        if (res.kpis) setKpis(res.kpis);
      }
    } catch (err) {
      console.error(err);
      alertaError('Error', 'No se pudieron cargar los productos.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarProductos();
  }, []);

  const handleCrear = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('nombre', formData.nombre);
    fd.append('precio', formData.precio);
    fd.append('id_categoria', formData.id_categoria);
    fd.append('retornable', formData.retornable);
    if (archivoImg) fd.append('img_file', archivoImg);

    try {
      await api.post('/productos', fd);
      setModalCrear(false);
      setFormData({ nombre: '', precio: '', id_categoria: '', retornable: false });
      setArchivoImg(null);
      cargarProductos();
      alertaExito('¡Producto Creado!', 'El producto ha sido registrado correctamente.');
    } catch (err) {
      alertaError('Error al crear producto', err.message || 'Verifica los datos del formulario.');
    }
  };

  const handleEditar = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('nombre', productoSeleccionado.nombre);
    fd.append('precio', productoSeleccionado.precio);
    fd.append('id_categoria', productoSeleccionado.id_categoria);
    fd.append('retornable', productoSeleccionado.retornable);
    if (archivoImg) fd.append('img_file', archivoImg);

    try {
      await api.put(`/productos/${productoSeleccionado.id_producto}`, fd);
      setModalEditar(false);
      setProductoSeleccionado(null);
      setArchivoImg(null);
      cargarProductos();
      alertaExito('¡Producto Actualizado!', 'Los cambios fueron guardados exitosamente.');
    } catch (err) {
      alertaError('Error al actualizar producto', err.message || 'No se pudo guardar la información.');
    }
  };

  const handleToggle = async (id) => {
    try {
      const res = await api.patch(`/productos/${id}/toggle-estado`);
      cargarProductos();
      toastExito(res.message || 'Estado del producto modificado.');
    } catch (err) {
      alertaError('Error al cambiar estado', err.message);
    }
  };

  const handleEliminar = async (id, nombreProd = 'este producto') => {
    const confirmado = await confirmarAccion({
      titulo: '¿Eliminar producto?',
      texto: `¿Estás seguro de eliminar permanentemente "${nombreProd}"?`,
      icono: 'warning',
      textoConfirmar: 'Sí, eliminar',
      textoCancelar: 'Cancelar',
      esPeligroso: true,
    });

    if (!confirmado) return;

    try {
      await api.delete(`/productos/${id}`);
      cargarProductos();
      toastExito('Producto eliminado correctamente.');
    } catch (err) {
      alertaError('Error al eliminar', err.message || 'No se pudo eliminar el producto.');
    }
  };

  const productosFiltrados =
    filtroCat === 'todas'
      ? productos
      : productos.filter((p) => String(p.id_categoria) === String(filtroCat));

  return (
    <div className="space-y-8 animate-fade font-outfit">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <div className="inline-block px-3 py-1 rounded-full bg-sky-50 border border-sky-100 text-sky-600 font-bold text-xs mb-3 shadow-sm">
            <i className="fas fa-droplet mr-1.5"></i>Catálogo & Existencias
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-slate-800 tracking-tight leading-tight">
            Gestión de <span className="premium-gradient-text">Productos</span>
          </h1>
          <p className="text-slate-500 mt-2 text-sm sm:text-base font-medium max-w-xl">
            Control de presentaciones de agua, precios y stock disponible en tiempo real.
          </p>
        </div>

        <button
          onClick={() => {
            setFormData({
              nombre: '',
              precio: '',
              id_categoria: categorias[0]?.id_categoria || '',
              retornable: false,
            });
            setArchivoImg(null);
            setModalCrear(true);
          }}
          className="water-gradient text-white px-6 py-4 rounded-2xl font-bold shadow-lg shadow-sky-500/30 hover:shadow-sky-500/50 transform hover:-translate-y-1 transition-all flex items-center gap-3 w-full sm:w-auto justify-center"
        >
          <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
            <i className="fas fa-plus text-lg"></i>
          </div>
          <div className="text-left">
            <div className="text-[10px] text-white/80 uppercase tracking-wider font-bold">
              Nuevo Artículo
            </div>
            <div className="text-base">Crear Producto</div>
          </div>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatCard
          title="Total Catálogo"
          value={kpis.totalProductos}
          icon="fa-bottle-water"
          color="sky"
          subtitle="Productos"
        />
        <StatCard
          title="Disponibles"
          value={kpis.activos}
          icon="fa-circle-check"
          color="emerald"
          subtitle="En Venta"
        />
        <StatCard
          title="Inactivos"
          value={kpis.inactivos}
          icon="fa-ban"
          color="rose"
          subtitle="Deshabilitados"
        />
        <StatCard
          title="Categorías"
          value={kpis.totalCategorias}
          icon="fa-tags"
          color="indigo"
          subtitle="Líneas"
        />
      </div>

      {/* Table & Filters Card */}
      <div className="glass-card rounded-[2rem] p-6 sm:p-8 border border-white/80 premium-shadow">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <h2 className="text-xl font-black text-slate-800 tracking-tight">
            Inventario de Productos
          </h2>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <span className="text-xs font-bold text-slate-400 uppercase">Filtrar:</span>
            <select
              value={filtroCat}
              onChange={(e) => setFiltroCat(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 focus:outline-none focus:border-sky-500"
            >
              <option value="todas">Todas las categorías</option>
              {categorias.map((c) => (
                <option key={c.id_categoria} value={c.id_categoria}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </div>
        </div>

        {cargando ? (
          <div className="py-16 text-center text-slate-400 font-bold">
            <i className="fas fa-spinner fa-spin text-3xl mb-3 text-sky-500"></i>
            <p>Cargando productos...</p>
          </div>
        ) : productosFiltrados.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <p className="font-bold text-base text-slate-600">No se encontraron productos</p>
          </div>
        ) : (
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-black text-slate-400 uppercase tracking-widest">
                  <th className="pb-3 px-4">Producto</th>
                  <th className="pb-3 px-4">Categoría</th>
                  <th className="pb-3 px-4">Precio</th>
                  <th className="pb-3 px-4">Stock Disponible</th>
                  <th className="pb-3 px-4">Retornable</th>
                  <th className="pb-3 px-4">Estado</th>
                  <th className="pb-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-sm font-medium text-slate-600">
                {productosFiltrados.map((p) => (
                  <tr key={p.id_producto} className="hover:bg-sky-50/40 transition-colors">
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-sky-50 border border-slate-100 flex items-center justify-center font-bold text-sky-600 overflow-hidden shrink-0">
                          {p.imagen ? (
                            <img
                              src={`http://localhost:5000/${p.imagen}`}
                              alt={p.nombre}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.target.style.display = 'none';
                              }}
                            />
                          ) : (
                            <i className="fas fa-bottle-water text-lg"></i>
                          )}
                        </div>
                        <span className="font-bold text-slate-800">{p.nombre}</span>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <span className="inline-block px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600">
                        {p.categoria_nombre || `Cat #${p.id_categoria}`}
                      </span>
                    </td>
                    <td className="py-4 px-4 font-bold text-slate-800">
                      ${Number(p.precio).toFixed(2)}
                    </td>
                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black ${
                          p.stock > 10
                            ? 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                            : p.stock > 0
                            ? 'bg-amber-50 text-amber-600 border border-amber-100'
                            : 'bg-rose-50 text-rose-600 border border-rose-100'
                        }`}
                      >
                        <i
                          className={`fas ${
                            p.stock > 0 ? 'fa-check' : 'fa-triangle-exclamation'
                          } text-[10px]`}
                        ></i>
                        <span>{p.stock} unidades</span>
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      {p.retornable ? (
                        <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-sky-50 text-sky-600 border border-sky-200">
                          <i className="fas fa-rotate-left mr-1"></i>Sí (Envase)
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400 font-semibold">No</span>
                      )}
                    </td>
                    <td className="py-4 px-4">
                      <button
                        onClick={() => handleToggle(p.id_producto)}
                        className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors ${
                          p.estado
                            ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                            : 'bg-slate-100 text-slate-500 border-slate-300'
                        }`}
                      >
                        {p.estado ? 'Activo' : 'Inactivo'}
                      </button>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => {
                            setProductoPresentaciones(p);
                            setModalPresentaciones(true);
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center gap-1.5 transition-colors border border-indigo-200"
                          title="Configurar Pacas y Presentaciones"
                        >
                          <i className="fas fa-boxes-stacked text-[11px]"></i>
                          <span>Pacas</span>
                        </button>
                        <button
                          onClick={() => {
                            setProductoSeleccionado({ ...p });
                            setModalEditar(true);
                          }}
                          className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-sky-100 hover:text-sky-600 text-slate-500 flex items-center justify-center transition-colors"
                          title="Editar"
                        >
                          <i className="fas fa-pen text-xs"></i>
                        </button>
                        <button
                          onClick={() => handleEliminar(p.id_producto)}
                          className="w-8 h-8 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center transition-colors"
                          title="Eliminar"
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

      {/* Modal Crear */}
      <Modal
        isOpen={modalCrear}
        onClose={() => setModalCrear(false)}
        title="Crear Nuevo Producto"
      >
        <form onSubmit={handleCrear} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
              Nombre del Producto *
            </label>
            <input
              type="text"
              required
              value={formData.nombre}
              onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
              placeholder="Ej: Garrafón de 20 Litros"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
                Precio de Venta ($) *
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={formData.precio}
                onChange={(e) => setFormData({ ...formData, precio: e.target.value })}
                placeholder="Ej: 3500"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
                Categoría *
              </label>
              <select
                required
                value={formData.id_categoria}
                onChange={(e) => setFormData({ ...formData, id_categoria: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
              >
                <option value="">Selecciona una categoría</option>
                {categorias.map((c) => (
                  <option key={c.id_categoria} value={c.id_categoria}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
            <input
              type="checkbox"
              id="retornableCheck"
              checked={formData.retornable}
              onChange={(e) => setFormData({ ...formData, retornable: e.target.checked })}
              className="w-5 h-5 text-sky-600 rounded"
            />
            <label htmlFor="retornableCheck" className="text-xs font-bold text-slate-700 cursor-pointer">
              ¿Es un producto con envase retornable? (Ej: Garrafones de intercambio)
            </label>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
              Imagen del Producto
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setArchivoImg(e.target.files[0])}
              className="w-full px-3 py-2 text-sm text-slate-500 border border-slate-200 rounded-xl file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-sky-50 file:text-sky-700 hover:file:bg-sky-100"
            />
          </div>

          <div className="pt-4 flex gap-3">
            <button
              type="button"
              onClick={() => setModalCrear(false)}
              className="flex-1 py-3 rounded-xl bg-slate-100 font-bold text-slate-600"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 py-3 rounded-xl water-gradient text-white font-bold"
            >
              Guardar Producto
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Editar */}
      {productoSeleccionado && (
        <Modal
          isOpen={modalEditar}
          onClose={() => setModalEditar(false)}
          title="Editar Producto"
        >
          <form onSubmit={handleEditar} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
                Nombre del Producto *
              </label>
              <input
                type="text"
                required
                value={productoSeleccionado.nombre}
                onChange={(e) =>
                  setProductoSeleccionado({ ...productoSeleccionado, nombre: e.target.value })
                }
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
                  Precio de Venta ($) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={productoSeleccionado.precio}
                  onChange={(e) =>
                    setProductoSeleccionado({ ...productoSeleccionado, precio: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
                  Categoría *
                </label>
                <select
                  required
                  value={productoSeleccionado.id_categoria}
                  onChange={(e) =>
                    setProductoSeleccionado({
                      ...productoSeleccionado,
                      id_categoria: Number(e.target.value),
                    })
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                >
                  {categorias.map((c) => (
                    <option key={c.id_categoria} value={c.id_categoria}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
              <input
                type="checkbox"
                id="retornableCheckEdit"
                checked={productoSeleccionado.retornable || false}
                onChange={(e) =>
                  setProductoSeleccionado({
                    ...productoSeleccionado,
                    retornable: e.target.checked,
                  })
                }
                className="w-5 h-5 text-sky-600 rounded"
              />
              <label htmlFor="retornableCheckEdit" className="text-xs font-bold text-slate-700 cursor-pointer">
                ¿Es un producto con envase retornable?
              </label>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
                Actualizar Foto
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setArchivoImg(e.target.files[0])}
                className="w-full px-3 py-2 text-sm text-slate-500 border border-slate-200 rounded-xl"
              />
            </div>

            <div className="pt-4 flex gap-3">
              <button
                type="button"
                onClick={() => setModalEditar(false)}
                className="flex-1 py-3 rounded-xl bg-slate-100 font-bold text-slate-600"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex-1 py-3 rounded-xl water-gradient text-white font-bold"
              >
                Actualizar Producto
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal Presentaciones y Pacas */}
      <PresentacionesModal
        isOpen={modalPresentaciones}
        onClose={() => {
          setModalPresentaciones(false);
          setProductoPresentaciones(null);
        }}
        producto={productoPresentaciones}
      />
    </div>
  );
}
