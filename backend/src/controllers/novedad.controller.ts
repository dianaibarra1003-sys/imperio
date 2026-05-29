import { Response } from 'express';
import { NovedadMedicaPermiso, Empleado } from '../models';
import { Op } from 'sequelize';

export const listarNovedades = async (req: any, res: Response) => {
  try {
    const { anio, mes, empleadoId } = req.query;
    const where: any = {};

    if (req.user.rol_acceso === 'Guarda') {
      where.empleado_id = req.user.empleado_id;
    } else if (empleadoId) {
      where.empleado_id = Number(empleadoId);
    }

    if (anio && mes) {
      const inicio = new Date(Number(anio), Number(mes) - 1, 1);
      const fin = new Date(Number(anio), Number(mes), 0);
      where[Op.and] = [
        { fecha_inicio: { [Op.lte]: fin } },
        { fecha_fin: { [Op.gte]: inicio } }
      ];
    }

    const novedades = await NovedadMedicaPermiso.findAll({
      where,
      include: [{ model: Empleado, attributes: ['id', 'nombre', 'rol'] }],
      order: [['fecha_inicio', 'DESC']]
    });

    res.json(
      novedades.map((n) => ({
        id: n.id,
        empleado_id: n.empleado_id,
        empleado_nombre: (n as any).Empleado?.nombre,
        fecha_inicio: n.fecha_inicio,
        fecha_fin: n.fecha_fin,
        tipo_novedad: n.tipo_novedad,
        observaciones: n.observaciones,
        estado: n.estado,
        documento_soporte: n.documento_soporte
      }))
    );
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al listar novedades' });
  }
};

export const crearNovedad = async (req: any, res: Response) => {
  try {
    const { empleadoId, fechaInicio, fechaFin, tipoNovedad, observaciones, documentoSoporte } =
      req.body;

    const empId =
      req.user.rol_acceso === 'Guarda' ? req.user.empleado_id : Number(empleadoId);

    if (!empId || !fechaInicio || !fechaFin || !tipoNovedad) {
      return res.status(400).json({ error: 'Datos incompletos' });
    }

    const novedad = await NovedadMedicaPermiso.create({
      empleado_id: empId,
      fecha_inicio: new Date(fechaInicio),
      fecha_fin: new Date(fechaFin),
      tipo_novedad: tipoNovedad,
      observaciones,
      documento_soporte: documentoSoporte,
      usuario_registro_id: req.user.id,
      estado: req.user.rol_acceso === 'Guarda' ? 'Pendiente' : 'Aprobada'
    });

    res.status(201).json(novedad);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al registrar novedad' });
  }
};

export const actualizarEstadoNovedad = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const { estado } = req.body;
    const novedad = await NovedadMedicaPermiso.findByPk(id);
    if (!novedad) return res.status(404).json({ error: 'Novedad no encontrada' });

    novedad.estado = estado;
    await novedad.save();
    res.json(novedad);
  } catch (error) {
    res.status(500).json({ error: 'Error al actualizar novedad' });
  }
};

export const eliminarNovedad = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const novedad = await NovedadMedicaPermiso.findByPk(id);
    if (!novedad) return res.status(404).json({ error: 'Novedad no encontrada' });
    await novedad.destroy();
    res.json({ mensaje: 'Novedad eliminada' });
  } catch (error) {
    res.status(500).json({ error: 'Error al eliminar novedad' });
  }
};
