import { Column, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Estadio } from '../../estadio/entities/estadio.entity';
import { PrecioLocalidad } from './precio-localidad.entity';
import { AsientoEvento } from './asiento-evento.entity';

@Entity('eventos')
export class Evento {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 255, nullable: false })
  nombre!: string;

  @Column({ type: 'text', nullable: true })
  descripcion!: string;

  @Column({ type: 'timestamp', nullable: false })
  fechaHora!: Date;

  @Column({ type: 'text', nullable: true })
  imagenUrl!: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0.0 })
  precioBase!: number;

  @ManyToOne(() => Estadio, (estadio: Estadio) => estadio.eventos, { onDelete: 'RESTRICT' })
  estadio!: Estadio;

  @OneToMany(() => PrecioLocalidad, (precio: PrecioLocalidad) => precio.evento, { cascade: true })
  preciosLocalidad!: PrecioLocalidad[];

  @OneToMany(() => AsientoEvento, (asientoEvento: AsientoEvento) => asientoEvento.evento)
  asientosEvento!: AsientoEvento[];
}
