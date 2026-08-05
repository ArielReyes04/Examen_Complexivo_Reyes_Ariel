import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Localidad } from '../../localidad/entities/localidad.entity';
import { Evento } from '../../evento/entities/evento.entity';

@Entity('estadios')
export class Estadio {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 255, nullable: false })
  nombre!: string;

  @Column({ length: 255, nullable: true })
  ubicacion!: string;

  @Column({ type: 'int', default: 0 })
  capacidadTotal!: number;

  @OneToMany(() => Localidad, (localidad) => localidad.estadio, { cascade: true })
  localidades!: Localidad[];

  @OneToMany(() => Evento, (evento) => evento.estadio)
  eventos!: Evento[];
}
