import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable, retry, throwError, timer } from 'rxjs';
import { environment } from '../../environments/environment';
import { ICliente, IClienteRespuesta } from '../interfases/icliente';

const reintentarLecturas = retry<any>({
  count: 2,
  delay: (error: HttpErrorResponse, intento: number) =>
    error.status === 0 || error.status >= 500 ? timer(intento * 800) : throwError(() => error),
});

@Service()
export class Cliente {
  private readonly ruta = `${environment.apiUrl}/api.php`;
  private readonly _http = inject(HttpClient);

  todos(buscar = ''): Observable<ICliente[]> {
    const params = buscar ? new HttpParams().set('buscar', buscar) : undefined;
    return this._http.get<ICliente[]>(this.ruta, { params }).pipe(reintentarLecturas);
  }

  uno(id: number): Observable<ICliente> {
    return this._http
      .get<ICliente>(this.ruta, { params: new HttpParams().set('id', id) })
      .pipe(reintentarLecturas);
  }

  insertar(cliente: ICliente): Observable<IClienteRespuesta> {
    return this._http.post<IClienteRespuesta>(this.ruta, cliente);
  }

  editar(cliente: ICliente): Observable<IClienteRespuesta> {
    return this._http.put<IClienteRespuesta>(this.ruta, cliente, {
      params: new HttpParams().set('id', cliente.id!),
    });
  }

  eliminar(id: number): Observable<{ estado: boolean; mensaje: string }> {
    return this._http.delete<{ estado: boolean; mensaje: string }>(this.ruta, {
      params: new HttpParams().set('id', id),
    });
  }
}
