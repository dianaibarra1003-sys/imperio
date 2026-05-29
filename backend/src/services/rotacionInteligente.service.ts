/**
 * Servicio de Rotación Inteligente
 * Genera automáticamente rotaciones complementarias para evitar conflictos
 * cuando un empleado ya tiene asignado su patrón
 */

import { Op } from 'sequelize';
import {
  AsignacionCuadrante,
  Empleado,
  CatalogoTurno,
  EmpleadoPuestoAutorizado
} from '../models';

interface TurnoAsignado {
  dia: number;
  turno: string;
}

export class RotacionInteligente {
  /**
   * Extrae el patrón de turnos de un empleado para un mes
   */
  static async extraerPatron(
    empleadoId: number,
    mes: number,
    anio: number
  ): Promise<TurnoAsignado[]> {
    // Obtener todos los días del mes
    const dias = new Date(anio, mes, 0).getDate();
    const result: TurnoAsignado[] = [];

    for (let dia = 1; dia <= dias; dia++) {
      const fechaInicio = new Date(anio, mes - 1, dia, 0, 0, 0);
      const fechaFin = new Date(anio, mes - 1, dia, 23, 59, 59);

      const asignacion = await AsignacionCuadrante.findOne({
        where: {
          empleado_id: empleadoId,
          fecha: { [Op.between]: [fechaInicio, fechaFin] },
        },
        include: [
          {
            association: 'catalogoTurno',
            attributes: ['codigo'],
          },
        ],
      });

      if (asignacion && (asignacion as any).catalogoTurno) {
        const codigoTurno = (asignacion as any).catalogoTurno.codigo;
        let turnoNombre = 'DESCANSO';
        if (codigoTurno === 'D') turnoNombre = 'DÍA';
        else if (codigoTurno === 'N') turnoNombre = 'NOCHE';

        result.push({
          dia,
          turno: turnoNombre,
        });
      }
    }

    return result;
  }

  /**
   * Genera rotaciones complementarias basadas en el patrón del primer empleado
   */
  static generarRotacionesComplementarias(
    patronOriginal: TurnoAsignado[],
    numEmpleados: number
  ): TurnoAsignado[][] {
    const turnos = ['DÍA', 'NOCHE', 'DESCANSO'];
    const rotaciones: TurnoAsignado[][] = [];

    // Primera rotación es la original
    rotaciones.push([...patronOriginal]);

    // Generar rotaciones rotadas para los demás empleados
    for (let i = 1; i < numEmpleados; i++) {
      const rotacionRotada = patronOriginal.map((item) => {
        const indexActual = turnos.indexOf(item.turno);
        const nuevoIndex = (indexActual + i) % turnos.length;
        return {
          dia: item.dia,
          turno: turnos[nuevoIndex],
        };
      });
      rotaciones.push(rotacionRotada);
    }

    return rotaciones;
  }

  /**
   * Verifica si puede asignar este turno sin conflictos
   */
  static async verificarSinConflictos(
    empleadoId: number,
    dia: number,
    turno: string,
    mes: number,
    anio: number
  ): Promise<boolean> {
    const fechaInicio = new Date(anio, mes - 1, dia, 0, 0, 0);
    const fechaFin = new Date(anio, mes - 1, dia, 23, 59, 59);

    // Obtener info del empleado
    const empleado = await Empleado.findByPk(empleadoId);
    if (!empleado) return false;

    // Mapeo de turno a código
    const turnoMap: { [key: string]: string } = {
      DÍA: 'D',
      NOCHE: 'N',
      DESCANSO: 'L',
    };
    const codigoTurno = turnoMap[turno];

    // SUPERVISORES
    if (empleado.rol === 'Supervisor') {
      const conflicto = await AsignacionCuadrante.count({
        where: {
          fecha: { [Op.between]: [fechaInicio, fechaFin] },
          empleado_id: { [Op.ne]: empleadoId },
          turno_id: {
            [Op.in]: (
              await CatalogoTurno.findAll({
                where: { codigo: codigoTurno },
                attributes: ['id'],
                raw: true,
              })
            ).map((t: any) => t.id),
          },
        },
        include: [
          {
            association: 'empleado',
            attributes: [],
            where: { rol: 'Supervisor' },
            required: true,
          },
        ],
      });
      return conflicto === 0;
    }

    // GUARDAS
    if (empleado.rol === 'Guarda') {
      const puestosAutorizados = await EmpleadoPuestoAutorizado.findAll({
        where: {
          empleado_id: empleadoId,
          estado: 'Autorizado',
        },
        attributes: ['puesto_id'],
        raw: true,
      });

      if (!puestosAutorizados || puestosAutorizados.length === 0) {
        return false;
      }

      const puestosIds = puestosAutorizados.map((p: any) => p.puesto_id);
      const turnoIds = (
        await CatalogoTurno.findAll({
          where: { codigo: codigoTurno },
          attributes: ['id'],
          raw: true,
        })
      ).map((t: any) => t.id);

      const conflicto = await AsignacionCuadrante.count({
        where: {
          fecha: { [Op.between]: [fechaInicio, fechaFin] },
          puesto_id: { [Op.in]: puestosIds },
          turno_id: { [Op.in]: turnoIds },
          empleado_id: { [Op.ne]: empleadoId },
        },
        include: [
          {
            association: 'empleado',
            attributes: [],
            where: { rol: 'Guarda' },
            required: true,
          },
        ],
      });

      return conflicto === 0;
    }

    return true;
  }

