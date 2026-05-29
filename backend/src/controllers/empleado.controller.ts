import { Response } from 'express';
import bcrypt from 'bcryptjs';
import { Op } from 'sequelize';
import sequelize from '../config/database';
import { Empleado, UsuarioSistema, PuestoTrabajo } from '../models';
import { AutorizacionesService } from '../services/autorizaciones.service';

const mapColaborador = (empleado: Empleado, usuario?: UsuarioSistema | null) => ({
  id: empleado.id,
  nombre: empleado.nombre,
  cedula_rut: empleado.cedula_rut,
  rol: empleado.rol,
  estado: empleado.estado,
  fecha_contratacion: empleado.fecha_contratacion,
  usuario: usuario
    ? {
        id: usuario.id,
        email: usuario.email,
        rol_acceso: usuario.rol_acceso,
        estado: usuario.estado
      }
    : null
});

/** Lista activos para cuadrante (Supervisor/Admin ven todos; Guarda solo sí mismo) */
export const listarEmpleados = async (req: any, res: Response) => {
  try {
    const where: any = { estado: 'Activo' };
    if (req.user?.rol_acceso === 'Guarda') {
      where.id = req.user.empleado_id;
    }

    const empleados = await Empleado.findAll({
      where,
      attributes: ['id', 'nombre', 'cedula_rut', 'rol', 'estado'],
      order: [['rol', 'ASC'], ['nombre', 'ASC']]
    });

    res.json(empleados);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al listar empleados' });
  }
};

/** Admin: supervisores y guardas con cuenta de acceso */
export const listarColaboradoresAdmin = async (_req: any, res: Response) => {
  try {
    const empleados = await Empleado.findAll({
      where: {
        rol: { [Op.in]: ['Supervisor', 'Guarda'] }
      },
      include: [
        {
          model: UsuarioSistema,
          required: false,
          attributes: ['id', 'email', 'rol_acceso', 'estado']
        }
      ],
      order: [
        ['rol', 'ASC'],
        ['nombre', 'ASC']
      ]
    });

    res.json(
      empleados.map((e) => mapColaborador(e, (e as any).UsuarioSistema))
    );
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al listar colaboradores' });
  }
};

export const crearColaborador = async (req: any, res: Response) => {
  const t = await sequelize.transaction();
  try {
    const { nombre, cedula, cedula_rut, email, password, rol, fechaContratacion } = req.body;
    const cedulaFinal = (cedula_rut || cedula || '').trim();
    const rolOperativo = rol as 'Supervisor' | 'Guarda';

    if (!nombre?.trim() || !cedulaFinal || !email?.trim() || !password || !rolOperativo) {
      await t.rollback();
      return res.status(400).json({ error: 'Complete nombre, cédula, email, contraseña y rol.' });
    }

    if (!['Supervisor', 'Guarda'].includes(rolOperativo)) {
      await t.rollback();
      return res.status(400).json({
        error: 'Solo puede crear Supervisores o Guardas. Los administradores se gestionan por seed/BD.'
      });
    }

    if (String(password).length < 8) {
      await t.rollback();
      return res.status(400).json({ error: 'La contraseña debe tener al menos 8 caracteres.' });
    }

    const existeCedula = await Empleado.findOne({ where: { cedula_rut: cedulaFinal }, transaction: t });
    if (existeCedula) {
      await t.rollback();
      return res.status(409).json({ error: 'Ya existe un colaborador con esa cédula.' });
    }

    const existeEmail = await UsuarioSistema.findOne({
      where: { email: email.trim().toLowerCase() },
      transaction: t
    });
    if (existeEmail) {
      await t.rollback();
      return res.status(409).json({ error: 'El correo electrónico ya está registrado.' });
    }

    const empleado = await Empleado.create(
      {
        nombre: nombre.trim(),
        cedula_rut: cedulaFinal,
        rol: rolOperativo,
        estado: 'Activo',
        fecha_contratacion: fechaContratacion ? new Date(fechaContratacion) : new Date()
      },
      { transaction: t }
    );

    const password_hash = await bcrypt.hash(password, 10);
    const usuario = await UsuarioSistema.create(
      {
        empleado_id: empleado.id,
        email: email.trim().toLowerCase(),
        password_hash,
        rol_acceso: rolOperativo,
        estado: 'Activo'
      },
      { transaction: t }
    );

    const turnosBaseIds = await AutorizacionesService.turnosBaseIds();
    // Tanto Supervisores como Guardas comienzan con autorización para TODOS los puestos activos
    const puestosIniciales = (
      await PuestoTrabajo.findAll({ where: { estado: 'Activo' }, attributes: ['id'] })
    ).map((p) => p.id);
    await AutorizacionesService.sincronizarAutorizaciones(empleado.id, puestosIniciales, turnosBaseIds);

    await t.commit();

    res.status(201).json({
      mensaje: `${rolOperativo} creado correctamente. Ya puede iniciar sesión.`,
      colaborador: mapColaborador(empleado, usuario)
    });
  } catch (error: any) {
    await t.rollback();
    console.error(error);
    if (error?.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({ error: 'Cédula o correo duplicado.' });
    }
    res.status(500).json({ error: 'Error al crear colaborador' });
  }
};

