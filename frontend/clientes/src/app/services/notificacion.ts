import { Service, signal } from '@angular/core';

export type TipoNotificacion = 'success' | 'danger' | 'warning' | 'info';

export interface INotificacion {
  id: number;
  tipo: TipoNotificacion;
  mensaje: string;
}

@Service()
export class Notificacion {
  private contador = 0;
  readonly mensajes = signal<INotificacion[]>([]);

  mostrar(mensaje: string, tipo: TipoNotificacion = 'info', duracionMs = 4000): void {
    const id = ++this.contador;
    this.mensajes.update((lista) => [...lista, { id, tipo, mensaje }]);
    if (duracionMs > 0) {
      setTimeout(() => this.cerrar(id), duracionMs);
    }
  }

  exito(mensaje: string): void {
    this.mostrar(mensaje, 'success');
  }

  error(mensaje: string): void {
    this.mostrar(mensaje, 'danger', 6000);
  }

  cerrar(id: number): void {
    this.mensajes.update((lista) => lista.filter((m) => m.id !== id));
  }
}
