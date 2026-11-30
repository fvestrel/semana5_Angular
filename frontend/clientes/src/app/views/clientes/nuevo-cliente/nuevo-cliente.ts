import { Component, inject, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ICliente } from '../../../interfases/icliente';
import { IErrorApi } from '../../../interfases/iauth';
import { Cliente } from '../../../services/cliente';
import { Notificacion } from '../../../services/notificacion';

export const PATRON_NOMBRE = /^[\p{L} '.-]{2,100}$/u;
export const PATRON_TELEFONO = /^0\d{9}$/;

type Campo = 'nombre' | 'apellido' | 'correo' | 'telefono';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-nuevo-cliente',
  styleUrl: './nuevo-cliente.css',
  templateUrl: './nuevo-cliente.html',
})
export class NuevoCliente implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly _clienteServicio = inject(Cliente);
  private readonly router = inject(Router);
  private readonly parametros = inject(ActivatedRoute);
  private readonly notificacion = inject(Notificacion);

  readonly frmClientes = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.pattern(PATRON_NOMBRE)]],
    apellido: ['', [Validators.required, Validators.pattern(PATRON_NOMBRE)]],
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(100)]],
    telefono: ['', [Validators.required, Validators.pattern(PATRON_TELEFONO)]],
  });

  id = 0;
  readonly guardando = signal(false);
  readonly cargando = signal(false);
  readonly mensajeError = signal<string | null>(null);

  get esEdicion(): boolean {
    return this.id > 0;
  }

  ngOnInit(): void {
    this.id = Number(this.parametros.snapshot.paramMap.get('id') ?? 0);
    if (!this.esEdicion) return;

    this.cargando.set(true);
    this._clienteServicio.uno(this.id).subscribe({
      next: (cliente) => {
        this.frmClientes.patchValue(cliente);
        this.cargando.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.cargando.set(false);
        if (e.status === 404) {
          this.notificacion.error('El cliente no existe.');
          this.router.navigate(['/']);
        } else {
          this.mensajeError.set('Ocurrió un error al cargar la información.');
        }
      },
    });
  }

  invalido(campo: Campo): boolean {
    const c = this.frmClientes.controls[campo];
    return c.invalid && (c.touched || c.dirty);
  }

  error(campo: Campo, tipo: string): boolean {
    return this.frmClientes.controls[campo].hasError(tipo);
  }

  grabar(): void {
    if (this.frmClientes.invalid || this.guardando()) {
      this.frmClientes.markAllAsTouched();
      return;
    }
    this.guardando.set(true);
    this.mensajeError.set(null);

    const cliente: ICliente = { ...this.frmClientes.getRawValue(), id: this.id || undefined };
    const peticion = this.esEdicion
      ? this._clienteServicio.editar(cliente)
      : this._clienteServicio.insertar(cliente);

    peticion.subscribe({
      next: (r) => {
        this.guardando.set(false);
        this.notificacion.exito(r.mensaje);
        this.frmClientes.reset();
        this.router.navigate(['/']);
      },
      error: (e: HttpErrorResponse) => {
        this.guardando.set(false);
        const cuerpo = e.error as IErrorApi | null;
        if ((e.status === 400 || e.status === 409) && cuerpo?.errores) {
          for (const [campo, mensaje] of Object.entries(cuerpo.errores)) {
            const control = this.frmClientes.get(campo);
            control?.setErrors({ servidor: mensaje });
            control?.markAsTouched();
          }
          this.mensajeError.set(cuerpo.mensaje);
        } else if (e.status !== 401 && e.status !== 0) {
          this.mensajeError.set('Ocurrió un error al guardar el cliente.');
        }
      },
    });
  }
}
