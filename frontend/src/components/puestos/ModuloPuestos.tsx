import { useState, useEffect } from 'react';
import api from '../../utils/api';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

export type Puesto = {
  id: number;
  nombre_cliente: string;
  direccion: string;
  ciudad: string;
  estado: string;
};

export function ModuloPuestos() {
  const [puestos, setPuestos] = useState<Puesto[]>([]);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [editando, setEditando] = useState<Puesto | null>(null);
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  const [formData, setFormData] = useState({
    nombre_cliente: '',
    direccion: '',
    ciudad: ''
  });

  useEffect(() => {
    cargarPuestos();
  }, []);

  const cargarPuestos = async () => {
    try {
      const { data } = await api.get<Puesto[]>('/puestos');
      setPuestos(data.sort((a, b) => a.nombre_cliente.localeCompare(b.nombre_cliente)));
    } catch (error) {
      setMensaje({ tipo: 'error', texto: 'Error al cargar puestos' });
    }
  };

  const limpiarFormulario = () => {
    setFormData({ nombre_cliente: '', direccion: '', ciudad: '' });
    setEditando(null);
    setMostrarFormulario(false);
  };

  const handleGuardar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nombre_cliente || !formData.direccion || !formData.ciudad) {
      setMensaje({ tipo: 'error', texto: 'Todos los campos son requeridos' });
      return;
    }

    setCargando(true);
    try {
      if (editando) {
        await api.put(`/puestos/${editando.id}`, formData);
        setMensaje({ tipo: 'ok', texto: 'Puesto actualizado exitosamente' });
      } else {
        await api.post('/puestos', formData);
        setMensaje({ tipo: 'ok', texto: 'Puesto creado exitosamente' });
      }
      await cargarPuestos();
      limpiarFormulario();
    } catch (error) {
      setMensaje({ tipo: 'error', texto: 'Error al guardar puesto' });
    } finally {
      setCargando(false);
    }
  };

  const handleEditar = (puesto: Puesto) => {
    setEditando(puesto);
    setFormData({
      nombre_cliente: puesto.nombre_cliente,
      direccion: puesto.direccion,
      ciudad: puesto.ciudad
    });
    setMostrarFormulario(true);
  };

  const handleEliminar = async (id: number) => {
    if (!window.confirm('¿Estás seguro de que deseas eliminar este puesto?')) return;

    setCargando(true);
    try {
      await api.delete(`/puestos/${id}`);
      setMensaje({ tipo: 'ok', texto: 'Puesto eliminado exitosamente' });
      await cargarPuestos();
    } catch (error) {
      setMensaje({ tipo: 'error', texto: 'Error al eliminar puesto' });
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Gestión de Puestos</h2>
        <Button
          onClick={() => {
            if (!mostrarFormulario) {
              limpiarFormulario();
            }
            setMostrarFormulario(!mostrarFormulario);
          }}
          className="bg-blue-600 text-white"
        >
          {mostrarFormulario ? 'Cancelar' : '+ Nuevo Puesto'}
        </Button>
      </div>

      {mensaje && (
        <div
          className={`mb-4 p-4 rounded ${
            mensaje.tipo === 'ok'
              ? 'bg-green-100 text-green-700'
              : 'bg-red-100 text-red-700'
          }`}
        >
          {mensaje.texto}
        </div>
      )}

      {mostrarFormulario && (
        <form onSubmit={handleGuardar} className="mb-6 p-4 bg-gray-50 rounded border border-gray-200">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium mb-1">Nombre del Cliente</label>
              <Input
                type="text"
                placeholder="Ej: Centro Comercial Chipichape"
                value={formData.nombre_cliente}
                onChange={(e) => setFormData({ ...formData, nombre_cliente: e.target.value })}
                disabled={cargando}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Dirección</label>
              <Input
                type="text"
                placeholder="Ej: Cra 38 con 6ta"
                value={formData.direccion}
                onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
                disabled={cargando}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Ciudad</label>
              <Input
                type="text"
                placeholder="Ej: Cali"
                value={formData.ciudad}
                onChange={(e) => setFormData({ ...formData, ciudad: e.target.value })}
                disabled={cargando}
              />
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              type="submit"
              className="bg-green-600 text-white"
              disabled={cargando}
            >
              {cargando ? 'Guardando...' : editando ? 'Actualizar' : 'Crear'}
            </Button>
            <Button
              type="button"
              onClick={limpiarFormulario}
              className="bg-gray-400 text-white"
              disabled={cargando}
            >
              Limpiar
            </Button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {puestos.map((puesto) => (
          <div
            key={puesto.id}
            className={`p-4 rounded border-2 ${
              puesto.estado === 'Activo'
                ? 'border-green-400 bg-green-50'
                : 'border-gray-300 bg-gray-50 opacity-60'
            }`}
          >
            <h3 className="font-bold text-lg mb-2">{puesto.nombre_cliente}</h3>
            <p className="text-sm text-gray-600 mb-1">
              <span className="font-semibold">Dirección:</span> {puesto.direccion}
            </p>
            <p className="text-sm text-gray-600 mb-3">
              <span className="font-semibold">Ciudad:</span> {puesto.ciudad}
            </p>
            <div className="flex gap-2">
              <Button
                onClick={() => handleEditar(puesto)}
                className="flex-1 bg-blue-500 text-white text-sm py-2"
                disabled={cargando}
              >
                Editar
              </Button>
              <Button
                onClick={() => handleEliminar(puesto.id)}
                className="flex-1 bg-red-500 text-white text-sm py-2"
                disabled={cargando || puesto.estado === 'Inactivo'}
              >
                Eliminar
              </Button>
            </div>
            <div className="mt-2 text-xs text-gray-500">
              Estado: <span className="font-semibold">{puesto.estado}</span>
            </div>
          </div>
        ))}
      </div>

      {puestos.length === 0 && !mostrarFormulario && (
        <div className="text-center py-8 text-gray-500">
          No hay puestos registrados. Crea uno para empezar.
        </div>
      )}
    </div>
  );
}
