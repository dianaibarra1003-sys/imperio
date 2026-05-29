import React from 'react';
import { CeldaTurno } from './CeldaTurno';
import {
  diaSemanaCorto,
  esFinDeSemana,
  esHoy,
  inicialesNombre
} from '../../utils/cuadrante';
import type { EmpleadoCuadrante, AsignacionCuadrante } from './types';

type Props = {
  anio: number;
  mes: number;
  empleados: EmpleadoCuadrante[];
  dias: number[];
  obtenerTurno: (empleadoId: number, dia: number) => AsignacionCuadrante | null;
  contarTurnos: (empleadoId: number, codigo: 'D' | 'N' | 'L') => number;
  puedeEditar: boolean;
  onCeldaClick: (empleado: EmpleadoCuadrante, dia: number) => void;
};

const TarjetaEmpleado: React.FC<{
  empleado: EmpleadoCuadrante;
  anio: number;
  mes: number;
  dias: number[];
  obtenerTurno: Props['obtenerTurno'];
  contarTurnos: Props['contarTurnos'];
  puedeEditar: boolean;
  onCeldaClick: Props['onCeldaClick'];
}> = ({
  empleado,
  anio,
  mes,
  dias,
  obtenerTurno,
  contarTurnos,
  puedeEditar,
  onCeldaClick
}) => (
  <article className="cuadrante-card">
    <header className="cuadrante-card-header">
      <div className="flex items-start gap-3">
        <div className="h-12 w-12 shrink-0 rounded-2xl bg-gradient-to-br from-imperio-azul to-imperio-azul-oscuro text-white font-bold grid place-items-center shadow-md shadow-imperio-azul/20">
          {inicialesNombre(empleado.nombre)}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-bold text-imperio-azul-oscuro leading-tight">{empleado.nombre}</h3>
          <span
            className={`inline-block mt-1 text-[11px] font-semibold uppercase px-2 py-0.5 rounded-full ${
              empleado.rol === 'Supervisor'
                ? 'bg-imperio-amarillo/40 text-imperio-azul-oscuro'
                : 'bg-imperio-azul/10 text-imperio-azul'
            }`}
          >
            {empleado.rol}
          </span>
        </div>
      </div>
      <div className="flex gap-2 mt-4">
        <span className="resumen-chip resumen-chip-d">Día {contarTurnos(empleado.id, 'D')}</span>
        <span className="resumen-chip resumen-chip-n">Noche {contarTurnos(empleado.id, 'N')}</span>
        <span className="resumen-chip resumen-chip-l">Libre {contarTurnos(empleado.id, 'L')}</span>
      </div>
    </header>
    <div className="cuadrante-card-grid">
      {dias.map((dia) => {
        const turno = obtenerTurno(empleado.id, dia);
        return (
          <div
            key={dia}
            className={`dia-celda-wrapper ${esFinDeSemana(anio, mes, dia) ? 'dia-celda-finde' : ''} ${
              esHoy(anio, mes, dia) ? 'dia-celda-hoy' : ''
            }`}
          >
            <span className="dia-celda-num">{dia}</span>
            <span className="dia-celda-dow">{diaSemanaCorto(anio, mes, dia)}</span>
            <CeldaTurno
              turno={turno}
              editable={puedeEditar}
              compact
              onClick={() => onCeldaClick(empleado, dia)}
            />
          </div>
        );
      })}
    </div>
  </article>
);

export const CuadranteVistaTarjetas: React.FC<Props> = ({
  anio,
  mes,
  empleados,
  dias,
  obtenerTurno,
  contarTurnos,
  puedeEditar,
  onCeldaClick
}) => {
  const supervisores = empleados.filter((e) => e.rol === 'Supervisor');
  const guardas = empleados.filter((e) => e.rol === 'Guarda');

  const bloque = (titulo: string, lista: EmpleadoCuadrante[]) =>
    lista.length > 0 ? (
      <section className="space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-imperio-azul-oscuro/80 px-1">
          {titulo}
        </h2>
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {lista.map((e) => (
            <TarjetaEmpleado
              key={e.id}
              empleado={e}
              anio={anio}
              mes={mes}
              dias={dias}
              obtenerTurno={obtenerTurno}
              contarTurnos={contarTurnos}
              puedeEditar={puedeEditar}
              onCeldaClick={onCeldaClick}
            />
          ))}
        </div>
      </section>
    ) : null;

  return (
    <div className="space-y-8">
      {bloque('Supervisores', supervisores)}
      {bloque('Guardas de seguridad', guardas)}
    </div>
  );
};
