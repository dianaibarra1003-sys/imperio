import { Response } from 'express';
import { CoberturaService } from '../services/cobertura.service';
import { AutorizacionesService } from '../services/autorizaciones.service';

export const obtenerAlertasCobertura = async (req: any, res: Response) => {
  try {
    const anio = Number(req.query.anio);
    const mes = Number(req.query.mes);
    let puestoId = req.query.puestoId ? Number(req.query.puestoId) : undefined;
    if (req.user?.rol_acceso === 'Supervisor') {
      const puestos = await AutorizacionesService.puestosAutorizadosEmpleado(req.user.empleado_id);
      if (puestoId && !puestos.includes(puestoId)) {
        return res.status(403).json({ error: 'Solo puedes consultar cobertura de tu zona.' });
      }
      if (!puestoId && puestos.length === 1) puestoId = puestos[0];
      const huecosZona = await CoberturaService.obtenerHuecosMes(anio, mes);
      const filtrados = huecosZona.filter((h) => puestos.includes(h.puesto_id));
      return res.json({
        total: filtrados.length,
        critico: filtrados.length > 0,
        huecos: filtrados
      });
    }

    const huecos = await CoberturaService.obtenerHuecosMes(anio, mes, puestoId);
    res.json({
      total: huecos.length,
      critico: huecos.length > 0,
      huecos
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al analizar cobertura' });
  }
};
