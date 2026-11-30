import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, RouterStateSnapshot, UrlTree } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom, Observable, of } from 'rxjs';
import { authGuard } from './auth-guard';
import { Auth } from '../services/auth';

describe('authGuard', () => {
  let auth: Auth;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    auth = TestBed.inject(Auth);
  });

  const ejecutar = (url: string) =>
    TestBed.runInInjectionContext(
      () => authGuard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot) as Observable<boolean | UrlTree>,
    );

  it('permite el acceso con sesión válida', async () => {
    vi.spyOn(auth, 'verificarSesion').mockReturnValue(of(true));
    expect(await firstValueFrom(ejecutar('/'))).toBe(true);
  });

  it('redirige a /login con returnUrl si no hay sesión', async () => {
    vi.spyOn(auth, 'verificarSesion').mockReturnValue(of(false));
    const resultado = (await firstValueFrom(ejecutar('/nuevo-cliente'))) as UrlTree;
    expect(resultado.toString()).toBe('/login?returnUrl=%2Fnuevo-cliente');
  });
});
