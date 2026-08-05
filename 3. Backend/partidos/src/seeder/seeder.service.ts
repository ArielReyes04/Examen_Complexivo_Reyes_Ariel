import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Estadio } from '../estadio/entities/estadio.entity';
import { Localidad, TipoLocalidad } from '../localidad/entities/localidad.entity';
import { Subseccion } from '../subseccion/entities/subseccion.entity';
import { Fila } from '../fila/entities/fila.entity';
import { Asiento, TipoAsiento } from '../asiento/entities/asiento.entity';
import { Evento } from '../evento/entities/evento.entity';
import { PrecioLocalidad } from '../evento/entities/precio-localidad.entity';
import { AsientoEvento, EstadoAsientoEvento } from '../evento/entities/asiento-evento.entity';

/**
 * Estructura del estadio alineada con el mapa SVG del frontend.
 *
 * El mapa SVG tiene 4 zonas con 4 tiers (anillos) cada una.
 * Cada zona corresponde a una Localidad:
 *   Norte  → General   (tiers: 3+4+6+8 = 21 bloques)
 *   Este   → Tribunas  (tiers: 3+4+6+8 = 21 bloques)
 *   Sur    → Preferencia (tiers: 3+4+6+8 = 21 bloques)
 *   Oeste  → Palcos    (tiers: 3+4+6+8 = 21 bloques)
 *
 * En el seeder se crean subsecciones que corresponden a cada tier/bloque
 * del mapa, con 5 filas y 10 asientos c/u para un total representativo.
 */

interface ZonaConfig {
  nombre: string;
  tipo: TipoLocalidad;
  multiplicador: number;
  zonaId: string;
  color: string;
  subsecciones: string[];
}

const ZONAS_ESTADIO: ZonaConfig[] = [
  { nombre: 'General',     tipo: TipoLocalidad.GENERAL, multiplicador: 1.0, zonaId: 'norte', color: 'bg-slate-500', subsecciones: [] },
  { nombre: 'Tribunas',    tipo: TipoLocalidad.TRIBUNA, multiplicador: 1.5, zonaId: 'este',  color: 'bg-cyan-500',  subsecciones: [] },
  { nombre: 'Preferencia', tipo: TipoLocalidad.TRIBUNA, multiplicador: 1.8, zonaId: 'sur',   color: 'bg-emerald-500', subsecciones: [] },
  { nombre: 'Palcos',      tipo: TipoLocalidad.VIP,     multiplicador: 3.0, zonaId: 'oeste', color: 'bg-indigo-500',  subsecciones: [] },
];

@Injectable()
export class SeederService implements OnModuleInit {
  private readonly logger = new Logger(SeederService.name);

  constructor(
    @InjectRepository(Estadio) private readonly estadioRepo: Repository<Estadio>,
    @InjectRepository(Localidad) private readonly localidadRepo: Repository<Localidad>,
    @InjectRepository(Subseccion) private readonly subseccionRepo: Repository<Subseccion>,
    @InjectRepository(Fila) private readonly filaRepo: Repository<Fila>,
    @InjectRepository(Asiento) private readonly asientoRepo: Repository<Asiento>,
    @InjectRepository(Evento) private readonly eventoRepo: Repository<Evento>,
    @InjectRepository(PrecioLocalidad) private readonly precioRepo: Repository<PrecioLocalidad>,
    @InjectRepository(AsientoEvento) private readonly asientoEventoRepo: Repository<AsientoEvento>,
    private readonly dataSource: DataSource,
  ) {}

  onModuleInit() {
    // Ejecutar el seeder en segundo plano para no bloquear el inicio del microservicio
    setTimeout(() => {
      this.runSeeder().catch(e => this.logger.error('Error en el seeder asíncrono:', e));
    }, 1000);
  }

