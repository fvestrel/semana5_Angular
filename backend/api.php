<?php
require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/cliente.php';

registrarManejadorErrores();
configurarCabeceras();
requerirSesion();
verificarCsrf();

$metodo = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) ? filter_var($_GET['id'], FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]) : null;

if (isset($_GET['id']) && $id === false) {
    responderError(400, 'El id debe ser un número entero positivo');
}

$cliente = new Cliente();
$cliente->id = $id ?? 0;

switch ($metodo) {
    case 'GET':
        if ($id) {
            $encontrado = $cliente->buscar();
            $encontrado
                ? responder(200, $encontrado)
                : responderError(404, 'Cliente no encontrado');
        }
        $buscar = trim((string) ($_GET['buscar'] ?? ''));
        responder(200, $cliente->listar(mb_substr($buscar, 0, 100)));

    case 'POST':
        $datos = leerJson();
        $errores = Cliente::validar($datos);
        if ($errores) {
            responderError(400, 'Datos del cliente inválidos', ['errores' => $errores]);
        }
        $cliente->cargar($datos);
        $cliente->id = 0;
        if ($cliente->correoExiste()) {
            responderError(409, 'Ya existe un cliente con ese correo', ['errores' => ['correo' => 'El correo ya está registrado']]);
        }
        $nuevoId = $cliente->insertar();
        $cliente->id = $nuevoId;
        responder(201, [
            'estado' => true,
            'mensaje' => 'Cliente registrado correctamente',
            'cliente' => $cliente->buscar(),
        ]);

    case 'PUT':
        if (!$id) responderError(400, 'Debe indicar el id del cliente');
        if (!$cliente->buscar()) responderError(404, 'Cliente no encontrado');
        $datos = leerJson();
        $errores = Cliente::validar($datos);
        if ($errores) {
            responderError(400, 'Datos del cliente inválidos', ['errores' => $errores]);
        }
        $cliente->cargar($datos);
        if ($cliente->correoExiste()) {
            responderError(409, 'Ya existe un cliente con ese correo', ['errores' => ['correo' => 'El correo ya está registrado']]);
        }
        $cliente->actualizar();
        responder(200, ['estado' => true, 'mensaje' => 'Cliente actualizado correctamente', 'cliente' => $cliente->buscar()]);

    case 'DELETE':
        if (!$id) responderError(400, 'Debe indicar el id del cliente');
        $cliente->eliminar()
            ? responder(200, ['estado' => true, 'mensaje' => 'Cliente eliminado'])
            : responderError(404, 'Cliente no encontrado');

    default:
        responderError(405, 'Método no permitido');
}
