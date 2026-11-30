<?php
require_once __DIR__ . '/conexion.php';

class Usuario
{
    private mysqli $conexion;

    public function __construct(?mysqli $conexion = null)
    {
        $this->conexion = $conexion ?? (new Conexion())->conectar();
    }

    public function buscarPorUsuario(string $usuario): ?array
    {
        $stmt = $this->conexion->prepare(
            'SELECT id, usuario, nombre, password_hash, intentos_fallidos, bloqueado_hasta
             FROM usuarios WHERE usuario = ? LIMIT 1'
        );
        $stmt->bind_param('s', $usuario);
        $stmt->execute();
        return $stmt->get_result()->fetch_assoc() ?: null;
    }

    public function registrarFallo(int $id, int $intentosActuales): int
    {
        $max = (int) env('MAX_INTENTOS_LOGIN', 5);
        $minutos = (int) env('MINUTOS_BLOQUEO', 5);
        $intentos = $intentosActuales + 1;

        if ($intentos >= $max) {
            $stmt = $this->conexion->prepare(
                'UPDATE usuarios SET intentos_fallidos = 0,
                 bloqueado_hasta = DATE_ADD(NOW(), INTERVAL ? MINUTE) WHERE id = ?'
            );
            $stmt->bind_param('ii', $minutos, $id);
            $stmt->execute();
            return 0;
        }

        $stmt = $this->conexion->prepare('UPDATE usuarios SET intentos_fallidos = ? WHERE id = ?');
        $stmt->bind_param('ii', $intentos, $id);
        $stmt->execute();
        return $max - $intentos;
    }

    public function reiniciarIntentos(int $id): void
    {
        $stmt = $this->conexion->prepare(
            'UPDATE usuarios SET intentos_fallidos = 0, bloqueado_hasta = NULL, ultimo_acceso = NOW() WHERE id = ?'
        );
        $stmt->bind_param('i', $id);
        $stmt->execute();
    }

    public function segundosBloqueo(?string $bloqueadoHasta): int
    {
        if (!$bloqueadoHasta) return 0;
        $stmt = $this->conexion->prepare('SELECT GREATEST(0, TIMESTAMPDIFF(SECOND, NOW(), ?)) AS s');
        $stmt->bind_param('s', $bloqueadoHasta);
        $stmt->execute();
        return (int) $stmt->get_result()->fetch_assoc()['s'];
    }
}
