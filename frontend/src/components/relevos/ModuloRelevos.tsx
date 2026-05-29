import React, { useEffect, useState } from 'react';
import api from '../../utils/api';
import { nombreMes } from '../../utils/cuadrante';

type Relevo = {
  id: number;
  fecha_cuadrante: string;
  guarda_original: string;
  guarda_reemplazo: string;
  puesto: string;
  fecha_cambio: string;
  motivo: string;
  estado: string;
};

type Props = {
  anio: number;
  mes: number;
};

export const ModuloRelevos: React.FC<Props> = ({ anio, mes }) => {
  const [lista, setLista] = useState<Relevo[]>([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const cargar = async () => {
      setCargando(true);
      try {
        const { data } = await api.get<Relevo[]>('/relevos', { params: { anio, mes } });
        setLista(data);
      } finally {
        setCargando(false);
      }
    };
    cargar();
  }, [anio, mes]);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-imperio-azul-oscuro capitalize">
          Relevos y auditoría · {nombreMes(mes)} {anio}
        </h2>
        <p className="text-sm text-black/55">
          Historial de reemplazos sin borrar la asignación original del cuadrante.
        </p>
      </div>

      {cargando ? (
        <div className="h-32 rounded-xl bg-black/5 animate-pulse" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-black/5">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-imperio-azul-oscuro text-white text-left">
                <th className="p-3">Fecha turno</th>
                <th className="p-3">Puesto</th>
                <th className="p-3">Original</th>
                <th className="p-3">Reemplazo</th>
                <th className="p-3">Motivo</th>
                <th className="p-3">Registro</th>
              </tr>
            </thead>
            <tbody>
              {lista.map((r) => (
                <tr key={r.id} className="border-b border-black/5">
                  <td className="p-3">{String(r.fecha_cuadrante).slice(0, 10)}</td>
                  <td className="p-3">{r.puesto}</td>
                  <td className="p-3">{r.guarda_original}</td>
                  <td className="p-3 font-semibold text-imperio-azul">{r.guarda_reemplazo}</td>
                  <td className="p-3 text-black/60">{r.motivo}</td>
                  <td className="p-3 text-xs text-black/45">
                    {new Date(r.fecha_cambio).toLocaleString('es-CO')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!lista.length ? (
            <p className="p-8 text-center text-black/45">No hay relevos registrados este mes.</p>
          ) : null}
        </div>
      )}
    </div>
  );
};
