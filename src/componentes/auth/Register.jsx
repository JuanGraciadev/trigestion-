import React, { useState } from 'react';
import { useAuth } from '../../contexto/AuthContext';

export default function Register({ onSwitchToLogin, onBackToIndex }) {
  const { registrarse } = useAuth();
  const [formData, setFormData] = useState({
    nombres: '',
    correo_electronico: '',
    password: '',
    direccion: '',
    documento_numero: '',
    telefono: '',
  });
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const [registrado, setRegistrado] = useState(false);
  const [nombreRegistrado, setNombreRegistrado] = useState('');

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setCargando(true);

    try {
      await registrarse(formData);
      // Registro exitoso — mostrar mensaje y redirigir al login
      setNombreRegistrado(formData.nombres.split(' ')[0]);
      setRegistrado(true);
    } catch (err) {
      setError(err.message || 'Error al completar el registro.');
    } finally {
      setCargando(false);
    }
  };

  // Pantalla de éxito tras registro
  if (registrado) {
    return (
      <div className="bg-slate-50 min-h-screen flex items-center justify-center p-3 sm:p-6 relative overflow-hidden font-outfit">
        <div className="bg-blobs">
          <div className="blob-1"></div>
          <div className="blob-2"></div>
        </div>
        <div className="relative z-10 w-full max-w-md">
          <div className="glass w-full rounded-2xl sm:rounded-[2.5rem] shadow-2xl p-10 text-center animate-slide border border-white/60">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 text-white text-4xl shadow-lg shadow-emerald-400/30 mb-6">
              <i className="fas fa-circle-check"></i>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-800 mb-2">
              ¡Bienvenido, {nombreRegistrado}!
            </h2>
            <p className="text-slate-500 font-medium text-sm mb-8 leading-relaxed">
              Tu cuenta fue creada exitosamente. Ya puedes iniciar sesión con tus credenciales.
            </p>
            <button
              onClick={onSwitchToLogin}
              className="w-full water-gradient text-white font-bold py-4 rounded-2xl hover:shadow-lg hover:shadow-sky-300 transition-all flex items-center justify-center gap-2 text-base"
            >
              <i className="fas fa-arrow-right-to-bracket"></i>
              <span>Ir al Inicio de Sesión</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 min-h-screen flex items-center justify-center p-3 sm:p-6 relative overflow-hidden font-outfit">
      <div className="bg-blobs">
        <div className="blob-1"></div>
        <div className="blob-2"></div>
      </div>

      <div className="relative z-10 w-full max-w-4xl flex items-center justify-center">
        <div className="glass w-full rounded-2xl sm:rounded-[2.5rem] shadow-2xl p-6 sm:p-10 md:p-12 animate-fade border border-white/60">
          {onBackToIndex && (
            <button
              type="button"
              onClick={onBackToIndex}
              className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-sky-600 transition-colors mb-6 group"
            >
              <i className="fas fa-arrow-left group-hover:-translate-x-1 transition-transform"></i>
              <span>Volver al Inicio (Index)</span>
            </button>
          )}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-sky-400 to-sky-600 text-white text-2xl shadow-lg shadow-sky-500/30 mb-4">
              <i className="fas fa-user-plus"></i>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight">
              Crear Cuenta de Cliente
            </h1>
            <p className="text-slate-500 text-sm font-medium mt-1">
              Regístrate para realizar pedidos de agua purificada y monitorear tus compras.
            </p>
          </div>

          {error && (
            <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-sm font-semibold flex items-center gap-3 animate-fade">
              <i className="fas fa-circle-exclamation text-lg shrink-0"></i>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5 ml-1">
                  Nombre Completo *
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                    <i className="fas fa-user"></i>
                  </span>
                  <input
                    type="text"
                    name="nombres"
                    value={formData.nombres}
                    onChange={handleChange}
                    placeholder="Juan Pérez"
                    required
                    className="glass-input w-full pl-11 pr-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500 font-medium text-sm text-slate-700"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5 ml-1">
                  Correo Electrónico *
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                    <i className="fas fa-envelope"></i>
                  </span>
                  <input
                    type="email"
                    name="correo_electronico"
                    value={formData.correo_electronico}
                    onChange={handleChange}
                    placeholder="juan@correo.com"
                    required
                    className="glass-input w-full pl-11 pr-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500 font-medium text-sm text-slate-700"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5 ml-1">
                  Contraseña *
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                    <i className="fas fa-lock"></i>
                  </span>
                  <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Mínimo 4 caracteres"
                    required
                    minLength={4}
                    className="glass-input w-full pl-11 pr-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500 font-medium text-sm text-slate-700"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5 ml-1">
                  Cédula / Documento
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                    <i className="fas fa-id-card"></i>
                  </span>
                  <input
                    type="text"
                    name="documento_numero"
                    value={formData.documento_numero}
                    onChange={handleChange}
                    placeholder="12345678"
                    className="glass-input w-full pl-11 pr-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500 font-medium text-sm text-slate-700"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5 ml-1">
                  Teléfono / Móvil
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                    <i className="fas fa-phone"></i>
                  </span>
                  <input
                    type="text"
                    name="telefono"
                    value={formData.telefono}
                    onChange={handleChange}
                    placeholder="3001234567"
                    className="glass-input w-full pl-11 pr-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500 font-medium text-sm text-slate-700"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5 ml-1">
                  Dirección de Entrega
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                    <i className="fas fa-location-dot"></i>
                  </span>
                  <input
                    type="text"
                    name="direccion"
                    value={formData.direccion}
                    onChange={handleChange}
                    placeholder="Calle 10 # 20 - 30"
                    className="glass-input w-full pl-11 pr-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500 font-medium text-sm text-slate-700"
                  />
                </div>
              </div>
            </div>

            <div className="pt-4">
              <button
                type="submit"
                disabled={cargando}
                className="w-full water-gradient text-white font-bold py-4 rounded-xl sm:rounded-2xl hover:shadow-lg hover:shadow-sky-300 transition-all flex items-center justify-center gap-2 text-base"
              >
                {cargando ? (
                  <>
                    <i className="fas fa-spinner fa-spin"></i>
                    <span>Creando tu cuenta...</span>
                  </>
                ) : (
                  <>
                    <i className="fas fa-check"></i>
                    <span>Registrarme Ahora</span>
                  </>
                )}
              </button>
            </div>
          </form>

          <div className="mt-6 text-center pt-6 border-t border-slate-200">
            <p className="text-slate-500 font-medium text-sm">
              ¿Ya tienes cuenta?
              <button
                onClick={onSwitchToLogin}
                className="text-sky-600 font-bold hover:text-sky-700 hover:underline transition-all ml-1.5"
              >
                Inicia sesión aquí
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
