import React, { useState } from 'react';
import api from '../../utils/api';
import { Button } from '../ui/Button';
import type { AsignacionCuadrante, EmpleadoCuadrante } from '../cuadrante/types';

type Props = {
  abierto: boolean;
  onCerrar: () => void;
  asignacion: AsignacionCuadrante | null;
  empleados: EmpleadoCuadrante[];
  onHecho: () => void;
};

export const RelevoModal: React.FC<Props> = ({
  abierto,
  onCerrar,
  asignacion,
  empleados,
  onHecho
}) => {
  const [reemplazoId, setReemplazoId] = useState<number>(0);
  const [motivo, setMotivo] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!abierto || !asignacion) return null;

  const candidatos = empleados.filter((e) => e.id !== asignacion.empleado_id);

  const aplicar = async () => {
    if (!reemplazoId) {
      setError('Seleccione el guarda de reemplazo');
      return;
    }
    setCargando(true);
    setError(null);
    try {
      await api.post('/relevos', {
        cuadranteId: asignacion.id,
        guardaReemplazoId: reemplazoId,
        motivo
      });
      onHecho();
      onCerrar();
    } catch (err: unknown) {
      const ex = err as { response?: { data?: { error?: string } } };
      setError(ex.response?.data?.error || 'No se pudo registrar el relevo');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onCerrar}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-bold text-imperio-azul-oscuro mb-2">Registrar relevo</h2>
        <p className="text-sm text-black/55 mb-4">
          Turno del {String(asignacion.fecha).slice(0, 10)} · {asignacion.turno_codigo}. La trazabilidad
          queda en auditoría.
        </p>
        <label className="block text-sm font-semibold mb-1">Guarda de reemplazo</label>
        <select
          className="gi-input mb-3"
          value={reemplazoId || ''}
          onChange={(e) => setReemplazoId(Number(e.target.value))}
        >
          <option value="">Seleccionar…</option>
          {candidatos.map((e) => (
            <option key={e.id} value={e.id}>
              {e.nombre} ({e.rol})
            </option>
          ))}
        </select>
        <label className="block text-sm font-semibold mb-1">Motivo</label>
        <textarea
          className="gi-input min-h-[72px] mb-4"
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          placeholder="Ej. incapacidad, permiso, contingencia operativa"
        />
        {error ? <p className="text-sm text-red-700 mb-3">{error}</p> : null}
        <div className="flex gap-2 justify-end">
          <Button variant="secondary" type="button" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="button" disabled={cargando} onClick={aplicar}>
            Confirmar relevo
          </Button>
        </div>
      </div>
    </div>
  );
};
