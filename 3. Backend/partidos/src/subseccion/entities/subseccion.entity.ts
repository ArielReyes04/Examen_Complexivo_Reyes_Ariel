import { Column, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Localidad } from '../../localidad/entities/localidad.entity';
import { Fila } from '../../fila/entities/fila.entity';

@Entity('subsecciones')
export class Subseccion {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 100, nullable: false })
  nombre!: string;

  @Column({ length: 50, nullable: true })
  codigo!: string;

  @ManyToOne(() => Localidad, (localidad) => localidad.subsecciones, { onDelete: 'CASCADE' })
  localidad!: Localidad;

  @OneToMany(() => Fila, (fila) => fila.subseccion, { cascade: true })
  filas!: Fila[];
}
