import {
  AsignacionCuadrante,
  CatalogoTurno,
  Empleado,
  NovedadMedicaPermiso,
  TotalesNominaMensual,
  CalendarioFestivo
} from '../models';
import { Op } from 'sequelize';
import { CoberturaService } from './cobertura.service';

let cacheFestivos: Set<string> | null = null;

const cargarFestivos = async (): Promise<Set<string>> => {
  if (cacheFestivos) return cacheFestivos;
  const rows = await CalendarioFestivo.findAll();
  cacheFestivos = new Set(
    rows.map((f) => {
      const d = f.fecha instanceof Date ? f.fecha : new Date(f.fecha);
      return d.toISOString().slice(0, 10);
    })
  );
  return cacheFestivos;
};

const fechaKey = (fecha: Date) => fecha.toISOString().slice(0, 10);

/**
 * MOTOR DE CÁLCULO DE NÓMINA - GRUPO IMPERIO
 * Implementa la lógica matemática exacta para:
 * - Horas Ordinarias Diurnas (06:00 a 21:00)
 * - Recargo Nocturno (21:00 a 06:00)
 * - Horas Dominicales
 * - Transición de Fechas
 */

interface HoraCalculada {
  diurnasOrdinarias: number;
  nocturnasOrdinarias: number;
  diurnlasDominicales: number;
  nocturasDominicales: number;
  extras: number;
}

// Horarios legales en Colombia
const HORA_INICIO_DIURNO = 6; // 06:00
const HORA_FIN_DIURNO_LEGAL = 21; // 21:00
const HORA_INICIO_NOCTURNO_LEGAL = 21; // 21:00
const HORA_FIN_NOCTURNO_LEGAL = 6; // 06:00 (día siguiente)
const HORAS_BASE_MES = Number(process.env.HORAS_BASE_MENSUALES || 192);

/**
 * Determina si una fecha es domingo o festivo nacional
 */
const esDomingoOFestivo = (fecha: Date, festivos: Set<string>): boolean => {
  if (fecha.getDay() === 0) return true;
  return festivos.has(fechaKey(fecha));
};

/**
 * Convierte hora string "HH:MM:SS" a minutos desde medianoche
 */
const horaAMinutos = (horaStr: string): number => {
  const [horas, minutos] = horaStr.split(':').map(Number);
  return horas * 60 + minutos;
};

/**
 * Calcula horas trabajadas en una celda del turno D (Día: 06:00-18:00)
 */
const calcularHorasTurnoD = (fecha: Date, festivos: Set<string>): HoraCalculada => {
  const horaInicio = 6 * 60; // 06:00 en minutos
  const horaFin = 18 * 60; // 18:00 en minutos
  const minutosTrabajados = horaFin - horaInicio; // 720 minutos = 12 horas

  // Todo dentro de rango diurno legal (6:00 - 21:00)
  const horasDiurnas = minutosTrabajados / 60;

  if (esDomingoOFestivo(fecha, festivos)) {
    return {
      diurnasOrdinarias: 0,
      nocturnasOrdinarias: 0,
      diurnlasDominicales: horasDiurnas,
      nocturasDominicales: 0,
      extras: 0
    };
  }

  return {
    diurnasOrdinarias: horasDiurnas,
    nocturnasOrdinarias: 0,
    diurnlasDominicales: 0,
    nocturasDominicales: 0,
    extras: 0
  };
};

/**
 * Calcula horas trabajadas en una celda del turno N (Noche: 18:00-06:00+1)
 * CRÍTICO: Maneja transición de fechas correctamente
 */
const calcularHorasTurnoN = (fecha: Date, festivos: Set<string>): HoraCalculada => {
  const horaInicio = 18 * 60; // 18:00 en minutos
  const horaFin = 6 * 60 + 1440; // 06:00 del día siguiente (24*60 + 360)
  const minutosTrabajados = horaFin - horaInicio; // 720 minutos = 12 horas

  // División del turno nocturno:
  // - 18:00 a 21:00 = 3 horas (diurnas en horario legal)
  // - 21:00 a 06:00 = 9 horas (nocturnas en horario legal)

  const horasDiurnas = 3; // 18:00 a 21:00
  const horasNocturnas = 9; // 21:00 a 06:00

  // Verificar si el día de INICIO o el día siguiente (para la madrugada) es domingo/festivo
  const fechaSiguiente = new Date(fecha);
  fechaSiguiente.setDate(fechaSiguiente.getDate() + 1);

  const diaActualEsFestivo = esDomingoOFestivo(fecha, festivos);
  const diaSiguienteEsFestivo = esDomingoOFestivo(fechaSiguiente, festivos);

  if (diaActualEsFestivo) {
    return {
      diurnasOrdinarias: 0,
      nocturnasOrdinarias: 0,
      diurnlasDominicales: horasDiurnas,
      nocturasDominicales: horasNocturnas,
      extras: 0
    };
  }

  if (diaSiguienteEsFestivo) {
    // Las horas nocturnas (21:00 a 06:00 en día siguiente) caen en festivo
    return {
      diurnasOrdinarias: horasDiurnas,
      nocturnasOrdinarias: 0,
      diurnlasDominicales: 0,
      nocturasDominicales: horasNocturnas,
      extras: 0
    };
  }

  return {
    diurnasOrdinarias: horasDiurnas,
    nocturnasOrdinarias: horasNocturnas,
    diurnlasDominicales: 0,
    nocturasDominicales: 0,
    extras: 0
  };
};

