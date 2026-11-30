import { HttpClient } from '@angular/common/http';
import { computed, inject, Service, signal } from '@angular/core';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { ICredenciales, ISesionRespuesta, IUsuario } from '../interfases/iauth';

@Service()
export class Auth {
  private readonly http = inject(HttpClient);
  private readonly ruta = `${environment.apiUrl}/auth.php`;

  private readonly _usuario = signal<IUsuario | null>(null);
  private readonly _csrf = signal<string | null>(null);
  private verificado = false;

  readonly usuario = this._usuario.asReadonly();
  readonly autenticado = computed(() => this._usuario() !== null);

  get csrfToken(): string | null {
    return this._csrf();
  }

  login(credenciales: ICredenciales): Observable<ISesionRespuesta> {
    return this.http
      .post<ISesionRespuesta>(`${this.ruta}?accion=login`, credenciales)
      .pipe(tap((r) => this.guardarSesion(r)));
  }

  logout(): Observable<unknown> {
    return this.http.post(`${this.ruta}?accion=logout`, {}).pipe(
      catchError(() => of(null)),
      tap(() => this.limpiar()),
    );
  }

  verificarSesion(): Observable<boolean> {
    if (this.verificado) {
      return of(this.autenticado());
    }
    return this.http.get<ISesionRespuesta>(`${this.ruta}?accion=sesion`).pipe(
      tap((r) => this.guardarSesion(r)),
      map(() => true),
      catchError(() => {
        this.limpiar();
        return of(false);
      }),
    );
  }

  limpiar(): void {
    this._usuario.set(null);
    this._csrf.set(null);
    this.verificado = true;
  }

  private guardarSesion(r: ISesionRespuesta): void {
    this._usuario.set(r.usuario);
    this._csrf.set(r.csrfToken);
    this.verificado = true;
  }
}