export const actualizarColaborador = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const { estado, estadoUsuario, nombre, celular } = req.body;

    const empleado = await Empleado.findByPk(id, {
      include: [{ model: UsuarioSistema }]
    });

    if (!empleado) {
      return res.status(404).json({ error: 'Colaborador no encontrado' });
    }

    if (!['Supervisor', 'Guarda'].includes(empleado.rol)) {
      return res.status(400).json({ error: 'No puede modificar cuentas de administrador desde aquí.' });
    }

    if (nombre?.trim()) {
      empleado.nombre = nombre.trim();
    }
    if (estado && ['Activo', 'Inactivo', 'Suspendido'].includes(estado)) {
      empleado.estado = estado;
    }
    if (celular !== undefined) {
      // Validar formato celular (opcional, si es string debe tener formato válido)
      const celularLimpio = String(celular || '').trim();
      empleado.celular = celularLimpio || null;
    }
    await empleado.save();

    const usuario = (empleado as any).UsuarioSistema as UsuarioSistema | undefined;
    if (usuario && estadoUsuario && ['Activo', 'Inactivo', 'Bloqueado'].includes(estadoUsuario)) {
      usuario.estado = estadoUsuario;
      await usuario.save();
    }

    res.json({
      mensaje: 'Colaborador actualizado',
      colaborador: mapColaborador(empleado, usuario ?? null)
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al actualizar colaborador' });
  }
};

export const restablecerClaveColaborador = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const { password } = req.body;

    if (!password || String(password).length < 8) {
      return res.status(400).json({ error: 'La nueva contraseña debe tener al menos 8 caracteres.' });
    }

    const empleado = await Empleado.findByPk(id);
    if (!empleado || !['Supervisor', 'Guarda'].includes(empleado.rol)) {
      return res.status(404).json({ error: 'Colaborador no encontrado' });
    }

    const usuario = await UsuarioSistema.findOne({ where: { empleado_id: id } });
    if (!usuario) {
      return res.status(404).json({ error: 'Este colaborador no tiene usuario de acceso.' });
    }

    usuario.password_hash = await bcrypt.hash(password, 10);
    await usuario.save();

    res.json({ mensaje: 'Contraseña actualizada correctamente.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al restablecer contraseña' });
  }
};

export const obtenerAutorizacionesColaborador = async (req: any, res: Response) => {
  try {
    const empleadoId = Number(req.params.id);
    const empleado = await Empleado.findByPk(empleadoId);
    if (!empleado) return res.status(404).json({ error: 'Colaborador no encontrado' });

    const autorizaciones = await AutorizacionesService.autorizacionesEmpleado(empleadoId);
    res.json(autorizaciones);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener autorizaciones' });
  }
};

export const actualizarAutorizacionesColaborador = async (req: any, res: Response) => {
  try {
    const empleadoId = Number(req.params.id);
    const { puestoIds = [], turnoIds = [] } = req.body as {
      puestoIds: number[];
      turnoIds: number[];
    };
    const empleado = await Empleado.findByPk(empleadoId);
    if (!empleado) return res.status(404).json({ error: 'Colaborador no encontrado' });

    await AutorizacionesService.sincronizarAutorizaciones(
      empleadoId,
      puestoIds.map(Number).filter(Boolean),
      turnoIds.map(Number).filter(Boolean)
    );

    res.json({ mensaje: 'Autorizaciones actualizadas correctamente.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al actualizar autorizaciones' });
  }
};
