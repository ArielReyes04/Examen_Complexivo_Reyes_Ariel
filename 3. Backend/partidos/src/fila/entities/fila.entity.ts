import { Column, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Subseccion } from '../../subseccion/entities/subseccion.entity';
import { Asiento } from '../../asiento/entities/asiento.entity';

@Entity('filas')
export class Fila {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 50, nullable: false })
  nombre!: string;

  @Column({ type: 'int', default: 0 })
  orden!: number;

  @ManyToOne(() => Subseccion, (subseccion) => subseccion.filas, { onDelete: 'CASCADE' })
  subseccion!: Subseccion;

  @OneToMany(() => Asiento, (asiento) => asiento.fila, { cascade: true })
  asientos!: Asiento[];
}
