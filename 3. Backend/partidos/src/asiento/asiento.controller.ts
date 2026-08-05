import { Controller, Get, Post, Body, Param, Put, Delete } from '@nestjs/common';
import { AsientoService } from './asiento.service';
import { Asiento } from './entities/asiento.entity';

@Controller('asientos')
export class AsientoController {
  constructor(private readonly asientoService: AsientoService) {}

  @Post()
  create(@Body() data: Partial<Asiento>) {
    return this.asientoService.create(data);
  }

  @Get()
  findAll() {
    return this.asientoService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.asientoService.findOne(id);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() data: Partial<Asiento>) {
    return this.asientoService.update(id, data);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.asientoService.remove(id);
  }
}
