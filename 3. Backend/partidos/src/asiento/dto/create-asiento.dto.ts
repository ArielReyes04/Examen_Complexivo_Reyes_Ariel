import { IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';
import { TipoAsiento } from '../entities/asiento.entity';

export class CreateAsientoDto {
  @IsString()
  numero!: string;

  @IsOptional()
  @IsString()
  codigo?: string;

  @IsOptional()
  @IsEnum(TipoAsiento)
  tipo?: TipoAsiento;

  @IsUUID()
  filaId!: string;
}
