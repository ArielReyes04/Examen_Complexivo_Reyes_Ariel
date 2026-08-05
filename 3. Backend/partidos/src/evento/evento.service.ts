import { Injectable, NotFoundException, ConflictException, MessageEvent, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Evento } from './entities/evento.entity';
import { PrecioLocalidad } from './entities/precio-localidad.entity';
import { AsientoEvento, EstadoAsientoEvento } from './entities/asiento-evento.entity';
import { Asiento } from '../asiento/entities/asiento.entity';
import { Subject, Observable } from 'rxjs';
import { filter, map } from 'rxjs/operators';

@Injectable()
export class EventoService implements OnModuleInit {
  private cleanupInterval: ReturnType<typeof setInterval>;

  private readonly seatStatusSubject = new Subject<{
    eventoId: string;
    asientoIds: string[];
    estado: string;
    usuarioId?: string | null;
    expiraEn?: Date | null;
  }>();

  emitSeatStatusChange(eventData: {
    eventoId: string;
    asientoIds: string[];
    estado: string;
    usuarioId?: string | null;
    expiraEn?: Date | null;
  }) {
    this.seatStatusSubject.next(eventData);
  }

  getSeatEventsObservable(eventoId: string): Observable<MessageEvent> {
    return this.seatStatusSubject.asObservable().pipe(
      filter((data) => data.eventoId === eventoId),
      map((data) => ({ data: JSON.stringify(data) } as MessageEvent)),
    );
  }

  constructor(
    @InjectRepository(Evento)
    private readonly eventoRepository: Repository<Evento>,
    @InjectRepository(PrecioLocalidad)
    private readonly precioLocalidadRepo: Repository<PrecioLocalidad>,
    @InjectRepository(AsientoEvento)
    private readonly asientoEventoRepo: Repository<AsientoEvento>,
    private readonly dataSource: DataSource,
  ) {}

  onModuleInit() {
    // Limpiar asientos reservados expirados cada 60 segundos y emitir SSE
    this.cleanupInterval = setInterval(() => {
      this.limpiarReservasExpiradas().catch(() => {});
    }, 60_000);
  }

  async create(data: Partial<Evento>): Promise<Evento> {
    const evento = this.eventoRepository.create(data);
    return this.eventoRepository.save(evento);
  }

  async findAll(): Promise<Evento[]> {
    return this.eventoRepository.find({ relations: { estadio: true, preciosLocalidad: true } });
  }

  async findOne(id: string): Promise<Evento> {
    const evento = await this.eventoRepository.findOne({
      where: { id },
      relations: { estadio: true, preciosLocalidad: { localidad: true } },
    });
    if (!evento) {
      throw new NotFoundException(`Evento con ID ${id} no encontrado`);
    }
    return evento;
  }

  async update(id: string, data: Partial<Evento>): Promise<Evento> {
    const evento = await this.findOne(id);
    Object.assign(evento, data);
    return this.eventoRepository.save(evento);
  }

  async remove(id: string): Promise<void> {
    const evento = await this.findOne(id);
    await this.eventoRepository.remove(evento);
  }

  async definirPreciosLocalidad(
    eventoId: string,
    precios: Array<{ localidadId: string; precio: number }>,
  ) {
    const evento = await this.findOne(eventoId);

    const entidadesPrecios = precios.map((item) =>
      this.precioLocalidadRepo.create({
        evento,
        localidad: { id: item.localidadId } as any,
        precio: item.precio,
      }),
    );

    await this.precioLocalidadRepo.save(entidadesPrecios);
    return this.findOne(eventoId);
  }

