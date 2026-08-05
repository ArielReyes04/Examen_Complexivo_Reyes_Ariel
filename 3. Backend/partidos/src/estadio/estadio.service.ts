import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Estadio } from './entities/estadio.entity';
import { Localidad, TipoLocalidad } from '../localidad/entities/localidad.entity';
import { Subseccion } from '../subseccion/entities/subseccion.entity';
import { Fila } from '../fila/entities/fila.entity';
import { Asiento, TipoAsiento } from '../asiento/entities/asiento.entity';

@Injectable()
export class EstadioService {
  constructor(
    @InjectRepository(Estadio)
    private readonly estadioRepository: Repository<Estadio>,
    private readonly dataSource: DataSource,
  ) {}

  async create(data: Partial<Estadio>): Promise<Estadio> {
    const estadio = this.estadioRepository.create(data);
    return this.estadioRepository.save(estadio);
  }

  async findAll(): Promise<Estadio[]> {
    return this.estadioRepository.find({ relations: { localidades: true, eventos: true } });
  }

  async findOne(id: string): Promise<Estadio> {
    const estadio = await this.estadioRepository.findOne({
      where: { id },
      relations: { localidades: { subsecciones: true }, eventos: true },
    });
    if (!estadio) {
      throw new NotFoundException(`Estadio con ID ${id} no encontrado`);
    }
    return estadio;
  }

  async update(id: string, data: Partial<Estadio>): Promise<Estadio> {
    const estadio = await this.findOne(id);
    Object.assign(estadio, data);
    return this.estadioRepository.save(estadio);
  }

  async remove(id: string): Promise<void> {
    const estadio = await this.findOne(id);
    await this.estadioRepository.remove(estadio);
  }

  async crearEstructuraMasiva(
    estadioId: string,
    dto: {
      localidadNombre: string;
      tipoLocalidad: TipoLocalidad;
      subseccionNombre: string;
      totalFilas: number;
      asientosPorFila: number;
    },
  ) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const estadio = await queryRunner.manager.findOne(Estadio, { where: { id: estadioId } });
      if (!estadio) throw new NotFoundException('Estadio no encontrado');

      let localidad = await queryRunner.manager.findOne(Localidad, {
        where: { nombre: dto.localidadNombre, estadio: { id: estadioId } },
      });
      if (!localidad) {
        localidad = queryRunner.manager.create(Localidad, {
          nombre: dto.localidadNombre,
          tipo: dto.tipoLocalidad,
          estadio,
        });
        await queryRunner.manager.save(localidad);
      }

      const subseccion = queryRunner.manager.create(Subseccion, {
        nombre: dto.subseccionNombre,
        localidad,
      });
      await queryRunner.manager.save(subseccion);

      let totalAsientosGenerados = 0;
      for (let i = 1; i <= dto.totalFilas; i++) {
        const fila = queryRunner.manager.create(Fila, {
          nombre: `Fila ${i}`,
          orden: i,
          subseccion,
        });
        await queryRunner.manager.save(fila);

        const asientos: Asiento[] = [];
        for (let j = 1; j <= dto.asientosPorFila; j++) {
          asientos.push(
            queryRunner.manager.create(Asiento, {
              numero: `${j}`,
              codigo: `${dto.subseccionNombre}-F${i}-A${j}`,
              tipo: TipoAsiento.NORMAL,
              fila,
            }),
          );
        }
        await queryRunner.manager.save(asientos);
        totalAsientosGenerados += asientos.length;
      }

      estadio.capacidadTotal = (estadio.capacidadTotal || 0) + totalAsientosGenerados;
      await queryRunner.manager.save(estadio);

      await queryRunner.commitTransaction();
      return {
        message: 'Estructura física generada con éxito',
        filasGeneradas: dto.totalFilas,
        asientosGenerados: totalAsientosGenerados,
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}
