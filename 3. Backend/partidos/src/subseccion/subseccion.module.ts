import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Subseccion } from './entities/subseccion.entity';
import { SubseccionService } from './subseccion.service';
import { SubseccionController } from './subseccion.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Subseccion])],
  controllers: [SubseccionController],
  providers: [SubseccionService],
  exports: [SubseccionService],
})
export class SubseccionModule {}
