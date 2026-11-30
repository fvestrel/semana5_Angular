<?php
require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/usuario.php';

registrarManejadorErrores();
configurarCabeceras();

$metodo = $_SERVER['REQUEST_METHOD'];
$accion = $_GET['accion'] ?? '';

switch ("$metodo $accion") {
    case 'POST login':
        $datos = leerJson();
        $usuario = trim((string) ($datos['usuario'] ?? ''));
        $password = (string) ($datos['password'] ?? '');

        if ($usuario === '' || $password === '') {
            responderError(400, 'Usuario y contraseña son requeridos', [
                'errores' => array_filter([
                    'usuario' => $usuario === '' ? 'El usuario es requerido' : null,
                    'password' => $password === '' ? 'La contraseña es requerida' : null,
                ]),
            ]);
        }

        $repo = new Usuario();
        $registro = $repo->buscarPorUsuario($usuario);

        if (!$registro) {
            password_verify($password, password_hash('usuario-inexistente', PASSWORD_DEFAULT));
            responderError(401, 'Usuario o contraseña incorrectos', ['codigo' => 'CREDENCIALES_INVALIDAS']);
        }

        $espera = $repo->segundosBloqueo($registro['bloqueado_hasta']);
        if ($espera > 0) {
            header("Retry-After: $espera");
            responderError(429, "Demasiados intentos fallidos. Intente nuevamente en " . ceil($espera / 60) . " minuto(s)", [
                'codigo' => 'CUENTA_BLOQUEADA',
                'reintentarEn' => $espera,
            ]);
        }

        if (!password_verify($password, $registro['password_hash'])) {
            $restantes = $repo->registrarFallo((int) $registro['id'], (int) $registro['intentos_fallidos']);
            if ($restantes === 0) {
                $minutos = (int) env('MINUTOS_BLOQUEO', 5);
                header('Retry-After: ' . ($minutos * 60));
                responderError(429, "Cuenta bloqueada por $minutos minuto(s) por intentos fallidos", [
                    'codigo' => 'CUENTA_BLOQUEADA',
                    'reintentarEn' => $minutos * 60,
                ]);
            }
            responderError(401, 'Usuario o contraseña incorrectos', [
                'codigo' => 'CREDENCIALES_INVALIDAS',
                'intentosRestantes' => $restantes,
            ]);
        }

        iniciarSesion();
        session_regenerate_id(true);
        $repo->reiniciarIntentos((int) $registro['id']);

        $_SESSION['usuario'] = [
            'id' => (int) $registro['id'],
            'usuario' => $registro['usuario'],
            'nombre' => $registro['nombre'],
        ];
        $_SESSION['ultima_actividad'] = time();
        $token = generarTokenCsrf();

        responder(200, [
            'estado' => true,
            'mensaje' => 'Bienvenido ' . $registro['nombre'],
            'usuario' => $_SESSION['usuario'],
            'csrfToken' => $token,
            'expiraEn' => ttlSesionSegundos(),
        ]);

    case 'GET sesion':
        $usuarioSesion = requerirSesion();
        responder(200, [
            'estado' => true,
            'usuario' => $usuarioSesion,
            'csrfToken' => $_SESSION['csrf'] ?? generarTokenCsrf(),
            'expiraEn' => ttlSesionSegundos(),
        ]);

    case 'POST logout':
        iniciarSesion();
        if (!empty($_SESSION['usuario'])) {
            verificarCsrf();
        }
        destruirSesion();
        responder(200, ['estado' => true, 'mensaje' => 'Sesión cerrada correctamente']);

    default:
        responderError(405, 'Método o acción no permitidos');
}
