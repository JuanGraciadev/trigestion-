<?php
class Database
{
    private $host = "127.0.0.1"; // Permiso Host 
    private $port = "3320"; // ← ESTE ES EL PUERTO DE TU MYSQL
    private $db_name = "dbtrigestion"; // Permiso Base de Datos
    private $username = "root"; // Permiso Usuario
    private $password = ""; // Permiso Contraseña
    
    public $conn; // Variable de Conexión

    public function conectar()
    {

        $this->conn = null;

        try {

            $dsn = "mysql:host={$this->host};port={$this->port};dbname={$this->db_name};charset=utf8mb4";

            $this->conn = new PDO($dsn, $this->username, $this->password);

            $this->conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

        }
        catch (PDOException $e) {

            die("Error de conexión: " . $e->getMessage());

        }

        return $this->conn;
    }
}
?>