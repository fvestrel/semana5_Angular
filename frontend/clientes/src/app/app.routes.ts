import { Routes } from '@angular/router';
import { Clientes } from './views/clientes/clientes';
import { NuevoCliente } from './views/clientes/nuevo-cliente/nuevo-cliente';
import { Login } from './views/login/login';
import { authGuard, invitadoGuard } from './guards/auth-guard';

export const routes: Routes = [
  { path: 'login', component: Login, canActivate: [invitadoGuard], title: 'Iniciar sesión' },
  { path: '', component: Clientes, pathMatch: 'full', canActivate: [authGuard], title: 'Clientes' },
  { path: 'nuevo-cliente', component: NuevoCliente, canActivate: [authGuard], title: 'Nuevo cliente' },
  { path: 'editar-cliente/:id', component: NuevoCliente, canActivate: [authGuard], title: 'Editar cliente' },
  { path: '**', redirectTo: '' },
];
