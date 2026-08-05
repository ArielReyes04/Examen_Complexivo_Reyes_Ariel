import { Controller, Get, Post, Body, Param, Put, Delete } from '@nestjs/common';
import { EstadioService } from './estadio.service';
import { Estadio } from './entities/estadio.entity';
import { TipoLocalidad } from '../localidad/entities/localidad.entity';

@Controller('estadios')
export class EstadioController {
  constructor(private readonly estadioService: EstadioService) {}

  @Post()
  create(@Body() data: Partial<Estadio>) {
    return this.estadioService.create(data);
  }

  @Get()
  findAll() {
    return this.estadioService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.estadioService.findOne(id);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() data: Partial<Estadio>) {
    return this.estadioService.update(id, data);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.estadioService.remove(id);
  }

  @Post(':id/generar-estructura')
  crearEstructuraMasiva(
    @Param('id') estadioId: string,
    @Body() dto: {
      localidadNombre: string;
      tipoLocalidad: TipoLocalidad;
      subseccionNombre: string;
      totalFilas: number;
      asientosPorFila: number;
    },
  ) {
    return this.estadioService.crearEstructuraMasiva(estadioId, dto);
  }
}
