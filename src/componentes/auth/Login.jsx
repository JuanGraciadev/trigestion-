import React, { useState } from 'react';
import { useAuth } from '../../contexto/AuthContext';
import { alertaInfo } from '../../servicios/notificaciones';

export default function Login({ onSwitchToRegister, onBackToIndex }) {
  const { iniciarSesion } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setCargando(true);

    try {
      await iniciarSesion(email, password);
    } catch (err) {
      setError(err.message || 'Error al iniciar sesión. Verifica tus datos.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="bg-slate-50 min-h-screen flex items-center justify-center p-3 sm:p-6 relative overflow-hidden font-outfit">
      {/* Background Ambience Blobs */}
      <div className="bg-blobs">
        <div className="blob-1"></div>
        <div className="blob-2"></div>
      </div>

      {/* Main Container */}
      <div className="relative z-10 w-full max-w-5xl flex items-center justify-center">
        <div className="glass w-full rounded-2xl sm:rounded-[2.5rem] shadow-[0_30px_60px_-15px_rgba(14,165,233,0.15)] overflow-hidden flex flex-col lg:flex-row min-h-0 lg:min-h-[620px] animate-fade border border-white/60">
          {/* Left Side: Branding / Info */}
          <div className="hidden lg:flex lg:w-1/2 water-gradient p-12 text-white flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 -mr-20 -mt-20 w-96 h-96 bg-white/10 rounded-full blur-3xl pointer-events-none"></div>
            <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-80 h-80 bg-sky-300/20 rounded-full blur-3xl pointer-events-none"></div>

            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-12">
                <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center backdrop-blur-md border border-white/20 shadow-inner">
                  <i className="fas fa-droplet text-2xl text-white"></i>
                </div>
                <span className="text-3xl font-black tracking-tight">
                  TRIGESTION
                </span>
              </div>
              <h2 className="text-4xl xl:text-5xl font-black leading-[1.1] mb-6 tracking-tight">
                Gestiona la pureza con precisión.
              </h2>
              <p className="text-base xl:text-lg text-sky-50 leading-relaxed opacity-90 font-medium">
                La plataforma definitiva para el control integral de inventario,
                producción y ventas de agua embotellada.
              </p>
            </div>

            <div className="relative z-10 bg-white/10 backdrop-blur-md border border-white/20 p-5 rounded-2xl flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center text-xl">
                <i className="fas fa-certificate"></i>
              </div>
              <div>
                <div className="text-[11px] font-bold text-sky-100 uppercase tracking-widest mb-1">
                  Certificación
                </div>
                <div className="text-sm font-bold tracking-wider">
                  CALIDAD GARANTIZADA
                </div>
              </div>
            </div>
          </div>

          {/* Right Side: Login Form */}
          <div className="w-full lg:w-1/2 p-6 sm:p-10 lg:p-14 flex flex-col justify-center bg-white/60 relative">
            {onBackToIndex && (
              <button
                type="button"
                onClick={onBackToIndex}
                className="self-start inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-sky-600 transition-colors mb-4 group"
              >
                <i className="fas fa-arrow-left group-hover:-translate-x-1 transition-transform"></i>
                <span>Volver al Inicio (Index)</span>
              </button>
            )}
            <div className="mb-6 sm:mb-8 text-center lg:text-left">
              <div className="lg:hidden flex items-center justify-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-400 to-sky-600 flex items-center justify-center shadow-lg shadow-sky-500/30 text-white text-2xl">
                  <i className="fas fa-droplet"></i>
                </div>
                <span className="text-2xl sm:text-3xl font-black text-slate-800">
                  TRIGESTION
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-800 mb-2 tracking-tight">
                ¡Bienvenido!
              </h1>
              <p className="text-slate-500 font-medium text-sm sm:text-base">
                Ingresa tus credenciales para acceder al sistema.
              </p>
            </div>

            {/* Error Alert */}
            {error && (
              <div className="mb-4 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-sm font-semibold flex items-center gap-3 animate-fade">
                <i className="fas fa-circle-exclamation text-lg shrink-0"></i>
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">
                  Correo Electrónico
                </label>
                <div className="relative group">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400 group-focus-within:text-sky-500 transition-colors">
                    <i className="fas fa-envelope text-base"></i>
                  </span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tu@correo.com"
                    required
                    className="glass-input w-full pl-11 pr-4 py-3.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-sky-500/10 focus:border-sky-500 focus:bg-white transition-all text-slate-700 font-medium shadow-sm text-sm sm:text-base"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between items-center px-1">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest">
                    Contraseña
                  </label>
                  <a
                    href="#forgot"
                    onClick={(e) => {
                      e.preventDefault();
                      alertaInfo(
                        'Restablecer Contraseña',
                        'Por favor, comunícate con el administrador del sistema para generar una nueva clave de acceso.'
                      );
                    }}
                    className="text-xs font-bold text-sky-600 hover:text-sky-700"
                  >
                    ¿Olvidaste tu clave?
                  </a>
                </div>
                <div className="relative group">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400 group-focus-within:text-sky-500 transition-colors">
                    <i className="fas fa-lock text-base"></i>
                  </span>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="glass-input w-full pl-11 pr-4 py-3.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-sky-500/10 focus:border-sky-500 focus:bg-white transition-all text-slate-700 font-medium shadow-sm text-sm sm:text-base"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={cargando}
                  className="w-full water-gradient text-white font-bold py-4 rounded-xl sm:rounded-2xl hover:shadow-lg hover:shadow-sky-300 transform active:scale-[0.98] transition-all duration-300 flex items-center justify-center gap-2 text-sm sm:text-base"
                >
                  {cargando ? (
                    <>
                      <i className="fas fa-spinner fa-spin"></i>
                      <span>Accediendo...</span>
                    </>
                  ) : (
                    <>
                      <span>Acceder al Panel</span>
                      <i className="fas fa-arrow-right"></i>
                    </>
                  )}
                </button>
              </div>
            </form>

            <div className="mt-8 text-center pt-6 border-t border-slate-200/70">
              <p className="text-slate-500 font-medium text-sm">
                ¿No tienes cuenta de cliente?
                <button
                  onClick={onSwitchToRegister}
                  className="text-sky-600 font-bold hover:text-sky-700 hover:underline transition-all ml-1.5"
                >
                  Crear una ahora
                </button>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
