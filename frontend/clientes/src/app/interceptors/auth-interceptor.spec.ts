import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { authInterceptor } from './auth-interceptor';
import { Auth } from '../services/auth';
import { environment } from '../../environments/environment';

describe('authInterceptor', () => {
  let http: HttpClient;
  let controller: HttpTestingController;
  let auth: Auth;
  let router: Router;
  const api = `${environment.apiUrl}/api.php`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(Auth);
    router = TestBed.inject(Router);
  });

  afterEach(() => controller.verify());

  it('envía las cookies (withCredentials) al backend', () => {
    http.get(api).subscribe();
    const req = controller.expectOne(api);
    expect(req.request.withCredentials).toBe(true);
    expect(req.request.headers.has('X-XSRF-TOKEN')).toBe(false);
    req.flush([]);
  });

  it('agrega X-XSRF-TOKEN en POST', () => {
    vi.spyOn(auth, 'csrfToken', 'get').mockReturnValue('abc123');
    http.post(api, {}).subscribe();
    const req = controller.expectOne(api);
    expect(req.request.headers.get('X-XSRF-TOKEN')).toBe('abc123');
    req.flush({});
  });

  it('ante un 401 limpia la sesión y redirige a /login', () => {
    const limpiar = vi.spyOn(auth, 'limpiar');
    const navegar = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    http.get(api).subscribe({ error: () => {} });
    controller
      .expectOne(api)
      .flush({ codigo: 'SESION_EXPIRADA' }, { status: 401, statusText: 'Unauthorized' });

    expect(limpiar).toHaveBeenCalled();
    expect(navegar).toHaveBeenCalledWith(['/login'], expect.anything());
  });

  it('no modifica peticiones a otros dominios', () => {
    http.get('https://otro-sitio.com/datos').subscribe();
    const req = controller.expectOne('https://otro-sitio.com/datos');
    expect(req.request.withCredentials).toBe(false);
    req.flush({});
  });
});
