export type RolAcceso = 'Admin' | 'Supervisor' | 'Guarda';

export const usePermisos = (rol?: string) => {
  const rolAcceso = (rol || 'Guarda') as RolAcceso;

  return {
    rolAcceso,
    puedeEditar: rolAcceso === 'Admin' || rolAcceso === 'Supervisor',
    puedePublicar: rolAcceso === 'Admin',
    puedeAplicarPatron: rolAcceso === 'Admin',
    puedeRelevo: rolAcceso === 'Admin' || rolAcceso === 'Supervisor',
    puedeExportar: rolAcceso === 'Admin' || rolAcceso === 'Supervisor',
    puedeVerOperaciones: rolAcceso === 'Admin' || rolAcceso === 'Supervisor',
    puedeGestionarPersonal: rolAcceso === 'Admin',
    soloLectura: rolAcceso === 'Guarda'
  };
};
