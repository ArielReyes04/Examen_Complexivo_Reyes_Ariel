import { IsInt, IsOptional, IsString, IsUUID, Length, Min } from 'class-validator';

export class CreateFilaDto {
  @IsString()
  @Length(1, 255)
  nombre!: string;

  @IsInt()
  @Min(0)
  capacidad!: number;

  @IsUUID()
  seccionId!: string;
}
