import { Column, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Fila } from '../../fila/entities/fila.entity';
import type { AsientoEvento } from '../../evento/entities/asiento-evento.entity';

export enum TipoAsiento {
  NORMAL = 'NORMAL',
  PREFERENCIAL = 'PREFERENCIAL',
  DISCAPACIDAD = 'DISCAPACIDAD',
}

@Entity('asientos')
export class Asiento {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 20, nullable: false })
  numero!: string;

  @Column({ length: 100, nullable: true })
  codigo!: string;

  @Column({ type: 'enum', enum: TipoAsiento, default: TipoAsiento.NORMAL })
  tipo!: TipoAsiento;

  @ManyToOne(() => Fila, (fila) => fila.asientos, { onDelete: 'CASCADE' })
  fila!: Fila;

  @OneToMany('AsientoEvento', (asientoEvento: any) => asientoEvento.asiento)
  estadosEvento!: AsientoEvento[];
}
