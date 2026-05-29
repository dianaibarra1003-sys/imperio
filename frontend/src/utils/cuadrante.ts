export type CodigoTurno = 'D' | 'N' | 'L';

export const fechaDelDia = (anio: number, mes: number, dia: number) =>
  `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;

export const nombreMes = (mes: number) =>
  new Date(2000, mes - 1, 1).toLocaleString('es-CO', { month: 'long' });

export const diaSemanaCorto = (anio: number, mes: number, dia: number) =>
  new Date(anio, mes - 1, dia).toLocaleString('es-CO', { weekday: 'short' });

export const esFinDeSemana = (anio: number, mes: number, dia: number) => {
  const d = new Date(anio, mes - 1, dia).getDay();
  return d === 0 || d === 6;
};

export const esHoy = (anio: number, mes: number, dia: number) => {
  const hoy = new Date();
  return (
    hoy.getFullYear() === anio &&
    hoy.getMonth() + 1 === mes &&
    hoy.getDate() === dia
  );
};

export const inicialesNombre = (nombre: string) =>
  nombre
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
