import React, { useRef } from 'react';

/**
 * Modal de Factura — IVA 0% (producto de primera necesidad: agua purificada)
 * Diseño limpio y profesional, apto para impresión.
 */
export default function FacturaModal({ factura, onClose }) {
  const facturaRef = useRef(null);

  if (!factura) return null;

  // ── Cálculos ──────────────────────────────────────────────────────────────
  const subtotal = factura.items.reduce((sum, item) => {
    const precioLinea = item.precio_unitario * item.cantidad;
    const descuento = item.descuento || 0;
    return sum + (precioLinea - (precioLinea * descuento) / 100);
  }, 0);

  const iva = 0; // IVA 0% — agua purificada es producto de primera necesidad
  const total = subtotal + iva;

  const handleImprimir = () => {
    const contenido = facturaRef.current.innerHTML;
    const ventana = window.open('', '_blank', 'width=800,height=900');
    ventana.document.write(`
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8" />
        <title>Factura #${factura.id_venta} — TRIGESTION</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: 'Arial', sans-serif; background: #fff; color: #111; padding: 40px; }
          .factura-wrap { max-width: 720px; margin: auto; }
          .header { display: flex; justify-content: space-between; align-items: flex-start; padding-bottom: 24px; border-bottom: 2px solid #111; }
          .header-left h1 { font-size: 42px; font-weight: 900; letter-spacing: -1px; }
          .numero-box { display: inline-block; border: 2px solid #111; padding: 4px 14px; margin-top: 6px; font-size: 13px; font-weight: 700; }
          .logo-circle { width: 64px; height: 64px; border-radius: 50%; background: #111; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 28px; font-weight: 900; }
          .datos-section { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; padding: 28px 0; border-bottom: 1px solid #e5e7eb; }
          .datos-block h3 { font-size: 12px; font-weight: 900; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 10px; }
          .datos-block p { font-size: 13px; color: #444; line-height: 1.7; }
          .datos-block p.nombre { font-weight: 700; color: #111; font-size: 14px; }
          .divider { width: 1px; background: #e5e7eb; }
          table { width: 100%; border-collapse: collapse; margin-top: 24px; }
          thead tr { background: #111; color: #fff; }
          thead th { padding: 10px 14px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.8px; text-align: left; }
          thead th:last-child { text-align: right; }
          tbody tr { border-bottom: 1px solid #f1f5f9; }
          tbody tr:last-child { border-bottom: none; }
          tbody td { padding: 11px 14px; font-size: 13px; color: #333; }
          tbody td:last-child { text-align: right; font-weight: 700; }
          .totales { margin-top: 24px; display: flex; flex-direction: column; align-items: flex-end; gap: 6px; padding-top: 16px; border-top: 1px solid #e5e7eb; }
          .totales-row { display: flex; justify-content: space-between; width: 260px; font-size: 13px; color: #555; }
          .totales-row.total-final { border: 2px solid #111; padding: 8px 14px; background: #111; color: #fff; font-weight: 900; font-size: 15px; margin-top: 4px; }
          .iva-row { color: #16a34a; font-weight: 700; }
          .pago-box { margin-top: 32px; border: 2px solid #111; padding: 16px 20px; display: inline-block; min-width: 240px; }
          .pago-box h3 { font-size: 11px; font-weight: 900; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 8px; }
          .pago-box p { font-size: 12px; color: #444; line-height: 1.7; }
          .footer { margin-top: 40px; padding-top: 16px; border-top: 1px solid #e5e7eb; text-align: center; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 2px; color: #888; }
          .badge-iva { display: inline-block; background: #dcfce7; color: #15803d; border: 1px solid #bbf7d0; padding: 2px 10px; border-radius: 99px; font-size: 11px; font-weight: 700; }
        </style>
      </head>
      <body>
        <div class="factura-wrap">${contenido}</div>
      </body>
      </html>
    `);
    ventana.document.close();
    ventana.focus();
    setTimeout(() => {
      ventana.print();
      ventana.close();
    }, 400);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-2xl my-4 flex flex-col">

        {/* Barra superior del modal */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0 sticky top-0 bg-white rounded-t-[2rem] z-10">
          <h2 className="font-black text-slate-800 text-base flex items-center gap-2">
            <i className="fas fa-file-invoice text-sky-500"></i>
            Factura de Venta #{factura.id_venta}
          </h2>
          <div className="flex items-center gap-2">
            <button
              onClick={handleImprimir}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold flex items-center gap-2 transition-colors"
            >
              <i className="fas fa-print"></i>
              Imprimir / PDF
            </button>
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors"
            >
              <i className="fas fa-xmark"></i>
            </button>
          </div>
        </div>

        {/* Contenido de la factura — sin altura fija, crece naturalmente */}
        <div className="p-6 sm:p-8">
          <div ref={facturaRef} className="font-sans text-slate-900">

            {/* ── CABECERA ── */}
            <div className="flex justify-between items-start pb-6 border-b-2 border-slate-900">
              <div>
                <h1 className="text-5xl font-black tracking-tighter text-slate-900">FACTURA</h1>
                <div className="inline-block border-2 border-slate-900 px-3 py-1 mt-2">
                  <span className="font-black text-sm">N°: {String(factura.id_venta).padStart(4, '0')}</span>
                </div>
              </div>
              <div className="w-16 h-16 rounded-full bg-slate-900 flex items-center justify-center text-white">
                <i className="fas fa-droplet text-2xl"></i>
              </div>
            </div>

            {/* ── DATOS CLIENTE / EMPRESA ── */}
            <div className="grid grid-cols-2 gap-8 py-7 border-b border-slate-200">
              {/* Cliente */}
              <div>
                <h3 className="text-[11px] font-black uppercase tracking-widest text-slate-900 mb-3">
                  Datos del Cliente
                </h3>
                <p className="font-black text-slate-900 text-sm">{factura.cliente}</p>
                {factura.email && <p className="text-xs text-slate-500 mt-0.5">{factura.email}</p>}
                {factura.telefono && <p className="text-xs text-slate-500">{factura.telefono}</p>}
                {factura.direccion && <p className="text-xs text-slate-500">{factura.direccion}</p>}
              </div>

              {/* Empresa */}
              <div className="border-l border-slate-200 pl-8">
                <h3 className="text-[11px] font-black uppercase tracking-widest text-slate-900 mb-3 text-right">
                  Datos de la Empresa
                </h3>
                <div className="text-right">
                  <p className="font-black text-slate-900 text-sm">TRIGESTION S.A.S</p>
                  <p className="text-xs text-slate-500 mt-0.5">contacto@trigestion.com</p>
                  <p className="text-xs text-slate-500">Planta de Purificación</p>
                  <p className="text-xs text-slate-500">Fecha: {factura.fecha}</p>
                </div>
              </div>
            </div>

            {/* ── TABLA DE ITEMS ── */}
            <div className="mt-6">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-900 text-white">
                    <th className="py-3 px-4 text-left text-[11px] font-black uppercase tracking-wider">Detalle</th>
                    <th className="py-3 px-4 text-center text-[11px] font-black uppercase tracking-wider">Cantidad</th>
                    <th className="py-3 px-4 text-right text-[11px] font-black uppercase tracking-wider">Precio Unit.</th>
                    <th className="py-3 px-4 text-right text-[11px] font-black uppercase tracking-wider">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {factura.items.map((item, idx) => {
                    const precioLinea = item.precio_unitario * item.cantidad;
                    const descuento = item.descuento || 0;
                    const totalItem = precioLinea - (precioLinea * descuento) / 100;
                    const esPaca = item.tipo_venta === 'PACA';

                    return (
                      <tr key={idx} className="border-b border-slate-100">
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-slate-800">{item.producto_nombre}</p>
                          {esPaca && item.nombre_presentacion && (
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              {item.cantidad_pacas} pacas × {item.unidades_por_paca} u. — {item.nombre_presentacion}
                            </p>
                          )}
                          {descuento > 0 && (
                            <p className="text-[11px] text-rose-500 mt-0.5">Descuento: {descuento}%</p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-center font-bold text-slate-700">
                          {esPaca ? `${item.cantidad_pacas} pac.` : `${item.cantidad} u.`}
                        </td>
                        <td className="py-3.5 px-4 text-right text-slate-600">
                          ${Number(item.precio_unitario).toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-3.5 px-4 text-right font-black text-slate-900">
                          ${totalItem.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* ── TOTALES ── */}
            <div className="mt-6 pt-4 border-t border-slate-200 flex flex-col items-end gap-2">
              <div className="w-64 space-y-2">
                <div className="flex justify-between text-sm text-slate-600">
                  <span className="font-semibold">Subtotal</span>
                  <span className="font-bold">${subtotal.toLocaleString('es-CO', { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between text-sm items-center">
                  <span className="flex items-center gap-2 font-semibold text-emerald-700">
                    IVA
                    <span className="text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
                      0% — Primera Necesidad
                    </span>
                  </span>
                  <span className="font-bold text-emerald-700">$0.00</span>
                </div>
                <div className="flex justify-between items-center bg-slate-900 text-white px-4 py-3 mt-2">
                  <span className="font-black text-sm uppercase tracking-wider">Total</span>
                  <span className="font-black text-lg">
                    ${total.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>

            {/* ── INFORMACIÓN DE PAGO ── */}
            <div className="mt-8 border-2 border-slate-900 p-5 inline-block min-w-[220px]">
              <h3 className="text-[11px] font-black uppercase tracking-widest text-slate-900 mb-3">
                Información de Pago
              </h3>
              <p className="text-xs text-slate-600 font-semibold">
                Método: <span className="font-black text-slate-800">{factura.metodo_pago || 'Efectivo'}</span>
              </p>
              {factura.notas && (
                <p className="text-xs text-slate-500 mt-1 italic">"{factura.notas}"</p>
              )}
              <p className="text-xs text-slate-500 mt-2">
                Esta factura es el soporte de su compra.
              </p>
            </div>

            {/* ── FOOTER ── */}
            <div className="mt-10 pt-5 border-t border-slate-200 text-center">
              <p className="text-[11px] font-black uppercase tracking-[3px] text-slate-400">
                WWW.TRIGESTION.COM
              </p>
              <p className="text-[10px] text-slate-400 mt-1">
                Agua purificada — Producto de primera necesidad — IVA 0% según normativa vigente
              </p>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
