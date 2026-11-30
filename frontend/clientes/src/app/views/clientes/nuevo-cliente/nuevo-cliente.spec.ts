import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { NuevoCliente } from './nuevo-cliente';
import { environment } from '../../../../environments/environment';

describe('NuevoCliente (formulario de inserción)', () => {
  let componente: NuevoCliente;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NuevoCliente],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    const fixture = TestBed.createComponent(NuevoCliente);
    componente = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('el formulario vacío es inválido', () => {
    expect(componente.frmClientes.valid).toBe(false);
  });

  it('valida correo y teléfono', () => {
    const f = componente.frmClientes.controls;
    f.correo.setValue('no-es-correo');
    f.telefono.setValue('12345');
    expect(f.correo.hasError('email')).toBe(true);
    expect(f.telefono.hasError('pattern')).toBe(true);
    f.telefono.setValue('0991234567');
    expect(f.telefono.valid).toBe(true);
  });

  it('no envía la petición si el formulario es inválido', () => {
    componente.grabar();
    http.expectNone(`${environment.apiUrl}/api.php`);
    expect(componente.frmClientes.controls.nombre.touched).toBe(true);
  });

  it('envía POST con los datos válidos', () => {
    componente.frmClientes.setValue({
      nombre: 'Ana',
      apellido: 'Ruiz',
      correo: 'ana@correo.com',
      telefono: '0991112233',
    });
    componente.grabar();
    const req = http.expectOne(`${environment.apiUrl}/api.php`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body.nombre).toBe('Ana');
    req.flush({ estado: true, mensaje: 'Cliente registrado correctamente', cliente: { id: 5 } }, { status: 201, statusText: 'Created' });
  });

  it('muestra en el campo el error 409 que devuelve el servidor', () => {
    componente.frmClientes.setValue({
      nombre: 'Juan',
      apellido: 'Perez',
      correo: 'juan@gmail.com',
      telefono: '0991234567',
    });
    componente.grabar();
    http.expectOne(`${environment.apiUrl}/api.php`).flush(
      { estado: false, mensaje: 'Ya existe un cliente con ese correo', errores: { correo: 'El correo ya está registrado' } },
      { status: 409, statusText: 'Conflict' },
    );
    expect(componente.frmClientes.controls.correo.getError('servidor')).toBe('El correo ya está registrado');
    expect(componente.mensajeError()).toContain('Ya existe');
  });
});
