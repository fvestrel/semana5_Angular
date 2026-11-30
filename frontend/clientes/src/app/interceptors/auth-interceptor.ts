import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { IErrorApi } from '../interfases/iauth';
import { Auth } from '../services/auth';
import { Notificacion } from '../services/notificacion';

const METODOS_SEGUROS = ['GET', 'HEAD', 'OPTIONS'];

export function leerCookie(nombre: string): string | null {
  const par = document.cookie.split('; ').find((c) => c.startsWith(nombre + '='));
  return par ? decodeURIComponent(par.substring(nombre.length + 1)) : null;
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiUrl)) {
    return next(req);
  }

  const auth = inject(Auth);
  const router = inject(Router);
  const notificacion = inject(Notificacion);

  let peticion = req.clone({ withCredentials: true });

  if (!METODOS_SEGUROS.includes(req.method)) {
    const token = auth.csrfToken ?? leerCookie('XSRF-TOKEN');
    if (token) {
      peticion = peticion.clone({ setHeaders: { 'X-XSRF-TOKEN': token } });
    }
  }

  const esAuth = req.url.includes('auth.php');

  return next(peticion).pipe(
    catchError((error: HttpErrorResponse) => {
      const cuerpo = error.error as IErrorApi | null;

      if (error.status === 0) {
        notificacion.error('No se pudo conectar con el servidor. Verifique que XAMPP esté encendido.');
      } else if (error.status === 401 && !esAuth) {
        auth.limpiar();
        const expirada = cuerpo?.codigo === 'SESION_EXPIRADA';
        notificacion.mostrar(
          expirada ? 'Su sesión expiró. Ingrese nuevamente.' : 'Debe iniciar sesión.',
          'warning',
        );
        router.navigate(['/login'], {
          queryParams: { returnUrl: router.url !== '/login' ? router.url : undefined },
        });
      } else if (error.status === 403) {
        notificacion.error(cuerpo?.mensaje ?? 'No tiene permisos para realizar esta acción.');
      } else if (error.status >= 500) {
        notificacion.error('Error interno del servidor. Intente más tarde.');
      }

      return throwError(() => error);
    }),
  );
};
