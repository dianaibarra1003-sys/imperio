import { Op } from 'sequelize';
import {
  EmpleadoPuestoAutorizado,
  EmpleadoTurnoPermitido,
  Empleado,
  CatalogoTurno
} from '../models';

const dentroRango = (fecha: Date, desde: Date, hasta?: Date | null) => {
  const f = fecha.getTime();
  const d = new Date(desde).getTime();
  const h = hasta ? new Date(hasta).getTime() : Number.POSITIVE_INFINITY;
  return f >= d && f <= h;
};

export class AutorizacionesService {
  static async puestosAutorizadosEmpleado(empleadoId: number, fecha?: Date): Promise<number[]> {
    const rows = await EmpleadoPuestoAutorizado.findAll({
      where: { empleado_id: empleadoId, estado: 'Autorizado' }
    });
    if (!fecha) return rows.map((r) => r.puesto_id);
    return rows
      .filter((r) => dentroRango(fecha, new Date(r.fecha_autorizacion), r.fecha_termino))
      .map((r) => r.puesto_id);
  }

  static async turnosPermitidosEmpleado(empleadoId: number, fecha?: Date): Promise<number[]> {
    const rows = await EmpleadoTurnoPermitido.findAll({
      where: { empleado_id: empleadoId, estado: 'Permitido' }
    });
    if (!fecha) return rows.map((r) => r.turno_id);
    return rows
      .filter((r) => dentroRango(fecha, new Date(r.fecha_desde), r.fecha_hasta))
      .map((r) => r.turno_id);
  }

  static async validarAsignacion(
    empleadoId: number,
    puestoId: number,
    turnoId: number,
    fecha: Date
  ): Promise<{ ok: boolean; error?: string }> {
    const empleado = await Empleado.findByPk(empleadoId);
    if (!empleado || empleado.estado !== 'Activo') {
      return { ok: false, error: 'Empleado no encontrado o inactivo.' };
    }

    const puestos = await this.puestosAutorizadosEmpleado(empleadoId, fecha);
    if (!puestos.includes(puestoId)) {
      return { ok: false, error: 'El colaborador no está autorizado para ese puesto/cliente.' };
    }

    const turnos = await this.turnosPermitidosEmpleado(empleadoId, fecha);
    if (!turnos.includes(turnoId)) {
      return { ok: false, error: 'El colaborador no tiene permiso para ese tipo de turno.' };
    }

    return { ok: true };
  }

  static async sincronizarAutorizaciones(
    empleadoId: number,
    puestoIds: number[],
    turnoIds: number[]
  ) {
    await EmpleadoPuestoAutorizado.destroy({ where: { empleado_id: empleadoId } });
    await EmpleadoTurnoPermitido.destroy({ where: { empleado_id: empleadoId } });

    if (puestoIds.length) {
      await EmpleadoPuestoAutorizado.bulkCreate(
        puestoIds.map((puestoId) => ({
          empleado_id: empleadoId,
          puesto_id: puestoId,
          fecha_autorizacion: new Date(),
          estado: 'Autorizado'
        }))
      );
    }

    if (turnoIds.length) {
      await EmpleadoTurnoPermitido.bulkCreate(
        turnoIds.map((turnoId) => ({
          empleado_id: empleadoId,
          turno_id: turnoId,
          fecha_desde: new Date(),
          estado: 'Permitido'
        }))
      );
    }
  }

  static async autorizacionesEmpleado(empleadoId: number) {
    const [puestos, turnos] = await Promise.all([
      EmpleadoPuestoAutorizado.findAll({
        where: { empleado_id: empleadoId, estado: 'Autorizado' },
        attributes: ['puesto_id']
      }),
      EmpleadoTurnoPermitido.findAll({
        where: { empleado_id: empleadoId, estado: 'Permitido' },
        attributes: ['turno_id']
      })
    ]);

    return {
      puestoIds: puestos.map((p) => p.puesto_id),
      turnoIds: turnos.map((t) => t.turno_id)
    };
  }

  static async turnosBaseIds() {
    const turnos = await CatalogoTurno.findAll({
      where: { codigo: { [Op.in]: ['D', 'N', 'L'] } },
      attributes: ['id']
    });
    return turnos.map((t) => t.id);
  }
}
