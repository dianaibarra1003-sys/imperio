import React, { useState, useEffect, useMemo, useCallback } from 'react';
import api from '../utils/api';
import { useSocket } from '../hooks/useSocket';
import { usePermisos } from '../hooks/usePermisos';
import { fechaDelDia } from '../utils/cuadrante';
import { LeyendaTurnos } from './turnos/TurnoBadge';
import { CuadranteVistaTabla } from './cuadrante/CuadranteVistaTabla';
import { CuadranteVistaTarjetas } from './cuadrante/CuadranteVistaTarjetas';
import { EditorTurnoModal } from './cuadrante/EditorTurnoModal';
import { RelevoModal } from './relevos/RelevoModal';
import { AlertasCobertura } from './cuadrante/AlertasCobertura';
import type { HorasNomina } from './ResumenNomina';
import type { AsignacionCuadrante, EmpleadoCuadrante } from './cuadrante/types';

export type VistaCuadrante = 'tarjetas' | 'tabla';

type Puesto = { id: number; nombre_cliente: string };

interface CuadranteProps {
  anio: number;
  mes: number;
  vista: VistaCuadrante;
  rolAcceso?: string;
  puestoFiltro?: number | null;
  onStats?: (stats: { empleados: number; asignaciones: number }) => void;
}

