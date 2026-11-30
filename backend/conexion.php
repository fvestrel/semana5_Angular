<?php
require_once __DIR__ . '/config.php';

class Conexion
{
    public function conectar(): mysqli
    {
        mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

        $conexion = mysqli_init();
        $conexion->options(MYSQLI_OPT_INT_AND_FLOAT_NATIVE, 1);
        $conexion->real_connect(
            env('DB_HOST', 'localhost'),
            env('DB_USER', 'root'),
            env('DB_PASS', ''),
            env('DB_NAME', 'sexto')
        );
        $conexion->set_charset('utf8mb4');
        return $conexion;
    }
}
