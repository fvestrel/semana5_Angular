import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { Auth } from '../../services/auth';
import { Notificacion } from '../../services/notificacion';

@Component({
  imports: [RouterLink, RouterLinkActive],
  selector: 'app-navbar',
  styleUrl: './navbar.css',
  templateUrl: './navbar.html',
})
export class Navbar {
  protected readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly notificacion = inject(Notificacion);

  salir(): void {
    this.auth.logout().subscribe(() => {
      this.notificacion.mostrar('Sesión cerrada correctamente', 'info');
      this.router.navigate(['/login']);
    });
  }
}