  async obtenerMapaAsientosEvento(eventoId: string) {
    const evento = await this.eventoRepository
      .createQueryBuilder('evento')
      .innerJoinAndSelect('evento.estadio', 'estadio')
      .innerJoinAndSelect('estadio.localidades', 'localidad')
      .leftJoinAndSelect('localidad.subsecciones', 'subseccion')
      .leftJoinAndSelect('subseccion.filas', 'fila')
      .leftJoinAndSelect('fila.asientos', 'asiento')
      .leftJoinAndSelect('evento.preciosLocalidad', 'precioLocalidad', 'precioLocalidad.localidadId = localidad.id')
      .where('evento.id = :eventoId', { eventoId })
      .getOne();

    if (!evento) throw new NotFoundException(`Evento ${eventoId} no encontrado`);

    // Cargar estados de los asientos para este evento
    const asientosEvento = await this.asientoEventoRepo.find({
      where: { evento: { id: eventoId } },
      relations: { asiento: true },
    });

    const estadoMap: Record<string, { estado: string; reservaExpiraEn: Date | null }> = {};
    for (const ae of asientosEvento) {
      estadoMap[ae.asiento.id] = {
        estado: ae.estado,
        reservaExpiraEn: ae.reservaExpiraEn ?? null,
      };
    }

    const localidades = evento.estadio.localidades.map((loc) => {
      const precioEntry = evento.preciosLocalidad?.find((pl) => pl.localidad?.id === loc.id);
      return {
        id: loc.id,
        nombre: loc.nombre,
        color: loc.color,
        precio: precioEntry?.precio ?? 0,
        subsecciones: (loc.subsecciones || []).map((sub) => ({
          id: sub.id,
          nombre: sub.nombre,
          codigo: sub.codigo,
          filas: (sub.filas || []).map((fila) => ({
            id: fila.id,
            nombre: fila.nombre,
            asientos: (fila.asientos || []).map((asiento) => {
              const estadoActual = estadoMap[asiento.id];
              return {
                asientoId: asiento.id,
                numero: asiento.numero,
                codigo: asiento.codigo,
                tipo: asiento.tipo,
                estado: estadoActual?.estado ?? EstadoAsientoEvento.DISPONIBLE,
                reservaExpiraEn: estadoActual?.reservaExpiraEn ?? null,
              };
            }),
          })),
        })),
      };
    });

    return {
      eventoId,
      estadioId: evento.estadio.id,
      localidades,
    };
  }

  async bloquearAsientoTemporal(
    eventoId: string,
    asientoId: string,
    usuarioId: string,
    minutosBloqueo: number = 5,
  ) {
    const ahora = new Date();
    const tiempoExpiracion = new Date(ahora.getTime() + minutosBloqueo * 60 * 1000);

    let asientoEvento = await this.asientoEventoRepo.findOne({
      where: { evento: { id: eventoId }, asiento: { id: asientoId } },
    });

    if (!asientoEvento) {
      asientoEvento = this.asientoEventoRepo.create({
        evento: { id: eventoId } as any,
        asiento: { id: asientoId } as any,
        estado: EstadoAsientoEvento.DISPONIBLE,
      });
      await this.asientoEventoRepo.save(asientoEvento);
    }

    if (
      asientoEvento.estado !== EstadoAsientoEvento.DISPONIBLE &&
      asientoEvento.usuarioId !== usuarioId
    ) {
      throw new ConflictException('El asiento ya está reservado o vendido.');
    }

    await this.asientoEventoRepo.update(asientoEvento.id, {
      estado: EstadoAsientoEvento.RESERVADO,
      usuarioId: usuarioId,
      reservaExpiraEn: tiempoExpiracion,
    });

    this.emitSeatStatusChange({
      eventoId,
      asientoIds: [asientoId],
      estado: EstadoAsientoEvento.RESERVADO,
      usuarioId,
      expiraEn: tiempoExpiracion,
    });

    return {
      exito: true,
      mensaje: `Asiento bloqueado temporalmente por ${minutosBloqueo} minutos.`,
      asientoId,
      eventoId,
      expiraEn: tiempoExpiracion,
    };
  }

