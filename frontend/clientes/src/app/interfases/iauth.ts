export interface IUsuario {
  id: number;
  usuario: string;
  nombre: string;
}

export interface ICredenciales {
  usuario: string;
  password: string;
}

export interface ISesionRespuesta {
  estado: boolean;
  mensaje?: string;
  usuario: IUsuario;
  csrfToken: string;
  expiraEn: number;
}

export interface IErrorApi {
  estado: false;
  mensaje: string;
  codigo?: string;
  errores?: Record<string, string>;
  intentosRestantes?: number;
  reintentarEn?: number;
}
