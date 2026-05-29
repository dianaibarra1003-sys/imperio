import React from 'react';

export type HorasNomina = {
  diurnasOrdinarias: number;
  nocturnasOrdinarias: number;
  diurnlasDominicales: number;
  nocturasDominicales: number;
  extras?: number;
  total_horas_trabajadas?: number;
};

type Props = {
  horas: HorasNomina;
  compact?: boolean;
};

export const ResumenNomina: React.FC<Props> = ({ horas, compact }) => {
  const items = [
    { label: 'Diurnas', value: horas.diurnasOrdinarias, cls: 'border-imperio-azul text-imperio-azul' },
    { label: 'Nocturnas', value: horas.nocturnasOrdinarias, cls: 'border-imperio-amarillo text-imperio-azul-oscuro' },
    { label: 'Dom. día', value: horas.diurnlasDominicales, cls: 'border-emerald-500 text-emerald-700' },
    { label: 'Dom. noche', value: horas.nocturasDominicales, cls: 'border-blue-500 text-blue-700' },
    { label: 'Extras', value: horas.extras || 0, cls: 'border-rose-500 text-rose-700' }
  ];

  if (compact) {
    return (
      <div className="flex flex-wrap gap-1 justify-center text-[9px] font-semibold">
        {items.map((i) => (
          <span key={i.label} className="px-1 py-0.5 rounded bg-black/[0.04] text-black/60" title={i.label}>
            {i.label.slice(0, 3)} {i.value.toFixed(0)}h
          </span>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
      {items.map((i) => (
        <div key={i.label} className={`bg-white p-4 rounded-xl shadow-sm border-l-4 ${i.cls}`}>
          <p className="text-xs text-black/55">{i.label}</p>
          <p className="text-2xl font-bold leading-tight">{i.value.toFixed(1)} h</p>
        </div>
      ))}
    </div>
  );
};

export default ResumenNomina;
