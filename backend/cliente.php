<?php
require_once __DIR__ . '/conexion.php';

class Cliente
{
    private mysqli $conexion;

    public int $id = 0;
    public string $nombre = '';
    public string $apellido = '';
    public string $correo = '';
    public string $telefono = '';

    public function __construct(?mysqli $conexion = null)
    {
        $this->conexion = $conexion ?? (new Conexion())->conectar();
    }

    public function listar(string $buscar = ''): array
    {
        if ($buscar === '') {
            $resultado = $this->conexion->query(
                'SELECT id, nombre, apellido, correo, telefono FROM clientes ORDER BY id DESC'
            );
            return $resultado->fetch_all(MYSQLI_ASSOC);
        }

        $patron = '%' . $buscar . '%';
        $stmt = $this->conexion->prepare(
            'SELECT id, nombre, apellido, correo, telefono FROM clientes
             WHERE nombre LIKE ? OR apellido LIKE ? OR correo LIKE ? OR telefono LIKE ?
             ORDER BY id DESC'
        );
        $stmt->bind_param('ssss', $patron, $patron, $patron, $patron);
        $stmt->execute();
        return $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
    }

    public function buscar(): ?array
    {
        $stmt = $this->conexion->prepare(
            'SELECT id, nombre, apellido, correo, telefono FROM clientes WHERE id = ?'
        );
        $stmt->bind_param('i', $this->id);
        $stmt->execute();
        return $stmt->get_result()->fetch_assoc() ?: null;
    }

    public function insertar(): int
    {
        $stmt = $this->conexion->prepare(
            'INSERT INTO clientes (nombre, apellido, correo, telefono) VALUES (?, ?, ?, ?)'
        );
        $stmt->bind_param('ssss', $this->nombre, $this->apellido, $this->correo, $this->telefono);
        $stmt->execute();
        return (int) $this->conexion->insert_id;
    }

    public function actualizar(): bool
    {
        $stmt = $this->conexion->prepare(
            'UPDATE clientes SET nombre = ?, apellido = ?, correo = ?, telefono = ? WHERE id = ?'
        );
        $stmt->bind_param('ssssi', $this->nombre, $this->apellido, $this->correo, $this->telefono, $this->id);
        $stmt->execute();
        return $stmt->affected_rows >= 0;
    }

    public function eliminar(): bool
    {
        $stmt = $this->conexion->prepare('DELETE FROM clientes WHERE id = ?');
        $stmt->bind_param('i', $this->id);
        $stmt->execute();
        return $stmt->affected_rows > 0;
    }

    public function correoExiste(): bool
    {
        $stmt = $this->conexion->prepare('SELECT 1 FROM clientes WHERE correo = ? AND id <> ? LIMIT 1');
        $stmt->bind_param('si', $this->correo, $this->id);
        $stmt->execute();
        return $stmt->get_result()->num_rows > 0;
    }

    public static function validar(array $datos): array
    {
        $errores = [];
        $soloLetras = '/^[\p{L} \'.-]{2,100}$/u';

        $nombre = trim((string) ($datos['nombre'] ?? ''));
        $apellido = trim((string) ($datos['apellido'] ?? ''));
        $correo = trim((string) ($datos['correo'] ?? ''));
        $telefono = trim((string) ($datos['telefono'] ?? ''));

        if ($nombre === '') $errores['nombre'] = 'El nombre es requerido';
        elseif (!preg_match($soloLetras, $nombre)) $errores['nombre'] = 'El nombre debe tener entre 2 y 100 letras';

        if ($apellido === '') $errores['apellido'] = 'El apellido es requerido';
        elseif (!preg_match($soloLetras, $apellido)) $errores['apellido'] = 'El apellido debe tener entre 2 y 100 letras';

        if ($correo === '') $errores['correo'] = 'El correo es requerido';
        elseif (!filter_var($correo, FILTER_VALIDATE_EMAIL) || strlen($correo) > 100) $errores['correo'] = 'El correo no tiene un formato válido';

        if ($telefono === '') $errores['telefono'] = 'El teléfono es requerido';
        elseif (!preg_match('/^0\d{9}$/', $telefono)) $errores['telefono'] = 'El teléfono debe tener 10 dígitos y empezar con 0';

        return $errores;
    }

    public function cargar(array $datos): void
    {
        $this->nombre = trim((string) ($datos['nombre'] ?? ''));
        $this->apellido = trim((string) ($datos['apellido'] ?? ''));
        $this->correo = strtolower(trim((string) ($datos['correo'] ?? '')));
        $this->telefono = trim((string) ($datos['telefono'] ?? ''));
    }
}
