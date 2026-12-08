<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/DevolucionRetornables.php';

try {
    $db = (new Database())->conectar();
    $model = new DevolucionRetornables($db);
    echo "Model loaded successfully!\n";
    $balances = $model->obtenerBalancesClientes();
    echo "Balances count: " . count($balances) . "\n";
    $todas = $model->obtenerTodas();
    echo "Todas count: " . count($todas) . "\n";
} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
    echo "Stack trace:\n" . $e->getTraceAsString() . "\n";
}
?>
