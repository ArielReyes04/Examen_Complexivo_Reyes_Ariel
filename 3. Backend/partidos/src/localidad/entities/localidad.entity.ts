import { Column, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Estadio } from '../../estadio/entities/estadio.entity';
import { Subseccion } from '../../subseccion/entities/subseccion.entity';
import { PrecioLocalidad } from '../../evento/entities/precio-localidad.entity';

export enum TipoLocalidad {
  VIP = 'VIP',
  PALCO = 'PALCO',
  TRIBUNA = 'TRIBUNA',
  GENERAL = 'GENERAL',
}

@Entity('localidades')
export class Localidad {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 150, nullable: false })
  nombre!: string;

  @Column({ type: 'enum', enum: TipoLocalidad, default: TipoLocalidad.GENERAL })
  tipo!: TipoLocalidad;

  @Column({ type: 'varchar', length: 50, nullable: true })
  color?: string;

  @ManyToOne(() => Estadio, (estadio) => estadio.localidades, { onDelete: 'CASCADE' })
  estadio!: Estadio;

  @OneToMany(() => Subseccion, (subseccion) => subseccion.localidad, { cascade: true })
  subsecciones!: Subseccion[];

  @OneToMany(() => PrecioLocalidad, (precio) => precio.localidad)
  preciosEvento!: PrecioLocalidad[];
}
