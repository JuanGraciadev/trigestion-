-- Agregar columna metodo_pago a la tabla venta
ALTER TABLE venta ADD COLUMN IF NOT EXISTS metodo_pago VARCHAR(50) DEFAULT 'Efectivo' AFTER notas;
