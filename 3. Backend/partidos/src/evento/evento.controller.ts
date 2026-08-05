import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Put,
  Delete,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  Sse,
  MessageEvent,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { EventoService } from './evento.service';
import { Evento } from './entities/evento.entity';

@Controller('eventos')
export class EventoController {
  constructor(private readonly eventoService: EventoService) {}

  @Post()
  create(@Body() data: Partial<Evento>) {
    return this.eventoService.create(data);
  }

  @Get()
  findAll() {
    return this.eventoService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.eventoService.findOne(id);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() data: Partial<Evento>) {
    return this.eventoService.update(id, data);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.eventoService.remove(id);
  }

  @Post(':id/imagen')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './uploads',
        filename: (req, file, callback) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          const ext = extname(file.originalname);
          callback(null, `evento-${uniqueSuffix}${ext}`);
        },
      }),
      fileFilter: (req, file, callback) => {
        if (!file.originalname.match(/\.(jpg|jpeg|png|gif|webp)$/i)) {
          return callback(
            new BadRequestException('Solo se permiten archivos de imagen (jpg, jpeg, png, gif, webp)'),
            false,
          );
        }
        callback(null, true);
      },
    }),
  )
  async subirImagenEvento(
    @Param('id') id: string,
    @UploadedFile() file: any,
  ) {
    if (!file) {
      throw new BadRequestException('Archivo no proporcionado');
    }
    const imagenUrl = `/uploads/${file.filename}`;
    return this.eventoService.update(id, { imagenUrl });
  }

  @Post(':id/precios-localidad')
  definirPreciosLocalidad(
    @Param('id') eventoId: string,
    @Body() precios: Array<{ localidadId: string; precio: number }>,
  ) {
    return this.eventoService.definirPreciosLocalidad(eventoId, precios);
  }

  @Get(':id/mapa-asientos')
  obtenerMapaAsientosEvento(@Param('id') eventoId: string) {
    return this.eventoService.obtenerMapaAsientosEvento(eventoId);
  }

  @Post(':id/asientos/:asientoId/bloquear')
  bloquearAsientoTemporal(
    @Param('id') eventoId: string,
    @Param('asientoId') asientoId: string,
    @Body() body: { usuarioId: string; minutosBloqueo?: number },
  ) {
    return this.eventoService.bloquearAsientoTemporal(
      eventoId,
      asientoId,
      body.usuarioId,
      body.minutosBloqueo,
    );
  }

  @Post(':id/asientos/reservar')
  reservarAsientosLote(
    @Param('id') eventoId: string,
    @Body() body: { asientoIds: string[]; usuarioId: string; minutosBloqueo?: number },
  ) {
    return this.eventoService.reservarAsientosLote(
      eventoId,
      body.asientoIds,
      body.usuarioId,
      body.minutosBloqueo,
    );
  }

  @Post(':id/asientos/confirmar')
  confirmarAsientosLote(
    @Param('id') eventoId: string,
    @Body() body: { asientoIds: string[]; usuarioId: string },
  ) {
    return this.eventoService.confirmarAsientosLote(eventoId, body.asientoIds, body.usuarioId);
  }

  @Post(':id/asientos/liberar')
  liberarAsientosLote(
    @Param('id') eventoId: string,
    @Body() body: { asientoIds: string[]; usuarioId: string },
  ) {
    return this.eventoService.liberarAsientosLote(eventoId, body.asientoIds, body.usuarioId);
  }

  @Post(':id/asientos/liberar-usuario')
  liberarAsientosUsuario(
    @Param('id') eventoId: string,
    @Body() body: { usuarioId: string },
  ) {
    return this.eventoService.liberarAsientosUsuario(eventoId, body.usuarioId);
  }

  @Post(':id/asientos/limpiar-expirados')
  limpiarExpirados() {
    return this.eventoService.limpiarReservasExpiradas();
  }

  @Sse(':id/asientos/sse')
  sseAsientos(@Param('id') eventoId: string): Observable<MessageEvent> {
    return this.eventoService.getSeatEventsObservable(eventoId);
  }
}


