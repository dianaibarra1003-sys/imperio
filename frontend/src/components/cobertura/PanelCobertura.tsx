import React from 'react';
import { AlertasCobertura } from '../cuadrante/AlertasCobertura';
import { nombreMes } from '../../utils/cuadrante';

type Props = {
  anio: number;
  mes: number;
  puestoFiltro?: number | null;
};

export const PanelCobertura: React.FC<Props> = (props) => (
  <div className="space-y-4">
    <div>
      <h2 className="text-xl font-bold text-imperio-azul-oscuro capitalize">
        Cobertura 24/7 · {nombreMes(props.mes)} {props.anio}
      </h2>
      <p className="text-sm text-black/55">
        Validación automática de turnos Día y Noche por puesto con servicio continuo.
      </p>
    </div>
    <AlertasCobertura {...props} />
  </div>
);
