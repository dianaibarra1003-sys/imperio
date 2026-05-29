import { Op } from 'sequelize';
import {
  AsignacionCuadrante,
  Empleado,
  PuestoTrabajo,
  CatalogoTurno
} from '../models';

const rangoMes = (anio: number, mes: number) => {
  const fechaInicio = new Date(anio, mes - 1, 1);
  const fechaFin = new Date(anio, mes, 0);
  return { fechaInicio, fechaFin };
};

export class ExportService {
  static async filasCuadrante(anio: number, mes: number, puestoId?: number) {
    const { fechaInicio, fechaFin } = rangoMes(anio, mes);
    const where: any = { fecha: { [Op.between]: [fechaInicio, fechaFin] } };
    if (puestoId) where.puesto_id = puestoId;

    const rows = await AsignacionCuadrante.findAll({
      where,
      include: [
        { model: Empleado, attributes: ['nombre', 'rol', 'cedula_rut'] },
        { model: PuestoTrabajo, attributes: ['nombre_cliente'] },
        { model: CatalogoTurno, attributes: ['codigo'] }
      ],
      order: [
        ['fecha', 'ASC'],
        ['puesto_id', 'ASC']
      ]
    });

    return rows.map((a) => {
      const e = (a as any).Empleado;
      const p = (a as any).PuestoTrabajo;
      const t = (a as any).CatalogoTurno;
      const f = a.fecha instanceof Date ? a.fecha.toISOString().slice(0, 10) : String(a.fecha).slice(0, 10);
      return {
        fecha: f,
        empleado: e?.nombre ?? '',
        cedula: e?.cedula_rut ?? '',
        rol: e?.rol ?? '',
        puesto: p?.nombre_cliente ?? '',
        turno: t?.codigo ?? '',
        estado: a.estado_cuadrante,
        observaciones: a.observaciones ?? ''
      };
    });
  }

  static aCsv(filas: Record<string, string>[]): string {
    if (!filas.length) return 'fecha,empleado,cedula,rol,puesto,turno,estado,observaciones\n';
    const headers = Object.keys(filas[0]);
    const esc = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
    const lines = [
      headers.join(','),
      ...filas.map((f) => headers.map((h) => esc(String(f[h] ?? ''))).join(','))
    ];
    return lines.join('\n');
  }

  /** XLSX mínimo compatible (XML Spreadsheet 2003) sin dependencias pesadas */
  static aXlsxXml(filas: Record<string, string>[]): string {
    const headers = filas.length ? Object.keys(filas[0]) : ['fecha', 'empleado', 'turno'];
    const esc = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    const headerRow = headers.map((h) => `<Cell><Data ss:Type="String">${esc(h)}</Data></Cell>`).join('');
    const dataRows = filas
      .map((f) => {
        const cells = headers
          .map((h) => `<Cell><Data ss:Type="String">${esc(String(f[h] ?? ''))}</Data></Cell>`)
          .join('');
        return `<Row>${cells}</Row>`;
      })
      .join('');

    return `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Worksheet ss:Name="Cuadrante">
  <Table>
   <Row>${headerRow}</Row>
   ${dataRows}
  </Table>
 </Worksheet>
</Workbook>`;
  }
}
