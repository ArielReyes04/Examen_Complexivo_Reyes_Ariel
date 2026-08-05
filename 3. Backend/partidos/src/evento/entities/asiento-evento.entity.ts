import { Column, Entity, ManyToOne, PrimaryGeneratedColumn, Unique, Index } from 'typeorm';
import { Evento } from './evento.entity';
import { Asiento } from '../../asiento/entities/asiento.entity';

export enum EstadoAsientoEvento {
  DISPONIBLE = 'DISPONIBLE',
  RESERVADO = 'RESERVADO',
  VENDIDO = 'VENDIDO',
  BLOQUEADO = 'BLOQUEADO',
}

@Entity('asientos_evento')
@Unique(['evento', 'asiento'])
@Index(['evento', 'estado'])
export class AsientoEvento {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Evento, (evento) => evento.asientosEvento, { onDelete: 'CASCADE' })
  evento!: Evento;

  @ManyToOne(() => Asiento, (asiento) => asiento.estadosEvento, { onDelete: 'CASCADE' })
  asiento!: Asiento;

  @Column({
    type: 'enum',
    enum: EstadoAsientoEvento,
    default: EstadoAsientoEvento.DISPONIBLE,
  })
  estado!: EstadoAsientoEvento;

  @Column({ type: 'uuid', nullable: true })
  usuarioId?: string | null;

  @Column({ type: 'timestamp', nullable: true })
  reservaExpiraEn?: Date | null;
}
