import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../servicios/api';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [carrito, setCarrito] = useState([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [cargandoCarrito, setCargandoCarrito] = useState(false);

  // Cargar carrito desde el backend al montar
  const refrescarCarrito = async () => {
    try {
      const res = await api.get('/ventas/carrito/obtener');
      if (res.ok && res.carrito) {
        setCarrito(res.carrito);
      }
    } catch (err) {
      // Ignorar si el usuario no tiene carrito activo
    }
  };

  useEffect(() => {
    refrescarCarrito();
  }, []);

  const agregarAlCarrito = async (idProducto, cantidad = 1) => {
    setCargandoCarrito(true);
    try {
      const res = await api.post('/ventas/carrito/agregar', {
        id_producto: idProducto,
        cantidad,
      });
      await refrescarCarrito();
      setIsDrawerOpen(true);
      return res;
    } catch (err) {
      throw err;
    } finally {
      setCargandoCarrito(false);
    }
  };

  const actualizarCantidad = async (idProducto, cantidad) => {
    try {
      await api.post('/ventas/carrito/actualizar', {
        id_producto: idProducto,
        cantidad,
      });
      await refrescarCarrito();
    } catch (err) {
      console.error('Error al actualizar cantidad:', err);
    }
  };

  const eliminarDelCarrito = async (idProducto) => {
    try {
      await api.post('/ventas/carrito/eliminar', {
        id_producto: idProducto,
      });
      await refrescarCarrito();
    } catch (err) {
      console.error('Error al eliminar del carrito:', err);
    }
  };

  const finalizarCompra = async (notas = '', metodo_pago = 'Efectivo') => {
    try {
      const res = await api.post('/ventas/carrito/finalizar', {
        notas,
        metodo_pago,
      });
      setCarrito([]);
      setIsDrawerOpen(false);
      return res;
    } catch (err) {
      throw err;
    }
  };

  const toggleDrawer = () => setIsDrawerOpen((prev) => !prev);

  const totalItems = carrito.reduce((sum, item) => sum + item.cantidad, 0);
  const totalMonto = carrito.reduce(
    (sum, item) => sum + item.precio_unitario * item.cantidad,
    0
  );

  return (
    <CartContext.Provider
      value={{
        carrito,
        isDrawerOpen,
        cargandoCarrito,
        totalItems,
        totalMonto,
        agregarAlCarrito,
        actualizarCantidad,
        eliminarDelCarrito,
        finalizarCompra,
        refrescarCarrito,
        toggleDrawer,
        setIsDrawerOpen,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}

export default CartContext;
