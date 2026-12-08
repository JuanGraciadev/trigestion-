import React, { useState, useEffect } from 'react';
import api from '../../servicios/api';
import { useAuth } from '../../contexto/AuthContext';
import StatCard from '../comunes/StatCard';
import Modal from '../comunes/Modal';
import {
  confirmarAccion,
  alertaExito,
  alertaError,
  alertaAdvertencia,
  toastExito,
} from '../../servicios/notificaciones';

export default function AdminUsuariosView() {
  const { usuario: usuarioActual } = useAuth();
  const [usuarios, setUsuarios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos'); // 'todos' | 'habilitados' | 'inhabilitados'

  // Modales
  const [modalCrear, setModalCrear] = useState(false);
  const [modalEditar, setModalEditar] = useState(false);
  const [usuarioEditar, setUsuarioEditar] = useState(null);

  // Formulario de creación
  const [formData, setFormData] = useState({
    nombres: '',
    direccion: '',
    correo_electronico: '',
    password: '',
    id_rol: 3,
    telefono: '',
    documento_numero: '',
  });

  const cargarUsuarios = async () => {
    try {
      const res = await api.get('/usuarios?limit=100');
      if (res.ok) {
        setUsuarios(res.data || []);
      }
    } catch (err) {
      console.error(err);
      // Solo mostrar alerta si el error no es de permisos (rol incorrecto)
      if (!err.message?.includes('403') && !err.message?.includes('401') && !err.message?.includes('acceso')) {
        alertaError('Error de carga', 'No se pudieron obtener los usuarios.');
      }
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    // Solo cargar si el usuario actual es administrador (rol 1)
    if (usuarioActual && usuarioActual.id_rol === 1) {
      cargarUsuarios();
    } else {
      setCargando(false);
    }
  }, []);

  const handleCrear = async (e) => {
    e.preventDefault();
    try {
      await api.post('/usuarios', formData);
      setModalCrear(false);
      setFormData({
        nombres: '',
        direccion: '',
        correo_electronico: '',
        password: '',
        id_rol: 3,
        telefono: '',
        documento_numero: '',
      });
      cargarUsuarios();
      alertaExito('¡Usuario Creado!', 'El usuario ha sido registrado y habilitado en el sistema.');
    } catch (err) {
      alertaError('Error al crear usuario', err.message || 'Verifica los datos ingresados.');
    }
  };

  const handleEditar = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/usuarios/${usuarioEditar.id_usuario}`, usuarioEditar);
      setModalEditar(false);
      setUsuarioEditar(null);
      cargarUsuarios();
      alertaExito('¡Usuario Actualizado!', 'Los datos y estado del usuario fueron guardados correctamente.');
    } catch (err) {
      alertaError('Error al actualizar usuario', err.message || 'No se pudo guardar la información.');
    }
  };

  const handleToggleEstado = async (targetUser) => {
    if (!targetUser) return;

    // Proteger contra auto-inhabilitación
    if (usuarioActual && Number(usuarioActual.id_usuario) === Number(targetUser.id_usuario)) {
      alertaAdvertencia(
        'Acción no permitida',
        'No puedes inhabilitar tu propia cuenta mientras estés en sesión activa.'
      );
      return;
    }

    const estaActivo = Boolean(targetUser.estado);
    const confirmado = await confirmarAccion({
      titulo: estaActivo ? '¿Inhabilitar usuario?' : '¿Habilitar usuario?',
      texto: estaActivo
        ? `¿Estás seguro de inhabilitar a "${targetUser.nombres}"? No podrá acceder al sistema hasta que sea habilitado nuevamente.`
        : `¿Deseas habilitar el acceso a "${targetUser.nombres}" para que pueda volver a utilizar el sistema?`,
      icono: estaActivo ? 'warning' : 'question',
      textoConfirmar: estaActivo ? 'Sí, inhabilitar' : 'Sí, habilitar',
      textoCancelar: 'Cancelar',
      colorConfirmar: estaActivo ? '#e11d48' : '#10b981',
      esPeligroso: estaActivo,
    });

    if (!confirmado) return;

    try {
      const res = await api.patch(`/usuarios/${targetUser.id_usuario}/toggle-estado`);
      await cargarUsuarios();
      toastExito(res.message || `Usuario ${estaActivo ? 'inhabilitado' : 'habilitado'} exitosamente.`);
    } catch (err) {
      alertaError('Error al cambiar estado', err.message);
    }
  };

  // KPIs
  const totalUsuarios = usuarios.length;
  const usuariosActivos = usuarios.filter((u) => u.estado).length;
  const usuariosInactivos = totalUsuarios - usuariosActivos;
  const totalAdmins = usuarios.filter((u) => u.id_rol === 1).length;

  const usuariosFiltrados = usuarios.filter((u) => {
    const coincideTexto =
      u.nombres?.toLowerCase().includes(busqueda.toLowerCase()) ||
      u.correo_electronico?.toLowerCase().includes(busqueda.toLowerCase()) ||
      u.documento_numero?.includes(busqueda);
    if (!coincideTexto) return false;

    if (filtroEstado === 'habilitados') return Boolean(u.estado);
    if (filtroEstado === 'inhabilitados') return !u.estado;
    return true;
  });

  return (
    <div className="space-y-8 animate-fade">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <div className="inline-block px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-600 font-bold text-xs mb-3 shadow-sm">
            <i className="fas fa-shield-halved mr-1.5"></i>Control Total
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-slate-800 tracking-tight leading-tight">
            Gestión de <span className="premium-gradient-text">Usuarios</span>
          </h1>
          <p className="text-slate-500 mt-2 text-sm sm:text-base font-medium max-w-xl">
            Administra accesos, roles y permisos de todos los integrantes del
            sistema en tiempo real.
          </p>
        </div>

        <button
          onClick={() => setModalCrear(true)}
          className="premium-gradient text-white px-6 py-4 rounded-2xl font-bold shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/50 transform hover:-translate-y-1 transition-all flex items-center gap-3 w-full sm:w-auto justify-center"
        >
          <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
            <i className="fas fa-user-plus text-lg"></i>
          </div>
          <div className="text-left">
            <div className="text-[10px] text-white/80 uppercase tracking-wider font-bold">
              Nuevo Registro
            </div>
            <div className="text-base">Añadir Usuario</div>
          </div>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatCard
          title="Total Usuarios"
          value={totalUsuarios}
          icon="fa-users"
          color="indigo"
          subtitle="Registros Totales"
        />
        <StatCard
          title="Habilitados"
          value={usuariosActivos}
          icon="fa-user-check"
          color="emerald"
          subtitle="Acceso Permitido"
        />
        <StatCard
          title="Inhabilitados"
          value={usuariosInactivos}
          icon="fa-user-slash"
          color="rose"
          subtitle="Acceso Bloqueado"
        />
        <StatCard
          title="Administradores"
          value={totalAdmins}
          icon="fa-user-shield"
          color="sky"
          subtitle="Acceso Total"
        />
      </div>

      {/* Search & Table Card */}
      <div className="glass-card rounded-[2rem] p-6 sm:p-8 border border-white/80 premium-shadow">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h2 className="text-xl font-black text-slate-800 tracking-tight">
              Directorio de Integrantes
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Haz clic en el estado de un usuario para inhabilitarlo o habilitarlo inmediatamente.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            {/* Filtros de Estado */}
            <div className="flex items-center bg-slate-100/80 p-1 rounded-xl border border-slate-200/60 text-xs font-bold">
              <button
                onClick={() => setFiltroEstado('todos')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  filtroEstado === 'todos'
                    ? 'bg-white text-slate-800 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Todos ({totalUsuarios})
              </button>
              <button
                onClick={() => setFiltroEstado('habilitados')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  filtroEstado === 'habilitados'
                    ? 'bg-emerald-500 text-white shadow-sm'
                    : 'text-emerald-600 hover:text-emerald-700'
                }`}
              >
                Habilitados ({usuariosActivos})
              </button>
              <button
                onClick={() => setFiltroEstado('inhabilitados')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  filtroEstado === 'inhabilitados'
                    ? 'bg-rose-500 text-white shadow-sm'
                    : 'text-rose-600 hover:text-rose-700'
                }`}
              >
                Inhabilitados ({usuariosInactivos})
              </button>
            </div>

            {/* Input de Búsqueda */}
            <div className="relative flex-1 md:w-64">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                <i className="fas fa-search text-sm"></i>
              </span>
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar nombre, email..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>
        </div>

        {cargando ? (
          <div className="py-16 text-center text-slate-400 font-bold">
            <i className="fas fa-spinner fa-spin text-3xl mb-3 text-sky-500"></i>
            <p>Cargando directorio de usuarios...</p>
          </div>
        ) : usuariosFiltrados.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <i className="fas fa-users-slash text-4xl mb-3 text-slate-300"></i>
            <p className="font-bold text-base text-slate-600">No se encontraron usuarios</p>
            <p className="text-xs text-slate-400 mt-1">Prueba cambiando el filtro de estado o el término de búsqueda.</p>
          </div>
        ) : (
          <div className="overflow-x-auto custom-scrollbar w-full">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-black text-slate-400 uppercase tracking-widest">
                  <th className="pb-3 px-4">Usuario</th>
                  <th className="pb-3 px-4">Documento / Teléfono</th>
                  <th className="pb-3 px-4">Rol Asignado</th>
                  <th className="pb-3 px-4">Estado (Clic para alternar)</th>
                  <th className="pb-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-sm font-medium text-slate-600">
                {usuariosFiltrados.map((u) => {
                  const esPropiaCuenta = usuarioActual && Number(usuarioActual.id_usuario) === Number(u.id_usuario);
                  return (
                    <tr
                      key={u.id_usuario}
                      className="hover:bg-sky-50/40 transition-colors"
                    >
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold shadow-sm ${
                              u.estado
                                ? 'bg-gradient-to-br from-indigo-50 to-sky-100 text-sky-600 border border-slate-100'
                                : 'bg-rose-50 text-rose-500 border border-rose-100'
                            }`}
                          >
                            {u.nombres?.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-bold text-slate-800 flex items-center gap-2">
                              <span>{u.nombres}</span>
                              {esPropiaCuenta && (
                                <span className="text-[10px] font-black bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full">
                                  Tú
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-400">
                              {u.correo_electronico}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div>{u.documento_numero || 'Sin documento'}</div>
                        <div className="text-xs text-slate-400">
                          {u.telefono || 'Sin teléfono'}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                            u.id_rol === 1
                              ? 'bg-rose-50 text-rose-600 border border-rose-100'
                              : u.id_rol === 2
                              ? 'bg-indigo-50 text-indigo-600 border border-indigo-100'
                              : 'bg-sky-50 text-sky-600 border border-sky-100'
                          }`}
                        >
                          {u.rol_nombre || `Rol #${u.id_rol}`}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <button
                          onClick={() => handleToggleEstado(u)}
                          disabled={esPropiaCuenta}
                          className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shadow-sm ${
                            esPropiaCuenta
                              ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                              : u.estado
                              ? 'bg-emerald-50 text-emerald-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-300 border border-emerald-200'
                              : 'bg-rose-50 text-rose-700 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-300 border border-rose-200'
                          }`}
                          title={
                            esPropiaCuenta
                              ? 'No puedes inhabilitar tu propia cuenta'
                              : u.estado
                              ? 'Clic para INHABILITAR este usuario'
                              : 'Clic para HABILITAR este usuario'
                          }
                        >
                          <span
                            className={`w-2 h-2 rounded-full ${
                              u.estado ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
                            }`}
                          ></span>
                          <span>{u.estado ? 'Habilitado' : 'Inhabilitado'}</span>
                          {!esPropiaCuenta && (
                            <i
                              className={`fas ${
                                u.estado ? 'fa-toggle-on text-emerald-600' : 'fa-toggle-off text-rose-400'
                              } text-sm ml-1`}
                            ></i>
                          )}
                        </button>
                      </td>
                      <td className="py-4 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {!esPropiaCuenta && (
                            <button
                              onClick={() => handleToggleEstado(u)}
                              className={`w-8 h-8 rounded-lg inline-flex items-center justify-center transition-colors ${
                                u.estado
                                  ? 'bg-rose-50 hover:bg-rose-100 text-rose-600'
                                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-600'
                              }`}
                              title={u.estado ? 'Inhabilitar usuario' : 'Habilitar usuario'}
                            >
                              <i
                                className={`fas ${u.estado ? 'fa-user-slash' : 'fa-user-check'} text-xs`}
                              ></i>
                            </button>
                          )}
                          <button
                            onClick={() => {
                              setUsuarioEditar({ ...u });
                              setModalEditar(true);
                            }}
                            className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-sky-100 hover:text-sky-600 text-slate-500 inline-flex items-center justify-center transition-colors"
                            title="Editar usuario"
                          >
                            <i className="fas fa-pen-to-square text-xs"></i>
                          </button>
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

      {/* Modal Crear Usuario */}
      <Modal
        isOpen={modalCrear}
        onClose={() => setModalCrear(false)}
        title="Crear Nuevo Usuario"
      >
        <form onSubmit={handleCrear} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
                Nombre Completo *
              </label>
              <input
                type="text"
                required
                value={formData.nombres}
                onChange={(e) =>
                  setFormData({ ...formData, nombres: e.target.value })
                }
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
                Correo Electrónico *
              </label>
              <input
                type="email"
                required
                value={formData.correo_electronico}
                onChange={(e) =>
                  setFormData({ ...formData, correo_electronico: e.target.value })
                }
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
                Contraseña *
              </label>
              <input
                type="password"
                required
                minLength={4}
                value={formData.password}
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
                Rol *
              </label>
              <select
                value={formData.id_rol}
                onChange={(e) =>
                  setFormData({ ...formData, id_rol: Number(e.target.value) })
                }
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
              >
                <option value={1}>Administrador</option>
                <option value={2}>Trabajador</option>
                <option value={3}>Cliente</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
                Dirección *
              </label>
              <input
                type="text"
                required
                value={formData.direccion}
                onChange={(e) =>
                  setFormData({ ...formData, direccion: e.target.value })
                }
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
                Teléfono
              </label>
              <input
                type="text"
                value={formData.telefono}
                onChange={(e) =>
                  setFormData({ ...formData, telefono: e.target.value })
                }
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
                Documento / Cédula
              </label>
              <input
                type="text"
                value={formData.documento_numero}
                onChange={(e) =>
                  setFormData({ ...formData, documento_numero: e.target.value })
                }
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
              />
            </div>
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
              Guardar Usuario
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Editar Usuario */}
      {usuarioEditar && (
        <Modal
          isOpen={modalEditar}
          onClose={() => setModalEditar(false)}
          title="Modificar Usuario"
        >
          <form onSubmit={handleEditar} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
                  Nombre Completo
                </label>
                <input
                  type="text"
                  required
                  value={usuarioEditar.nombres || ''}
                  onChange={(e) =>
                    setUsuarioEditar({ ...usuarioEditar, nombres: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
                  Rol Asignado
                </label>
                <select
                  value={usuarioEditar.id_rol || 3}
                  onChange={(e) =>
                    setUsuarioEditar({
                      ...usuarioEditar,
                      id_rol: Number(e.target.value),
                    })
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                >
                  <option value={1}>Administrador</option>
                  <option value={2}>Trabajador</option>
                  <option value={3}>Cliente</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
                  Dirección
                </label>
                <input
                  type="text"
                  required
                  value={usuarioEditar.direccion || ''}
                  onChange={(e) =>
                    setUsuarioEditar({
                      ...usuarioEditar,
                      direccion: e.target.value,
                    })
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
                  Teléfono
                </label>
                <input
                  type="text"
                  value={usuarioEditar.telefono || ''}
                  onChange={(e) =>
                    setUsuarioEditar({
                      ...usuarioEditar,
                      telefono: e.target.value,
                    })
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
                  Nueva Clave (Opcional)
                </label>
                <input
                  type="password"
                  placeholder="Dejar vacío para mantener actual"
                  value={usuarioEditar.password || ''}
                  onChange={(e) =>
                    setUsuarioEditar({
                      ...usuarioEditar,
                      password: e.target.value,
                    })
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">
                  Estado de Acceso *
                </label>
                <select
                  value={usuarioEditar.estado ? 'true' : 'false'}
                  disabled={usuarioActual && Number(usuarioActual.id_usuario) === Number(usuarioEditar.id_usuario)}
                  onChange={(e) =>
                    setUsuarioEditar({
                      ...usuarioEditar,
                      estado: e.target.value === 'true',
                    })
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-700"
                >
                  <option value="true">✅ Habilitado (Permitir inicio de sesión)</option>
                  <option value="false">🚫 Inhabilitado (Bloquear inicio de sesión)</option>
                </select>
                {usuarioActual && Number(usuarioActual.id_usuario) === Number(usuarioEditar.id_usuario) && (
                  <p className="text-[11px] text-amber-600 font-semibold mt-1">
                    No puedes inhabilitar tu propia cuenta activa.
                  </p>
                )}
              </div>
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
                Actualizar Cambios
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
