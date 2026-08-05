export type EstadoAsiento = 'DISPONIBLE' | 'RESERVADO' | 'VENDIDO' | 'BLOQUEADO';
export type TipoLocalidad = 'VIP' | 'PALCO' | 'TRIBUNA' | 'GENERAL';

export interface AsientoMapa {
  asientoId: string;
  asientoEventoId: string | null;
  numero: string;
  tipo: string;
  estado: EstadoAsiento;
  reservaExpiraEn: string | null;
}

export interface FilaMapa {
  id: string;
  nombre: string;
  asientos: AsientoMapa[];
}

export interface SubseccionMapa {
  id: string;
  nombre: string;
  filas: FilaMapa[];
}

export interface LocalidadMapa {
  id: string;
  nombre: string;
  tipo: TipoLocalidad;
  precio: number;
  subsecciones: SubseccionMapa[];
}

export interface EstadioInfo {
  id: string;
  nombre: string;
}

export interface MapaEstadioResponse {
  eventoId: string;
  eventoNombre: string;
  fechaHora: string;
  estadio: EstadioInfo;
  localidades: LocalidadMapa[];
}