  /**
   * Asigna rotaciones automáticamente a múltiples empleados
   */
  static async asignarRotacionesAutomaticamente(
    empleados: number[],
    rotaciones: TurnoAsignado[][],
    mes: number,
    anio: number,
    puestoId: number,
    usuarioId: number
  ): Promise<{
    exitosos: number[];
    fallidos: Array<{ empleadoId: number; razon: string }>;
  }> {
    const exitosos: number[] = [];
    const fallidos: Array<{ empleadoId: number; razon: string }> = [];

    const turnoMap: { [key: string]: string } = {
      DÍA: 'D',
      NOCHE: 'N',
      DESCANSO: 'L',
    };

    // Obtener todos los turnos
    const turnos = await CatalogoTurno.findAll();
    const porCodigo: { [key: string]: number } = {};
    turnos.forEach((t) => {
      porCodigo[t.codigo] = t.id;
    });

    // Asignar cada rotación
    for (let i = 0; i < empleados.length; i++) {
      const empleadoId = empleados[i];
      const rotacion = rotaciones[i];

      try {
        for (const { dia, turno } of rotacion) {
          const fecha = new Date(anio, mes - 1, dia, 0, 0, 0);
          const fechaInicio = new Date(anio, mes - 1, dia, 0, 0, 0);
          const fechaFin = new Date(anio, mes - 1, dia, 23, 59, 59);

          const codigoTurno = turnoMap[turno];
          const turnoId = porCodigo[codigoTurno];

          // Buscar si existe
          const existente = await AsignacionCuadrante.findOne({
            where: {
              empleado_id: empleadoId,
              fecha: { [Op.between]: [fechaInicio, fechaFin] },
            },
          });

          if (existente) {
            existente.turno_id = turnoId;
            existente.puesto_id = puestoId;
            existente.usuario_modifico_id = usuarioId;
            await existente.save();
          } else {
            await AsignacionCuadrante.create({
              empleado_id: empleadoId,
              puesto_id: puestoId,
              fecha: fecha,
              turno_id: turnoId,
              usuario_modifico_id: usuarioId,
              estado_cuadrante: 'Borrador',
            });
          }
        }

        exitosos.push(empleadoId);
      } catch (error) {
        fallidos.push({
          empleadoId,
          razon: (error as Error).message,
        });
      }
    }

    return { exitosos, fallidos };
  }

  /**
   * Detecta qué empleados necesitan rotación automática
   */
  static async detectarEmpleadosParaRotacion(
    empleadoIdBase: number,
    mes: number,
    anio: number
  ): Promise<number[]> {
    const empleadoBase = await Empleado.findByPk(empleadoIdBase);
    if (!empleadoBase) return [];

    const empleadosSinAsignacion: number[] = [];
    const fechaInicio = new Date(anio, mes - 1, 1);
    const fechaFin = new Date(anio, mes, 0);

    if (empleadoBase.rol === 'Supervisor') {
      // Obtener todos los supervisores activos
      const supervisores = await Empleado.findAll({
        where: {
          rol: 'Supervisor',
          estado: 'Activo',
          id: { [Op.ne]: empleadoIdBase },
        },
        attributes: ['id'],
        raw: true,
      });

      // Verificar cuál tiene asignación
      for (const sup of supervisores) {
        const tieneAsignacion = await AsignacionCuadrante.count({
          where: {
            empleado_id: (sup as any).id,
            fecha: { [Op.between]: [fechaInicio, fechaFin] },
          },
        });

        if (tieneAsignacion === 0) {
          empleadosSinAsignacion.push((sup as any).id);
        }
      }
    } else if (empleadoBase.rol === 'Guarda') {
      // Obtener puestos del guarda base
      const puestosBase = await EmpleadoPuestoAutorizado.findAll({
        where: {
          empleado_id: empleadoIdBase,
          estado: 'Autorizado',
        },
        attributes: ['puesto_id'],
        raw: true,
      });

      const puestosIds = puestosBase.map((p: any) => p.puesto_id);
      if (puestosIds.length === 0) return [];

      // Obtener guardas con los MISMOS puestos
      const empleadoPuestoRecords = await EmpleadoPuestoAutorizado.findAll({
        where: {
          puesto_id: { [Op.in]: puestosIds },
          estado: 'Autorizado',
          empleado_id: { [Op.ne]: empleadoIdBase },
        },
        attributes: ['empleado_id'],
        include: [
          {
            association: 'empleado',
            attributes: ['rol', 'estado'],
            where: {
              rol: 'Guarda',
              estado: 'Activo',
            },
            required: true,
          },
        ],
      });

      const empleadosGuarda = new Set(
        empleadoPuestoRecords.map((r: any) => r.empleado_id)
      );

      // Verificar cuál tiene asignación
      for (const empId of empleadosGuarda) {
        const tieneAsignacion = await AsignacionCuadrante.count({
          where: {
            empleado_id: empId,
            fecha: { [Op.between]: [fechaInicio, fechaFin] },
          },
        });

        if (tieneAsignacion === 0) {
          empleadosSinAsignacion.push(empId);
        }
      }
    }

    return empleadosSinAsignacion;
  }
}
