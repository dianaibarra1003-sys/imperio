import React, { useEffect, useState } from 'react';
import api from '../../utils/api';
import { nombreMes } from '../../utils/cuadrante';
import { Button } from '../ui/Button';
import { usePermisos } from '../../hooks/usePermisos';
import type { EmpleadoCuadrante } from '../cuadrante/types';

type Novedad = {
  id: number;
  empleado_id: number;
  empleado_nombre: string;
  fecha_inicio: string;
  fecha_fin: string;
  tipo_novedad: string;
  observaciones?: string;
  estado: string;
};

type Props = {
  anio: number;
  mes: number;
  empleados: EmpleadoCuadrante[];
  rolAcceso?: string;
};

export const ModuloNovedades: React.FC<Props> = ({ anio, mes, empleados, rolAcceso }) => {
  const { puedeEditar } = usePermisos(rolAcceso);
  const [lista, setLista] = useState<Novedad[]>([]);
  const [form, setForm] = useState({
    empleadoId: empleados[0]?.id ?? 0,
    fechaInicio: '',
    fechaFin: '',
    tipoNovedad: 'Incapacidad',
    observaciones: ''
  });
  const [error, setError] = useState<string | null>(null);

  const cargar = async () => {
    const { data } = await api.get<Novedad[]>('/novedades', { params: { anio, mes } });
    setLista(data);
  };

  useEffect(() => {
    cargar();
  }, [anio, mes]);

  useEffect(() => {
    if (empleados[0]) setForm((f) => ({ ...f, empleadoId: empleados[0].id }));
  }, [empleados]);

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.post('/novedades', form);
      setForm((f) => ({ ...f, observaciones: '', fechaInicio: '', fechaFin: '' }));
      cargar();
    } catch (err: unknown) {
      const ex = err as { response?: { data?: { error?: string } } };
      setError(ex.response?.data?.error || 'Error al guardar');
    }
  };

  const cambiarEstado = async (id: number, estado: string) => {
    await api.patch(`/novedades/${id}/estado`, { estado });
    cargar();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-imperio-azul-oscuro capitalize">
          Novedades e incidencias · {nombreMes(mes)} {anio}
        </h2>
        <p className="text-sm text-black/55">Incapacidades, permisos y calamidades vinculados a nómina.</p>
      </div>

      {puedeEditar || rolAcceso === 'Guarda' ? (
        <form onSubmit={guardar} className="gi-card p-5 space-y-4">
          <h3 className="font-semibold text-imperio-azul-oscuro">Registrar novedad</h3>
          <div className="grid md:grid-cols-2 gap-4">
            {empleados.length > 1 ? (
              <div>
                <label className="block text-sm font-semibold mb-1">Colaborador</label>
                <select
                  className="gi-input"
                  value={form.empleadoId}
                  onChange={(e) => setForm({ ...form, empleadoId: Number(e.target.value) })}
                >
                  {empleados.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.nombre}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
            <div>
              <label className="block text-sm font-semibold mb-1">Tipo</label>
              <select
                className="gi-input"
                value={form.tipoNovedad}
                onChange={(e) => setForm({ ...form, tipoNovedad: e.target.value })}
              >
                <option>Incapacidad</option>
                <option>Permiso No Remunerado</option>
                <option>Permiso Remunerado</option>
                <option>Calamidad</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Desde</label>
              <input
                type="date"
                className="gi-input"
                required
                value={form.fechaInicio}
                onChange={(e) => setForm({ ...form, fechaInicio: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Hasta</label>
              <input
                type="date"
                className="gi-input"
                required
                value={form.fechaFin}
                onChange={(e) => setForm({ ...form, fechaFin: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Observaciones</label>
            <textarea
              className="gi-input min-h-[80px]"
              value={form.observaciones}
              onChange={(e) => setForm({ ...form, observaciones: e.target.value })}
            />
          </div>
          {error ? <p className="text-sm text-red-700">{error}</p> : null}
          <Button type="submit">Registrar</Button>
        </form>
      ) : null}

      <div className="overflow-x-auto rounded-xl border border-black/5">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-100 text-left">
              <th className="p-3">Colaborador</th>
              <th className="p-3">Tipo</th>
              <th className="p-3">Periodo</th>
              <th className="p-3">Estado</th>
              {puedeEditar ? <th className="p-3" /> : null}
            </tr>
          </thead>
          <tbody>
            {lista.map((n) => (
              <tr key={n.id} className="border-b border-black/5">
                <td className="p-3 font-medium">{n.empleado_nombre}</td>
                <td className="p-3">{n.tipo_novedad}</td>
                <td className="p-3 text-black/60">
                  {String(n.fecha_inicio).slice(0, 10)} → {String(n.fecha_fin).slice(0, 10)}
                </td>
                <td className="p-3">
                  <span
                    className={`text-xs font-bold px-2 py-1 rounded-full ${
                      n.estado === 'Aprobada'
                        ? 'bg-emerald-100 text-emerald-800'
                        : n.estado === 'Rechazada'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {n.estado}
                  </span>
                </td>
                {puedeEditar ? (
                  <td className="p-3 space-x-1">
                    {n.estado === 'Pendiente' ? (
                      <>
                        <button
                          type="button"
                          className="text-xs font-semibold text-emerald-700"
                          onClick={() => cambiarEstado(n.id, 'Aprobada')}
                        >
                          Aprobar
                        </button>
                        <button
                          type="button"
                          className="text-xs font-semibold text-red-700"
                          onClick={() => cambiarEstado(n.id, 'Rechazada')}
                        >
                          Rechazar
                        </button>
                      </>
                    ) : null}
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
        {!lista.length ? (
          <p className="p-8 text-center text-black/45">No hay novedades en este periodo.</p>
        ) : null}
      </div>
    </div>
  );
};
