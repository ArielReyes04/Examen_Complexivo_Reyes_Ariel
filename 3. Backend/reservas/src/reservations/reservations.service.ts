import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Reservation } from '../../entities/reservation.entity';
import { Boleto } from '../../entities/boleto.entity';
import { ReservationStatus } from '../../enums/reservation-status.enum';
import { BoletoStatus } from '../../enums/boleto-status.enum';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { EventosClientService } from '../eventos-client/eventos-client.service';
import * as QRCode from 'qrcode';

@Injectable()
export class ReservationsService {
  constructor(
    @InjectRepository(Reservation)
    private readonly reservationRepository: Repository<Reservation>,
    @InjectRepository(Boleto)
    private readonly boletoRepository: Repository<Boleto>,
    private readonly eventosClient: EventosClientService,
  ) {}

  async create(createReservationDto: CreateReservationDto, usuarioId: string): Promise<Reservation> {
    const { eventoId, asientoIds } = createReservationDto;

    // 1. Bloquear asientos en el microservicio de eventos por 5 minutos
    await this.eventosClient.reservarAsientos(eventoId, asientoIds, usuarioId, 5);

    const expiraEn = new Date(Date.now() + 5 * 60 * 1000);

    // 2. Crear registro de reserva en la base de datos de reservas
    const reserva = this.reservationRepository.create({
      eventoId,
      usuarioId,
      asientoIds,
      estado: ReservationStatus.PENDING,
      expiraEn,
    });

    return this.reservationRepository.save(reserva);
  }

  async confirm(id: string, usuarioId: string): Promise<Reservation> {
    const reserva = await this.reservationRepository.findOne({
      where: { id, usuarioId },
      relations: { boletos: true },
    });

    if (!reserva) {
      throw new NotFoundException(`Reserva con ID ${id} no encontrada`);
    }

    if (reserva.estado === ReservationStatus.CONFIRMED) {
      return reserva;
    }

    if (reserva.estado === ReservationStatus.CANCELLED || reserva.estado === ReservationStatus.EXPIRED) {
      throw new ConflictException('La reserva ya no está activa o ha expirado');
    }

    // Verificar si ya expiró el tiempo
    if (reserva.expiraEn && new Date(reserva.expiraEn) < new Date()) {
      reserva.estado = ReservationStatus.EXPIRED;
      await this.reservationRepository.save(reserva);
      await this.eventosClient.liberarAsientos(reserva.eventoId, reserva.asientoIds, usuarioId);
      throw new ConflictException('El tiempo de reserva ha expirado. Selecciona los asientos de nuevo.');
    }

    // 1. Confirmar asientos en el microservicio de eventos (pasan a VENDIDO/OCUPADO)
    await this.eventosClient.confirmarAsientos(reserva.eventoId, reserva.asientoIds, usuarioId);

    // 2. Cambiar estado a CONFIRMED
    reserva.estado = ReservationStatus.CONFIRMED;
    const reservaGuardada = await this.reservationRepository.save(reserva);

    // Intentar consultar mapa del evento para obtener nombres de fila y asiento legibles
    let mapaData: any = null;
    try {
      mapaData = await this.eventosClient.obtenerMapaAsientos(reserva.eventoId);
    } catch (e) {
      // Ignorar si el mapa no está disponible
    }

    // 3. Generar boletos con QR único para cada asiento
    const boletosExistentes = await this.boletoRepository.find({ where: { reservaId: id } });
    if (boletosExistentes.length === 0) {
      const nuevosBoletos: Boleto[] = [];

      for (const asientoIdRaw of reserva.asientoIds) {
        const asientoLabel = this.resolveSeatLabel(asientoIdRaw, mapaData);
        const codigoUnico = `TKT-${Math.random().toString(36).substring(2, 8).toUpperCase()}-${Date.now().toString(36).substring(4).toUpperCase()}`;
        
        const payloadData = {
          ticketCode: codigoUnico,
          reservaId: id,
          eventoId: reserva.eventoId,
          usuarioId: usuarioId,
          asiento: asientoLabel,
          issuedAt: new Date().toISOString(),
        };

        const qrData = JSON.stringify(payloadData);
        let qrCode = '';
        try {
          qrCode = await QRCode.toDataURL(qrData);
        } catch (err) {
          qrCode = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(qrData)}`;
        }

        const boleto = this.boletoRepository.create({
          reservaId: id,
          eventoId: reserva.eventoId,
          usuarioId: usuarioId,
          asientoId: asientoLabel,
          codigoUnico,
          qrData,
          qrCode,
          precio: 25.00,
          estado: BoletoStatus.ACTIVO,
        });

        nuevosBoletos.push(await this.boletoRepository.save(boleto));
      }
      reservaGuardada.boletos = nuevosBoletos;
    } else {
      reservaGuardada.boletos = boletosExistentes;
    }

    return reservaGuardada;
  }

  private resolveSeatLabel(asientoId: string, mapaData?: any): string {
    if (mapaData && mapaData.localidades) {
      for (const loc of mapaData.localidades) {
        for (const sub of loc.subsecciones || []) {
          for (const fila of sub.filas || []) {
            for (const ast of fila.asientos || []) {
              if (ast.asientoId === asientoId || ast.numero === asientoId || ast.codigo === asientoId) {
                const filaStr = fila.nombre || 'Fila';
                return `${filaStr} - Asiento ${ast.numero}`;
              }
            }
          }
        }
      }
    }
    if (typeof asientoId === 'string' && asientoId.includes('-') && asientoId.split('-').length === 2 && !asientoId.includes('B-')) {
      const [f, a] = asientoId.split('-');
      return `Fila ${f} - Asiento ${a}`;
    }
    return asientoId.length > 8 ? `Asiento ${asientoId.slice(-4).toUpperCase()}` : `Asiento ${asientoId}`;
  }

  async cancel(id: string, usuarioId: string): Promise<Reservation> {
    const reserva = await this.reservationRepository.findOne({ where: { id, usuarioId } });
    if (!reserva) {
      throw new NotFoundException(`Reserva con ID ${id} no encontrada`);
    }

    if (reserva.estado === ReservationStatus.PENDING) {
      reserva.estado = ReservationStatus.CANCELLED;
      await this.reservationRepository.save(reserva);
      await this.eventosClient.liberarAsientos(reserva.eventoId, reserva.asientoIds, usuarioId);
    }

    return reserva;
  }

  async findUserReservations(usuarioId: string): Promise<Reservation[]> {
    return this.reservationRepository.find({
      where: { usuarioId },
      relations: { boletos: true },
      order: { fechaReserva: 'DESC' },
    });
  }

  async findUserTickets(usuarioId: string): Promise<Boleto[]> {
    return this.boletoRepository.find({
      where: { usuarioId },
      order: { fechaEmision: 'DESC' },
    });
  }

  async findOneTicket(ticketId: string): Promise<Boleto> {
    const boleto = await this.boletoRepository.findOne({ where: { id: ticketId } });
    if (!boleto) {
      throw new NotFoundException(`Boleto con ID ${ticketId} no encontrado`);
    }
    return boleto;
  }

  async findAll(): Promise<Reservation[]> {
    return this.reservationRepository.find({ relations: { boletos: true } });
  }

  async findOne(id: string): Promise<Reservation> {
    const reserva = await this.reservationRepository.findOne({ where: { id }, relations: { boletos: true } });
    if (!reserva) {
      throw new NotFoundException(`Reserva con ID ${id} no encontrada`);
    }
    return reserva;
  }
}
