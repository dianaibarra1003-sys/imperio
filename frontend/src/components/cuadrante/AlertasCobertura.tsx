import React, { useEffect, useState } from 'react';
import api from '../../utils/api';

type Hueco = {
  puesto_nombre: string;
  dia: number;
  fecha: string;
  falta_dia: boolean;
  falta_noche: boolean;
};

type Props = {
  anio: number;
  mes: number;
  puestoFiltro?: number | null;
};

export const AlertasCobertura: React.FC<Props> = ({ anio, mes, puestoFiltro }) => {
  const [huecos, setHuecos] = useState<Hueco[]>([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const cargar = async () => {
      setCargando(true);
      try {
        const params: Record<string, number> = { anio, mes };
        if (puestoFiltro) params.puestoId = puestoFiltro;
        const { data } = await api.get<{ huecos: Hueco[] }>('/cuadrante/cobertura', { params });
        setHuecos(data.huecos ?? []);
      } catch {
        setHuecos([]);
      } finally {
        setCargando(false);
      }
    };
    cargar();
  }, [anio, mes, puestoFiltro]);

  if (cargando) {
    return <div className="h-20 rounded-xl bg-black/5 animate-pulse" />;
  }

  if (!huecos.length) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
        Cobertura 24/7: sin huecos detectados en puestos con servicio continuo.
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-red-300 bg-red-50 overflow-hidden">
      <div className="px-4 py-3 bg-red-100/80 border-b border-red-200">
        <p className="font-bold text-red-900">
          Alerta crítica: {huecos.length} día(s) sin cobertura D y/o N
        </p>
        <p className="text-xs text-red-800/80 mt-1">
          Revise el cuadrante antes de publicar el mes.
        </p>
      </div>
      <ul className="max-h-48 overflow-y-auto divide-y divide-red-100 text-sm">
        {huecos.slice(0, 40).map((h) => (
          <li key={`${h.puesto_nombre}-${h.fecha}`} className="px-4 py-2 flex justify-between gap-2">
            <span className="font-medium text-red-950">
              {h.puesto_nombre} · día {h.dia}
            </span>
            <span className="text-red-800 shrink-0">
              {h.falta_dia && h.falta_noche
                ? 'Sin D ni N'
                : h.falta_dia
                  ? 'Falta turno Día'
                  : 'Falta turno Noche'}
            </span>
          </li>
        ))}
      </ul>
      {huecos.length > 40 ? (
        <p className="text-xs text-red-700 px-4 py-2">… y {huecos.length - 40} más</p>
      ) : null}
    </div>
  );
};
