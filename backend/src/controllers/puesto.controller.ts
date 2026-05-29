import { Request, Response } from 'express';
import { PuestoTrabajo } from '../models';

export const listarPuestos = async (_req: Request, res: Response) => {
  try {
    const puestos = await PuestoTrabajo.findAll({
      order: [['nombre_cliente', 'ASC']]
    });
    res.json(puestos);
  } catch {
    res.status(500).json({ error: 'Error al listar puestos' });
  }
};

export const crearPuesto = async (req: Request, res: Response) => {
  try {
    const { nombre_cliente, direccion, ciudad } = req.body;

    if (!nombre_cliente || !direccion || !ciudad) {
      return res.status(400).json({
        error: 'Faltan campos requeridos: nombre_cliente, direccion, ciudad'
      });
    }

    const puesto = await PuestoTrabajo.create({
      nombre_cliente,
      direccion,
      ciudad,
      estado: 'Activo'
    });

    res.status(201).json({
      mensaje: 'Puesto creado exitosamente',
      puesto
    });
  } catch (error) {
    res.status(500).json({ error: 'Error al crear puesto' });
  }
};

export const actualizarPuesto = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { nombre_cliente, direccion, ciudad, estado } = req.body;

    const puesto = await PuestoTrabajo.findByPk(id);
    if (!puesto) {
      return res.status(404).json({ error: 'Puesto no encontrado' });
    }

    await puesto.update({
      nombre_cliente: nombre_cliente || puesto.nombre_cliente,
      direccion: direccion || puesto.direccion,
      ciudad: ciudad || puesto.ciudad,
      estado: estado || puesto.estado
    });

    res.json({
      mensaje: 'Puesto actualizado exitosamente',
      puesto
    });
  } catch (error) {
    res.status(500).json({ error: 'Error al actualizar puesto' });
  }
};

export const eliminarPuesto = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const puesto = await PuestoTrabajo.findByPk(id);

    if (!puesto) {
      return res.status(404).json({ error: 'Puesto no encontrado' });
    }

    // Soft delete: cambiar estado a Inactivo
    await puesto.update({ estado: 'Inactivo' });

    res.json({
      mensaje: 'Puesto eliminado exitosamente',
      puesto
    });
  } catch (error) {
    res.status(500).json({ error: 'Error al eliminar puesto' });
  }
};
