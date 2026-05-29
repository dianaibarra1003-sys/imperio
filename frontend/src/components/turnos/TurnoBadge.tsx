import React from 'react';
import type { CodigoTurno } from '../../utils/cuadrante';

const config: Record<
  CodigoTurno,
  { label: string; horario: string; className: string }
> = {
  D: {
    label: 'Día',
    horario: '06:00 – 18:00',
    className: 'turno-pill-d'
  },
  N: {
    label: 'Noche',
    horario: '18:00 – 06:00',
    className: 'turno-pill-n'
  },
  L: {
    label: 'Libre',
    horario: 'Descanso',
    className: 'turno-pill-l'
  }
};

type Props = {
  codigo?: CodigoTurno | null;
  compact?: boolean;
  showLabel?: boolean;
};

export const TurnoBadge: React.FC<Props> = ({
  codigo,
  compact = false,
  showLabel = false
}) => {
  if (!codigo) {
    return (
      <span
        className={`turno-pill-vacio ${compact ? 'turno-pill-vacio-sm' : ''}`}
        title="Sin turno asignado"
      >
        —
      </span>
    );
  }

  const c = config[codigo];

  return (
    <div
      className={`turno-pill ${c.className} ${compact ? 'turno-pill-sm' : ''}`}
      title={`${c.label} · ${c.horario}`}
    >
      <span className="turno-pill-code">{codigo}</span>
      {showLabel && !compact ? (
        <span className="turno-pill-label">{c.label}</span>
      ) : null}
    </div>
  );
};

export const LeyendaTurnos: React.FC = () => (
  <div className="flex flex-wrap gap-2">
    {(['D', 'N', 'L'] as CodigoTurno[]).map((c) => (
      <div key={c} className="flex items-center gap-2 rounded-full bg-white/80 border border-black/5 px-3 py-1.5 text-xs">
        <TurnoBadge codigo={c} compact />
        <span className="text-black/70">
          {config[c].label}
          <span className="hidden sm:inline text-black/40"> · {config[c].horario}</span>
        </span>
      </div>
    ))}
  </div>
);
