import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Asiento } from './entities/asiento.entity';

@Injectable()
export class AsientoService {
  constructor(
    @InjectRepository(Asiento)
    private readonly asientoRepository: Repository<Asiento>,
  ) {}

  async create(data: Partial<Asiento>): Promise<Asiento> {
    const asiento = this.asientoRepository.create(data);
    return this.asientoRepository.save(asiento);
  }

  async findAll(): Promise<Asiento[]> {
    return this.asientoRepository.find({ relations: { fila: true } });
  }

  async findOne(id: string): Promise<Asiento> {
    const asiento = await this.asientoRepository.findOne({
      where: { id },
      relations: { fila: true },
    });
    if (!asiento) {
      throw new NotFoundException(`Asiento con ID ${id} no encontrado`);
    }
    return asiento;
  }

  async update(id: string, data: Partial<Asiento>): Promise<Asiento> {
    const asiento = await this.findOne(id);
    Object.assign(asiento, data);
    return this.asientoRepository.save(asiento);
  }

  async remove(id: string): Promise<void> {
    const asiento = await this.findOne(id);
    await this.asientoRepository.remove(asiento);
  }
}
