import React, { useState } from 'react';
import api from '../../utils/api';
import { Button } from '../ui/Button';
import { nombreMes, type CodigoTurno } from '../../utils/cuadrante';
import type { EmpleadoCuadrante } from './types';

type Puesto = { id: number; nombre_cliente: string };

type Props = {
  abierto: boolean;
  onCerrar: () => void;
  empleados: EmpleadoCuadrante[];
  puestos: Puesto[];
  anio: number;
  mes: number;
  onAplicado: () => void;
};

const PATRONES: { nombre: string; secuencia: CodigoTurno[] }[] = [
  { nombre: '2D · 2N · 2L', secuencia: ['D', 'D', 'N', 'N', 'L', 'L'] },
  { nombre: '4D · 4N · 4L', secuencia: ['D', 'D', 'D', 'D', 'N', 'N', 'N', 'N', 'L', 'L', 'L', 'L'] },
  { nombre: 'D · N · L', secuencia: ['D', 'N', 'L'] }
];

export const PatronTurnosModal: React.FC<Props> = ({
  abierto,
  onCerrar,
  empleados,
  puestos,
  anio,
  mes,
  onAplicado
}) => {
  const [puestoId, setPuestoId] = useState(puestos[0]?.id ?? 1);
  const [secuencia, setSecuencia] = useState<CodigoTurno[]>(['D', 'D', 'N', 'N', 'L', 'L']);
  const [seleccionados, setSeleccionados] = useState<number[]>(empleados.map((e) => e.id));
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!abierto) return null;

  const toggleEmpleado = (id: number) => {
    setSeleccionados((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const agregarCodigo = (c: CodigoTurno) => setSecuencia((s) => [...s, c]);

  const aplicar = async () => {
    if (!seleccionados.length) {
      setError('Selecciona al menos un colaborador');
      return;
    }
    setCargando(true);
    setError(null);
    try {
      await api.post('/cuadrante/aplicar-patron', {
        empleadoIds: seleccionados,
        puestoId: Number(puestoId),
        anio,
        mes,
        secuencia
      });
      onAplicado();
      onCerrar();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Error al aplicar patrón');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onCerrar} role="presentation">
      <div className="modal-panel modal-panel-wide" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-start mb-4">
          <div>
            <h2 className="text-xl font-bold text-imperio-azul-oscuro">Autorrellenar con patrón</h2>
            <p className="text-sm text-black/60 capitalize">
              {nombreMes(mes)} {anio} · solo Admin
            </p>
          </div>
          <button type="button" onClick={onCerrar} className="modal-close">
            ×
          </button>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-semibold mb-2">Puesto</label>
            <select
              className="gi-input mb-4"
              value={puestoId}
              onChange={(e) => setPuestoId(Number(e.target.value))}
            >
              {puestos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre_cliente}
                </option>
              ))}
            </select>

            <p className="text-sm font-semibold mb-2">Patrones rápidos</p>
            <div className="flex flex-wrap gap-2 mb-4">
              {PATRONES.map((p) => (
                <button
                  key={p.nombre}
                  type="button"
                  className="text-xs font-semibold px-3 py-2 rounded-lg border border-imperio-azul/20 text-imperio-azul hover:bg-imperio-azul/5"
                  onClick={() => setSecuencia(p.secuencia)}
                >
                  {p.nombre}
                </button>
              ))}
            </div>

            <p className="text-sm font-semibold mb-2">Secuencia (se repite todo el mes)</p>
            <div className="flex flex-wrap gap-2 mb-2 min-h-[2rem]">
              {secuencia.map((c, i) => (
                <span key={`${c}-${i}`} className={`turno-pill turno-pill-${c.toLowerCase()} turno-pill-sm`}>
                  {c}
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              {(['D', 'N', 'L'] as CodigoTurno[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  className="gi-btn-secondary text-xs py-1.5"
                  onClick={() => agregarCodigo(c)}
                >
                  + {c}
                </button>
              ))}
              <button
                type="button"
                className="gi-btn-secondary text-xs py-1.5"
                onClick={() => setSecuencia([])}
              >
                Limpiar
              </button>
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold mb-2">Colaboradores</p>
            <div className="max-h-64 overflow-y-auto space-y-2 border border-black/5 rounded-xl p-3">
              {empleados.map((e) => (
                <label
                  key={e.id}
                  className="flex items-center gap-2 text-sm cursor-pointer hover:bg-black/[0.02] p-2 rounded-lg"
                >
                  <input
                    type="checkbox"
                    checked={seleccionados.includes(e.id)}
                    onChange={() => toggleEmpleado(e.id)}
                  />
                  <span className="font-medium">{e.nombre}</span>
                  <span className="text-black/40 text-xs">{e.rol}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {error ? (
          <div className="mt-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
            {error}
          </div>
        ) : null}

        <div className="flex justify-end gap-2 mt-6">
          <Button variant="secondary" type="button" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="button" disabled={cargando} onClick={aplicar}>
            {cargando ? 'Aplicando…' : 'Aplicar patrón al mes'}
          </Button>
        </div>
      </div>
    </div>
  );
};
