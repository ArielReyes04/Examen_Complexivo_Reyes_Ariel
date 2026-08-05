import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventoModule } from './evento/evento.module';
import { EstadioModule } from './estadio/estadio.module';
import { LocalidadModule } from './localidad/localidad.module';
import { SubseccionModule } from './subseccion/subseccion.module';
import { FilaModule } from './fila/fila.module';
import { AsientoModule } from './asiento/asiento.module';
import { AuthModule } from './auth/auth.module';
import { UploadModule } from './upload/upload.module';
import { SeederModule } from './seeder/seeder.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql',
        host: config.get('DB_HOST'),
        port: +config.get('DB_PORT'),
        username: config.get('DB_USER'),
        password: config.get('DB_PASSWORD'),
        database: config.get('DB_NAME'),
        entities: [__dirname + '/**/*.entity{.ts,.js}'],
        synchronize: true, // solo desarrollo
        logging: false,
      }),
    }),
    EventoModule,
    EstadioModule,
    LocalidadModule,
    SubseccionModule,
    FilaModule,
    AsientoModule,
    AuthModule,
    UploadModule,
    SeederModule,
  ],
})
export class AppModule {}
