import { AsignacionCuadrante, Empleado, PuestoTrabajo, CatalogoTurno } from '../models';

export const asignacionIncludes = [
  { model: Empleado, attributes: ['id', 'nombre', 'rol'] },
  { model: PuestoTrabajo, attributes: ['id', 'nombre_cliente'] },
  { model: CatalogoTurno, attributes: ['id', 'codigo', 'descripcion'] }
];

export const mapAsignacion = (a: any) => ({
  id: a.id,
  empleado_id: a.empleado_id,
  empleado_nombre: a.Empleado?.nombre || '',
  empleado_rol: a.Empleado?.rol || '',
  puesto_id: a.puesto_id,
  puesto_nombre: a.PuestoTrabajo?.nombre_cliente || '',
  fecha: a.fecha,
  turno_id: a.turno_id,
  turno_codigo: a.CatalogoTurno?.codigo || '',
  turno_descripcion: a.CatalogoTurno?.descripcion || '',
  estado_cuadrante: a.estado_cuadrante,
  observaciones: a.observaciones
});

export const cargarAsignacionCompleta = (id: number) =>
  AsignacionCuadrante.findByPk(id, { include: asignacionIncludes });
