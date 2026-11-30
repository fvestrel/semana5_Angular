import { Component, inject, OnDestroy, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Auth } from '../../services/auth';
import { Notificacion } from '../../services/notificacion';
import { IErrorApi } from '../../interfases/iauth';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login implements OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);
  private readonly notificacion = inject(Notificacion);

  readonly frmLogin = this.fb.nonNullable.group({
    usuario: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(50)]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  readonly cargando = signal(false);
  readonly mensajeError = signal<string | null>(null);
  readonly verPassword = signal(false);
  readonly bloqueo = signal(0);
  private temporizador?: ReturnType<typeof setInterval>;

  invalido(campo: 'usuario' | 'password'): boolean {
    const c = this.frmLogin.controls[campo];
    return c.invalid && (c.touched || c.dirty);
  }

  ingresar(): void {
    if (this.frmLogin.invalid || this.cargando() || this.bloqueo() > 0) {
      this.frmLogin.markAllAsTouched();
      return;
    }
    this.cargando.set(true);
    this.mensajeError.set(null);

    this.auth.login(this.frmLogin.getRawValue()).subscribe({
      next: (r) => {
        this.cargando.set(false);
        this.notificacion.exito(r.mensaje ?? 'Bienvenido');
        this.router.navigateByUrl(this.destinoSeguro());
      },
      error: (e: HttpErrorResponse) => {
        this.cargando.set(false);
        this.frmLogin.controls.password.reset();
        const cuerpo = e.error as IErrorApi | null;

        if (e.status === 401) {
          const r = cuerpo?.intentosRestantes;
          this.mensajeError.set(
            'Usuario o contraseña incorrectos.' +
              (r !== undefined ? ` Le quedan ${r} intento(s).` : ''),
          );
        } else if (e.status === 429) {
          this.mensajeError.set(cuerpo?.mensaje ?? 'Cuenta bloqueada temporalmente.');
          this.iniciarBloqueo(cuerpo?.reintentarEn ?? 60);
        } else if (e.status === 400) {
          this.mensajeError.set(cuerpo?.mensaje ?? 'Complete los datos requeridos.');
        } else if (e.status !== 0) {
          this.mensajeError.set('No se pudo iniciar sesión. Intente nuevamente.');
        } else {
          this.mensajeError.set('No hay conexión con el servidor.');
        }
      },
    });
  }

  private destinoSeguro(): string {
    const url = this.ruta.snapshot.queryParamMap.get('returnUrl') ?? '/';
    return url.startsWith('/') && !url.startsWith('//') && !url.startsWith('/login') ? url : '/';
  }

  private iniciarBloqueo(segundos: number): void {
    clearInterval(this.temporizador);
    this.bloqueo.set(segundos);
    this.temporizador = setInterval(() => {
      this.bloqueo.update((s) => Math.max(0, s - 1));
      if (this.bloqueo() === 0) {
        clearInterval(this.temporizador);
        this.mensajeError.set(null);
      }
    }, 1000);
  }

  ngOnDestroy(): void {
    clearInterval(this.temporizador);
  }
}
