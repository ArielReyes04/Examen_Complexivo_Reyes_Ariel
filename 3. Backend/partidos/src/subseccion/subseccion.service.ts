import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Subseccion } from './entities/subseccion.entity';

@Injectable()
export class SubseccionService {
  constructor(
    @InjectRepository(Subseccion)
    private readonly subseccionRepository: Repository<Subseccion>,
  ) {}

  async create(data: Partial<Subseccion>): Promise<Subseccion> {
    const subseccion = this.subseccionRepository.create(data);
    return this.subseccionRepository.save(subseccion);
  }

  async findAll(): Promise<Subseccion[]> {
    return this.subseccionRepository.find({ relations: { localidad: true, filas: true } });
  }

  async findOne(id: string): Promise<Subseccion> {
    const subseccion = await this.subseccionRepository.findOne({
      where: { id },
      relations: { localidad: true, filas: { asientos: true } },
    });
    if (!subseccion) {
      throw new NotFoundException(`Subsección con ID ${id} no encontrada`);
    }
    return subseccion;
  }

  async update(id: string, data: Partial<Subseccion>): Promise<Subseccion> {
    const subseccion = await this.findOne(id);
    Object.assign(subseccion, data);
    return this.subseccionRepository.save(subseccion);
  }

  async remove(id: string): Promise<void> {
    const subseccion = await this.findOne(id);
    await this.subseccionRepository.remove(subseccion);
  }
}
