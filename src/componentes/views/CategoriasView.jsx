import React, { useState, useEffect } from 'react';
import api from '../../servicios/api';
import StatCard from '../comunes/StatCard';
import Modal from '../comunes/Modal';
import {
  confirmarAccion,
  alertaExito,
  alertaError,
  toastExito,
} from '../../servicios/notificaciones';

export default function CategoriasView() {
  const [categorias, setCategorias] = useState([]);
  const [kpis, setKpis] = useState({ totalCats: 0, catsActivas: 0, totalProds: 0 });
  const [cargando, setCargando] = useState(true);

  // Modales
  const [modalCrear, setModalCrear] = useState(false);
  const [modalEditar, setModalEditar] = useState(false);
  const [modalRapido, setModalRapido] = useState(false);

  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState(null);

  // Form states
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [archivoImagen, setArchivoImagen] = useState(null);

  // Producto rápido
  const [catRapidaId, setCatRapidaId] = useState('');
  const [prodNombre, setProdNombre] = useState('');
  const [prodPrecio, setProdPrecio] = useState('');

  const cargarCategorias = async () => {
    try {
      const res = await api.get('/categorias');
      if (res.ok) {
        setCategorias(res.data || []);
        if (res.kpis) setKpis(res.kpis);
      }
    } catch (err) {
      console.error(err);
      alertaError('Error', 'No se pudieron cargar las categorías.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarCategorias();
  }, []);

  const handleCrear = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('nombre', nombre);
    fd.append('descripcion', descripcion);
    if (archivoImagen) fd.append('img_file', archivoImagen);

    try {
      await api.post('/categorias', fd);
      setModalCrear(false);
      setNombre('');
      setDescripcion('');
      setArchivoImagen(null);
      cargarCategorias();
      alertaExito('¡Categoría Creada!', 'La nueva categoría ha sido registrada con éxito.');
    } catch (err) {
      alertaError('Error al crear categoría', err.message || 'Verifica los datos ingresados.');
    }
  };

  const handleEditar = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('nombre', nombre);
    fd.append('descripcion', descripcion);
    if (archivoImagen) fd.append('img_file', archivoImagen);

    try {
      await api.put(`/categorias/${categoriaSeleccionada.id_categoria}`, fd);
      setModalEditar(false);
      setCategoriaSeleccionada(null);
      cargarCategorias();
      alertaExito('¡Categoría Actualizada!', 'Los cambios se guardaron correctamente.');
    } catch (err) {
      alertaError('Error al actualizar categoría', err.message || 'No se pudo guardar la información.');
    }
  };

  const handleToggle = async (id) => {
    try {
      const res = await api.patch(`/categorias/${id}/toggle-estado`);
      cargarCategorias();
      toastExito(res.message || 'Estado de la categoría modificado.');
    } catch (err) {
      alertaError('Error al cambiar estado', err.message);
    }
  };

  const handleEliminar = async (id, nombreCat = 'esta categoría') => {
    const confirmado = await confirmarAccion({
      titulo: '¿Eliminar categoría?',
      texto: `¿Estás seguro de eliminar "${nombreCat}"? Solo se puede eliminar si no tiene productos asociados.`,
      icono: 'warning',
      textoConfirmar: 'Sí, eliminar',
      textoCancelar: 'Cancelar',
      esPeligroso: true,
    });

    if (!confirmado) return;

    try {
      await api.delete(`/categorias/${id}`);
      cargarCategorias();
      toastExito('Categoría eliminada correctamente.');
    } catch (err) {
      alertaError('No se puede eliminar la categoría', err.message || 'Tiene productos vinculados.');
    }
  };

  const handleAgregarProductoRapido = async (e) => {
    e.preventDefault();
    try {
      await api.post('/categorias/agregar-producto', {
        nombre: prodNombre,
        precio: Number(prodPrecio),
        id_categoria: Number(catRapidaId),
      });
      setModalRapido(false);
      setProdNombre('');
      setProdPrecio('');
      cargarCategorias();
      alertaExito('¡Producto Añadido!', 'El producto se ha asignado a la categoría correctamente.');
    } catch (err) {
      alertaError('Error al agregar producto', err.message);
    }
  };

  return (
    <div className="space-y-8 animate-fade font-outfit">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <div className="inline-block px-3 py-1 rounded-full bg-sky-50 border border-sky-100 text-sky-600 font-bold text-xs mb-3 shadow-sm">
            <i className="fas fa-tags mr-1.5"></i>Catálogo & Organización
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-slate-800 tracking-tight leading-tight">
            Gestión de <span className="premium-gradient-text">Categorías</span>
          </h1>
          <p className="text-slate-500 mt-2 text-sm sm:text-base font-medium max-w-xl">
            Organiza tus productos por líneas, capacidades y envases de distribución.
          </p>
        </div>

        <button
          onClick={() => {
            setNombre('');
            setDescripcion('');
            setArchivoImagen(null);
            setModalCrear(true);
          }}
          className="water-gradient text-white px-6 py-4 rounded-2xl font-bold shadow-lg shadow-sky-500/30 hover:shadow-sky-500/50 transform hover:-translate-y-1 transition-all flex items-center gap-3 w-full sm:w-auto justify-center"
        >
          <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
            <i className="fas fa-plus text-lg"></i>
          </div>
          <div className="text-left">
            <div className="text-[10px] text-white/80 uppercase tracking-wider font-bold">
              Nueva Línea
            </div>
            <div className="text-base">Crear Categoría</div>
          </div>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <StatCard
          title="Total Categorías"
          value={kpis.totalCats}
          icon="fa-layer-group"
          color="indigo"
          subtitle="Catálogo"
        />
        <StatCard
          title="Categorías Activas"
          value={kpis.catsActivas}
          icon="fa-check-circle"
          color="emerald"
          subtitle="Visibles"
        />
        <StatCard
          title="Productos Vinculados"
          value={kpis.totalProds}
          icon="fa-boxes-stacked"
          color="sky"
          subtitle="Asociados"
        />
      </div>

      {/* Categories Grid/Table Card */}
      <div className="glass-card rounded-[2rem] p-6 sm:p-8 border border-white/80 premium-shadow">
        <h2 className="text-xl font-black text-slate-800 tracking-tight mb-6">
          Líneas de Productos Registradas
        </h2>

        {cargando ? (
          <div className="py-16 text-center text-slate-400 font-bold">
            <i className="fas fa-spinner fa-spin text-3xl mb-3 text-sky-500"></i>
            <p>Cargando categorías...</p>
          </div>
        ) : categorias.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <p className="font-bold text-base text-slate-600">No hay categorías registradas</p>
            <p className="text-xs text-slate-400 mt-1">Crea una nueva categoría para organizar tus productos.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {categorias.map((c) => (
              <div
                key={c.id_categoria}
                className="rounded-2xl p-6 bg-white border border-slate-100 hover:border-sky-300 hover:shadow-xl hover:shadow-sky-50 transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-start mb-4">
                    <div className="w-14 h-14 rounded-2xl bg-sky-50 flex items-center justify-center text-2xl text-sky-500 overflow-hidden border border-sky-100">
                      {c.imagen ? (
                        <img
                          src={`http://localhost:5000/${c.imagen}`}
                          alt={c.nombre}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.target.style.display = 'none';
                          }}
                        />
                      ) : (
                        <i className="fas fa-tags"></i>
                      )}
                    </div>
                    <button
                      onClick={() => handleToggle(c.id_categoria)}
                      className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors ${
                        c.estado
                          ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                          : 'bg-slate-100 text-slate-500 border-slate-300'
                      }`}
                    >
                      {c.estado ? 'Habilitada' : 'Inhabilitada'}
                    </button>
                  </div>

                  <h3 className="text-xl font-black text-slate-800 mb-1">
                    {c.nombre}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium mb-4 line-clamp-2">
                    {c.descripcion || 'Sin descripción detallada.'}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-400">
                    <i className="fas fa-bottle-water mr-1 text-sky-500"></i>
                    {c.productos_count || 0} producto(s)
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => {
                        setCatRapidaId(c.id_categoria);
                        setModalRapido(true);
                      }}
                      className="p-2 rounded-lg bg-sky-50 text-sky-600 hover:bg-sky-100 transition-colors text-xs font-bold"
                      title="Agregar producto rápido"
                    >
                      <i className="fas fa-plus"></i>
                    </button>
                    <button
                      onClick={() => {
                        setCategoriaSeleccionada(c);
                        setNombre(c.nombre);
                        setDescripcion(c.descripcion || '');
                        setModalEditar(true);
                      }}
                      className="p-2 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors text-xs"
                      title="Editar"
                    >
                      <i className="fas fa-pen"></i>
                    </button>
                    <button
                      onClick={() => handleEliminar(c.id_categoria)}
                      className="p-2 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 transition-colors text-xs"
                      title="Eliminar"
                    >
                      <i className="fas fa-trash-can"></i>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Crear */}
      <Modal
        isOpen={modalCrear}
        onClose={() => setModalCrear(false)}
        title="Crear Nueva Categoría"
      >
        <form onSubmit={handleCrear} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
              Nombre de Categoría *
            </label>
            <input
              type="text"
              required
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej: Garrafones 20L, Botellines, Hielo..."
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
              Descripción
            </label>
            <textarea
              rows={3}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Descripción breve de la línea..."
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
            ></textarea>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
              Imagen Representativa (Opcional)
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setArchivoImagen(e.target.files[0])}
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
              Guardar Categoría
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Editar */}
      {categoriaSeleccionada && (
        <Modal
          isOpen={modalEditar}
          onClose={() => setModalEditar(false)}
          title="Editar Categoría"
        >
          <form onSubmit={handleEditar} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
                Nombre de Categoría *
              </label>
              <input
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
                Descripción
              </label>
              <textarea
                rows={3}
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
              ></textarea>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
                Actualizar Imagen
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setArchivoImagen(e.target.files[0])}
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
                Actualizar
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal Producto Rápido */}
      <Modal
        isOpen={modalRapido}
        onClose={() => setModalRapido(false)}
        title="Añadir Producto Rápido a Categoría"
      >
        <form onSubmit={handleAgregarProductoRapido} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
              Nombre del Producto *
            </label>
            <input
              type="text"
              required
              value={prodNombre}
              onChange={(e) => setProdNombre(e.target.value)}
              placeholder="Ej: Botellín 600ml"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
              Precio de Venta ($) *
            </label>
            <input
              type="number"
              step="0.01"
              required
              value={prodPrecio}
              onChange={(e) => setProdPrecio(e.target.value)}
              placeholder="Ej: 1500"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
            />
          </div>
          <div className="pt-4 flex gap-3">
            <button
              type="button"
              onClick={() => setModalRapido(false)}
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
    </div>
  );
}
