import express from 'express';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import bodyParser from 'body-parser';
import sequelize from './config/database';
import { authMiddleware, requireRole } from './middlewares/auth';
import { login, register, perfil } from './controllers/auth.controller';
import {
  obtenerCuadrante,
  asignarTurno,
  actualizarTurno,
  eliminarAsignacion,
  aplicarPatron,
  publicarCuadrante,
  despublicarCuadrante,
  obtenerTotalesNomina
} from './controllers/cuadrante.controller';
import {
  listarEmpleados,
  listarColaboradoresAdmin,
  crearColaborador,
  actualizarColaborador,
  restablecerClaveColaborador,
  obtenerAutorizacionesColaborador,
  actualizarAutorizacionesColaborador
} from './controllers/empleado.controller';
import { listarTurnos } from './controllers/catalogo.controller';
import {
  listarPuestos,
  crearPuesto,
  actualizarPuesto,
  eliminarPuesto
} from './controllers/puesto.controller';
import {
  listarNovedades,
  crearNovedad,
  actualizarEstadoNovedad,
  eliminarNovedad
} from './controllers/novedad.controller';
import { listarRelevos, crearRelevo } from './controllers/relevo.controller';
import {
  obtenerNominaMes,
  obtenerNominaGuardada,
  recalcularNominaMes
} from './controllers/nomina.controller';
import { exportarCuadrante } from './controllers/export.controller';
import { obtenerAlertasCobertura } from './controllers/cobertura.controller';
import { setSocketIO } from './socket';
import { verifyToken } from './config/jwt';

const app = express();
const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: {
    origin: process.env.SOCKET_CORS?.split(',') || ['http://localhost:5173'],
    methods: ['GET', 'POST']
  }
});

io.use((socket, next) => {
  try {
    const token =
      (socket.handshake.auth?.token as string | undefined) ||
      socket.handshake.headers.authorization?.replace('Bearer ', '');
    if (!token) return next(new Error('No autorizado'));
    verifyToken(token);
    next();
  } catch {
    next(new Error('Token inválido'));
  }
});
setSocketIO(io);

// Middlewares
app.use(cors({
  origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:5173'],
  credentials: true
}));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Rutas de Autenticación
app.post('/api/auth/login', login);
app.post('/api/auth/register', authMiddleware, requireRole(['Admin']), register);
app.get('/api/auth/perfil', authMiddleware, perfil);

// Empleados y catálogos
app.get('/api/empleados', authMiddleware, listarEmpleados);
app.get('/api/admin/colaboradores', authMiddleware, requireRole(['Admin']), listarColaboradoresAdmin);
app.post('/api/admin/colaboradores', authMiddleware, requireRole(['Admin']), crearColaborador);
app.patch('/api/admin/colaboradores/:id', authMiddleware, requireRole(['Admin']), actualizarColaborador);
app.post(
  '/api/admin/colaboradores/:id/restablecer-clave',
  authMiddleware,
  requireRole(['Admin']),
  restablecerClaveColaborador
);
app.get(
  '/api/admin/colaboradores/:id/autorizaciones',
  authMiddleware,
  requireRole(['Admin']),
  obtenerAutorizacionesColaborador
);
app.put(
  '/api/admin/colaboradores/:id/autorizaciones',
  authMiddleware,
  requireRole(['Admin']),
  actualizarAutorizacionesColaborador
);
app.get('/api/turnos', authMiddleware, listarTurnos);
app.get('/api/puestos', authMiddleware, listarPuestos);
app.post('/api/puestos', authMiddleware, requireRole(['Admin']), crearPuesto);
app.put('/api/puestos/:id', authMiddleware, requireRole(['Admin']), actualizarPuesto);
app.delete('/api/puestos/:id', authMiddleware, requireRole(['Admin']), eliminarPuesto);

// Cuadrante
app.get('/api/cuadrante', authMiddleware, obtenerCuadrante);
app.post('/api/cuadrante/asignar', authMiddleware, requireRole(['Admin', 'Supervisor']), asignarTurno);
app.put('/api/cuadrante/:id', authMiddleware, requireRole(['Admin', 'Supervisor']), actualizarTurno);
app.delete('/api/cuadrante/:id', authMiddleware, requireRole(['Admin', 'Supervisor']), eliminarAsignacion);
app.post('/api/cuadrante/aplicar-patron', authMiddleware, requireRole(['Admin']), aplicarPatron);
app.post('/api/cuadrante/publicar', authMiddleware, requireRole(['Admin']), publicarCuadrante);
app.post('/api/cuadrante/despublicar', authMiddleware, requireRole(['Admin']), despublicarCuadrante);
app.get('/api/cuadrante/nomina/totales', authMiddleware, obtenerTotalesNomina);
app.get('/api/cuadrante/cobertura', authMiddleware, requireRole(['Admin', 'Supervisor']), obtenerAlertasCobertura);

// Nómina
app.get('/api/nomina/mes', authMiddleware, obtenerNominaMes);
app.get('/api/nomina/guardada', authMiddleware, requireRole(['Admin', 'Supervisor']), obtenerNominaGuardada);
app.post('/api/nomina/recalcular', authMiddleware, requireRole(['Admin']), recalcularNominaMes);

// Novedades
app.get('/api/novedades', authMiddleware, listarNovedades);
app.post('/api/novedades', authMiddleware, crearNovedad);
app.patch('/api/novedades/:id/estado', authMiddleware, requireRole(['Admin', 'Supervisor']), actualizarEstadoNovedad);
app.delete('/api/novedades/:id', authMiddleware, requireRole(['Admin', 'Supervisor']), eliminarNovedad);

// Relevos y auditoría
app.get('/api/relevos', authMiddleware, requireRole(['Admin', 'Supervisor']), listarRelevos);
app.post('/api/relevos', authMiddleware, requireRole(['Admin', 'Supervisor']), crearRelevo);

// Exportación
app.get('/api/export/cuadrante', authMiddleware, requireRole(['Admin', 'Supervisor']), exportarCuadrante);

// Socket.io para tiempo real
io.on('connection', (socket) => {
  console.log('Cliente conectado:', socket.id);

  socket.on('disconnect', () => {
    console.log('Cliente desconectado:', socket.id);
  });
});

// Sincronizar base de datos e iniciar servidor
const PORT = process.env.PORT || 3001;

const syncOptions =
  process.env.NODE_ENV === 'development' ? { alter: true } : { alter: false };

sequelize
  .authenticate()
  .then(() => sequelize.sync(syncOptions))
  .then(() => {
    server.listen(PORT, () => {
      console.log(`Servidor ejecutándose en puerto ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Error al iniciar servidor:', err);
    process.exit(1);
  });

export { app, io };
