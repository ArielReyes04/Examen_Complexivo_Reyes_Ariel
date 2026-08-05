export class EscenarioResponseDto {
  id!: string;
  nombre!: string;
  ubicacion!: string;
  capacidadTotal!: number;
}

export class EventoResponseDto {
  id!: string;
  nombre!: string;
  fechaHora!: string;
  descripcion!: string;
  imagenUrl?: string;
  estadio?: EscenarioResponseDto;
}

export class AsientoResponseDto {
  id!: string;
  numero!: string;
  codigo?: string;
  tipo!: string;
  estado!: string;
}