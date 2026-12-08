<?php
class DevolucionRetornables {
    private $conn;
    private $table = 'devolucion_retornables';

    public function __construct($db) {
        $this->conn = $db;
        if ($this->conn) {
            $this->asegurarTabla();
        }
    }

    private function asegurarTabla() {
        // Asegurarse de que la tabla existe y tiene las columnas adecuadas
        $createTable = "CREATE TABLE IF NOT EXISTS devolucion_retornables (
            id_retornables INT AUTO_INCREMENT PRIMARY KEY,
            cantidad INT,
            id_producto INT,
            id_usuario INT,
            fecha DATETIME DEFAULT CURRENT_TIMESTAMP
        )";
        try {
            $this->conn->exec($createTable);
        } catch(PDOException $e) {}

        // Asegurar que la columna fecha existe (si la tabla ya existía sin ella)
        try {
            $cols = $this->conn->query("SHOW COLUMNS FROM devolucion_retornables")->fetchAll(PDO::FETCH_COLUMN);
            if (!in_array('fecha', $cols)) {
                $this->conn->exec("ALTER TABLE devolucion_retornables ADD COLUMN fecha DATETIME DEFAULT CURRENT_TIMESTAMP");
            }
        } catch(PDOException $e) {}

        // Asegurar que la columna id_retornables en inventario_materia_prima existe
        try {
            $colsMP = $this->conn->query("SHOW COLUMNS FROM inventario_materia_prima")->fetchAll(PDO::FETCH_COLUMN);
            if (!in_array('id_retornables', $colsMP)) {
                $this->conn->exec("ALTER TABLE inventario_materia_prima ADD COLUMN id_retornables INT DEFAULT NULL");
            }
        } catch(PDOException $e) {}

        // Asegurar que la columna retornable en la tabla producto existe
        try {
            $colsProd = $this->conn->query("SHOW COLUMNS FROM producto")->fetchAll(PDO::FETCH_COLUMN);
            if (!in_array('retornable', $colsProd)) {
                $this->conn->exec("ALTER TABLE producto ADD COLUMN retornable TINYINT(1) DEFAULT 0");
            }
        } catch(PDOException $e) {}
    }

    // Registrar devolución y aumentar inventario de materia prima
    public function registrarDevolucion($id_usuario, $id_producto, $cantidad, $bodega) {
        if (!$this->conn) return false;
        $this->conn->beginTransaction();
        try {
            // 1. Insertar en devolucion_retornables
            $query = "INSERT INTO devolucion_retornables (cantidad, id_producto, id_usuario, fecha) 
                      VALUES (:cantidad, :id_producto, :id_usuario, NOW())";
            $stmt = $this->conn->prepare($query);
            $stmt->execute([
                ':cantidad' => $cantidad,
                ':id_producto' => $id_producto,
                ':id_usuario' => $id_usuario
            ]);
            $id_retornable = $this->conn->lastInsertId();

            // 2. Buscar id_detalles (tipo de envase) asociado al producto
            // Buscamos a través de la producción que fabricó este producto
            $stmtDetalle = $this->conn->prepare("
                SELECT imp.id_detalles 
                FROM produccion p 
                JOIN inventario_materia_prima imp ON p.id_inventario_materia = imp.id_inventario_materia
                WHERE p.id_producto = :id_producto 
                LIMIT 1
            ");
            $stmtDetalle->execute([':id_producto' => $id_producto]);
            $id_detalles = $stmtDetalle->fetchColumn();

            if (!$id_detalles) {
                // Si no hay producción previa, intentamos buscar por nombre/categoría o buscar cualquier detalle
                $stmtFallback = $this->conn->prepare("
                    SELECT id_detalles FROM detalles WHERE tipo_envase LIKE '%Garrafon%' LIMIT 1
                ");
                $stmtFallback->execute();
                $id_detalles = $stmtFallback->fetchColumn();
                
                if (!$id_detalles) {
                    // Intento de buscar cualquier detalle disponible
                    $stmtFallbackAny = $this->conn->prepare("
                        SELECT id_detalles FROM detalles LIMIT 1
                    ");
                    $stmtFallbackAny->execute();
                    $id_detalles = $stmtFallbackAny->fetchColumn();
                    
                    if (!$id_detalles) {
                        $id_detalles = 1; // default fallback absoluto
                    }
                }
            }

            // 3. Insertar en inventario_materia_prima (aumentando el stock de envases vacíos)
            $queryMP = "INSERT INTO inventario_materia_prima (ingreso, fecha, bodega, id_detalles, id_retornables) 
                        VALUES (:cantidad, NOW(), :bodega, :id_detalles, :id_retornables)";
            $stmtMP = $this->conn->prepare($queryMP);
            $stmtMP->execute([
                ':cantidad' => $cantidad,
                ':bodega' => $bodega,
                ':id_detalles' => $id_detalles,
                ':id_retornables' => $id_retornable
            ]);

            $this->conn->commit();
            return true;
        } catch (PDOException $e) {
            $this->conn->rollBack();
            return false;
        }
    }

    // Obtener todas las devoluciones registradas con información de cliente y producto
    public function obtenerTodas() {
        if (!$this->conn) return [];
        try {
            $query = "
                SELECT dr.*, p.nombre AS producto_nombre, u.nombres AS cliente_nombre, u.documento_numero AS cliente_documento
                FROM devolucion_retornables dr
                LEFT JOIN producto p ON dr.id_producto = p.id_producto
                LEFT JOIN usuarios u ON dr.id_usuario = u.id_usuario
                ORDER BY dr.fecha DESC
            ";
            $stmt = $this->conn->prepare($query);
            $stmt->execute();
            return $stmt->fetchAll(PDO::FETCH_ASSOC);
        } catch (PDOException $e) {
            return [];
        }
    }

    // Obtener balance de envases por cliente (cuántos entregados, cuántos devueltos, cuántos en consumo)
    public function obtenerBalancesClientes() {
        if (!$this->conn) return [];
        try {
            $query = "
                SELECT * FROM (
                    SELECT 
                        u.id_usuario, 
                        u.nombres AS cliente_nombre, 
                        u.documento_numero AS cliente_documento,
                        p.id_producto,
                        p.nombre AS producto_nombre,
                        -- Total entregado en ventas (estado 'Entregado')
                        COALESCE((
                            SELECT SUM(dv.cantidad)
                            FROM detalle_venta dv
                            JOIN venta v ON dv.id_venta = v.id_venta
                            WHERE v.id_cliente = c.id_cliente
                              AND dv.id_producto = p.id_producto
                              AND v.estado = 'Entregado'
                        ), 0) AS total_entregado,
                        -- Total devuelto
                        COALESCE((
                            SELECT SUM(dr.cantidad)
                            FROM devolucion_retornables dr
                            WHERE dr.id_usuario = u.id_usuario
                              AND dr.id_producto = p.id_producto
                        ), 0) AS total_devuelto
                    FROM usuarios u
                    JOIN cliente c ON (c.id_usuario = u.id_usuario OR c.id_usuarios = u.id_usuario)
                    CROSS JOIN producto p
                    WHERE p.retornable = 1
                ) AS subquery
                WHERE total_entregado > 0 OR total_devuelto > 0
                ORDER BY cliente_nombre ASC
            ";
            $stmt = $this->conn->prepare($query);
            $stmt->execute();
            $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Calcular 'en_consumo'
            foreach ($results as &$r) {
                $r['en_consumo'] = max(0, intval($r['total_entregado']) - intval($r['total_devuelto']));
            }
            return $results;
        } catch (PDOException $e) {
            return [];
        }
    }
}
?>
