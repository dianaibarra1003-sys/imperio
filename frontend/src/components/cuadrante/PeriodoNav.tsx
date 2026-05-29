import React from 'react';
import { nombreMes } from '../../utils/cuadrante';
import { Button } from '../ui/Button';

type Props = {
  anio: number;
  mes: number;
  onChange: (anio: number, mes: number) => void;
};

export const PeriodoNav: React.FC<Props> = ({ anio, mes, onChange }) => {
  const irMes = (delta: number) => {
    let m = mes + delta;
    let a = anio;
    if (m < 1) {
      m = 12;
      a -= 1;
    }
    if (m > 12) {
      m = 1;
      a += 1;
    }
    onChange(a, m);
  };

  const irHoy = () => {
    const hoy = new Date();
    onChange(hoy.getFullYear(), hoy.getMonth() + 1);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button type="button" variant="secondary" onClick={() => irMes(-1)} aria-label="Mes anterior">
        ←
      </Button>
      <div className="min-w-[10rem] text-center px-3">
        <div className="text-lg font-bold text-imperio-azul-oscuro capitalize leading-tight">
          {nombreMes(mes)} {anio}
        </div>
        <div className="text-xs text-black/50">Periodo del cuadrante</div>
      </div>
      <Button type="button" variant="secondary" onClick={() => irMes(1)} aria-label="Mes siguiente">
        →
      </Button>
      <Button type="button" variant="secondary" onClick={irHoy} className="ml-1">
        Hoy
      </Button>
    </div>
  );
};
