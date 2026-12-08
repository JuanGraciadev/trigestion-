<?php
session_start();

if (!isset($_SESSION['usuario']) || !in_array($_SESSION['usuario']['id_rol'], ['1', '2'])) {
    header("Location: ../views/usuarios/login.php");
    exit;
}

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/DevolucionRetornables.php';

$database = new Database();
$db       = $database->conectar();
$devModel = new DevolucionRetornables($db);

$accion = $_GET['accion'] ?? '';

if ($accion === 'crear') {
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $id_usuario  = (int)($_POST['id_usuario'] ?? 0);
        $id_producto = (int)($_POST['id_producto'] ?? 0);
        $cantidad    = (int)($_POST['cantidad'] ?? 0);
        $bodega      = $_POST['bodega'] ?? 'Bodega Principal';

        if ($id_usuario <= 0 || $id_producto <= 0 || $cantidad <= 0) {
            $_SESSION['alert'] = [
                'icon'  => 'error',
                'title' => 'Datos inválidos',
                'text'  => 'Por favor completa todos los campos con valores válidos.'
            ];
            header("Location: ../views/dashboard/devoluciones.php");
            exit;
        }

        // Registrar la devolución
        $exito = $devModel->registrarDevolucion($id_usuario, $id_producto, $cantidad, $bodega);

        if ($exito) {
            $_SESSION['alert'] = [
                'icon'  => 'success',
                'title' => '¡Devolución Registrada!',
                'text'  => "Se han recibido {$cantidad} envase(s) y reingresado a Materia Prima."
            ];
        } else {
            $_SESSION['alert'] = [
                'icon'  => 'error',
                'title' => 'Error',
                'text'  => 'Hubo un error al intentar procesar la devolución.'
            ];
        }
    }
}

header("Location: ../views/dashboard/devoluciones.php");
exit;
?>
