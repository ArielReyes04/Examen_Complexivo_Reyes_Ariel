import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Reservation } from './reservation.entity';
import { BoletoStatus } from '../enums/boleto-status.enum';

@Entity('boletos')
export class Boleto {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', name: 'reserva_id' })
  reservaId: string;

  @ManyToOne(() => Reservation, (reservation) => reservation.boletos, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'reserva_id' })
  reserva: Reservation;

  @Column({ type: 'uuid', name: 'evento_id' })
  eventoId: string;

  @Column({ type: 'uuid', name: 'usuario_id' })
  usuarioId: string;

  @Column({ type: 'varchar', name: 'asiento_id' })
  asientoId: string;

  @Column({ type: 'varchar', unique: true, name: 'codigo_unico' })
  codigoUnico: string;

  @Column({ type: 'text', name: 'qr_data' })
  qrData: string;

  @Column({ type: 'text', nullable: true, name: 'qr_code' })
  qrCode?: string;

  @Column({ type: 'numeric', precision: 10, scale: 2, default: 0 })
  precio: number;

  @Column({
    type: 'enum',
    enum: BoletoStatus,
    default: BoletoStatus.ACTIVO,
  })
  estado: BoletoStatus;

  @CreateDateColumn({ name: 'fecha_emision' })
  fechaEmision: Date;
}
