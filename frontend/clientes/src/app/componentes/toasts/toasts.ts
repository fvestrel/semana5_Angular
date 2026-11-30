import { Component, inject } from '@angular/core';
import { Notificacion } from '../../services/notificacion';

@Component({
  selector: 'app-toasts',
  template: `
    <div class="toast-container position-fixed top-0 end-0 p-3" aria-live="polite" aria-atomic="true">
      @for (m of notificacion.mensajes(); track m.id) {
        <div class="toast show align-items-center border-0" [class]="'text-bg-' + m.tipo" role="status">
          <div class="d-flex">
            <div class="toast-body">{{ m.mensaje }}</div>
            <button type="button" class="btn-close btn-close-white me-2 m-auto"
              aria-label="Cerrar" (click)="notificacion.cerrar(m.id)"></button>
          </div>
        </div>
      }
    </div>
  `,
})
export class Toasts {
  protected readonly notificacion = inject(Notificacion);
}
