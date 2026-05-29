import React, { useEffect, useState } from 'react';
import api from '../../utils/api';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

type Colaborador = {
  id: number;
  nombre: string;
  cedula_rut: string;
  rol: 'Supervisor' | 'Guarda';
  estado: string;
  celular?: string | null;
  usuario: {
    id: number;
    email: string;
    rol_acceso: string;
    estado: string;
  } | null;
};

type Props = {
  onColaboradorCreado?: () => void;
};

type Puesto = { id: number; nombre_cliente: string };
type Turno = { id: number; codigo: 'D' | 'N' | 'L'; descripcion?: string };

export const ModuloPersonal: React.FC<Props> = ({ onColaboradorCreado }) => {
  const [lista, setLista] = useState<Colaborador[]>([]);
  const [puestos, setPuestos] = useState<Puesto[]>([]);
  const [turnos, setTurnos] = useState<Turno[]>([]);
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  const [form, setForm] = useState({
    nombre: '',
    cedula: '',
    email: '',
    password: '',
    rol: 'Guarda' as 'Supervisor' | 'Guarda'
  });
  const [claveId, setClaveId] = useState<number | null>(null);
  const [nuevaClave, setNuevaClave] = useState('');
  const [celularEditandoId, setCelularEditandoId] = useState<number | null>(null);
  const [nuevoCelular, setNuevoCelular] = useState('');
  const [seleccionadoId, setSeleccionadoId] = useState<number | null>(null);
  const [authForm, setAuthForm] = useState<{ puestoIds: number[]; turnoIds: number[] }>({
    puestoIds: [],
    turnoIds: []
  });
  const [guardandoAuth, setGuardandoAuth] = useState(false);

  const cargar = async () => {
    setCargando(true);
    try {
      const { data } = await api.get<Colaborador[]>('/admin/colaboradores');
      setLista(data);
    } catch {
      setLista([]);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar();
    const cargarCatalogos = async () => {
      try {
        const [pRes, tRes] = await Promise.all([api.get<Puesto[]>('/puestos'), api.get<Turno[]>('/turnos')]);
        setPuestos(pRes.data);
        setTurnos(tRes.data);
      } catch {
        setPuestos([]);
        setTurnos([]);
      }
    };
    cargarCatalogos();
  }, []);

  const cargarAutorizaciones = async (empleadoId: number) => {
    try {
      const { data } = await api.get<{ puestoIds: number[]; turnoIds: number[] }>(
        `/admin/colaboradores/${empleadoId}/autorizaciones`
      );
      setAuthForm({
        puestoIds: data.puestoIds || [],
        turnoIds: data.turnoIds || []
      });
    } catch {
      setAuthForm({ puestoIds: [], turnoIds: [] });
    }
  };

  const crear = async (e: React.FormEvent) => {
    e.preventDefault();
    setMensaje(null);
    try {
      const { data } = await api.post('/admin/colaboradores', {
        nombre: form.nombre,
        cedula: form.cedula,
        email: form.email,
        password: form.password,
        rol: form.rol
      });
      setMensaje({ tipo: 'ok', texto: data.mensaje });
      setForm({ nombre: '', cedula: '', email: '', password: '', rol: 'Guarda' });
      cargar();
      onColaboradorCreado?.();
    } catch (err: unknown) {
      const ex = err as { response?: { data?: { error?: string } } };
      setMensaje({ tipo: 'error', texto: ex.response?.data?.error || 'No se pudo crear' });
    }
  };

  const cambiarEstado = async (id: number, estado: string) => {
    await api.patch(`/admin/colaboradores/${id}`, { estado });
    cargar();
  };

  const cambiarEstadoUsuario = async (id: number, estadoUsuario: string) => {
    await api.patch(`/admin/colaboradores/${id}`, { estadoUsuario });
    cargar();
  };

  const restablecerClave = async () => {
    if (!claveId || !nuevaClave) return;
    try {
      await api.post(`/admin/colaboradores/${claveId}/restablecer-clave`, {
        password: nuevaClave
      });
      setMensaje({ tipo: 'ok', texto: 'Contraseña actualizada.' });
      setClaveId(null);
      setNuevaClave('');
    } catch (err: unknown) {
      const ex = err as { response?: { data?: { error?: string } } };
      setMensaje({ tipo: 'error', texto: ex.response?.data?.error || 'Error al cambiar clave' });
    }
  };

  const guardarCelular = async () => {
    if (!celularEditandoId || !nuevoCelular.trim()) return;
    try {
      await api.patch(`/admin/colaboradores/${celularEditandoId}`, {
        celular: nuevoCelular.trim()
      });
      setMensaje({ tipo: 'ok', texto: 'Número de celular guardado. Recibirá notificaciones por WhatsApp.' });
      setCelularEditandoId(null);
      setNuevoCelular('');
      cargar();
    } catch (err: unknown) {
      const ex = err as { response?: { data?: { error?: string } } };
      setMensaje({ tipo: 'error', texto: ex.response?.data?.error || 'Error al guardar celular' });
    }
  };

  const supervisores = lista.filter((c) => c.rol === 'Supervisor');
  const guardas = lista.filter((c) => c.rol === 'Guarda');

  const toggleId = (arr: number[], id: number) =>
    arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id];

  const guardarAutorizaciones = async () => {
    if (!seleccionadoId) return;
    setGuardandoAuth(true);
    setMensaje(null);
    try {
      await api.put(`/admin/colaboradores/${seleccionadoId}/autorizaciones`, authForm);
      setMensaje({ tipo: 'ok', texto: 'Autorizaciones actualizadas.' });
    } catch (err: unknown) {
      const ex = err as { response?: { data?: { error?: string } } };
      setMensaje({ tipo: 'error', texto: ex.response?.data?.error || 'No se pudieron actualizar autorizaciones.' });
    } finally {
      setGuardandoAuth(false);
    }
  };

  const tabla = (titulo: string, filas: Colaborador[]) => (
    <div className="space-y-3">
      <h3 className="text-sm font-bold uppercase tracking-wide text-imperio-azul-oscuro/80">
        {titulo} · {filas.length}
      </h3>
      <div className="overflow-x-auto rounded-xl border border-black/5">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-100 text-left">
              <th className="p-3">Nombre</th>
              <th className="p-3">Cédula</th>
              <th className="p-3">Correo acceso</th>
              <th className="p-3">Estado</th>
              <th className="p-3">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filas.map((c) => (
              <tr key={c.id} className="border-b border-black/5">
                <td className="p-3 font-semibold text-imperio-azul-oscuro">{c.nombre}</td>
                <td className="p-3 text-black/60">{c.cedula_rut}</td>
                <td className="p-3">{c.usuario?.email ?? '—'}</td>
                <td className="p-3">
                  <span
                    className={`text-xs font-bold px-2 py-1 rounded-full ${
                      c.estado === 'Activo'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {c.estado}
                    {c.usuario ? ` · ${c.usuario.estado}` : ''}
                  </span>
                </td>
                <td className="p-3">
                  <div className="flex flex-wrap gap-2">
                    {c.estado === 'Activo' ? (
                      <button
                        type="button"
                        className="text-xs font-semibold text-amber-800"
                        onClick={() => cambiarEstado(c.id, 'Inactivo')}
                      >
                        Desactivar
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="text-xs font-semibold text-emerald-700"
                        onClick={() => cambiarEstado(c.id, 'Activo')}
                      >
                        Activar
                      </button>
                    )}
                    {c.usuario?.estado === 'Activo' ? (
                      <button
                        type="button"
                        className="text-xs font-semibold text-red-700"
                        onClick={() => cambiarEstadoUsuario(c.id, 'Bloqueado')}
                      >
                        Bloquear acceso
                      </button>
                    ) : c.usuario ? (
                      <button
                        type="button"
                        className="text-xs font-semibold text-emerald-700"
                        onClick={() => cambiarEstadoUsuario(c.id, 'Activo')}
                      >
                        Habilitar acceso
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="text-xs font-semibold text-imperio-azul"
                      onClick={() => setClaveId(c.id)}
                    >
                      Nueva clave
                    </button>
                    <button
                      type="button"
                      className="text-xs font-semibold text-green-700"
                      onClick={() => {
                        setCelularEditandoId(c.id);
                        setNuevoCelular(c.celular || '');
                      }}
                    >
                      📱 WhatsApp
                    </button>
                    <button
                      type="button"
                      className="text-xs font-semibold text-indigo-700"
                      onClick={() => {
                        setSeleccionadoId(c.id);
                        cargarAutorizaciones(c.id);
                      }}
                    >
                      Autorizaciones
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!filas.length ? (
          <p className="p-6 text-center text-black/45 text-sm">Sin registros.</p>
        ) : null}
      </div>
    </div>
  );

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-bold text-imperio-azul-oscuro">Personal · Supervisores y guardas</h2>
        <p className="text-sm text-black/55 mt-1">
          Como administrador puedes crear cuentas para planificadores (supervisores) y personal de
          campo (guardas). Ellos inician sesión con el correo y contraseña que definas aquí.
        </p>
      </div>

      {mensaje ? (
        <div
          className={`rounded-xl px-4 py-3 text-sm border ${
            mensaje.tipo === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {mensaje.texto}
        </div>
      ) : null}

      <form onSubmit={crear} className="gi-card p-6 space-y-4">
        <h3 className="font-semibold text-imperio-azul-oscuro">Nuevo colaborador</h3>
        <div className="grid md:grid-cols-2 gap-4">
          <Input
            label="Nombre completo"
            required
            value={form.nombre}
            onChange={(e) => setForm({ ...form, nombre: e.target.value })}
          />
          <Input
            label="Cédula"
            required
            value={form.cedula}
            onChange={(e) => setForm({ ...form, cedula: e.target.value })}
          />
          <Input
            label="Correo (usuario de acceso)"
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <Input
            label="Contraseña inicial"
            type="password"
            required
            minLength={8}
            hint="Mínimo 8 caracteres"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </div>
        <div>
          <p className="text-sm font-semibold text-imperio-azul-oscuro mb-2">Rol operativo</p>
          <div className="flex gap-3">
            {(['Supervisor', 'Guarda'] as const).map((r) => (
              <label
                key={r}
                className={`flex-1 cursor-pointer rounded-xl border-2 p-4 text-center transition ${
                  form.rol === r
                    ? 'border-imperio-azul bg-imperio-azul/5'
                    : 'border-black/10 hover:border-imperio-azul/30'
                }`}
              >
                <input
                  type="radio"
                  name="rol"
                  className="sr-only"
                  checked={form.rol === r}
                  onChange={() => setForm({ ...form, rol: r })}
                />
                <span className="block font-bold text-imperio-azul-oscuro">{r}</span>
                <span className="block text-xs text-black/50 mt-1">
                  {r === 'Supervisor'
                    ? 'Planifica cuadrante y reporta novedades'
                    : 'Consulta su turno publicado'}
                </span>
              </label>
            ))}
          </div>
        </div>
        <Button type="submit">Crear colaborador</Button>
      </form>

      {claveId ? (
        <div className="gi-card p-4 flex flex-col sm:flex-row gap-3 items-end">
          <Input
            label="Nueva contraseña"
            type="password"
            className="flex-1"
            value={nuevaClave}
            onChange={(e) => setNuevaClave(e.target.value)}
          />
          <Button type="button" onClick={restablecerClave}>
            Guardar clave
          </Button>
          <Button variant="secondary" type="button" onClick={() => setClaveId(null)}>
            Cancelar
          </Button>
        </div>
      ) : null}

      {celularEditandoId ? (
        <div className="gi-card p-4 space-y-3 bg-green-50 border border-green-200">
          <div className="flex items-start justify-between">
            <div>
              <h4 className="font-semibold text-green-900">📱 Número WhatsApp</h4>
              <p className="text-sm text-green-700 mt-1">
                Registra el número de celular para recibir notificaciones de cambios en el cuadrante y relevos.
              </p>
            </div>
            <button
              type="button"
              className="text-green-500 hover:text-green-700 font-bold text-xl"
              onClick={() => setCelularEditandoId(null)}
            >
              ×
            </button>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 items-end">
            <Input
              label="Número de celular"
              placeholder="+57 3001234567"
              className="flex-1"
              value={nuevoCelular}
              onChange={(e) => setNuevoCelular(e.target.value)}
            />
            <Button type="button" onClick={guardarCelular} variant="accent">
              Guardar
            </Button>
            <Button
              variant="secondary"
              type="button"
              onClick={() => {
                setCelularEditandoId(null);
                setNuevoCelular('');
              }}
            >
              Cancelar
            </Button>
          </div>
        </div>
      ) : null}

      {seleccionadoId ? (
        <div className="gi-card p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-semibold text-imperio-azul-oscuro">Autorizaciones (4FN)</h3>
              <p className="text-sm text-black/55">
                Define puestos (zona) y turnos permitidos para este colaborador.
              </p>
            </div>
            <Button variant="secondary" type="button" onClick={() => setSeleccionadoId(null)}>
              Cerrar
            </Button>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-semibold text-imperio-azul-oscuro mb-2">Puestos autorizados</p>
              <div className="max-h-56 overflow-y-auto border border-black/10 rounded-xl p-3 space-y-2">
                {puestos.map((p) => (
                  <label key={p.id} className="flex items-start gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={authForm.puestoIds.includes(p.id)}
                      onChange={() =>
                        setAuthForm((prev) => ({
                          ...prev,
                          puestoIds: toggleId(prev.puestoIds, p.id)
                        }))
                      }
                    />
                    <span>{p.nombre_cliente}</span>
                  </label>
                ))}
                {!puestos.length ? <p className="text-xs text-black/45">No hay puestos disponibles.</p> : null}
              </div>
            </div>

            <div>
              <p className="text-sm font-semibold text-imperio-azul-oscuro mb-2">Turnos permitidos</p>
              <div className="max-h-56 overflow-y-auto border border-black/10 rounded-xl p-3 space-y-2">
                {turnos.map((t) => (
                  <label key={t.id} className="flex items-start gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={authForm.turnoIds.includes(t.id)}
                      onChange={() =>
                        setAuthForm((prev) => ({
                          ...prev,
                          turnoIds: toggleId(prev.turnoIds, t.id)
                        }))
                      }
                    />
                    <span>
                      {t.codigo} {t.descripcion ? `· ${t.descripcion}` : ''}
                    </span>
                  </label>
                ))}
                {!turnos.length ? <p className="text-xs text-black/45">No hay turnos disponibles.</p> : null}
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="button" disabled={guardandoAuth} onClick={guardarAutorizaciones}>
              {guardandoAuth ? 'Guardando…' : 'Guardar autorizaciones'}
            </Button>
          </div>
        </div>
      ) : null}

      {cargando ? (
        <div className="h-32 rounded-xl bg-black/5 animate-pulse" />
      ) : (
        <div className="space-y-8">
          {tabla('Supervisores', supervisores)}
          {tabla('Guardas de seguridad', guardas)}
        </div>
      )}
    </div>
  );
};
