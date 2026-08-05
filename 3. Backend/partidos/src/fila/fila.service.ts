import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Fila } from './entities/fila.entity';

@Injectable()
export class FilaService {
  constructor(
    @InjectRepository(Fila)
    private readonly filaRepository: Repository<Fila>,
  ) {}

  async create(data: Partial<Fila>): Promise<Fila> {
    const fila = this.filaRepository.create(data);
    return this.filaRepository.save(fila);
  }

  async findAll(): Promise<Fila[]> {
    return this.filaRepository.find({ relations: { subseccion: true, asientos: true } });
  }

  async findOne(id: string): Promise<Fila> {
    const fila = await this.filaRepository.findOne({
      where: { id },
      relations: { subseccion: true, asientos: true },
    });
    if (!fila) {
      throw new NotFoundException(`Fila con ID ${id} no encontrada`);
    }
    return fila;
  }

  async update(id: string, data: Partial<Fila>): Promise<Fila> {
    const fila = await this.findOne(id);
    Object.assign(fila, data);
    return this.filaRepository.save(fila);
  }

  async remove(id: string): Promise<void> {
    const fila = await this.findOne(id);
    await this.filaRepository.remove(fila);
  }
}