  private isUuid(str: string): boolean {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);
  }

  private async resolveSeat(idOrCode: string): Promise<Asiento | null> {
    const repo = this.dataSource.getRepository(Asiento);
    if (this.isUuid(idOrCode)) {
      const found = await repo.findOne({ where: { id: idOrCode } });
      if (found) return found;
    }
    return await repo.findOne({
      where: [{ codigo: idOrCode }, { numero: idOrCode }],
    });
  }

  async reservarAsientosLote(
    eventoId: string,
    idOrCodes: string[],
    usuarioId: string,
    minutosBloqueo: number = 5,
  ) {
    const ahora = new Date();
    const tiempoExpiracion = new Date(ahora.getTime() + minutosBloqueo * 60 * 1000);
    const resolvedIds: string[] = [];

    for (const idOrCode of idOrCodes) {
      const asientoReal = await this.resolveSeat(idOrCode);
      const asientoUuid = asientoReal ? asientoReal.id : idOrCode;

      if (asientoReal?.codigo) resolvedIds.push(asientoReal.codigo);
      if (this.isUuid(asientoUuid)) resolvedIds.push(asientoUuid);

      if (!this.isUuid(asientoUuid)) continue;

      let asientoEvento = await this.asientoEventoRepo.findOne({
        where: { evento: { id: eventoId }, asiento: { id: asientoUuid } },
      });

      if (!asientoEvento) {
        asientoEvento = this.asientoEventoRepo.create({
          evento: { id: eventoId } as any,
          asiento: { id: asientoUuid } as any,
          estado: EstadoAsientoEvento.DISPONIBLE,
        });
        await this.asientoEventoRepo.save(asientoEvento);
      }

      await this.dataSource
        .createQueryBuilder()
        .update(AsientoEvento)
        .set({
          estado: EstadoAsientoEvento.RESERVADO,
          usuarioId: usuarioId,
          reservaExpiraEn: tiempoExpiracion,
        })
        .where('eventoId = :eventoId AND asientoId = :asientoUuid', { eventoId, asientoUuid })
        .andWhere(
          '(estado = :disponible OR usuarioId = :usuarioId OR (estado = :reservado AND reservaExpiraEn < :ahora))',
          {
            disponible: EstadoAsientoEvento.DISPONIBLE,
            reservado: EstadoAsientoEvento.RESERVADO,
            usuarioId,
            ahora,
          },
        )
        .execute();
    }

    const allIdentities = Array.from(new Set([...idOrCodes, ...resolvedIds]));

    this.emitSeatStatusChange({
      eventoId,
      asientoIds: allIdentities,
      estado: EstadoAsientoEvento.RESERVADO,
      usuarioId,
      expiraEn: tiempoExpiracion,
    });

    return {
      exito: true,
      mensaje: `${idOrCodes.length} asientos reservados por ${minutosBloqueo} minutos.`,
      eventoId,
      asientoIds: allIdentities,
      expiraEn: tiempoExpiracion,
    };
  }

  async confirmarAsientosLote(eventoId: string, idOrCodes: string[], usuarioId: string) {
    const resolvedIds: string[] = [];

    for (const idOrCode of idOrCodes) {
      const asientoReal = await this.resolveSeat(idOrCode);
      const asientoUuid = asientoReal ? asientoReal.id : idOrCode;

      if (asientoReal?.codigo) resolvedIds.push(asientoReal.codigo);
      if (this.isUuid(asientoUuid)) resolvedIds.push(asientoUuid);

      if (this.isUuid(asientoUuid)) {
        await this.dataSource
          .createQueryBuilder()
          .update(AsientoEvento)
          .set({
            estado: EstadoAsientoEvento.VENDIDO,
            reservaExpiraEn: null,
          })
          .where('eventoId = :eventoId AND asientoId = :asientoUuid', { eventoId, asientoUuid })
          .execute();
      }
    }

    const allIdentities = Array.from(new Set([...idOrCodes, ...resolvedIds]));

    this.emitSeatStatusChange({
      eventoId,
      asientoIds: allIdentities,
      estado: EstadoAsientoEvento.VENDIDO,
      usuarioId,
    });

    return {
      exito: true,
      mensaje: `${idOrCodes.length} asientos confirmados como vendidos/ocupados.`,
    };
  }

  async liberarAsientosLote(eventoId: string, idOrCodes: string[], usuarioId: string) {
    const resolvedIds: string[] = [];

    for (const idOrCode of idOrCodes) {
      const asientoReal = await this.resolveSeat(idOrCode);
      const asientoUuid = asientoReal ? asientoReal.id : idOrCode;

      if (asientoReal?.codigo) resolvedIds.push(asientoReal.codigo);
      if (this.isUuid(asientoUuid)) resolvedIds.push(asientoUuid);

      if (this.isUuid(asientoUuid)) {
        await this.dataSource
          .createQueryBuilder()
          .update(AsientoEvento)
          .set({
            estado: EstadoAsientoEvento.DISPONIBLE,
            usuarioId: null,
            reservaExpiraEn: null,
          })
          .where('eventoId = :eventoId AND asientoId = :asientoUuid', { eventoId, asientoUuid })
          .execute();
      }
    }

    const allIdentities = Array.from(new Set([...idOrCodes, ...resolvedIds]));

    this.emitSeatStatusChange({
      eventoId,
      asientoIds: allIdentities,
      estado: EstadoAsientoEvento.DISPONIBLE,
      usuarioId: null,
    });

    return { exito: true, mensaje: 'Asientos liberados correctamente.' };
  }

  // Libera todos los asientos RESERVADOS de un usuario específico en un evento
  async liberarAsientosUsuario(eventoId: string, usuarioId: string) {
    const asientosReservados = await this.asientoEventoRepo
      .createQueryBuilder('ae')
      .innerJoinAndSelect('ae.asiento', 'asiento')
      .where('ae.eventoId = :eventoId', { eventoId })
      .andWhere('ae.usuarioId = :usuarioId', { usuarioId })
      .andWhere('ae.estado = :estado', { estado: EstadoAsientoEvento.RESERVADO })
      .getMany();

    if (asientosReservados.length === 0) {
      return { exito: true, liberados: 0 };
    }

    const asientoIds = asientosReservados.map((ae) => ae.asiento.id);

    await this.dataSource
      .createQueryBuilder()
      .update(AsientoEvento)
      .set({ estado: EstadoAsientoEvento.DISPONIBLE, usuarioId: null, reservaExpiraEn: null })
      .where('eventoId = :eventoId AND asientoId IN (:...asientoIds)', { eventoId, asientoIds })
      .execute();

    const allIdentities: string[] = [];
    for (const ae of asientosReservados) {
      allIdentities.push(ae.asiento.id);
      if (ae.asiento.codigo) allIdentities.push(ae.asiento.codigo);
    }

    this.emitSeatStatusChange({
      eventoId,
      asientoIds: Array.from(new Set(allIdentities)),
      estado: EstadoAsientoEvento.DISPONIBLE,
      usuarioId: null,
    });

    return { exito: true, liberados: asientosReservados.length };
  }

  // Limpia asientos RESERVADOS cuyo tiempo de expiración ya pasó y emite SSE
  async limpiarReservasExpiradas() {
    const ahora = new Date();

    const expirados = await this.asientoEventoRepo
      .createQueryBuilder('ae')
      .innerJoinAndSelect('ae.asiento', 'asiento')
      .innerJoinAndSelect('ae.evento', 'evento')
      .where('ae.estado = :estado', { estado: EstadoAsientoEvento.RESERVADO })
      .andWhere('ae.reservaExpiraEn IS NOT NULL')
      .andWhere('ae.reservaExpiraEn < :ahora', { ahora })
      .getMany();

    if (expirados.length === 0) return;

    // Agrupar por evento para emitir SSE por evento
    const byEvento: Record<string, typeof expirados> = {};
    for (const ae of expirados) {
      const eid = ae.evento.id;
      if (!byEvento[eid]) byEvento[eid] = [];
      byEvento[eid].push(ae);
    }

    for (const [eventoId, items] of Object.entries(byEvento)) {
      const asientoIds = items.map((ae) => ae.asiento.id);
      await this.dataSource
        .createQueryBuilder()
        .update(AsientoEvento)
        .set({ estado: EstadoAsientoEvento.DISPONIBLE, usuarioId: null, reservaExpiraEn: null })
        .where('eventoId = :eventoId AND asientoId IN (:...asientoIds)', { eventoId, asientoIds })
        .execute();

      const allIdentities: string[] = [];
      for (const ae of items) {
        allIdentities.push(ae.asiento.id);
        if (ae.asiento.codigo) allIdentities.push(ae.asiento.codigo);
      }

      this.emitSeatStatusChange({
        eventoId,
        asientoIds: Array.from(new Set(allIdentities)),
        estado: EstadoAsientoEvento.DISPONIBLE,
        usuarioId: null,
      });
    }
  }
}
