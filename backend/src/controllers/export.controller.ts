import { Response } from 'express';
import { ExportService } from '../services/export.service';

export const exportarCuadrante = async (req: any, res: Response) => {
  try {
    const anio = Number(req.query.anio);
    const mes = Number(req.query.mes);
    const formato = (req.query.formato as string) || 'csv';
    const puestoId = req.query.puestoId ? Number(req.query.puestoId) : undefined;

    const filas = await ExportService.filasCuadrante(anio, mes, puestoId);
    const nombre = `cuadrante_${anio}_${String(mes).padStart(2, '0')}`;

    if (formato === 'xlsx') {
      const xml = ExportService.aXlsxXml(filas);
      res.setHeader('Content-Type', 'application/vnd.ms-excel');
      res.setHeader('Content-Disposition', `attachment; filename="${nombre}.xls"`);
      return res.send(xml);
    }

    const csv = ExportService.aCsv(filas);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${nombre}.csv"`);
    res.send('\uFEFF' + csv);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al exportar cuadrante' });
  }
};
