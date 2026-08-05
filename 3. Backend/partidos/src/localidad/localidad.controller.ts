import { Controller, Get, Post, Body, Param, Put, Delete } from '@nestjs/common';
import { LocalidadService } from './localidad.service';
import { Localidad } from './entities/localidad.entity';

@Controller('localidades')
export class LocalidadController {
  constructor(private readonly localidadService: LocalidadService) {}

  @Post()
  create(@Body() data: Partial<Localidad>) {
    return this.localidadService.create(data);
  }

  @Get()
  findAll() {
    return this.localidadService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.localidadService.findOne(id);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() data: Partial<Localidad>) {
    return this.localidadService.update(id, data);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.localidadService.remove(id);
  }
}
