import { Controller, Get, Post, Body, Param, Put, Delete } from '@nestjs/common';
import { SubseccionService } from './subseccion.service';
import { Subseccion } from './entities/subseccion.entity';

@Controller('subsecciones')
export class SubseccionController {
  constructor(private readonly subseccionService: SubseccionService) {}

  @Post()
  create(@Body() data: Partial<Subseccion>) {
    return this.subseccionService.create(data);
  }

  @Get()
  findAll() {
    return this.subseccionService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.subseccionService.findOne(id);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() data: Partial<Subseccion>) {
    return this.subseccionService.update(id, data);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.subseccionService.remove(id);
  }
}
