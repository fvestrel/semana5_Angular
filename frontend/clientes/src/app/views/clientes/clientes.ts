import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Cliente } from '../../services/cliente';
import { Notificacion } from '../../services/notificacion';
import { ICliente } from '../../interfases/icliente';

@Component({
  imports: [RouterLink],
  selector: 'app-clientes',
  styleUrl: './clientes.css',
  templateUrl: './clientes.html',
})
export class Clientes implements OnInit {
  private readonly _clienteServicio = inject(Cliente);
  private readonly notificacion = inject(Notificacion);

  readonly listaClientes = signal<ICliente[]>([]);
  readonly cargando = signal(true);
  readonly error = signal<string | null>(null);
  readonly filtro = signal('');

  readonly clientesFiltrados = computed(() => {
    const texto = this.filtro().trim().toLowerCase();
    if (!texto) return this.listaClientes();
    return this.listaClientes().filter((c) =>
      [c.nombre, c.apellido, c.correo, c.telefono].some((v) => v?.toLowerCase().includes(texto)),
    );
  });

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    this._clienteServicio.todos().subscribe({
      next: (datos) => {
        this.listaClientes.set(datos);
        this.cargando.set(false);
      },
      error: () => {
        this.cargando.set(false);
        this.error.set('No se pudo cargar la lista de clientes.');
      },
    });
  }

  eliminar(cliente: ICliente): void {
    if (!cliente.id || !confirm(`¿Eliminar al cliente ${cliente.nombre} ${cliente.apellido}?`)) {
      return;
    }
    this._clienteServicio.eliminar(cliente.id).subscribe({
      next: (r) => {
        this.notificacion.exito(r.mensaje);
        this.listaClientes.update((l) => l.filter((c) => c.id !== cliente.id));
      },
      error: (e) => {
        if (e.status === 404) this.notificacion.error('El cliente ya no existe.');
      },
    });
  }
}
