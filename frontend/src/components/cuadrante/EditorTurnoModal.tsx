import React, { useEffect, useState } from 'react';
import api from '../../utils/api';
import { Button } from '../ui/Button';
import { fechaDelDia, nombreMes, type CodigoTurno } from '../../utils/cuadrante';
import { TurnoBadge } from '../turnos/TurnoBadge';
import type { AsignacionCuadrante, EmpleadoCuadrante } from './types';

type Puesto = { id: number; nombre_cliente: string };

type Props = {
  abierto: boolean;
  onCerrar: () => void;
  empleado: EmpleadoCuadrante | null;
  dia: number | null;
  anio: number;
  mes: number;
  asignacion: AsignacionCuadrante | null;
  puestos: Puesto[];
  puedeEditar: boolean;
  puedeRelevo?: boolean;
  turnoAnteriorCodigo?: 'D' | 'N' | 'L' | null;
  onGuardado: () => void;
  onRelevo?: () => void;
};

export const EditorTurnoModal: React.FC<Props> = ({
  abierto,
  onCerrar,
  empleado,
  dia,
  anio,
  mes,
  asignacion,
  puestos,
  puedeEditar,
  puedeRelevo,
  turnoAnteriorCodigo,
  onGuardado,
  onRelevo
}) => {
  const [puestoId, setPuestoId] = useState<number>(puestos[0]?.id ?? 1);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [puestosAutorizados, setPuestosAutorizados] = useState<number[]>([]);

  const bloqueado = asignacion?.estado_cuadrante === 'Publicado';
  const editable = puedeEditar && !bloqueado;

  useEffect(() => {
    if (!abierto) return;
    setError(null);
    setPuestoId(asignacion?.puesto_id ?? puestos[0]?.id ?? 1);
    
    // Intentar cargar puestos autorizados del empleado (solo como referencia)
    if (empleado && puedeEditar) {
      api
        .get<{ puestoIds: number[]; turnoIds: number[] }>(`/admin/colaboradores/${empleado.id}/autorizaciones`)
        .then((res) => {
          setPuestosAutorizados(res.data.puestoIds || []);
        })
        .catch(() => {
          // Si no puede obtenerlos, simplemente continuar
          setPuestosAutorizados([]);
        });
    }
  }, [abierto, asignacion, puestos, empleado, puedeEditar]);

  if (!abierto || !empleado || !dia) return null;

  const fecha = fechaDelDia(anio, mes, dia);

  const guardarTurno = async (codigo: CodigoTurno) => {
    if (!editable) return;
    if (codigo === 'D' && turnoAnteriorCodigo === 'N') {
      setError('Regla de fatiga: no puedes asignar Día después de Noche sin un día Libre.');
      return;
    }
    setGuardando(true);
    setError(null);
    try {
      await api.post('/cuadrante/asignar', {
        empleadoId: empleado.id,
        puestoId: Number(puestoId),
        fecha,
        codigoTurno: codigo
      });
      onGuardado();
      onCerrar();
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || 'No se pudo guardar el turno';
      setError(errorMsg);
      
      // Si es error de autorización y tenemos puestos autorizados, mostrar cuáles están disponibles
      if (
        errorMsg.includes('no está autorizado para ese puesto') &&
        puestosAutorizados.length > 0
      ) {
        const puestosAuth = puestos.filter((p) => puestosAutorizados.includes(p.id));
        if (puestosAuth.length > 0) {
          console.log('Puestos autorizados:', puestosAuth);
          // Automáticamente cambiar al primer puesto autorizado
          setPuestoId(puestosAuth[0].id);
        }
      }
    } finally {
      setGuardando(false);
    }
  };

  const quitarTurno = async () => {
    if (!editable || !asignacion) return;
    setGuardando(true);
    setError(null);
    try {
      await api.delete(`/cuadrante/${asignacion.id}`);
      onGuardado();
      onCerrar();
    } catch (err: any) {
      setError(err.response?.data?.error || 'No se pudo quitar el turno');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onCerrar} role="presentation">
      <div
        className="modal-panel"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-labelledby="editor-turno-titulo"
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-imperio-azul">
              {editable ? 'Editar turno' : 'Detalle del turno'}
            </p>
            <h2 id="editor-turno-titulo" className="text-xl font-bold text-imperio-azul-oscuro">
              {empleado.nombre}
            </h2>
            <p className="text-sm text-black/60 capitalize">
              {nombreMes(mes)} {anio} · día {dia} ({fecha})
            </p>
          </div>
          <button type="button" onClick={onCerrar} className="modal-close" aria-label="Cerrar">
            ×
          </button>
        </div>

        {bloqueado ? (
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-900 mb-4">
            Este turno ya está <strong>publicado</strong>. Solo un administrador puede volver a borrador
            desde el flujo de nómina (próximamente). Por ahora es solo lectura.
          </div>
        ) : null}

        {!puedeEditar ? (
          <div className="rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-700 mb-4">
            Tu rol es de consulta. No puedes modificar turnos.
          </div>
        ) : null}

        <div className="mb-4">
          <label className="block text-sm font-semibold text-imperio-azul-oscuro mb-2">
            Puesto / cliente
          </label>
          <select
            className="gi-input"
            value={puestoId}
            disabled={!editable}
            onChange={(e) => setPuestoId(Number(e.target.value))}
          >
            {puestos.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre_cliente}
              </option>
            ))}
          </select>
          
          {puestosAutorizados.length > 0 && 
           !puestosAutorizados.includes(Number(puestoId)) && 
           editable ? (
            <p className="text-xs text-amber-700 mt-1">
              ⚠️ Este empleado no está autorizado para este puesto. Puestos autorizados: {' '}
              {puestos
                .filter((p) => puestosAutorizados.includes(p.id))
                .map((p) => p.nombre_cliente)
                .join(', ') || 'ninguno'}
            </p>
          ) : null}
        </div>

        <div className="mb-4">
          <p className="text-sm font-semibold text-imperio-azul-oscuro mb-2">Turno asignado</p>
          <div className="flex items-center gap-3">
            <TurnoBadge codigo={asignacion?.turno_codigo ?? null} showLabel />
            {asignacion?.puesto_nombre ? (
              <span className="text-sm text-black/55">{asignacion.puesto_nombre}</span>
            ) : null}
          </div>
        </div>

        {editable ? (
          <>
            <p className="text-sm font-semibold text-imperio-azul-oscuro mb-3">
              Elige el turno para este día
            </p>
            <div className="grid grid-cols-3 gap-3 mb-4">
              {(['D', 'N', 'L'] as CodigoTurno[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  disabled={guardando}
                  onClick={() => guardarTurno(c)}
                  className={`turno-picker turno-picker-${c.toLowerCase()}`}
                >
                  <span className="text-2xl font-bold">{c}</span>
                  <span className="text-xs opacity-80">
                    {c === 'D' ? 'Día' : c === 'N' ? 'Noche' : 'Libre'}
                  </span>
                </button>
              ))}
            </div>
            {asignacion ? (
              <Button
                type="button"
                variant="secondary"
                className="w-full"
                disabled={guardando}
                onClick={quitarTurno}
              >
                Quitar asignación de este día
              </Button>
            ) : null}
          </>
        ) : null}

        {asignacion && puedeRelevo && onRelevo ? (
          <div className="mt-3">
            <Button type="button" variant="accent" className="w-full" onClick={onRelevo}>
              Registrar relevo (reemplazo)
            </Button>
          </div>
        ) : null}

        {error ? (
          <div className="mt-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800 space-y-2">
            <div className="font-semibold">⚠️ {error}</div>
            {error.includes('no está autorizado') && puestosAutorizados.length > 0 && (
              <div>
                <div className="text-xs opacity-85 mt-1">
                  Puestos disponibles para este empleado:
                </div>
                <div className="flex flex-wrap gap-1 mt-1">
                  {puestos
                    .filter((p) => puestosAutorizados.includes(p.id))
                    .map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        className="text-xs bg-red-100 hover:bg-red-200 px-2 py-1 rounded transition"
                        onClick={() => setPuestoId(p.id)}
                      >
                        {p.nombre_cliente}
                      </button>
                    ))}
                </div>
                {puestosAutorizados.length === 0 && (
                  <div className="text-xs opacity-85 mt-2">
                    Este empleado no tiene puestos autorizados. Contacta al administrador.
                  </div>
                )}
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
};
