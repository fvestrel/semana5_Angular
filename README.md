# Semana 5 · Gestión de Clientes (Angular + PHP + MySQL)

Aplicación que **selecciona (SELECT)** e **inserta (INSERT)** registros de la entidad **`clientes`**
(base de datos `sexto` en MySQL). La API está protegida con **inicio de sesión, cookie de sesión HttpOnly
y token CSRF**. También permite editar y eliminar clientes.

| Capa | Tecnología |
|------|------------|
| Frontend | Angular 22 (componentes standalone, signals, formularios reactivos, Bootstrap 5) |
| Backend | PHP 8 (mysqli con sentencias preparadas) servido por Apache de XAMPP |
| Base de datos | MySQL / MariaDB de XAMPP: BDD `sexto`, tablas `clientes` y `usuarios` |

---

## 1. Estructura del repositorio

```
Semana5_ok/
├── backend/                     API PHP
│   ├── .env.example             plantilla de variables de entorno (copiar como .env)
│   ├── .htaccess                bloquea .env, .sql y archivos internos
│   ├── config.php               carga de variables de entorno
│   ├── conexion.php             conexión mysqli (sin credenciales en código)
│   ├── helpers.php              CORS, respuestas JSON, sesión segura, CSRF, errores
│   ├── cliente.php              modelo Cliente: listar, buscar, insertar, actualizar, eliminar, validar
│   ├── usuario.php              modelo Usuario: búsqueda y bloqueo por intentos fallidos
│   ├── auth.php                 login / sesion / logout
│   ├── api.php                  endpoints REST de clientes (requiere sesión)
│   └── sql/sexto.sql            script de la BDD (tablas y usuario de prueba)
├── frontend/clientes/           proyecto Angular
│   └── src/
│       ├── environments/environment.ts      URL del backend
│       └── app/
│           ├── services/auth.ts             estado de sesión (signals)
│           ├── services/cliente.ts          llamadas HTTP de clientes (con reintentos)
│           ├── services/notificacion.ts     mensajes (toasts) centralizados
│           ├── interceptors/auth-interceptor.ts   withCredentials + X-XSRF-TOKEN + manejo 401/403/500
│           ├── guards/auth-guard.ts         protege rutas privadas / evita login con sesión activa
│           ├── views/login/                 pantalla de inicio de sesión
│           ├── views/clientes/              tabla de clientes (SELECT)
│           ├── views/clientes/nuevo-cliente/   formulario de inserción / edición (INSERT)
│           └── componentes/                 navbar, footer, toasts
├── pruebas/
│   ├── Sexto-Clientes.postman_collection.json   15 peticiones con tests automáticos
│   └── api.http                                 mismas pruebas para REST Client de VS Code
└── README.md
```

---

## 2. Puesta en marcha

### Requisitos
- XAMPP con **Apache** y **MySQL** encendidos.
- Node.js 20+ y npm.
- Este proyecto ubicado en `C:\xampp\htdocs\Semana5_ok`.

### 2.1 Base de datos
Desde phpMyAdmin (pestaña *Importar*) cargue `backend/sql/sexto.sql`, o por consola:

```powershell
cmd /c "C:\xampp\mysql\bin\mysql.exe -uroot < C:\xampp\htdocs\Semana5_ok\backend\sql\sexto.sql"
```

El script crea (si no existen) las tablas `clientes` y `usuarios` y el usuario de prueba:

| Usuario | Contraseña |
|---------|-----------|
| `admin` | `Admin123*` |

La contraseña se guarda cifrada con `password_hash` (bcrypt), nunca en texto plano.

### 2.2 Backend (variables de entorno)

```powershell
Copy-Item backend\.env.example backend\.env
```

| Variable | Descripción | Valor por defecto |
|----------|-------------|-------------------|
| `DB_HOST`, `DB_USER`, `DB_PASS`, `DB_NAME` | conexión MySQL | `localhost`, `root`, *(vacío)*, `sexto` |
| `FRONTEND_ORIGIN` | origen permitido por CORS | `http://localhost:4200` |
| `SESSION_NAME` | nombre de la cookie de sesión | `SEXTO_SESSID` |
| `SESSION_TTL_MINUTOS` | minutos de inactividad antes de expirar | `30` |
| `COOKIE_SECURE` | `auto` (Secure solo con HTTPS), `true` o `false` | `auto` |
| `MAX_INTENTOS_LOGIN` / `MINUTOS_BLOQUEO` | bloqueo por intentos fallidos | `5` / `5` |

`backend/.env` está en `.gitignore` y además `.htaccess` impide descargarlo desde el navegador.

### 2.3 Frontend Angular

```powershell
cd frontend\clientes
npm install
npm start
```

Abra http://localhost:4200 e ingrese con el usuario de prueba.
Si coloca el backend en otra ruta, cambie `apiUrl` en `src/environments/environment.ts`.

---

## 3. Endpoints de la API

| Método | URL | Descripción | Respuestas |
|--------|-----|-------------|------------|
| POST | `auth.php?accion=login` | inicia sesión | 200, 400, 401, 429 |
| GET | `auth.php?accion=sesion` | verifica la sesión actual | 200, 401 |
| POST | `auth.php?accion=logout` | cierra sesión y borra cookies | 200, 403 |
| GET | `api.php` | **lista clientes (SELECT)** | 200, 401 |
| GET | `api.php?id=N` | busca un cliente | 200, 400, 401, 404 |
| POST | `api.php` | **inserta cliente (INSERT)** | 201, 400, 401, 403, 409 |
| PUT | `api.php?id=N` | actualiza cliente | 200, 400, 401, 403, 404, 409 |
| DELETE | `api.php?id=N` | elimina cliente | 200, 401, 403, 404 |

