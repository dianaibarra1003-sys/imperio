import { Request, Response } from 'express';
import {
  AsignacionCuadrante,
  CatalogoTurno,
  Empleado
} from '../models';
import { CalculoNominaService } from '../services/calculoNomina.service';
import { NotificacionesService } from '../services/notificaciones.service';
import { AutorizacionesService } from '../services/autorizaciones.service';
import { CoberturaService } from '../services/cobertura.service';
import { RotacionInteligente } from '../services/rotacionInteligente.service';
import { Op } from 'sequelize';
import { emitCuadranteEvento } from '../socket';
import {
  asignacionIncludes,
  mapAsignacion,
  cargarAsignacionCompleta
} from '../utils/cuadranteMapper';

const rangoMes = (anio: number, mes: number) => {
  const fechaInicio = new Date(anio, mes - 1, 1);
  const fechaFin = new Date(anio, mes, 0);
  return { fechaInicio, fechaFin };
};

const parseFecha = (fecha: string) => {
  const [y, m, d] = fecha.split('-').map(Number);
  return new Date(y, m - 1, d);
};

const resolverTurnoId = async (turnoId?: number, codigoTurno?: string) => {
  if (turnoId) return turnoId;
  if (!codigoTurno) return null;
  const turno = await CatalogoTurno.findOne({ where: { codigo: codigoTurno } });
  return turno?.id ?? null;
};

const buscarAsignacionDia = (empleadoId: number, fecha: string) =>
  AsignacionCuadrante.findOne({
    where: {
      empleado_id: empleadoId,
      fecha: parseFecha(fecha)
    }
  });

const puestosDeSupervisor = async (req: any) => {
  if (req.user?.rol_acceso !== 'Supervisor') return null;
  return AutorizacionesService.puestosAutorizadosEmpleado(req.user.empleado_id);
};

export const obtenerCuadrante = async (req: any, res: Response) => {
  try {
    const { anio, mes, puestoId } = req.query;
    const where: any = {};

    if (anio && mes) {
      const { fechaInicio, fechaFin } = rangoMes(Number(anio), Number(mes));
      where.fecha = { [Op.between]: [fechaInicio, fechaFin] };
    }

    if (puestoId) {
      where.puesto_id = puestoId;
    }

    if (req.user?.rol_acceso === 'Guarda') {
      where.empleado_id = req.user.empleado_id;
      where.estado_cuadrante = 'Publicado';
    }
    if (req.user?.rol_acceso === 'Supervisor') {
      const puestos = await puestosDeSupervisor(req);
      where.puesto_id = {
        [Op.in]: puestos?.length ? puestos : [-1]
      };
    }

    const asignaciones = await AsignacionCuadrante.findAll({
      where,
      include: asignacionIncludes,
      order: [['fecha', 'ASC'], ['empleado_id', 'ASC']]
    });

    res.json(asignaciones.map(mapAsignacion));
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener cuadrante' });
  }
};

export const asignarTurno = async (req: any, res: Response) => {
  try {
    const { empleadoId, puestoId, fecha, turnoId, codigoTurno } = req.body;

    const tid = await resolverTurnoId(turnoId, codigoTurno);
    if (!tid) {
      return res.status(400).json({ error: 'Turno no válido' });
    }

    const fechaDate = parseFecha(fecha);
    const existente = await buscarAsignacionDia(empleadoId, fecha);

    if (req.user?.rol_acceso === 'Supervisor') {
      const puestos = await puestosDeSupervisor(req);
      if (!puestos?.includes(Number(puestoId))) {
        return res.status(403).json({ error: 'Solo puedes programar en puestos de tu zona asignada.' });
      }
    }

    if (existente?.estado_cuadrante === 'Publicado') {
      return res.status(400).json({
        error: 'Este día ya está publicado. No se puede modificar.'
      });
    }

    const fatiga = await CalculoNominaService.validarFatiga(empleadoId, fechaDate, tid);
    if (!fatiga) {
      return res.status(400).json({
        error: 'Regla de fatiga: no puede asignar turno Día después de Noche sin un Libre entre medio.'
      });
    }

    const autorizacion = await AutorizacionesService.validarAsignacion(
      Number(empleadoId),
      Number(puestoId),
      Number(tid),
      fechaDate
    );
    if (!autorizacion.ok) {
      return res.status(400).json({ error: autorizacion.error });
    }

    let asignacion;
    if (existente) {
      existente.puesto_id = puestoId;
      existente.turno_id = tid;
      existente.usuario_modifico_id = req.user.id;
      await existente.save();
      asignacion = await cargarAsignacionCompleta(existente.id);
    } else {
      asignacion = await AsignacionCuadrante.create({
        empleado_id: empleadoId,
        puesto_id: puestoId,
        fecha: fechaDate,
        turno_id: tid,
        usuario_modifico_id: req.user.id,
        estado_cuadrante: 'Borrador'
      });
      asignacion = await cargarAsignacionCompleta(asignacion!.id);
    }

    const dto = mapAsignacion(asignacion);
    emitCuadranteEvento('cuadrante:actualizado', dto);
    res.status(existente ? 200 : 201).json(dto);
  } catch (error: any) {
    console.error(error);
    if (error?.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({
        error: 'Ya existe una asignación para ese empleado, puesto y fecha.'
      });
    }
    res.status(500).json({ error: 'Error al asignar turno' });
  }
};

