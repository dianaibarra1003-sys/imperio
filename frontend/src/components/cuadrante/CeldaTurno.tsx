import React from 'react';
import { TurnoBadge } from '../turnos/TurnoBadge';
import type { AsignacionCuadrante } from './types';
import type { CodigoTurno } from '../../utils/cuadrante';

type Props = {
  turno: AsignacionCuadrante | null;
  editable: boolean;
  finde?: boolean;
  hoy?: boolean;
  onClick?: () => void;
  compact?: boolean;
};

export const CeldaTurno: React.FC<Props> = ({
  turno,
  editable,
  finde,
  hoy,
  onClick,
  compact
}) => {
  const publicado = turno?.estado_cuadrante === 'Publicado';
  const puedeClic = editable && onClick;
  const codigo = (turno?.turno_codigo as CodigoTurno) ?? null;

  return (
    <button
      type="button"
      disabled={!puedeClic}
      onClick={puedeClic ? onClick : undefined}
      title={
        turno
          ? `${turno.turno_codigo} · ${turno.estado_cuadrante}${publicado ? ' (publicado)' : ''}`
          : editable
            ? 'Clic para asignar turno'
            : 'Sin turno'
      }
      className={`
        celda-turno w-full
        ${compact ? 'celda-turno-compact' : ''}
        ${finde ? 'celda-turno-finde' : ''}
        ${hoy ? 'celda-turno-hoy' : ''}
        ${puedeClic ? 'celda-turno-editable' : ''}
        ${publicado ? 'celda-turno-publicado' : ''}
      `}
    >
      <TurnoBadge codigo={codigo} compact />
      {publicado ? <span className="celda-lock" aria-hidden>🔒</span> : null}
    </button>
  );
};
