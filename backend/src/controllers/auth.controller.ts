import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { UsuarioSistema, Empleado } from '../models';
import { generateToken } from '../config/jwt';
import { crearColaborador } from './empleado.controller';

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    const usuario = await UsuarioSistema.findOne({ where: { email } });
    if (!usuario) {
      return res.status(400).json({ error: 'Credenciales inválidas' });
    }

    const esValido = await bcrypt.compare(password, usuario.password_hash);
    if (!esValido) {
      return res.status(400).json({ error: 'Credenciales inválidas' });
    }

    if (usuario.estado !== 'Activo') {
      return res.status(403).json({ error: 'Usuario no activo' });
    }

    const empleado = await Empleado.findByPk(usuario.empleado_id);

    const token = generateToken({
      id: usuario.id,
      email: usuario.email,
      rol_acceso: usuario.rol_acceso,
      empleado_id: usuario.empleado_id
    });

    res.json({
      token,
      usuario: {
        id: usuario.id,
        email: usuario.email,
        rol_acceso: usuario.rol_acceso,
        empleado_id: usuario.empleado_id,
        nombre: empleado?.nombre
      }
    });
  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({ error: 'Error en login' });
  }
};

/** Alias legacy: mismo flujo que crear colaborador (solo Admin por ruta) */
export const register = crearColaborador;

export const perfil = async (req: any, res: Response) => {
  try {
    const usuario = await UsuarioSistema.findByPk(req.user.id, {
      include: [{ model: Empleado }]
    });

    if (!usuario) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    const emp = (usuario as any).Empleado;
    res.json({
      id: usuario.id,
      email: usuario.email,
      rol_acceso: usuario.rol_acceso,
      empleado_id: usuario.empleado_id,
      nombre: emp?.nombre,
      empleado: emp
        ? { id: emp.id, nombre: emp.nombre, rol: emp.rol }
        : null
    });
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener perfil' });
  }
};
