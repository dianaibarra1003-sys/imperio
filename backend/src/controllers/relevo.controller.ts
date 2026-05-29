import { Response } from 'express';
import { Op } from 'sequelize';
import {
  AsignacionCuadrante,
  Empleado,
  HistorialRelevo,
  PuestoTrabajo
} from '../models';
import { emitCuadranteEvento } from '../socket';
import { NotificacionesService } from '../services/notificaciones.service';
import { AutorizacionesService } from '../services/autorizaciones.service';
import { asignacionIncludes, mapAsignacion, cargarAsignacionCompleta } from '../utils/cuadranteMapper';

export const listarRelevos = async (req: any, res: Response) => {
  try {
    if (req.user?.rol_acceso === 'Guarda') {
      return res.status(403).json({ error: 'Acceso denegado' });
    }

    const { anio, mes } = req.query;
    const where: any = {};
    if (anio && mes) {
      const inicio = new Date(Number(anio), Number(mes) - 1, 1);
      const fin = new Date(Number(anio), Number(mes), 0, 23, 59, 59);
      where.fecha_cambio = { [Op.between]: [inicio, fin] };
    }
    if (req.user?.rol_acceso === 'Supervisor') {
      const puestos = await AutorizacionesService.puestosAutorizadosEmpleado(req.user.empleado_id);
      where.puesto_id = { [Op.in]: puestos.length ? puestos : [-1] };
    }

    const relevos = await HistorialRelevo.findAll({
      where,
      include: [
        { model: Empleado, as: 'GuardaOriginal', attributes: ['id', 'nombre'] },
        { model: Empleado, as: 'GuardaReemplazo', attributes: ['id', 'nombre'] },
        { model: PuestoTrabajo, attributes: ['nombre_cliente'] },
        { model: AsignacionCuadrante, attributes: ['fecha', 'turno_id'] }
      ],
      order: [['fecha_cambio', 'DESC']],
      limit: 200
    });

    res.json(
      relevos.map((r) => ({
        id: r.id,
        cuadrante_original_id: r.cuadrante_original_id,
        fecha_cuadrante: (r as any).AsignacionCuadrante?.fecha,
        guarda_original: (r as any).GuardaOriginal?.nombre,
        guarda_reemplazo: (r as any).GuardaReemplazo?.nombre,
        puesto: (r as any).PuestoTrabajo?.nombre_cliente,
        fecha_cambio: r.fecha_cambio,
        motivo: r.motivo,
        estado: r.estado
      }))
    );
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al listar relevos' });
  }
};

export const crearRelevo = async (req: any, res: Response) => {
  try {
    const { cuadranteId, guardaReemplazoId, motivo } = req.body;

    const asignacion = await AsignacionCuadrante.findByPk(cuadranteId, {
      include: asignacionIncludes
    });
    if (!asignacion) {
      return res.status(404).json({ error: 'Asignación no encontrada' });
    }

    const reemplazo = await Empleado.findByPk(guardaReemplazoId);
    if (!reemplazo || reemplazo.estado !== 'Activo' || reemplazo.rol !== 'Guarda') {
      return res.status(400).json({ error: 'Guarda de reemplazo no válido' });
    }

    const originalId = asignacion.empleado_id;
    const originalNombre = (asignacion as any).Empleado?.nombre ?? `ID ${originalId}`;
    const puestoNombre = (asignacion as any).PuestoTrabajo?.nombre_cliente ?? '';
    if (req.user?.rol_acceso === 'Supervisor') {
      const puestos = await AutorizacionesService.puestosAutorizadosEmpleado(req.user.empleado_id);
      if (!puestos.includes(asignacion.puesto_id)) {
        return res.status(403).json({ error: 'Solo puedes gestionar relevos en puestos de tu zona.' });
      }
    }

    const fechaAsignacion = new Date(asignacion.fecha);
    const autorizado = await AutorizacionesService.validarAsignacion(
      guardaReemplazoId,
      asignacion.puesto_id,
      asignacion.turno_id,
      fechaAsignacion
    );
    if (!autorizado.ok) {
      return res.status(400).json({ error: autorizado.error });
    }

    await HistorialRelevo.create({
      cuadrante_original_id: asignacion.id,
      guarda_original_id: originalId,
      guarda_reemplazo_id: guardaReemplazoId,
      puesto_id: asignacion.puesto_id,
      fecha_cambio: new Date(),
      motivo: motivo || 'Relevo operativo',
      usuario_registro_id: req.user.id,
      estado: 'Aprobado'
    });

    asignacion.empleado_id = guardaReemplazoId;
    asignacion.observaciones = [
      asignacion.observaciones,
      `Relevo: ${originalNombre} → ${reemplazo.nombre} (${motivo || 'sin motivo'})`
    ]
      .filter(Boolean)
      .join(' | ');
    asignacion.usuario_modifico_id = req.user.id;
    await asignacion.save();

    const completa = await cargarAsignacionCompleta(asignacion.id);
    const dto = mapAsignacion(completa);
    emitCuadranteEvento('cuadrante:actualizado', dto);

    const fechaStr =
      asignacion.fecha instanceof Date
        ? asignacion.fecha.toISOString().slice(0, 10)
        : String(asignacion.fecha).slice(0, 10);

    await NotificacionesService.notificarRelevo(
      puestoNombre,
      fechaStr,
      originalNombre,
      reemplazo.nombre,
      motivo || ''
    );

    res.status(201).json({
      mensaje: 'Relevo registrado. La asignación original se conserva en auditoría.',
      asignacion: dto
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al registrar relevo' });
  }
};