  private async runSeeder() {
    // Capacidad calculada: 84 bloques * 8 filas * 12 asientos = 8064 asientos
    const NUEVA_CAPACIDAD_TOTAL = 8064; // (480 + 1200 + 2700 + 5040) * 4 zonas

    const estadioExistente = await this.estadioRepo.findOne({
      where: { nombre: 'Estadio Rodrigo Paz Delgado' },
    });

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();

    if (estadioExistente) {
      if (Number(estadioExistente.capacidadTotal) === NUEVA_CAPACIDAD_TOTAL) {
        this.logger.log('✅ Estadio ya inicializado con la capacidad correcta. Omitiendo seeder.');
        await queryRunner.release();
        return;
      } else {
        this.logger.log(`♻️ La capacidad actual (${estadioExistente.capacidadTotal}) no coincide con la nueva (${NUEVA_CAPACIDAD_TOTAL}). Limpiando base de datos...`);
        await queryRunner.query('SET FOREIGN_KEY_CHECKS = 0;');
        await queryRunner.query('TRUNCATE TABLE asientos_evento;');
        await queryRunner.query('TRUNCATE TABLE precios_localidad;');
        await queryRunner.query('TRUNCATE TABLE eventos;');
        await queryRunner.query('TRUNCATE TABLE asientos;');
        await queryRunner.query('TRUNCATE TABLE filas;');
        await queryRunner.query('TRUNCATE TABLE subsecciones;');
        await queryRunner.query('TRUNCATE TABLE localidades;');
        await queryRunner.query('TRUNCATE TABLE estadios;');
        await queryRunner.query('SET FOREIGN_KEY_CHECKS = 1;');
      }
    }

    this.logger.log('🌱 Iniciando Seeder del Estadio con estructura alineada al mapa del frontend (~37k asientos)...');
    await queryRunner.startTransaction();

    try {
      // ── 1. Estadio ──────────────────────────────────────────────────────────
      const estadio = queryRunner.manager.create(Estadio, {
        nombre: 'Estadio Rodrigo Paz Delgado',
        ubicacion: 'Quito, Ecuador',
        capacidadTotal: NUEVA_CAPACIDAD_TOTAL,
      });
      await queryRunner.manager.save(estadio);

      // ── 2. Localidades, Subsecciones, Filas y Asientos ──────────────────────
      const localidadesGuardadas: Record<string, Localidad> = {};
      const todosLosAsientos: Partial<Asiento>[] = [];

      for (const zona of ZONAS_ESTADIO) {
        const localidad = queryRunner.manager.create(Localidad, {
          nombre: zona.nombre,
          tipo: zona.tipo,
          color: zona.color,
          estadio,
        });
        await queryRunner.manager.save(localidad);
        localidadesGuardadas[zona.nombre] = localidad;

        // Generar subsecciones basadas en el número de bloques por tier del SVG
        for (let ti = 0; ti < 4; ti++) {
          const numBlocks = ti === 0 ? 3 : ti === 1 ? 4 : ti === 2 ? 6 : 8;
          const filaNombres = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
          const asientosPorFila = 12;
          
          for (let i = 0; i < numBlocks; i++) {
            const blockCode = `B-${zona.zonaId}-${ti + 1}0${i + 1}`; // e.g. B-norte-101
            
            const subseccion = queryRunner.manager.create(Subseccion, {
              nombre: `${zona.nombre} - Bloque ${ti + 1}0${i + 1}`,
              codigo: blockCode,
              localidad,
            });
            await queryRunner.manager.save(subseccion);

            // Filas
            for (let fIdx = 0; fIdx < filaNombres.length; fIdx++) {
              const nombreFila = filaNombres[fIdx];
              const fila = queryRunner.manager.create(Fila, {
                nombre: `Fila ${nombreFila}`,
                orden: fIdx + 1,
                subseccion,
              });
              await queryRunner.manager.save(fila);

              // Acumular asientos para un insert masivo
              for (let a = 1; a <= asientosPorFila; a++) {
                todosLosAsientos.push({
                  numero: `${a}`,
                  codigo: `${blockCode}-${nombreFila}-${a}`,
                  tipo: TipoAsiento.NORMAL,
                  fila,
                });
              }
            }
          }
        }
      }

      this.logger.log(`⏳ Insertando ${todosLosAsientos.length} asientos en la base de datos...`);
      // Insertar asientos en chunks de 5000 para no saturar la memoria
      const chunkSize = 5000;
      for (let i = 0; i < todosLosAsientos.length; i += chunkSize) {
        const chunk = todosLosAsientos.slice(i, i + chunkSize);
        await queryRunner.manager.insert(Asiento, chunk);
      }
      
      // Recuperar los IDs de los asientos insertados para los eventos
      const asientosInsertados = await queryRunner.manager.find(Asiento, { select: { id: true } });

      // ── 3. Eventos ──────────────────────────────────────────────────────────
      const eventosData = [
        {
          nombre: 'LDU Quito vs. Barcelona SC',
          descripcion: 'El superclásico del fútbol ecuatoriano en Quito.',
          fechaHora: new Date('2026-08-15T19:00:00.000Z'),
          precioBase: 25.00,
          imagenUrl: 'https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=800&q=80',
        },
        {
          nombre: 'El Nacional vs. Independiente del Valle',
          descripcion: 'Encuentro estelar por el liderazgo de la LigaPro.',
          fechaHora: new Date('2026-08-20T16:00:00.000Z'),
          precioBase: 15.00,
          imagenUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQFsqqgjLR3DuBRIVOCUaDBzIPOTjuRTj-CwXmNaqR1xYQwzr3e-u0DySQ&s=10',
        },
        {
          nombre: 'Emelec vs. Aucas',
          descripcion: 'Duelo vibrante de alto nivel en el Estadio Rodrigo Paz Delgado.',
          fechaHora: new Date('2026-08-25T18:00:00.000Z'),
          precioBase: 20.00,
          imagenUrl: 'https://www.eluniverso.com/resizer/v2/5D7S46N6YFA2PEEKUJ6YOZXDHY.jpg?auth=34f999dc6a75e31b51f36a5c9c662d61809a347240bb9fd1deab9e93caff9b39&width=876&height=670&quality=75&smart=true',
        },
      ];

      for (const evData of eventosData) {
        const evento = queryRunner.manager.create(Evento, {
          nombre: evData.nombre,
          descripcion: evData.descripcion,
          fechaHora: evData.fechaHora,
          precioBase: evData.precioBase,
          imagenUrl: evData.imagenUrl,
          estadio,
        });
        await queryRunner.manager.save(evento);

        // Precios por localidad
        for (const zona of ZONAS_ESTADIO) {
          const loc = localidadesGuardadas[zona.nombre];
          await queryRunner.manager.save(
            queryRunner.manager.create(PrecioLocalidad, {
              evento,
              localidad: loc,
              precio: evData.precioBase * zona.multiplicador,
            }),
          );
        }

        // Estados de asientos
        const asientosEventoBatch: Partial<AsientoEvento>[] = [];
        asientosInsertados.forEach((ast, idx) => {
          let estado = EstadoAsientoEvento.DISPONIBLE;
          if (idx % 13 === 0) estado = EstadoAsientoEvento.VENDIDO;
          else if (idx % 19 === 0) estado = EstadoAsientoEvento.RESERVADO;
          asientosEventoBatch.push({
            evento,
            asiento: ast,
            estado,
          });
        });
        
        this.logger.log(`⏳ Insertando ${asientosEventoBatch.length} estados de asientos para evento ${evData.nombre}...`);
        for (let i = 0; i < asientosEventoBatch.length; i += chunkSize) {
          const chunk = asientosEventoBatch.slice(i, i + chunkSize);
          await queryRunner.manager.insert(AsientoEvento, chunk);
        }
      }

      await queryRunner.commitTransaction();
      this.logger.log(
        `✅ Seeder completado: ${NUEVA_CAPACIDAD_TOTAL} asientos · 4 localidades · ${eventosData.length} eventos`,
      );
    } catch (error) {
      await queryRunner.rollbackTransaction();
      this.logger.error('❌ Error en el Seeder:', error);
    } finally {
      await queryRunner.release();
    }
  }
}
