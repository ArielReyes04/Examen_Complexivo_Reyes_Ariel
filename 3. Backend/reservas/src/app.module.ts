import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { ReservationsModule } from './reservations/reservations.module';
import { EventosClientModule } from './eventos-client/eventos-client.module';
import { Reservation } from '../entities/reservation.entity';
import { Boleto } from '../entities/boleto.entity';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get('DB_HOST'),
        port: +config.get('DB_PORT'),
        username: config.get('DB_USER'),
        password: config.get('DB_PASSWORD'),
        database: config.get('DB_NAME'),
        entities: [Reservation, Boleto, __dirname + '/**/*.entity{.ts,.js}'],
        synchronize: true, // solo desarrollo
        logging: true,
      }),
    }),
    AuthModule,
    EventosClientModule,
    ReservationsModule,
  ],
})
export class AppModule {}