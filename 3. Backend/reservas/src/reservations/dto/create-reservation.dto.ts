import { IsUUID, IsArray, ArrayMinSize, ArrayMaxSize, IsString, IsOptional } from 'class-validator';

export class CreateReservationDto {
  @IsUUID()
  eventoId!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(6) // Máximo 6 asientos por transacción
  @IsString({ each: true })
  asientoIds!: string[];
}