Significado de los códigos: **400** datos inválidos (incluye `errores` por campo), **401** sin sesión o
sesión expirada (`codigo: SESION_EXPIRADA`), **403** token CSRF ausente o inválido, **404** no existe,
**409** correo duplicado, **429** cuenta bloqueada por intentos fallidos (cabecera `Retry-After`),
**500** error interno (el detalle solo se escribe en el log de PHP).

---

## 4. Seguridad de la sesión y cookies

- **Cookie de sesión `SEXTO_SESSID`**: `HttpOnly` (JavaScript no la puede leer), `SameSite=Lax`,
  `Path=/`, y `Secure` automáticamente cuando se sirve por HTTPS (`COOKIE_SECURE=auto`).
- `session.use_strict_mode` y `use_only_cookies` activos: el servidor no acepta IDs de sesión inventados ni enviados por URL.
- **Regeneración del ID** (`session_regenerate_id(true)`) después del login, contra la fijación de sesión.
- **Expiración por inactividad** (30 min por defecto): el servidor responde 401 `SESION_EXPIRADA` y Angular redirige al login.
- **Logout**: destruye la sesión en el servidor y borra las cookies `SEXTO_SESSID` y `XSRF-TOKEN`.
- **CSRF / XSRF**: al iniciar sesión se genera un token aleatorio de 256 bits, guardado en la sesión y
  enviado en la cookie `XSRF-TOKEN` y en el JSON. El interceptor lo manda en la cabecera `X-XSRF-TOKEN` en
  cada POST/PUT/DELETE; el servidor lo compara con `hash_equals`.
- **CORS con credenciales** solo para el origen configurado (`withCredentials: true` en el interceptor).
- **Intentos fallidos**: después de 5 errores la cuenta se bloquea 5 minutos (429). El mensaje de error es
  genérico para no revelar si el usuario existe.
- Todas las consultas usan **sentencias preparadas** (contra inyección SQL) y Angular escapa la salida (contra XSS).

---

## 5. Arquitectura Angular

- **Servicio `Auth`**: estado de sesión centralizado con *signals* (`usuario`, `autenticado`, token CSRF en memoria).
- **Servicio `Cliente`**: `todos()` (SELECT), `insertar()` (INSERT), `uno()`, `editar()`, `eliminar()`.
  Las lecturas se reintentan hasta 2 veces con espera creciente si falla la red o el servidor (5xx).
- **Interceptor `authInterceptor`**: agrega credenciales y cabecera CSRF, y maneja en un solo lugar los errores
  401 (limpia la sesión y redirige a `/login?returnUrl=...`), 403, 500 y falta de conexión.
- **Guards**: `authGuard` protege `/`, `/nuevo-cliente` y `/editar-cliente/:id`; `invitadoGuard` evita volver al login con sesión activa.
- **Servicio `Notificacion`**: mensajes de éxito y error centralizados (toasts).

### UX y validación de formularios
- Formularios **reactivos** con las mismas reglas que el backend: nombre y apellido solo letras (2 a 100),
  correo válido y teléfono ecuatoriano de 10 dígitos que empieza con 0.
- Mensajes claros debajo de cada campo; los errores 400/409 del servidor se muestran en el campo correspondiente.
- Botón de envío **deshabilitado** mientras el formulario es inválido o se está guardando (con spinner).
- Accesibilidad: `label for`, `aria-invalid`, `aria-describedby`, `role="alert"`, mostrar/ocultar contraseña,
  envío con Enter y navegación completa con teclado.
- Después del login vuelve a la página que se intentó abrir (`returnUrl`, solo rutas internas).
- Tabla con estados de carga, error con botón *Reintentar*, lista vacía y búsqueda instantánea.

---

## 6. Pruebas

### Pruebas unitarias (Vitest): 17 pruebas

```powershell
cd frontend\clientes
npx ng test --watch=false
```

| Archivo | Qué prueba |
|---------|------------|
| `services/auth.spec.ts` | login correcto/incorrecto, sesión expirada, logout aunque falle la red |
| `interceptors/auth-interceptor.spec.ts` | `withCredentials`, cabecera `X-XSRF-TOKEN`, redirección en 401 |
| `guards/auth-guard.spec.ts` | acceso con sesión y redirección a `/login?returnUrl=` |
| `views/clientes/nuevo-cliente/nuevo-cliente.spec.ts` | validaciones, POST de inserción, error 409 en el campo |
| `app.spec.ts` | creación de la aplicación |

### Postman / REST Client
- Importe `pruebas/Sexto-Clientes.postman_collection.json` en Postman y ejecútela con **Runner**:
  recorre 401 → 400 → 401 → login 200 → SELECT 200 → 403 → 400 → INSERT 201 → 409 → 200 → 404 → DELETE → logout → 401,
  y cada petición tiene sus tests automáticos.
- O abra `pruebas/api.http` en VS Code con la extensión *REST Client*.

---

## 7. Recorrido de prueba

1. Abrir http://localhost:4200 → el guard redirige a `/login`.
2. Ingresar con una contraseña incorrecta → aparece "Le quedan N intento(s)".
3. Ingresar con `admin` / `Admin123*` → se muestra la tabla de clientes (SELECT).
4. *Nuevo cliente* → probar validaciones → guardar → aparece en la tabla (INSERT, 201).
5. *Cerrar sesión* → intentar abrir `/nuevo-cliente` → redirige al login.
