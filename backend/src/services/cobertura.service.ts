import { Op } from 'sequelize';
import { AsignacionCuadrante, CatalogoTurno, PuestoTrabajo } from '../models';

export type HuecoCobertura = {
  puesto_id: number;
  puesto_nombre: string;
  dia: number;
  fecha: string;
  falta_dia: boolean;
  falta_noche: boolean;
};

export class CoberturaService {
  static async analizarDia(
    puestoId: number,
    fecha: Date,
    incluirBorrador = true
  ): Promise<{ tieneDia: boolean; tieneNoche: boolean }> {
    const estados = incluirBorrador ? ['Borrador', 'Publicado'] : ['Publicado'];
    const asignaciones = await AsignacionCuadrante.findAll({
      where: {
        puesto_id: puestoId,
        fecha,
        estado_cuadrante: { [Op.in]: estados }
      },
      include: [{ model: CatalogoTurno, required: true }]
    });

    const tieneDia = asignaciones.some((a) => (a as any).CatalogoTurno?.codigo === 'D');
    const tieneNoche = asignaciones.some((a) => (a as any).CatalogoTurno?.codigo === 'N');
    return { tieneDia, tieneNoche };
  }

  static async obtenerHuecosMes(
    anio: number,
    mes: number,
    puestoId?: number
  ): Promise<HuecoCobertura[]> {
    const wherePuesto: any = { estado: 'Activo', cobertura_24h: true };
    if (puestoId) wherePuesto.id = puestoId;

    const puestos = await PuestoTrabajo.findAll({ where: wherePuesto });
    const dias = new Date(anio, mes, 0).getDate();
    const huecos: HuecoCobertura[] = [];

    for (const puesto of puestos) {
      for (let dia = 1; dia <= dias; dia++) {
        const fecha = new Date(anio, mes - 1, dia);
        const { tieneDia, tieneNoche } = await this.analizarDia(puesto.id, fecha, true);
        if (!tieneDia || !tieneNoche) {
          huecos.push({
            puesto_id: puesto.id,
            puesto_nombre: puesto.nombre_cliente,
            dia,
            fecha: `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`,
            falta_dia: !tieneDia,
            falta_noche: !tieneNoche
          });
        }
      }
    }

    return huecos;
  }
}
