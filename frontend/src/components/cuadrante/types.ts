export interface EmpleadoCuadrante {
  id: number;
  nombre: string;
  rol: 'Supervisor' | 'Guarda';
}

export interface AsignacionCuadrante {
  id: number;
  empleado_id: number;
  puesto_id: number;
  fecha: string;
  turno_id: number;
  turno_codigo: 'D' | 'N' | 'L';
  estado_cuadrante: string;
  puesto_nombre?: string;
}
