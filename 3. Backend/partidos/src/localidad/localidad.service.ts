import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Localidad } from './entities/localidad.entity';

@Injectable()
export class LocalidadService {
  constructor(
    @InjectRepository(Localidad)
    private readonly localidadRepository: Repository<Localidad>,
  ) {}

  async create(data: Partial<Localidad>): Promise<Localidad> {
    const localidad = this.localidadRepository.create(data);
    return this.localidadRepository.save(localidad);
  }

  async findAll(): Promise<Localidad[]> {
    return this.localidadRepository.find({ relations: { estadio: true, subsecciones: true } });
  }

  async findOne(id: string): Promise<Localidad> {
    const localidad = await this.localidadRepository.findOne({
      where: { id },
      relations: { estadio: true, subsecciones: { filas: true } },
    });
    if (!localidad) {
      throw new NotFoundException(`Localidad con ID ${id} no encontrada`);
    }
    return localidad;
  }

  async update(id: string, data: Partial<Localidad>): Promise<Localidad> {
    const localidad = await this.findOne(id);
    Object.assign(localidad, data);
    return this.localidadRepository.save(localidad);
  }

  async remove(id: string): Promise<void> {
    const localidad = await this.findOne(id);
    await this.localidadRepository.remove(localidad);
  }
}