const Cuadrante: React.FC<CuadranteProps> = ({
  anio,
  mes,
  vista,
  rolAcceso,
  puestoFiltro,
  onStats
}) => {
  const { puedeEditar, puedeRelevo, puedeVerOperaciones, soloLectura } = usePermisos(rolAcceso);
  const [asignaciones, setAsignaciones] = useState<AsignacionCuadrante[]>([]);
  const [empleados, setEmpleados] = useState<EmpleadoCuadrante[]>([]);
  const [puestos, setPuestos] = useState<Puesto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editor, setEditor] = useState<{
    empleado: EmpleadoCuadrante;
    dia: number;
  } | null>(null);
  const [relevoAbierto, setRelevoAbierto] = useState(false);
  const [totalesNomina, setTotalesNomina] = useState<
    Record<number, HorasNomina & { total_horas_trabajadas?: number }>
  >({});
  const socket = useSocket();

  const cargarDatos = useCallback(async () => {
    try {
      setCargando(true);
      setError(null);
      const params: Record<string, number> = { anio, mes };
      if (puestoFiltro) params.puestoId = puestoFiltro;

      const [empleadosRes, cuadranteRes, puestosRes] = await Promise.all([
        api.get<EmpleadoCuadrante[]>('/empleados'),
        api.get<AsignacionCuadrante[]>('/cuadrante', { params }),
        api.get<Puesto[]>('/puestos')
      ]);

      setEmpleados(empleadosRes.data);
      setAsignaciones(cuadranteRes.data);
      setPuestos(puestosRes.data);
    } catch (err) {
      setError('No se pudo cargar el cuadrante.');
      console.error(err);
    } finally {
      setCargando(false);
    }
  }, [anio, mes, puestoFiltro]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  useEffect(() => {
    const cargarNomina = async () => {
      try {
        const { data } = await api.get<
          Array<HorasNomina & { empleado_id: number; total_horas_trabajadas: number }>
        >('/nomina/mes', { params: { anio, mes, preview: 'true' } });
        const map: Record<number, HorasNomina & { total_horas_trabajadas?: number }> = {};
        data.forEach((f) => {
          map[f.empleado_id] = f;
        });
        setTotalesNomina(map);
      } catch {
        setTotalesNomina({});
      }
    };
    cargarNomina();
  }, [anio, mes, asignaciones.length]);

  useEffect(() => {
    onStats?.({ empleados: empleados.length, asignaciones: asignaciones.length });
  }, [empleados.length, asignaciones.length, onStats]);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => cargarDatos();
    socket.on('cuadrante:actualizado', refresh);
    socket.on('cuadrante:eliminado', refresh);
    socket.on('cuadrante:refresh', refresh);
    socket.on('cuadrante:publicado', refresh);
    return () => {
      socket.off('cuadrante:actualizado', refresh);
      socket.off('cuadrante:eliminado', refresh);
      socket.off('cuadrante:refresh', refresh);
      socket.off('cuadrante:publicado', refresh);
    };
  }, [socket, cargarDatos]);

  const obtenerTurno = (empleadoId: number, dia: number) => {
    const fecha = fechaDelDia(anio, mes, dia);
    return (
      asignaciones.find(
        (a) => a.empleado_id === empleadoId && String(a.fecha).slice(0, 10) === fecha
      ) ?? null
    );
  };

  const contarTurnos = (empleadoId: number, codigo: 'D' | 'N' | 'L') =>
    asignaciones.filter((a) => {
      if (a.empleado_id !== empleadoId || a.turno_codigo !== codigo) return false;
      return String(a.fecha).slice(0, 7) === `${anio}-${String(mes).padStart(2, '0')}`;
    }).length;

  const abrirEditor = (empleado: EmpleadoCuadrante, dia: number) => {
    if (!puedeEditar) return;
    setEditor({ empleado, dia });
  };

  const supervisores = useMemo(
    () => empleados.filter((e) => e.rol === 'Supervisor'),
    [empleados]
  );
  const guardas = useMemo(() => empleados.filter((e) => e.rol === 'Guarda'), [empleados]);
  const diasDelMes = new Date(anio, mes, 0).getDate();
  const dias = useMemo(
    () => Array.from({ length: diasDelMes }, (_, i) => i + 1),
    [diasDelMes]
  );

  const asignacionEditor = editor
    ? obtenerTurno(editor.empleado.id, editor.dia)
    : null;
  const turnoAnteriorEditor = editor && editor.dia > 1
    ? obtenerTurno(editor.empleado.id, editor.dia - 1)?.turno_codigo ?? null
    : null;

  const propsComunes = {
    anio,
    mes,
    dias,
    obtenerTurno,
    contarTurnos,
    puedeEditar,
    onCeldaClick: abrirEditor
  };

  if (cargando) {
    return (
      <div className="space-y-4 p-2">
        <div className="h-8 w-48 rounded-lg bg-black/5 animate-pulse" />
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 rounded-2xl bg-black/5 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
        <p className="font-semibold text-red-800">{error}</p>
        <button type="button" onClick={cargarDatos} className="gi-btn-primary mt-4">
          Reintentar
        </button>
      </div>
    );
  }

  if (empleados.length === 0) {
    return (
      <div className="empty-state">
        <p className="text-lg font-semibold text-imperio-azul-oscuro">Sin colaboradores</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {puedeVerOperaciones ? (
        <AlertasCobertura anio={anio} mes={mes} puestoFiltro={puestoFiltro} />
      ) : null}

      {soloLectura ? (
        <div className="rounded-xl bg-imperio-azul/5 border border-imperio-azul/15 px-4 py-3 text-sm text-imperio-azul-oscuro">
          Modo consulta: puedes ver tu cuadrante publicado. Para cambios, contacta a un supervisor o
          administrador.
        </div>
      ) : puedeEditar ? (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-900">
          <strong>Clic en un día</strong> para asignar o cambiar turno (Día, Noche o Libre). Los días con
          candado ya están publicados.
        </div>
      ) : null}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <LeyendaTurnos />
        <span
          className={`text-xs rounded-full px-3 py-1 border ${
            asignaciones.length
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-amber-50 border-amber-200 text-amber-800'
          }`}
        >
          {asignaciones.length} turnos en el mes
        </span>
      </div>

      {vista === 'tarjetas' ? (
        <CuadranteVistaTarjetas {...propsComunes} empleados={empleados} />
      ) : (
        <CuadranteVistaTabla
          {...propsComunes}
          supervisores={supervisores}
          guardas={guardas}
          totalesNomina={totalesNomina}
        />
      )}

      <EditorTurnoModal
        abierto={!!editor}
        onCerrar={() => setEditor(null)}
        empleado={editor?.empleado ?? null}
        dia={editor?.dia ?? null}
        anio={anio}
        mes={mes}
        asignacion={asignacionEditor}
        puestos={puestos}
        puedeEditar={puedeEditar}
        puedeRelevo={puedeRelevo}
        turnoAnteriorCodigo={turnoAnteriorEditor}
        onRelevo={() => setRelevoAbierto(true)}
        onGuardado={cargarDatos}
      />

      <RelevoModal
        abierto={relevoAbierto}
        onCerrar={() => setRelevoAbierto(false)}
        asignacion={asignacionEditor}
        empleados={empleados}
        onHecho={cargarDatos}
      />
    </div>
  );
};

export default Cuadrante;
