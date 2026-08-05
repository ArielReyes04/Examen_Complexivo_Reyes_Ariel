import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Estadio } from './entities/estadio.entity';
import { EstadioService } from './estadio.service';
import { EstadioController } from './estadio.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Estadio])],
  controllers: [EstadioController],
  providers: [EstadioService],
  exports: [EstadioService],
})
export class EstadioModule {}
