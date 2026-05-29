import api from './api';

export const descargarCuadrante = async (
  anio: number,
  mes: number,
  formato: 'csv' | 'xlsx',
  puestoId?: number | null
) => {
  const params: Record<string, string | number> = { anio, mes, formato };
  if (puestoId) params.puestoId = puestoId;

  const response = await api.get('/export/cuadrante', {
    params,
    responseType: 'blob'
  });

  const ext = formato === 'xlsx' ? 'xls' : 'csv';
  const blob = new Blob([response.data], {
    type: (response.headers as any)['content-type'] || 'application/octet-stream'
  });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `cuadrante_${anio}_${String(mes).padStart(2, '0')}.${ext}`;
  a.click();
  window.URL.revokeObjectURL(url);
};
