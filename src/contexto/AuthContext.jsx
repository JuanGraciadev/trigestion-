import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../servicios/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    async function verificarSesion() {
      if (token) {
        try {
          const res = await api.get('/auth/perfil');
          if (res.ok && res.usuario) {
            setUsuario(res.usuario);
          } else {
            cerrarSesion();
          }
        } catch (err) {
          cerrarSesion();
        }
      }
      setCargando(false);
    }

    verificarSesion();
  }, [token]);

  const iniciarSesion = async (correo_electronico, password) => {
    const res = await api.post('/auth/login', { correo_electronico, password });
    if (res.ok && res.token) {
      localStorage.setItem('token', res.token);
      setToken(res.token);
      setUsuario(res.usuario);
      return res;
    }
    throw new Error(res.message || 'Error al iniciar sesión');
  };

  const registrarse = async (datos) => {
    const res = await api.post('/auth/registro', datos);
    if (res.ok) {
      // NO auto-login: la cuenta se crea pero el usuario debe iniciar sesión manualmente
      return res;
    }
    throw new Error(res.message || 'Error al registrarse');
  };

  const cerrarSesion = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUsuario(null);
  };

  const actualizarUsuarioLocal = (datosNuevos) => {
    setUsuario((prev) => ({ ...prev, ...datosNuevos }));
  };

  const rol = usuario ? Number(usuario.id_rol) : null;
  const esAdmin = rol === 1;
  const esTrabajador = rol === 2;
  const esCliente = rol === 3;

  return (
    <AuthContext.Provider
      value={{
        usuario,
        token,
        rol,
        esAdmin,
        esTrabajador,
        esCliente,
        cargando,
        iniciarSesion,
        registrarse,
        cerrarSesion,
        actualizarUsuarioLocal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

export default AuthContext;