export const actualizarTurno = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const { turnoId, codigoTurno, puestoId, observaciones } = req.body;

    const asignacion = await AsignacionCuadrante.findByPk(id);
    if (!asignacion) {
      return res.status(404).json({ error: 'Asignación no encontrada' });
    }

    if (asignacion.estado_cuadrante === 'Publicado') {
      return res.status(400).json({ error: 'No se puede modificar una asignación publicada' });
    }

    if (req.user?.rol_acceso === 'Supervisor') {
      const puestos = await puestosDeSupervisor(req);
      const objetivoPuesto = Number(puestoId || asignacion.puesto_id);
      if (!puestos?.includes(objetivoPuesto)) {
        return res.status(403).json({ error: 'Solo puedes editar turnos de puestos en tu zona.' });
      }
    }

    const tid = turnoId || codigoTurno
      ? await resolverTurnoId(turnoId, codigoTurno)
      : null;

    if (tid) {
      const fatiga = await CalculoNominaService.validarFatiga(
        asignacion.empleado_id,
        asignacion.fecha,
        tid
      );
      if (!fatiga) {
        return res.status(400).json({ error: 'Violación de regla de fatiga' });
      }
      asignacion.turno_id = tid;
    }

    if (puestoId) {
      asignacion.puesto_id = puestoId;
    }

    if (observaciones !== undefined) {
      asignacion.observaciones = observaciones;
    }

    const validacion = await AutorizacionesService.validarAsignacion(
      Number(asignacion.empleado_id),
      Number(asignacion.puesto_id),
      Number(asignacion.turno_id),
      new Date(asignacion.fecha)
    );
    if (!validacion.ok) {
      return res.status(400).json({ error: validacion.error });
    }

    asignacion.usuario_modifico_id = req.user.id;
    await asignacion.save();

    const completa = await cargarAsignacionCompleta(asignacion.id);
    const dto = mapAsignacion(completa);
    emitCuadranteEvento('cuadrante:actualizado', dto);
    res.json(dto);
  } catch (error) {
    res.status(500).json({ error: 'Error al actualizar turno' });
  }
};

export const eliminarAsignacion = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const asignacion = await AsignacionCuadrante.findByPk(id);

    if (!asignacion) {
      return res.status(404).json({ error: 'Asignación no encontrada' });
    }

    if (asignacion.estado_cuadrante === 'Publicado') {
      return res.status(400).json({ error: 'No se puede eliminar una asignación publicada' });
    }

    const payload = { id: asignacion.id, empleado_id: asignacion.empleado_id, fecha: asignacion.fecha };
    await asignacion.destroy();
    emitCuadranteEvento('cuadrante:eliminado', payload);
    res.json({ mensaje: 'Asignación eliminada', ...payload });
  } catch (error) {
    res.status(500).json({ error: 'Error al eliminar asignación' });
  }
};

