import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Localidad } from './entities/localidad.entity';
import { LocalidadService } from './localidad.service';
import { LocalidadController } from './localidad.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Localidad])],
  controllers: [LocalidadController],
  providers: [LocalidadService],
  exports: [LocalidadService],
})
export class LocalidadModule {}
