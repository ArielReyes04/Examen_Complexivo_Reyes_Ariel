import { Column, Entity, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { Evento } from './evento.entity';
import { Localidad } from '../../localidad/entities/localidad.entity';

@Entity('precios_localidad')
@Unique(['evento', 'localidad'])
export class PrecioLocalidad {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: false })
  precio!: number;

  @ManyToOne(() => Evento, (evento) => evento.preciosLocalidad, { onDelete: 'CASCADE' })
  evento!: Evento;

  @ManyToOne(() => Localidad, (localidad) => localidad.preciosEvento, { onDelete: 'CASCADE' })
  localidad!: Localidad;
}
