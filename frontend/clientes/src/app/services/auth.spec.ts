import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Auth } from './auth';
import { environment } from '../../environments/environment';

const sesion = {
  estado: true,
  usuario: { id: 1, usuario: 'admin', nombre: 'Administrador' },
  csrfToken: 'token-123',
  expiraEn: 1800,
};

describe('Auth (servicio)', () => {
  let auth: Auth;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    auth = TestBed.inject(Auth);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('login correcto guarda el usuario y el token CSRF', () => {
    auth.login({ usuario: 'admin', password: 'Admin123*' }).subscribe();
    const req = http.expectOne(`${environment.apiUrl}/auth.php?accion=login`);
    expect(req.request.method).toBe('POST');
    req.flush(sesion);

    expect(auth.autenticado()).toBe(true);
    expect(auth.usuario()?.nombre).toBe('Administrador');
    expect(auth.csrfToken).toBe('token-123');
  });

  it('login con credenciales inválidas (401) no autentica', () => {
    let status = 0;
    auth.login({ usuario: 'admin', password: 'mala123' }).subscribe({ error: (e) => (status = e.status) });
    http
      .expectOne(`${environment.apiUrl}/auth.php?accion=login`)
      .flush({ estado: false, mensaje: 'Usuario o contraseña incorrectos' }, { status: 401, statusText: 'Unauthorized' });

    expect(status).toBe(401);
    expect(auth.autenticado()).toBe(false);
  });

  it('verificarSesion devuelve false cuando el servidor responde 401', () => {
    let resultado: boolean | undefined;
    auth.verificarSesion().subscribe((r) => (resultado = r));
    http
      .expectOne(`${environment.apiUrl}/auth.php?accion=sesion`)
      .flush({ estado: false, codigo: 'SESION_EXPIRADA' }, { status: 401, statusText: 'Unauthorized' });

    expect(resultado).toBe(false);
    expect(auth.autenticado()).toBe(false);
  });

  it('logout limpia la sesión local aunque el servidor falle', () => {
    auth.login({ usuario: 'admin', password: 'Admin123*' }).subscribe();
    http.expectOne(`${environment.apiUrl}/auth.php?accion=login`).flush(sesion);

    auth.logout().subscribe();
    http.expectOne(`${environment.apiUrl}/auth.php?accion=logout`).error(new ProgressEvent('error'));

    expect(auth.autenticado()).toBe(false);
    expect(auth.csrfToken).toBeNull();
  });
});
