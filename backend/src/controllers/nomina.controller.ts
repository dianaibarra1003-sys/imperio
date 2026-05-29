import { Request, Response } from 'express';
import { CalculoNominaService } from '../services/calculoNomina.service';
import { TotalesNominaMensual, Empleado } from '../models';

export const obtenerNominaMes = async (req: any, res: Response) => {
  try {
    const anio = Number(req.query.anio);
    const mes = Number(req.query.mes);
    const preview = req.query.preview === 'true';
    const anioMes = `${anio}-${String(mes).padStart(2, '0')}`;

    if (req.user.rol_acceso === 'Guarda') {
      const horas = await CalculoNominaService.calcularHorasMensuales(
        req.user.empleado_id,
        anioMes,
        { soloPublicado: true }
      );
      const emp = await Empleado.findByPk(req.user.empleado_id);
      const total =
        horas.diurnasOrdinarias +
        horas.nocturnasOrdinarias +
        horas.diurnlasDominicales +
        horas.nocturasDominicales;
      return res.json([
        {
          empleado_id: req.user.empleado_id,
          nombre: emp?.nombre,
          rol: emp?.rol,
          anio_mes: anioMes,
          ...horas,
          total_horas_trabajadas: parseFloat(total.toFixed(2))
        }
      ]);
    }

    const filas = await CalculoNominaService.nominaMesCompleta(anio, mes, !preview);
    res.json(filas);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al calcular nómina del mes' });
  }
};

export const obtenerNominaGuardada = async (req: Request, res: Response) => {
  try {
    const { anioMes } = req.query;
    const registros = await TotalesNominaMensual.findAll({
      where: { anio_mes: String(anioMes) },
      include: [{ model: Empleado, attributes: ['nombre', 'rol'] }]
    });
    res.json(registros);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener nómina guardada' });
  }
};

export const recalcularNominaMes = async (req: any, res: Response) => {
  try {
    const { anio, mes } = req.body;
    const anioMes = `${anio}-${String(mes).padStart(2, '0')}`;
    const empleados = await Empleado.findAll({ where: { estado: 'Activo' } });
    for (const e of empleados) {
      await CalculoNominaService.generarNominaMensual(e.id, anioMes);
    }
    res.json({ mensaje: 'Nómina recalculada para todos los colaboradores activos' });
  } catch (error) {
    res.status(500).json({ error: 'Error al recalcular nómina' });
  }
};
