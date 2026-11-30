export interface ICliente {
  id?: number;
  nombre: string;
  apellido: string;
  correo: string;
  telefono: string;
}

export interface IClienteRespuesta {
  estado: boolean;
  mensaje: string;
  cliente: ICliente;
}
