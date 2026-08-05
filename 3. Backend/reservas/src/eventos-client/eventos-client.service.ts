import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AsientoResponseDto, EventoResponseDto } from './dto/evento-response.dto';
import axios from 'axios';

@Injectable()
export class EventosClientService {
  private readonly baseUrl: string;

  constructor(private configService: ConfigService) {
    this.baseUrl = this.configService.get<string>('EVENTOS_SERVICE_URL') ?? 'http://localhost:3000';
  }

  async obtenerEvento(eventoId: string): Promise<EventoResponseDto> {
    try {
      const response = await axios.get(`${this.baseUrl}/eventos/${eventoId}`, { timeout: 5000 });
      return response.data;
    } catch (error) {
      throw new HttpException('Error al obtener información del evento', HttpStatus.SERVICE_UNAVAILABLE);
    }
  }

  async obtenerMapaAsientos(eventoId: string): Promise<any> {
    try {
      const response = await axios.get(`${this.baseUrl}/eventos/${eventoId}/mapa-asientos`, { timeout: 5000 });
      return response.data;
    } catch (error) {
      throw new HttpException('Error al consultar el mapa de asientos', HttpStatus.SERVICE_UNAVAILABLE);
    }
  }

  async reservarAsientos(eventoId: string, asientoIds: string[], usuarioId: string, minutosBloqueo: number = 5): Promise<void> {
    try {
      await axios.post(
        `${this.baseUrl}/eventos/${eventoId}/asientos/reservar`,
        { asientoIds, usuarioId, minutosBloqueo },
        { timeout: 5000 },
      );
    } catch (error) {
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 409) {
          throw new HttpException(
            error.response.data?.message || 'Algunos asientos ya no están disponibles',
            HttpStatus.CONFLICT,
          );
        }
      }
      throw new HttpException('Error al reservar los asientos en el servicio de eventos', HttpStatus.SERVICE_UNAVAILABLE);
    }
  }

  async confirmarAsientos(eventoId: string, asientoIds: string[], usuarioId: string): Promise<void> {
    try {
      await axios.post(
        `${this.baseUrl}/eventos/${eventoId}/asientos/confirmar`,
        { asientoIds, usuarioId },
        { timeout: 5000 },
      );
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 400) {
        throw new HttpException('No se pudieron confirmar los asientos', HttpStatus.BAD_REQUEST);
      }
      throw new HttpException('Error al confirmar los asientos en el servicio de eventos', HttpStatus.SERVICE_UNAVAILABLE);
    }
  }

  async liberarAsientos(eventoId: string, asientoIds: string[], usuarioId: string): Promise<void> {
    try {
      await axios.post(
        `${this.baseUrl}/eventos/${eventoId}/asientos/liberar`,
        { asientoIds, usuarioId },
        { timeout: 5000 },
      );
    } catch (error) {
      // Ignorar si falla la liberación preventiva
    }
  }
}