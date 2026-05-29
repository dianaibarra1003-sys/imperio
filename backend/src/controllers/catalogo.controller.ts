import { Request, Response } from 'express';
import { CatalogoTurno } from '../models';

export const listarTurnos = async (_req: Request, res: Response) => {
  try {
    const turnos = await CatalogoTurno.findAll({
      where: { estado: 'Activo' },
      order: [['id', 'ASC']]
    });
    res.json(turnos);
  } catch {
    res.status(500).json({ error: 'Error al listar turnos' });
  }
};
