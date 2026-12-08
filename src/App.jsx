import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './contexto/AuthContext';
import { CartProvider } from './contexto/CartContext';
import Layout from './componentes/layout/Layout';

// Auth Views
import Login from './componentes/auth/Login';
import Register from './componentes/auth/Register';

// Dashboard Views
import AdminUsuariosView from './componentes/views/AdminUsuariosView';
import TrabajadorDashboard from './componentes/views/TrabajadorDashboard';
import ClienteDashboard from './componentes/views/ClienteDashboard';
import CategoriasView from './componentes/views/CategoriasView';
import ProductosView from './componentes/views/ProductosView';
import CatalogoView from './componentes/views/CatalogoView';
import MisComprasView from './componentes/views/MisComprasView';
import VentasView from './componentes/views/VentasView';
import LotesView from './componentes/views/LotesView';
import InventarioMpView from './componentes/views/InventarioMpView';
import EntradaInsumosView from './componentes/views/EntradaInsumosView';
import ProduccionView from './componentes/views/ProduccionView';
import InventarioProductosView from './componentes/views/InventarioProductosView';
import DevolucionesView from './componentes/views/DevolucionesView';
import ReportesView from './componentes/views/ReportesView';
import PublicIndexView from './componentes/views/PublicIndexView';
import AdminDashboard from './componentes/views/AdminDashboard';

function MainApp() {
  const { usuario, rol, cargando } = useAuth();
  const [authMode, setAuthMode] = useState('index'); // 'index' | 'login' | 'register'
  const [activeTab, setActiveTab] = useState('public_index');
  const [pendientesCount, setPendientesCount] = useState(0);

  // Set default tab according to user role when authenticated
  useEffect(() => {
    if (rol === 1) {
      setActiveTab('admin_dash');
    } else if (rol === 2) {
      setActiveTab('trabajador_dash');
    } else if (rol === 3) {
      setActiveTab('cliente_dash');
    }
  }, [rol]);

  if (cargando) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center font-outfit">
        <div className="text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-sky-400 to-indigo-600 text-white flex items-center justify-center text-2xl mx-auto shadow-lg shadow-sky-500/30 animate-pulse">
            <i className="fas fa-droplet"></i>
          </div>
          <p className="text-sm font-bold text-slate-500">Iniciando Trigestion...</p>
        </div>
      </div>
    );
  }

  // Not authenticated: Mostrar Index por defecto o Login/Register según acción del usuario
  if (!usuario) {
    if (authMode === 'login') {
      return (
        <Login
          onSwitchToRegister={() => setAuthMode('register')}
          onBackToIndex={() => setAuthMode('index')}
        />
      );
    }
    if (authMode === 'register') {
      return (
        <Register
          onSwitchToLogin={() => setAuthMode('login')}
          onBackToIndex={() => setAuthMode('index')}
        />
      );
    }
    // Vista principal del Index por defecto al iniciar
    return (
      <PublicIndexView
        onOpenLogin={() => setAuthMode('login')}
        onOpenRegister={() => setAuthMode('register')}
        onNavigateDashboard={() => {}}
      />
    );
  }

  // Title map for the Header
  const titleMap = {
    admin_dash: 'Dashboard General',
    public_index: 'Inicio (Tienda Oficial)',
    admin_usuarios: 'Gestión de Usuarios',
    trabajador_dash: 'Panel de Trabajador',
    cliente_dash: 'Mi Dashboard',
    categorias: 'Categorías de Productos',
    productos: 'Gestión de Productos',
    catalogo: 'Catálogo de Agua Purificada',
    mis_compras: 'Historial de Compras',
    ventas: 'Ventas y Pedidos',
    lotes: 'Gestión de Lotes',
    inventario_mp: 'Inventario de Materia Prima',
    entrada_insumos: 'Entrada de Insumos',
    produccion: 'Control de Producción',
    inventario_prod: 'Inventario de Productos Terminados',
    devoluciones: 'Control de Devolución de Envases',
    reportes: 'Reportes y Analíticas',
  };

  const renderCurrentView = () => {
    // Helper: redirige al dashboard del rol si no tiene acceso
    const sinAcceso = () =>
      rol === 1
        ? <AdminDashboard onNavigate={setActiveTab} />
        : rol === 2
        ? <TrabajadorDashboard onNavigate={setActiveTab} />
        : <ClienteDashboard onNavigate={setActiveTab} />;

    switch (activeTab) {
      // ── Dashboards ──────────────────────────────────────────────────────────
      case 'admin_dash':
        return rol === 1 ? <AdminDashboard onNavigate={setActiveTab} /> : sinAcceso();

      case 'trabajador_dash':
        return rol === 2 ? <TrabajadorDashboard onNavigate={setActiveTab} /> : sinAcceso();

      case 'cliente_dash':
        return rol === 3 ? <ClienteDashboard onNavigate={setActiveTab} /> : sinAcceso();

      // ── Vista pública ────────────────────────────────────────────────────────
      case 'public_index':
        return (
          <PublicIndexView
            onOpenLogin={() => {}}
            onOpenRegister={() => {}}
            onNavigateDashboard={() =>
              setActiveTab(
                rol === 1 ? 'admin_dash' : rol === 2 ? 'trabajador_dash' : 'cliente_dash'
              )
            }
          />
        );

      // ── Solo Administrador (Rol 1) ───────────────────────────────────────────
      case 'admin_usuarios':
        return rol === 1 ? <AdminUsuariosView /> : sinAcceso();

      case 'categorias':
        return rol === 1 ? <CategoriasView /> : sinAcceso();

      case 'productos':
        return rol === 1 ? <ProductosView /> : sinAcceso();

      case 'ventas':
        return rol === 1 ? <VentasView onActualizarPendientes={setPendientesCount} /> : sinAcceso();

      case 'devoluciones':
        return rol === 1 ? <DevolucionesView /> : sinAcceso();

      case 'inventario_prod':
        return rol === 1 ? <InventarioProductosView /> : sinAcceso();

      case 'reportes':
        return rol === 1 ? <ReportesView /> : sinAcceso();

      // ── Administrador y Trabajador (Rol 1 y 2) ──────────────────────────────
      case 'entrada_insumos':
        return (rol === 1 || rol === 2) ? <EntradaInsumosView /> : sinAcceso();

      case 'inventario_mp':
        return (rol === 1 || rol === 2) ? <InventarioMpView /> : sinAcceso();

      case 'lotes':
        return (rol === 1 || rol === 2) ? <LotesView /> : sinAcceso();

      // ── Solo Trabajador (Rol 2) ──────────────────────────────────────────────
      case 'produccion':
        return rol === 2 ? <ProduccionView /> : sinAcceso();

      // ── Solo Cliente (Rol 3) ─────────────────────────────────────────────────
      case 'catalogo':
        return rol === 3 ? <CatalogoView /> : sinAcceso();

      case 'mis_compras':
        return rol === 3 ? <MisComprasView /> : sinAcceso();

      // ── Fallback ─────────────────────────────────────────────────────────────
      default:
        return sinAcceso();
    }
  };

  // Si la pestaña activa es public_index, se renderiza a pantalla completa sin el sidebar interno para máxima limpieza
  if (activeTab === 'public_index') {
    return renderCurrentView();
  }

  return (
    <Layout
      title={titleMap[activeTab] || 'Trigestion'}
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      pendientesCount={pendientesCount}
      onVerPedidos={() => setActiveTab('ventas')}
    >
      {renderCurrentView()}
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <MainApp />
      </CartProvider>
    </AuthProvider>
  );
}
