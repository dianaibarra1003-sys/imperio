import { useState, useEffect, useCallback } from 'react';
import Header from './components/Header';
import Login from './components/Login';
import Cuadrante, { type VistaCuadrante } from './components/Cuadrante';
import Footer from './components/Footer';
import api from './utils/api';
import './styles/globals.css';
import { Button } from './components/ui/Button';
import { PeriodoNav } from './components/cuadrante/PeriodoNav';
import { PatronTurnosModal } from './components/cuadrante/PatronTurnosModal';
import { AppNav, type SeccionApp } from './components/layout/AppNav';
import { PanelNomina } from './components/nomina/PanelNomina';
import { ModuloNovedades } from './components/novedades/ModuloNovedades';
import { ModuloRelevos } from './components/relevos/ModuloRelevos';
import { PanelCobertura } from './components/cobertura/PanelCobertura';
import { ModuloPersonal } from './components/personal/ModuloPersonal';
import { ModuloPuestos } from './components/puestos/ModuloPuestos';
import { usePermisos } from './hooks/usePermisos';
import { nombreMes } from './utils/cuadrante';
import { descargarCuadrante } from './utils/export';
import type { EmpleadoCuadrante } from './components/cuadrante/types';

type Puesto = { id: number; nombre_cliente: string };

function App() {
  const [token, setToken] = useState<string | null>(null);
  const [usuario, setUsuario] = useState<{
    nombre?: string;
    email?: string;
    rol_acceso?: string;
  } | null>(null);
  const [anio, setAnio] = useState(new Date().getFullYear());
  const [mes, setMes] = useState(new Date().getMonth() + 1);
  const [vista, setVista] = useState<VistaCuadrante>('tarjetas');
  const [stats, setStats] = useState({ empleados: 0, asignaciones: 0 });
  const [puestoFiltro, setPuestoFiltro] = useState<number | null>(null);
  const [puestos, setPuestos] = useState<Puesto[]>([]);
  const [empleados, setEmpleados] = useState<EmpleadoCuadrante[]>([]);
  const [patronAbierto, setPatronAbierto] = useState(false);
  const [publicando, setPublicando] = useState(false);
  const [despublicando, setDespublicando] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  const [cuadranteKey, setCuadranteKey] = useState(0);
  const [seccion, setSeccion] = useState<SeccionApp>('cuadrante');

  const { puedeEditar, puedePublicar, puedeAplicarPatron, puedeExportar, soloLectura } =
    usePermisos(usuario?.rol_acceso);

  const onStats = useCallback(
    (s: { empleados: number; asignaciones: number }) => setStats(s),
    []
  );

  const recargarCuadrante = () => setCuadranteKey((k) => k + 1);

  const recargarEmpleados = async () => {
    try {
      const { data } = await api.get<EmpleadoCuadrante[]>('/empleados');
      setEmpleados(data);
    } catch {
      /* silencioso */
    }
  };

  useEffect(() => {
    const tokenGuardado = localStorage.getItem('token');
    if (tokenGuardado) {
      setToken(tokenGuardado);
      cargarUsuario();
    }
  }, []);

  useEffect(() => {
    if (!token) return;
    const cargarCatalogos = async () => {
      try {
        const [pRes, eRes] = await Promise.all([
          api.get<Puesto[]>('/puestos'),
          api.get<EmpleadoCuadrante[]>('/empleados')
        ]);
        setPuestos(pRes.data);
        setEmpleados(eRes.data);
      } catch {
        /* silencioso */
      }
    };
    cargarCatalogos();
  }, [token]);

  const cargarUsuario = async () => {
    try {
      const { data } = await api.get('/auth/perfil');
      setUsuario(data);
    } catch (err) {
      console.error('Error al cargar usuario:', err);
      localStorage.removeItem('token');
      setToken(null);
    }
  };

  const handleLoginSuccess = (newToken: string, newUsuario: typeof usuario) => {
    setToken(newToken);
    setUsuario(newUsuario);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUsuario(null);
  };

  const publicarCuadrante = async () => {
    if (!puedePublicar) return;
    const ok = window.confirm(
      `¿Publicar el cuadrante de ${nombreMes(mes)} ${anio}? Los turnos en borrador quedarán visibles para todo el personal y no podrán editarse sin permisos de administrador.`
    );
    if (!ok) return;
    setPublicando(true);
    setMensaje(null);
    try {
      const { data } = await api.post('/cuadrante/publicar', { anio, mes });
      setMensaje({ tipo: 'ok', texto: data.mensaje || 'Cuadrante publicado correctamente.' });
      recargarCuadrante();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setMensaje({
        tipo: 'error',
        texto: e.response?.data?.error || 'No se pudo publicar el cuadrante'
      });
    } finally {
      setPublicando(false);
    }
  };

  const despublicarCuadrante = async () => {
    if (!puedePublicar) return;
    const ok = window.confirm(
      `¿Revertir el cuadrante de ${nombreMes(mes)} ${anio} a Borrador? Todos los turnos podrán volver a editarse libremente por supervisores y administradores.`
    );
    if (!ok) return;
    setDespublicando(true);
    setMensaje(null);
    try {
      const { data } = await api.post('/cuadrante/despublicar', { anio, mes });
      setMensaje({ tipo: 'ok', texto: data.mensaje || 'Cuadrante devuelto a borrador correctamente.' });
      recargarCuadrante();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setMensaje({
        tipo: 'error',
        texto: e.response?.data?.error || 'No se pudo revertir el cuadrante a borrador'
      });
    } finally {
      setDespublicando(false);
    }
  };

  if (!token) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  const mesLabel = nombreMes(mes);

  return (
    <div className="min-h-screen bg-imperio-gris flex flex-col">
      <Header onLogout={handleLogout} usuario={usuario} />

      <main className="flex-1 imperio-container pb-10">
        <section className="dashboard-hero mb-6">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <div>
              <p className="text-imperio-amarillo text-sm font-semibold uppercase tracking-wider mb-1">
                Servicios Empresariales de Vigilancia
              </p>
              <h1 className="text-3xl md:text-4xl font-bold text-white leading-tight">
                Gestión de turnos Grupo Imperio
              </h1>
              <p className="text-white/75 mt-2 max-w-xl">
                {soloLectura
                  ? 'Consulta tu programación publicada: día, noche o libre.'
                  : puedeEditar
                    ? 'Haz clic en cualquier día para asignar o cambiar turnos. Los cambios se sincronizan en tiempo real.'
                    : 'Vista del cuadrante operativo.'}
              </p>
            </div>
            <PeriodoNav
              anio={anio}
              mes={mes}
              onChange={(a, m) => {
                setAnio(a);
                setMes(m);
              }}
            />
          </div>
        </section>

        {mensaje ? (
          <div
            className={`mb-4 rounded-xl px-4 py-3 text-sm border ${
              mensaje.tipo === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            {mensaje.texto}
            <button
              type="button"
              className="ml-3 underline opacity-70"
              onClick={() => setMensaje(null)}
            >
              Cerrar
            </button>
          </div>
        ) : null}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <div className="stat-card">
            <div className="stat-card-label">Periodo</div>
            <div className="stat-card-value capitalize">{mesLabel}</div>
            <div className="stat-card-hint">{anio}</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-label">Colaboradores</div>
            <div className="stat-card-value">{stats.empleados}</div>
            <div className="stat-card-hint">activos</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-label">Turnos del mes</div>
            <div className="stat-card-value">{stats.asignaciones}</div>
            <div className="stat-card-hint">asignaciones</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-label">Tu rol</div>
            <div className="stat-card-value text-lg">{usuario?.rol_acceso ?? '—'}</div>
            <div className="stat-card-hint truncate">{usuario?.email}</div>
          </div>
        </div>

        <AppNav activa={seccion} onChange={setSeccion} rol={usuario?.rol_acceso} />

        <div className="toolbar-panel mb-4">
          <div className="flex flex-col gap-4">
            {seccion === 'cuadrante' ? (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex rounded-xl bg-black/[0.04] p-1 gap-1">
                    <button
                      type="button"
                      className={`vista-tab ${vista === 'tarjetas' ? 'vista-tab-active' : ''}`}
                      onClick={() => setVista('tarjetas')}
                    >
                      <span className="vista-tab-icon">▦</span>
                      Por persona
                    </button>
                    <button
                      type="button"
                      className={`vista-tab ${vista === 'tabla' ? 'vista-tab-active' : ''}`}
                      onClick={() => setVista('tabla')}
                    >
                      <span className="vista-tab-icon">☰</span>
                      Matriz completa
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2 sm:justify-end">
                    <Button variant="secondary" type="button" onClick={recargarCuadrante}>
                      Actualizar
                    </Button>
                    {puedeExportar ? (
                      <>
                        <Button
                          variant="secondary"
                          type="button"
                          onClick={() => descargarCuadrante(anio, mes, 'csv', puestoFiltro)}
                        >
                          Exportar CSV
                        </Button>
                        <Button
                          variant="secondary"
                          type="button"
                          onClick={() => descargarCuadrante(anio, mes, 'xlsx', puestoFiltro)}
                        >
                          Exportar Excel
                        </Button>
                      </>
                    ) : null}
                    {puedeAplicarPatron ? (
                      <Button variant="secondary" type="button" onClick={() => setPatronAbierto(true)}>
                        Patrón cíclico
                      </Button>
                    ) : null}
                    {puedePublicar ? (
                      <>
                        <Button
                          variant="accent"
                          type="button"
                          disabled={publicando}
                          onClick={publicarCuadrante}
                        >
                          {publicando ? 'Publicando…' : 'Publicar cuadrante'}
                        </Button>
                        <Button
                          variant="secondary"
                          type="button"
                          disabled={despublicando}
                          onClick={despublicarCuadrante}
                          className="text-rose-700 border-rose-200 hover:bg-rose-50"
                        >
                          {despublicando ? 'Despublicando…' : 'Despublicar cuadrante'}
                        </Button>
                      </>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2 border-t border-black/5">
                  <label className="text-sm font-semibold text-imperio-azul-oscuro shrink-0">
                    Filtrar por puesto
                  </label>
                  <select
                    className="gi-input max-w-md"
                    value={puestoFiltro ?? ''}
                    onChange={(e) =>
                      setPuestoFiltro(e.target.value ? Number(e.target.value) : null)
                    }
                  >
                    <option value="">Todos los puestos</option>
                    {puestos.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nombre_cliente}
                      </option>
                    ))}
                  </select>
                  {soloLectura ? (
                    <span className="text-xs text-black/50 sm:ml-auto">
                      Solo lectura · contacta a planificación para cambios
                    </span>
                  ) : puedeEditar ? (
                    <span className="text-xs text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full sm:ml-auto">
                      Puedes editar turnos en borrador
                    </span>
                  ) : null}
                </div>
              </>
            ) : null}
          </div>
        </div>

        <section className="cuadrante-panel">
          {seccion === 'cuadrante' ? (
            <Cuadrante
              key={cuadranteKey}
              anio={anio}
              mes={mes}
              vista={vista}
              rolAcceso={usuario?.rol_acceso}
              puestoFiltro={puestoFiltro}
              onStats={onStats}
            />
          ) : null}
          {seccion === 'nomina' ? (
            <PanelNomina anio={anio} mes={mes} rolAcceso={usuario?.rol_acceso} />
          ) : null}
          {seccion === 'novedades' ? (
            <ModuloNovedades
              anio={anio}
              mes={mes}
              empleados={empleados}
              rolAcceso={usuario?.rol_acceso}
            />
          ) : null}
          {seccion === 'relevos' ? <ModuloRelevos anio={anio} mes={mes} /> : null}
          {seccion === 'cobertura' ? (
            <PanelCobertura anio={anio} mes={mes} puestoFiltro={puestoFiltro} />
          ) : null}
          {seccion === 'personal' ? (
            <ModuloPersonal onColaboradorCreado={recargarEmpleados} />
          ) : null}
          {seccion === 'puestos' ? <ModuloPuestos /> : null}
        </section>
      </main>

      <PatronTurnosModal
        abierto={patronAbierto}
        onCerrar={() => setPatronAbierto(false)}
        empleados={empleados}
        puestos={puestos}
        anio={anio}
        mes={mes}
        onAplicado={recargarCuadrante}
      />

      <Footer />
    </div>
  );
}

export default App;
