import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Estadio } from '../estadio/entities/estadio.entity';
import { Localidad } from '../localidad/entities/localidad.entity';
import { Subseccion } from '../subseccion/entities/subseccion.entity';
import { Fila } from '../fila/entities/fila.entity';
import { Asiento } from '../asiento/entities/asiento.entity';
import { Evento } from '../evento/entities/evento.entity';
import { PrecioLocalidad } from '../evento/entities/precio-localidad.entity';
import { AsientoEvento } from '../evento/entities/asiento-evento.entity';
import { SeederService } from './seeder.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Estadio,
      Localidad,
      Subseccion,
      Fila,
      Asiento,
      Evento,
      PrecioLocalidad,
      AsientoEvento,
    ]),
  ],
  providers: [SeederService],
  exports: [SeederService],
})
export class SeederModule {}