export const aplicarPatron = async (req: any, res: Response) => {
  try {
    const { empleadoIds, puestoId, anio, mes, secuencia } = req.body as {
      empleadoIds: number[];
      puestoId: number;
      anio: number;
      mes: number;
      secuencia: ('D' | 'N' | 'L')[];
    };

    if (!secuencia?.length) {
      return res.status(400).json({ error: 'La secuencia del patrón no puede estar vacía' });
    }

    const turnos = await CatalogoTurno.findAll();
    const porCodigo = Object.fromEntries(turnos.map((t) => [t.codigo, t.id]));
    const dias = new Date(anio, mes, 0).getDate();
    let creados = 0;

    if (req.user?.rol_acceso === 'Supervisor') {
      const puestos = await puestosDeSupervisor(req);
      if (!puestos?.includes(Number(puestoId))) {
        return res.status(403).json({ error: 'Solo puedes aplicar patrones en puestos de tu zona.' });
      }
    }

    // PASO 1: Aplicar patrón al primer empleado
    const empleadoIdBase = empleadoIds[0];
    const patronBase: Array<{ dia: number; turno: string }> = [];

    for (let dia = 1; dia <= dias; dia++) {
      const codigo = secuencia[(dia - 1) % secuencia.length];
      const turnoId = porCodigo[codigo];
      if (!turnoId) continue;

      const fecha = `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
      const fechaDate = parseFecha(fecha);
      const existente = await buscarAsignacionDia(empleadoIdBase, fecha);

      if (existente?.estado_cuadrante === 'Publicado') continue;

      const fatiga = await CalculoNominaService.validarFatiga(empleadoIdBase, fechaDate, turnoId);
      if (!fatiga) continue;
      const autorizado = await AutorizacionesService.validarAsignacion(
        Number(empleadoIdBase),
        Number(puestoId),
        Number(turnoId),
        fechaDate
      );
      if (!autorizado.ok) continue;

      if (existente) {
        existente.turno_id = turnoId;
        existente.puesto_id = puestoId;
        existente.usuario_modifico_id = req.user.id;
        await existente.save();
      } else {
        await AsignacionCuadrante.create({
          empleado_id: empleadoIdBase,
          puesto_id: puestoId,
          fecha: fechaDate,
          turno_id: turnoId,
          usuario_modifico_id: req.user.id,
          estado_cuadrante: 'Borrador'
        });
      }
      
      // Registrar patrón base
      const codigoTurno = Object.entries(porCodigo).find(([_, id]) => id === turnoId)?.[0];
      if (codigoTurno) {
        patronBase.push({ dia, turno: codigoTurno === 'D' ? 'DÍA' : codigoTurno === 'N' ? 'NOCHE' : 'DESCANSO' });
      }
      creados++;
    }

    // PASO 2: Rotación automática para otros empleados
    if (empleadoIds.length > 1 && patronBase.length > 0) {
      // Detectar empleados sin asignación del mismo tipo
      const empleadosSinAsignacion = await RotacionInteligente.detectarEmpleadosParaRotacion(
        empleadoIdBase,
        mes,
        anio
      );

      if (empleadosSinAsignacion.length > 0) {
        // Generar rotaciones complementarias
        const rotaciones = RotacionInteligente.generarRotacionesComplementarias(
          patronBase,
          empleadosSinAsignacion.length + 1
        );

        // Asignar rotaciones automáticamente
        const resultado = await RotacionInteligente.asignarRotacionesAutomaticamente(
          [empleadoIdBase, ...empleadosSinAsignacion],
          rotaciones,
          mes,
          anio,
          puestoId,
          req.user.id
        );

        console.log('✅ Rotaciones automáticas:', { exitosos: resultado.exitosos, fallidos: resultado.fallidos });
      }
    }

    emitCuadranteEvento('cuadrante:refresh', { anio, mes });
    res.json({ 
      mensaje: 'Patrón aplicado con rotación automática',
      celdasProcesadas: creados,
      patronAplicado: empleadoIdBase,
      empleadosParaRotacion: empleadoIds.slice(1).length
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al aplicar patrón' });
  }
};

export const publicarCuadrante = async (req: any, res: Response) => {
  try {
    const { anio, mes, forcePublicar } = req.body;
    const { fechaInicio, fechaFin } = rangoMes(anio, mes);

    const huecos = await CoberturaService.obtenerHuecosMes(Number(anio), Number(mes));
    if (huecos.length && !forcePublicar) {
      return res.status(409).json({
        error:
          'Hay huecos de cobertura 24/7. Corrige el cuadrante o publica con forcePublicar=true si autorizas la excepción.',
        huecos
      });
    }

    const [actualizados] = await AsignacionCuadrante.update(
      { estado_cuadrante: 'Publicado' },
      {
        where: {
          fecha: { [Op.between]: [fechaInicio, fechaFin] },
          estado_cuadrante: 'Borrador'
        }
      }
    );

    const empleados = await Empleado.findAll({ where: { estado: 'Activo' } });
    for (const empleado of empleados) {
      await CalculoNominaService.generarNominaMensual(
        empleado.id,
        `${anio}-${String(mes).padStart(2, '0')}`
      );
    }

    emitCuadranteEvento('cuadrante:publicado', { anio, mes, actualizados });
    await NotificacionesService.notificarPublicacionCuadrante(anio, mes, actualizados);

    res.json({
      mensaje: 'Cuadrante publicado. Los empleados ya pueden consultar sus turnos.',
      turnosPublicados: actualizados
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al publicar cuadrante' });
  }
};

export const despublicarCuadrante = async (req: any, res: Response) => {
  try {
    const { anio, mes } = req.body;
    const { fechaInicio, fechaFin } = rangoMes(Number(anio), Number(mes));

    const [actualizados] = await AsignacionCuadrante.update(
      { estado_cuadrante: 'Borrador' },
      {
        where: {
          fecha: { [Op.between]: [fechaInicio, fechaFin] },
          estado_cuadrante: 'Publicado'
        }
      }
    );

    emitCuadranteEvento('cuadrante:refresh', { anio, mes });

    res.json({
      mensaje: 'Cuadrante devuelto a borrador. Ahora puede ser editado libremente.',
      turnosRevertidos: actualizados
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al despublicar cuadrante' });
  }
};

export const obtenerTotalesNomina = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { empleadoId, anioMes } = req.query;
    if (!anioMes) {
      return res.status(400).json({ error: 'Debe indicar anioMes (YYYY-MM)' });
    }

    const empleadoObjetivo =
      user?.rol_acceso === 'Guarda'
        ? user.empleado_id
        : Number(empleadoId || user?.empleado_id);

    if (!empleadoObjetivo) {
      return res.status(400).json({ error: 'Debe indicar empleadoId' });
    }

    const horas = await CalculoNominaService.calcularHorasMensuales(
      empleadoObjetivo,
      String(anioMes)
    );
    res.json(horas);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener totales' });
  }
};
