# Aplicación de Gestión de Horarios y Turnos - Grupo Imperio

## 📋 Descripción General

Sistema web completo de gestión de horarios y turnos para Grupo Imperio (Servicios Empresariales de Vigilancia), basado en arquitectura Full-Stack Node.js con React y PostgreSQL/MySQL. Implementa:

- ✅ Base de datos en Cuarta Forma Normal (4FN)
- ✅ Motor de cálculo de nómina con precisión en recargos nocturnos y dominicales
- ✅ Interfaz interactiva con paleta corporativa (Azul #0d2240 / Dorado #c5a059)
- ✅ Autenticación JWT y control de roles (Admin, Supervisor, Guarda)
- ✅ WebSockets para sincronización en tiempo real
- ✅ Validación de fatiga y cobertura 24/7
- ✅ Módulo de novedades médicas y permisos
- ✅ **Notificaciones WhatsApp** a todos los empleados (API gratuita CallMeBot)

## 🏗️ Arquitectura del Proyecto

```
proyecto-turnos-grupo-imperio/
├── backend/                    # API Node.js + Express
│   ├── src/
│   │   ├── config/            # Configuración (BD, JWT)
│   │   ├── models/            # Modelos Sequelize (4FN)
│   │   ├── controllers/       # Lógica de rutas
│   │   ├── services/          # Motor de cálculo de nómina
│   │   ├── middlewares/       # Autenticación y roles
│   │   ├── utils/             # Utilidades
│   │   └── index.ts           # Servidor principal
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.example
│
├── frontend/                   # React + Vite + Tailwind
│   ├── src/
│   │   ├── components/        # Componentes React
│   │   ├── pages/             # Páginas principales
│   │   ├── hooks/             # Custom hooks (WebSocket)
│   │   ├── utils/             # Cliente Axios
│   │   ├── styles/            # CSS global
│   │   ├── App.tsx            # Componente principal
│   │   └── main.tsx           # Entry point
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── index.html
│
└── database/                   # Scripts SQL
    └── schema.sql            # DDL en 4FN
```

## 🗄️ Modelo de Datos (4FN)

### Tablas Atómicas
- **empleados**: ID, nombre, cédula, rol (Supervisor/Guarda), estado
- **puestos_trabajo**: ID, nombre_cliente, dirección, cobertura
- **catalogo_turnos**: ID, código (D/N/L), horarios, horas
- **usuarios_sistema**: ID, email, contraseña, rol_acceso

### Relaciones Multivaluadas (4FN)
- **empleado_puestos_autorizados**: (empleado_id, puesto_id) → Autorización por cliente
- **empleado_turnos_permitidos**: (empleado_id, turno_id) → Capacidad por turno

### Transaccionales
- **asignacion_cuadrante**: Matriz principal (empleado, puesto, fecha, turno)
- **novedades_medicas_permisos**: Incapacidades y permisos
- **historial_relevos**: Trazabilidad sin borrar registros
- **totales_nomina_mensual**: Resumen de horas calculadas

## 🔐 Seguridad y Autenticación

### JWT Implementation
```typescript
// Token contiene: id, email, rol_acceso, empleado_id
// Expiración: 24 horas (configurable)
```

### Roles de Acceso (RBAC)
- **Admin**: Acceso total, crear/publicar cuadrantes, auditoría
- **Supervisor**: Ver cuadrantes, reportar novedades, supervisar zona
- **Guarda**: Solo lectura (UI mobile) de cronograma publicado

## 📊 Motor de Cálculo de Nómina

### Lógica Matemática Exacta

**Definiciones:**
- **Turno D (Día)**: 06:00 - 18:00 = 12 horas
  - Todas en rango diurno legal (6:00 - 21:00)
  
- **Turno N (Noche)**: 18:00 - 06:00 (+1 día) = 12 horas
  - 3 horas diurnas (18:00 - 21:00)
  - 9 horas nocturnas (21:00 - 06:00)
  - **CRÍTICO**: Maneja transición de fechas correctamente

- **Turno L (Libre)**: 0 horas

**Cálculos Automáticos:**

```javascript
// Por cada asignación publicada:
- Si es Domingo/Festivo → Horas Dominicales (diurnas + nocturnas)
- Si turno N cruza medianoche → Computa horas del día siguiente como nocturnas
- Sin solapamientos de fechas
- Ignora asignaciones no publicadas (borradores)
```

**Totales Mensuales:**
1. `total_horas_diurnas_ordinarias`: 6:00-21:00 en días laborales
2. `total_horas_nocturnas_ordinarias`: 21:00-6:00 en días laborales
3. `total_horas_dominicales_diurnas`: 6:00-21:00 en domingos/festivos
4. `total_horas_dominicales_nocturnas`: 21:00-6:00 en domingos/festivos
5. `dias_libres`: Contador de turnos 'L'

### Validaciones Críticas

1. **Regla de Fatiga**: Prohibe D inmediatamente después de N sin L intermedio
2. **Cobertura 24/7**: Alerta si puesto activo sin cobertura D o N en día publicado

## 🚀 Instalación y Ejecución

### ⚡ Opción 1: Docker (Recomendado)

La forma más rápida es usar Docker Compose. Ver: [QUICK_START_DOCKER.md](QUICK_START_DOCKER.md)

```bash
# Linux/Mac
chmod +x docker-run.sh
./docker-run.sh up

# Windows (PowerShell)
.\docker-run.ps1 -Command up

# O manual
docker-compose up --build
```

**URLs:**
- Frontend: http://localhost:5173
- Backend: http://localhost:3001
- MySQL: localhost:3306

Ver documentación completa: [DOCKER.md](DOCKER.md)

### 📦 Opción 2: Instalación Local

#### Requisitos
- Node.js 18+
- MySQL 8.0+ o PostgreSQL 14+
- npm o yarn

#### Backend

```bash
cd backend
npm install
cp .env.example .env

# Editar .env con credenciales BD
# DB_HOST=localhost
# DB_NAME=grupo_imperio_turnos
# DB_USER=root
# DB_PASSWORD=tu_contraseña

npm run dev  # Desarrollo
npm run build && npm start  # Producción
```

#### Frontend

```bash
cd frontend
npm install
npm run dev  # Vite dev server en http://localhost:5173
npm run build  # Build optimizado para producción
```

#### Base de datos

```bash
# Crear BD y ejecutar schema
mysql -u root -p < database/schema.sql
```

---

### Requisitos
- Node.js 18+
- MySQL 8.0+ o PostgreSQL 14+
- npm o yarn

### Backend

```bash
cd backend
npm install
cp .env.example .env

# Editar .env con credenciales BD
# DB_HOST=localhost
# DB_NAME=grupo_imperio_turnos
# DB_USER=root
# DB_PASSWORD=tu_contraseña

npm run dev  # Desarrollo
npm run build && npm start  # Producción
```

### Frontend

```bash
cd frontend
npm install
npm run dev  # Vite dev server en http://localhost:5173
npm run build  # Build optimizado para producción
```

### Base de Datos

```bash
# Ejecutar en MySQL/PostgreSQL:
source database/schema.sql

# O con herramienta gráfica:
# 1. Crear base de datos 'grupo_imperio_turnos'
# 2. Ejecutar script schema.sql
```

## � Notificaciones WhatsApp

Sistema de notificaciones automáticas por WhatsApp a todos los empleados:

- ✅ Se envía automáticamente al **publicar cuadrante**
- ✅ Se envía al **registrar relevos**
- ✅ **API Gratuita** (CallMeBot, sin costos)
- ✅ Los administradores registran números de celular en el módulo **Personal**

**Configuración rápida:**
1. Obtén tu API Key en https://www.callmebot.com/blog/free-api-whatsapp-messages/
2. Configura `CALLMEBOT_APIKEY` en `.env`
3. Registra números de celular de empleados en el módulo Personal (📱 WhatsApp)

📖 **Guía completa:** Ver [WHATSAPP_SETUP.md](WHATSAPP_SETUP.md)



### WebSocket Implementation
```javascript
// Socket.io: cualquier cambio en cuadrante se sincroniza instantáneamente
socket.on('cuadrante:actualizar', (data) => {
  io.emit('cuadrante:actualizado', data)
})
```

### Impacto Simultáneo
- Admin/Supervisor modifica celda → Todos ven cambio en tiempo real
- No requiere refresh manual
- Estado en BD sincronizado

## 📱 Interfaz de Usuario

### Tema Visual (Grupo Imperio)

**Colores Corporativos:**
- Primario: Azul Marino (#0d2240) - Barras, botones principales
- Secundario: Dorado (#c5a059) - Acentos, elementos activos
- Soporte: Gris claro (#f8fafc) - Fondos

**Componentes:**
- Logo "GI" (Grupo Imperio) en esquina superior izquierda
- Header con logo, nombre usuario, rol
- Matriz interactiva (31 columnas x N empleados)
- Separación jerárquica: Supervisores | Guardas

**Leyenda de Colores:**
- D (Día): Verde pálido con borde verde
- N (Noche): Azul oscuro/gris con borde azul
- L (Libre): Rojo suave con borde rojo

## 📋 Módulos Principales

### 1. Vista de Cuadrante
- Tabla dinámica: Días del mes vs empleados
- Filtros por puesto/cliente
- Panel de totales al final de fila
- Control de estados (Borrador ↔ Publicado)

### 2. Módulo de Novedades
- Registro de incapacidades
- Permisos remunerados/no remunerados
- Calamidades
- Flujo: Pendiente → Aprobada/Rechazada

### 3. Automatización
- Patrón cíclico: Asignar plantilla (2D-2N-2L) y autorrellenar mes
- Motor de patrones secuenciales
- Edición manual de contingencias

### 4. Auditoría y Exportación
- Historial de relevos sin borrar registros originales
- Trazabilidad completa
- Exportación a Excel (.xlsx) y CSV

### 5. Comunicación Operativa
- Notificaciones al cambio de estado (Publicado)
- Integración API WhatsApp (configurable)
- Alertas de cobertura insuficiente

## 🔗 Endpoints API

### Autenticación
```
POST   /api/auth/login           # Login con email/password
POST   /api/auth/register        # Crear usuario
GET    /api/auth/perfil          # Obtener datos usuario (requiere auth)
```

### Cuadrante
```
GET    /api/cuadrante            # Obtener asignaciones (filtrable por mes/puesto)
POST   /api/cuadrante/asignar    # Crear asignación (Admin/Supervisor)
PUT    /api/cuadrante/:id        # Actualizar turno (solo Borrador)
POST   /api/cuadrante/publicar   # Publicar mes (Admin)
GET    /api/cuadrante/nomina/totales  # Obtener resumen horas
```

## 🛠️ Scripts de Configuración

### Seeder inicial (opcional)

```sql
-- Insertar empleados de prueba
INSERT INTO empleados (nombre, cedula_rut, rol, estado, fecha_contratacion) VALUES
('Juan Pérez', '1234567890', 'Supervisor', 'Activo', NOW()),
('Carlos García', '0987654321', 'Guarda', 'Activo', NOW());

-- Crear usuarios de acceso
INSERT INTO usuarios_sistema (empleado_id, email, password_hash, rol_acceso, estado) VALUES
(1, 'supervisor@imperio.com', '$2b$10$...', 'Supervisor', 'Activo');
```

## 📈 Escalabilidad y Performance

- **Índices**: Optimizados en fecha, estado, rol
- **Caché**: Socket.io reduce consultas DB
- **Paginación**: Cuadrante por mes (máx 31 días)
- **Conexión Pool**: 5 conexiones simultáneas
- **Lazy Loading**: Datos bajo demanda

## 🐛 Troubleshooting

**Error: "ECONNREFUSED 127.0.0.1:3306"**
- Verificar MySQL corriendo: `mysql -u root -p`

**Error: "Token inválido"**
- Verificar JWT_SECRET en .env coincide
- Token expirado: Hacer login nuevamente

**Error: "Asignación no encontrada"**
- Verificar que asignación existe y pertenece a usuario

## 📞 Soporte y Contacto

**Grupo Imperio - Servicios Empresariales de Vigilancia**
- Sitio Web: https://www.grupoimperio.com.co/
- Repositorio: [tu-repo]
- Email: soporte@imperio.com

---

**Versión 1.0.0** | Enero 2024 | Licencia: MIT