/**
 * Servicio de cálculo de nómina
 */
export class CalculoNominaService {
  /**
   * Calcula el total de horas por empleado en un período mensual
   */
  static async calcularHorasMensuales(
    empleadoId: number,
    anioMes: string, // Formato: "2024-01"
    opts?: { soloPublicado?: boolean }
  ): Promise<HoraCalculada> {
    const [anio, mes] = anioMes.split('-').map(Number);
    const soloPublicado = opts?.soloPublicado !== false;
    const festivos = await cargarFestivos();

    // Obtener primer y último día del mes
    const fechaInicio = new Date(anio, mes - 1, 1);
    const fechaFin = new Date(anio, mes, 0);

    const estadoFiltro = soloPublicado
      ? 'Publicado'
      : { [Op.in]: ['Borrador', 'Publicado'] as const };

    // Obtener asignaciones del empleado en el mes
    const asignaciones = await AsignacionCuadrante.findAll({
      where: {
        empleado_id: empleadoId,
        fecha: {
          [Op.between]: [fechaInicio, fechaFin]
        },
        estado_cuadrante: estadoFiltro
      },
      include: [
        {
          model: CatalogoTurno,
          required: true
        }
      ]
    });

    let totales: HoraCalculada = {
      diurnasOrdinarias: 0,
      nocturnasOrdinarias: 0,
      diurnlasDominicales: 0,
      nocturasDominicales: 0,
      extras: 0
    };

    // Procesar cada asignación
    for (const asignacion of asignaciones) {
      const turno = (asignacion as any).CatalogoTurno;
      let horasDelTurno: HoraCalculada;

      const fechaAsig =
        asignacion.fecha instanceof Date ? asignacion.fecha : new Date(asignacion.fecha);

      if (turno.codigo === 'D') {
        horasDelTurno = calcularHorasTurnoD(fechaAsig, festivos);
      } else if (turno.codigo === 'N') {
        horasDelTurno = calcularHorasTurnoN(fechaAsig, festivos);
      } else {
        // Turno 'L' (Libre) - 0 horas
        horasDelTurno = {
          diurnasOrdinarias: 0,
          nocturnasOrdinarias: 0,
          diurnlasDominicales: 0,
          nocturasDominicales: 0,
          extras: 0
        };
      }

      // Sumar a totales
      totales.diurnasOrdinarias += horasDelTurno.diurnasOrdinarias;
      totales.nocturnasOrdinarias += horasDelTurno.nocturnasOrdinarias;
      totales.diurnlasDominicales += horasDelTurno.diurnlasDominicales;
      totales.nocturasDominicales += horasDelTurno.nocturasDominicales;
      totales.extras += horasDelTurno.extras;
    }

    // Procesar novedades (incapacidades, permisos)
    const novedades = await NovedadMedicaPermiso.findAll({
      where: {
        empleado_id: empleadoId,
        fecha_inicio: {
          [Op.lte]: fechaFin
        },
        fecha_fin: {
          [Op.gte]: fechaInicio
        },
        estado: 'Aprobada'
      }
    });

    let horasIncapacidad = 0;
    let horasPermisoNoRemunerado = 0;

    for (const novedad of novedades) {
      const fechaNovedadInicio = new Date(Math.max(
        fechaInicio.getTime(),
        novedad.fecha_inicio.getTime()
      ));
      const fechaNovedadFin = new Date(Math.min(
        fechaFin.getTime(),
        novedad.fecha_fin.getTime()
      ));

      const diasNovedad = Math.ceil(
        (fechaNovedadFin.getTime() - fechaNovedadInicio.getTime()) / (1000 * 60 * 60 * 24)
      ) + 1;

      if (novedad.tipo_novedad === 'Incapacidad') {
        horasIncapacidad += diasNovedad * 8; // Asume 8 horas diarias
      } else if (novedad.tipo_novedad === 'Permiso No Remunerado') {
        horasPermisoNoRemunerado += diasNovedad * 8;
      }
    }

    const totalTrabajadas =
      totales.diurnasOrdinarias +
      totales.nocturnasOrdinarias +
      totales.diurnlasDominicales +
      totales.nocturasDominicales;
    const horasExtras = Math.max(0, totalTrabajadas - HORAS_BASE_MES);

    return {
      ...totales,
      extras: parseFloat(horasExtras.toFixed(2))
    };
  }

