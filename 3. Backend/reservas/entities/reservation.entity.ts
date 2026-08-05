import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { ReservationStatus } from '../enums/reservation-status.enum';
import { Boleto } from './boleto.entity';

@Entity('reservations')
export class Reservation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', name: 'evento_id' })
  eventoId: string;

  @Column({ type: 'uuid', name: 'usuario_id' })
  usuarioId: string;

  // Almacenamos los IDs de los asientos como array (PostgreSQL lo soporta nativamente)
  @Column('uuid', { array: true, name: 'asiento_ids' })
  asientoIds: string[];

  @Column({
    type: 'enum',
    enum: ReservationStatus,
    default: ReservationStatus.PENDING,
  })
  estado: ReservationStatus;

  @Column({ type: 'timestamp', nullable: true, name: 'expira_en' })
  expiraEn?: Date | null;

  @CreateDateColumn({ name: 'fecha_reserva' })
  fechaReserva: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToMany(() => Boleto, (boleto) => boleto.reserva, { cascade: true })
  boletos: Boleto[];
}