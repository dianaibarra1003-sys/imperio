import React, { useEffect, useState } from 'react';
import api from '../../utils/api';
import { nombreMes } from '../../utils/cuadrante';
import { ResumenNomina, type HorasNomina } from '../ResumenNomina';
import { Button } from '../ui/Button';
import { usePermisos } from '../../hooks/usePermisos';

type FilaNomina = HorasNomina & {
  empleado_id: number;
  nombre: string;
  rol: string;
  total_horas_trabajadas: number;
};

type Props = {
  anio: number;
  mes: number;
  rolAcceso?: string;
};

export const PanelNomina: React.FC<Props> = ({ anio, mes, rolAcceso }) => {
  const { puedePublicar } = usePermisos(rolAcceso);
  const [filas, setFilas] = useState<FilaNomina[]>([]);
  const [preview, setPreview] = useState(true);
  const [cargando, setCargando] = useState(true);

  const cargar = async () => {
    setCargando(true);
    try {
      const { data } = await api.get<FilaNomina[]>('/nomina/mes', {
        params: { anio, mes, preview: preview ? 'true' : 'false' }
      });
      setFilas(data);
    } catch {
      setFilas([]);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar();
  }, [anio, mes, preview]);

  const recalcular = async () => {
    await api.post('/nomina/recalcular', { anio, mes });
    setPreview(false);
    cargar();
  };

  if (cargando) {
    return <div className="h-40 rounded-2xl bg-black/5 animate-pulse" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-imperio-azul-oscuro capitalize">
            Nómina · {nombreMes(mes)} {anio}
          </h2>
          <p className="text-sm text-black/55">
            Horas ordinarias, recargos nocturnos y dominicales según turnos asignados.
          </p>
        </div>
        <div className="flex gap-2">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={preview}
              onChange={(e) => setPreview(e.target.checked)}
            />
            Incluir borrador
          </label>
          {puedePublicar ? (
            <Button type="button" variant="secondary" onClick={recalcular}>
              Guardar en BD
            </Button>
          ) : null}
        </div>
      </div>

      {filas.length === 1 ? (
        <ResumenNomina horas={filas[0]} />
      ) : null}

      <div className="overflow-x-auto rounded-xl border border-black/5">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-imperio-azul-oscuro text-white text-left">
              <th className="p-3">Colaborador</th>
              <th className="p-3">Rol</th>
              <th className="p-3 text-right">Diurnas</th>
              <th className="p-3 text-right">Nocturnas</th>
              <th className="p-3 text-right">Dom. día</th>
              <th className="p-3 text-right">Dom. noche</th>
              <th className="p-3 text-right">Extras</th>
              <th className="p-3 text-right font-bold">Total</th>
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.empleado_id} className="border-b border-black/5 hover:bg-black/[0.02]">
                <td className="p-3 font-semibold text-imperio-azul-oscuro">{f.nombre}</td>
                <td className="p-3 text-black/55">{f.rol}</td>
                <td className="p-3 text-right">{f.diurnasOrdinarias.toFixed(1)}</td>
                <td className="p-3 text-right">{f.nocturnasOrdinarias.toFixed(1)}</td>
                <td className="p-3 text-right">{f.diurnlasDominicales.toFixed(1)}</td>
                <td className="p-3 text-right">{f.nocturasDominicales.toFixed(1)}</td>
                <td className="p-3 text-right">{(f.extras ?? 0).toFixed(1)}</td>
                <td className="p-3 text-right font-bold">{f.total_horas_trabajadas.toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
