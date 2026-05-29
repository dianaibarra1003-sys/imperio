import React from 'react';
import { CeldaTurno } from './CeldaTurno';
import {
  diaSemanaCorto,
  esFinDeSemana,
  esHoy,
  inicialesNombre
} from '../../utils/cuadrante';
import { ResumenNomina, type HorasNomina } from '../ResumenNomina';
import type { EmpleadoCuadrante, AsignacionCuadrante } from './types';

type Props = {
  anio: number;
  mes: number;
  supervisores: EmpleadoCuadrante[];
  guardas: EmpleadoCuadrante[];
  dias: number[];
  obtenerTurno: (empleadoId: number, dia: number) => AsignacionCuadrante | null;
  contarTurnos: (empleadoId: number, codigo: 'D' | 'N' | 'L') => number;
  puedeEditar: boolean;
  onCeldaClick: (empleado: EmpleadoCuadrante, dia: number) => void;
  totalesNomina?: Record<number, HorasNomina & { total_horas_trabajadas?: number }>;
};

const FilaEmpleado: React.FC<{
  empleado: EmpleadoCuadrante;
  anio: number;
  mes: number;
  dias: number[];
  obtenerTurno: Props['obtenerTurno'];
  contarTurnos: Props['contarTurnos'];
  puedeEditar: boolean;
  onCeldaClick: Props['onCeldaClick'];
  totalesNomina?: Props['totalesNomina'];
}> = ({
  empleado,
  anio,
  mes,
  dias,
  obtenerTurno,
  contarTurnos,
  puedeEditar,
  onCeldaClick,
  totalesNomina
}) => (
  <tr className="group hover:bg-imperio-azul/[0.02] transition-colors">
    <td className="sticky left-0 z-10 bg-white group-hover:bg-[#f8f9fd] p-3 border-b border-black/5">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 shrink-0 rounded-xl bg-gradient-to-br from-imperio-azul to-imperio-azul-oscuro text-white text-sm font-bold grid place-items-center">
          {inicialesNombre(empleado.nombre)}
        </div>
        <div className="min-w-0">
          <div className="font-semibold text-imperio-azul-oscuro truncate">{empleado.nombre}</div>
          <div className="text-xs text-black/50">{empleado.rol}</div>
        </div>
      </div>
    </td>
    {dias.map((dia) => {
      const turno = obtenerTurno(empleado.id, dia);
      return (
        <td
          key={dia}
          className={`border-b border-black/5 p-1 align-middle ${
            esFinDeSemana(anio, mes, dia) ? 'bg-slate-50/80' : ''
          }`}
        >
          <CeldaTurno
            turno={turno}
            editable={puedeEditar}
            finde={esFinDeSemana(anio, mes, dia)}
            hoy={esHoy(anio, mes, dia)}
            compact
            onClick={() => onCeldaClick(empleado, dia)}
          />
        </td>
      );
    })}
    <td className="border-b border-black/5 p-2 bg-slate-50/50 min-w-[7rem]">
      <div className="flex justify-center gap-1 flex-wrap mb-1">
        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-green-100 text-green-800">
          D {contarTurnos(empleado.id, 'D')}
        </span>
        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-imperio-azul text-white">
          N {contarTurnos(empleado.id, 'N')}
        </span>
        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-red-100 text-red-800">
          L {contarTurnos(empleado.id, 'L')}
        </span>
      </div>
      {totalesNomina?.[empleado.id] ? (
        <ResumenNomina horas={totalesNomina[empleado.id]} compact />
      ) : null}
    </td>
  </tr>
);

export const CuadranteVistaTabla: React.FC<Props> = ({
  anio,
  mes,
  supervisores,
  guardas,
  dias,
  obtenerTurno,
  contarTurnos,
  puedeEditar,
  onCeldaClick,
  totalesNomina
}) => (
  <div className="overflow-x-auto rounded-xl border border-black/5">
    <table className="w-full border-separate border-spacing-0 min-w-[720px]">
      <thead>
        <tr className="bg-gradient-to-r from-imperio-azul-oscuro to-imperio-azul text-white">
          <th className="sticky left-0 z-20 bg-imperio-azul p-3 w-56 text-left text-sm font-semibold">
            Colaborador
          </th>
          {dias.map((dia) => (
            <th
              key={dia}
              className={`p-1 min-w-[2.85rem] border-l border-white/10 ${
                esFinDeSemana(anio, mes, dia) ? 'bg-white/10' : ''
              } ${esHoy(anio, mes, dia) ? 'bg-imperio-amarillo/30' : ''}`}
            >
              <div className="text-[10px] uppercase opacity-80">{diaSemanaCorto(anio, mes, dia)}</div>
              <div className={`text-sm font-bold ${esHoy(anio, mes, dia) ? 'text-imperio-amarillo' : ''}`}>
                {dia}
              </div>
            </th>
          ))}
          <th className="p-3 text-xs font-semibold w-32 border-l border-white/10">
            D / N / L · Horas
          </th>
        </tr>
      </thead>
      <tbody>
        {supervisores.length > 0 && (
          <>
            <tr>
              <td
                colSpan={dias.length + 2}
                className="bg-imperio-amarillo/90 px-4 py-2 text-xs font-bold text-imperio-azul-oscuro"
              >
                Supervisores · {supervisores.length}
              </td>
            </tr>
            {supervisores.map((e) => (
              <FilaEmpleado
                key={e.id}
                empleado={e}
                anio={anio}
                mes={mes}
                dias={dias}
                obtenerTurno={obtenerTurno}
                contarTurnos={contarTurnos}
                puedeEditar={puedeEditar}
                onCeldaClick={onCeldaClick}
                totalesNomina={totalesNomina}
              />
            ))}
          </>
        )}
        {guardas.length > 0 && (
          <>
            <tr>
              <td
                colSpan={dias.length + 2}
                className="bg-imperio-amarillo/90 px-4 py-2 text-xs font-bold text-imperio-azul-oscuro"
              >
                Guardas · {guardas.length}
              </td>
            </tr>
            {guardas.map((e) => (
              <FilaEmpleado
                key={e.id}
                empleado={e}
                anio={anio}
                mes={mes}
                dias={dias}
                obtenerTurno={obtenerTurno}
                contarTurnos={contarTurnos}
                puedeEditar={puedeEditar}
                onCeldaClick={onCeldaClick}
                totalesNomina={totalesNomina}
              />
            ))}
          </>
        )}
      </tbody>
    </table>
  </div>
);
