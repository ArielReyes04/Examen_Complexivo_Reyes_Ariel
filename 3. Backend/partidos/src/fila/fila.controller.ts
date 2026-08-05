import { Controller, Get, Post, Body, Param, Put, Delete } from '@nestjs/common';
import { FilaService } from './fila.service';
import { Fila } from './entities/fila.entity';

@Controller('filas')
export class FilaController {
  constructor(private readonly filaService: FilaService) {}

  @Post()
  create(@Body() data: Partial<Fila>) {
    return this.filaService.create(data);
  }

  @Get()
  findAll() {
    return this.filaService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.filaService.findOne(id);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() data: Partial<Fila>) {
    return this.filaService.update(id, data);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.filaService.remove(id);
  }
}
