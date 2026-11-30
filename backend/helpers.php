<?php
require_once __DIR__ . '/config.php';

ini_set('display_errors', '0');
ini_set('log_errors', '1');

function configurarCabeceras(): void
{
    $origenPermitido = env('FRONTEND_ORIGIN', 'http://localhost:4200');
    $origen = $_SERVER['HTTP_ORIGIN'] ?? '';

    if ($origen === $origenPermitido) {
        header("Access-Control-Allow-Origin: $origenPermitido");
        header('Access-Control-Allow-Credentials: true');
        header('Vary: Origin');
    }
    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, X-XSRF-TOKEN');
    header('Content-Type: application/json; charset=UTF-8');
    header('X-Content-Type-Options: nosniff');

    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
        http_response_code(204);
        exit();
    }
}

function responder(int $codigo, array $cuerpo): void
{
    http_response_code($codigo);
    echo json_encode($cuerpo, JSON_UNESCAPED_UNICODE);
    exit();
}

function responderError(int $codigo, string $mensaje, array $extra = []): void
{
    responder($codigo, array_merge(['estado' => false, 'mensaje' => $mensaje], $extra));
}

function leerJson(): array
{
    $crudo = file_get_contents('php://input');
    if ($crudo === '' || $crudo === false) {
        return [];
    }
    $datos = json_decode($crudo, true);
    if (!is_array($datos)) {
        responderError(400, 'El cuerpo de la petición no es un JSON válido');
    }
    return $datos;
}

function registrarManejadorErrores(): void
{
    set_exception_handler(function (Throwable $e) {
        error_log('[sexto-api] ' . $e->getMessage() . ' en ' . $e->getFile() . ':' . $e->getLine());
        if (!headers_sent()) {
            http_response_code(500);
            header('Content-Type: application/json; charset=UTF-8');
        }
        echo json_encode(['estado' => false, 'mensaje' => 'Error interno del servidor'], JSON_UNESCAPED_UNICODE);
    });
}

function cookieSegura(): bool
{
    $valor = strtolower((string) env('COOKIE_SECURE', 'auto'));
    if ($valor === 'true') return true;
    if ($valor === 'false') return false;
    return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
}

function opcionesCookie(bool $httpOnly, int $expira = 0): array
{
    return [
        'expires'  => $expira,
        'path'     => '/',
        'secure'   => cookieSegura(),
        'httponly' => $httpOnly,
        'samesite' => 'Lax',
    ];
}

function iniciarSesion(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    ini_set('session.use_trans_sid', '0');
    session_name(env('SESSION_NAME', 'SEXTO_SESSID'));
    $opciones = opcionesCookie(true);
    unset($opciones['expires']);
    session_set_cookie_params(['lifetime' => 0] + $opciones);
    session_start();
}

function ttlSesionSegundos(): int
{
    return max(1, (int) env('SESSION_TTL_MINUTOS', 30)) * 60;
}

function generarTokenCsrf(): string
{
    $token = bin2hex(random_bytes(32));
    $_SESSION['csrf'] = $token;
    setcookie('XSRF-TOKEN', $token, opcionesCookie(false));
    return $token;
}

function destruirSesion(): void
{
    $_SESSION = [];
    if (session_status() === PHP_SESSION_ACTIVE) {
        session_destroy();
    }
    setcookie(session_name(), '', opcionesCookie(true, time() - 3600));
    setcookie('XSRF-TOKEN', '', opcionesCookie(false, time() - 3600));
}

function requerirSesion(): array
{
    iniciarSesion();

    if (empty($_SESSION['usuario'])) {
        responderError(401, 'Debe iniciar sesión', ['codigo' => 'NO_AUTENTICADO']);
    }

    $ultima = $_SESSION['ultima_actividad'] ?? 0;
    if (time() - $ultima > ttlSesionSegundos()) {
        destruirSesion();
        responderError(401, 'Su sesión ha expirado, ingrese nuevamente', ['codigo' => 'SESION_EXPIRADA']);
    }

    $_SESSION['ultima_actividad'] = time();
    return $_SESSION['usuario'];
}

function verificarCsrf(): void
{
    $metodo = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if (in_array($metodo, ['GET', 'HEAD', 'OPTIONS'], true)) {
        return;
    }
    $enviado = $_SERVER['HTTP_X_XSRF_TOKEN'] ?? '';
    $esperado = $_SESSION['csrf'] ?? '';
    if ($esperado === '' || !hash_equals($esperado, $enviado)) {
        responderError(403, 'Token CSRF inválido o ausente', ['codigo' => 'CSRF_INVALIDO']);
    }
}