  /**
   * Genera/actualiza registro de nómina mensual en BD
   */
  static async generarNominaMensual(empleadoId: number, anioMes: string): Promise<void> {
    const horas = await this.calcularHorasMensuales(empleadoId, anioMes);

    const [anio, mes] = anioMes.split('-').map(Number);
    const fechaInicio = new Date(anio, mes - 1, 1);
    const fechaFin = new Date(anio, mes, 0);

    const turnoLibre = await CatalogoTurno.findOne({ where: { codigo: 'L' } });

    const diasLibres = await AsignacionCuadrante.count({
      where: {
        empleado_id: empleadoId,
        fecha: {
          [Op.between]: [fechaInicio, fechaFin]
        },
        turno_id: turnoLibre?.id ?? 0,
        estado_cuadrante: 'Publicado'
      }
    });

    // Actualizar o crear registro de nómina
    const nominaData = {
      total_horas_diurnas_ordinarias: parseFloat(horas.diurnasOrdinarias.toFixed(2)),
      total_horas_nocturnas_ordinarias: parseFloat(horas.nocturnasOrdinarias.toFixed(2)),
      total_horas_dominicales_diurnas: parseFloat(horas.diurnlasDominicales.toFixed(2)),
      total_horas_dominicales_nocturnas: parseFloat(horas.nocturasDominicales.toFixed(2)),
      total_horas_extras: parseFloat(horas.extras.toFixed(2)),
      dias_libres: diasLibres
    };

    await TotalesNominaMensual.findOrCreate({
      where: {
        empleado_id: empleadoId,
        anio_mes: anioMes
      },
      defaults: nominaData
    }).then(([record]) => {
      record.update(nominaData);
    });
  }

  /**
   * Valida que no haya fatiga: turno D inmediatamente después de turno N sin L intermedio
   */
  static async validarFatiga(empleadoId: number, fecha: Date, turnoId: number): Promise<boolean> {
    const fechaAnterior = new Date(fecha);
    fechaAnterior.setDate(fechaAnterior.getDate() - 1);

    const asignacionAnterior = await AsignacionCuadrante.findOne({
      where: {
        empleado_id: empleadoId,
        fecha: fechaAnterior,
        estado_cuadrante: { [Op.in]: ['Borrador', 'Publicado'] }
      },
      include: [{ model: CatalogoTurno }]
    });

    if (!asignacionAnterior) return true; // Sin asignación anterior = válido

    // Obtener turno actual
    const turnoActual = await CatalogoTurno.findByPk(turnoId);
    if (!turnoActual) return true;

    const turnoAnterior = (asignacionAnterior as any).CatalogoTurno?.codigo;
    const codigoActual = turnoActual.codigo;

    // Regla: D después de N sin L = inválido
    if (turnoAnterior === 'N' && codigoActual === 'D') {
      return false;
    }

    return true;
  }

  /**
   * Valida cobertura 24/7 en un puesto
   */
  static async validarCobertura24h(puestoId: number, fecha: Date): Promise<boolean> {
    const { tieneDia, tieneNoche } = await CoberturaService.analizarDia(puestoId, fecha, false);
    return tieneDia && tieneNoche;
  }

  static async nominaMesCompleta(anio: number, mes: number, soloPublicado = false) {
    const anioMes = `${anio}-${String(mes).padStart(2, '0')}`;
    const empleados = await Empleado.findAll({ where: { estado: 'Activo' } });
    const resultado = [];

    for (const emp of empleados) {
      const horas = await this.calcularHorasMensuales(emp.id, anioMes, {
        soloPublicado
      });
      const totalTrabajadas =
        horas.diurnasOrdinarias +
        horas.nocturnasOrdinarias +
        horas.diurnlasDominicales +
        horas.nocturasDominicales;

      resultado.push({
        empleado_id: emp.id,
        nombre: emp.nombre,
        rol: emp.rol,
        anio_mes: anioMes,
        ...horas,
        total_horas_trabajadas: parseFloat(totalTrabajadas.toFixed(2))
      });
    }

    return resultado;
  }
}
