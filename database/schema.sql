-- ========================================================================
-- SCRIPT DDL - GESTIÓN DE HORARIOS Y TURNOS GRUPO IMPERIO
-- 4TA FORMA NORMAL (4FN) - Base de Datos Relacional PostgreSQL/MySQL
-- ========================================================================

-- Crear base de datos
CREATE DATABASE IF NOT EXISTS grupo_imperio_turnos CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE grupo_imperio_turnos;

-- ========================================================================
-- A) ENTIDADES BASE (ATÓMICAS)
-- ========================================================================

-- Tabla: EMPLEADOS
-- Almacena información base de los empleados de Grupo Imperio
CREATE TABLE empleados (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nombre VARCHAR(150) NOT NULL,
    cedula_rut VARCHAR(20) UNIQUE NOT NULL,
    rol ENUM('Supervisor', 'Guarda') NOT NULL,
    estado ENUM('Activo', 'Inactivo', 'Suspendido') NOT NULL DEFAULT 'Activo',
    fecha_contratacion DATE NOT NULL,
    celular VARCHAR(20),
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_cedula (cedula_rut),
    INDEX idx_rol (rol),
    INDEX idx_estado (estado)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Tabla: PUESTOS_TRABAJO (Clientes/Ubicaciones)
-- Define los puntos de vigilancia asignados a Grupo Imperio
CREATE TABLE puestos_trabajo (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nombre_cliente VARCHAR(200) NOT NULL UNIQUE,
    direccion VARCHAR(300) NOT NULL,
    ciudad VARCHAR(100),
    telefono_contacto VARCHAR(20),
    estado ENUM('Activo', 'Inactivo', 'Suspendido') NOT NULL DEFAULT 'Activo',
    requiere_supervisor BOOLEAN DEFAULT TRUE,
    cobertura_24h BOOLEAN DEFAULT TRUE,
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_estado (estado)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Tabla: CATALOGO_TURNOS
-- Define los tipos de turno (D=Día, N=Noche, L=Libre)
CREATE TABLE catalogo_turnos (
    id INT PRIMARY KEY AUTO_INCREMENT,
    codigo ENUM('D', 'N', 'L') UNIQUE NOT NULL,
    hora_inicio TIME NOT NULL,
    hora_fin TIME NOT NULL,
    total_horas INT NOT NULL,
    descripcion VARCHAR(255),
    estado ENUM('Activo', 'Inactivo') NOT NULL DEFAULT 'Activo'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Insertar catálogo estándar de turnos
INSERT INTO catalogo_turnos (codigo, hora_inicio, hora_fin, total_horas, descripcion) VALUES
('D', '06:00:00', '18:00:00', 12, 'Turno de Día'),
('N', '18:00:00', '06:00:00', 12, 'Turno de Noche (Transicional)'),
('L', '00:00:00', '00:00:00', 0, 'Día Libre');

-- Tabla: USUARIOS_SISTEMA
-- Usuarios con acceso autenticado al sistema
CREATE TABLE usuarios_sistema (
    id INT PRIMARY KEY AUTO_INCREMENT,
    empleado_id INT NOT NULL UNIQUE,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    rol_acceso ENUM('Admin', 'Supervisor', 'Guarda') NOT NULL,
    estado ENUM('Activo', 'Inactivo', 'Bloqueado') NOT NULL DEFAULT 'Activo',
    ultimo_acceso TIMESTAMP NULL,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (empleado_id) REFERENCES empleados(id) ON DELETE RESTRICT,
    INDEX idx_email (email),
    INDEX idx_rol_acceso (rol_acceso),
    INDEX idx_estado (estado)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ========================================================================
-- B) DESCOMPOSICIÓN 4FN - RELACIONES MULTIVALUADAS INDEPENDIENTES
-- ========================================================================

-- Tabla: EMPLEADO_PUESTOS_AUTORIZADOS
-- Define a qué puestos/clientes puede asignarse un empleado (DMV independiente 1)
CREATE TABLE empleado_puestos_autorizados (
    empleado_id INT NOT NULL,
    puesto_id INT NOT NULL,
    fecha_autorizacion DATE NOT NULL,
    fecha_termino DATE,
    estado ENUM('Autorizado', 'Revocado') NOT NULL DEFAULT 'Autorizado',
    PRIMARY KEY (empleado_id, puesto_id),
    FOREIGN KEY (empleado_id) REFERENCES empleados(id) ON DELETE CASCADE,
    FOREIGN KEY (puesto_id) REFERENCES puestos_trabajo(id) ON DELETE CASCADE,
    INDEX idx_fecha_autorizacion (fecha_autorizacion)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Tabla: EMPLEADO_TURNOS_PERMITIDOS
-- Define qué turnos puede trabajar un empleado (DMV independiente 2)
CREATE TABLE empleado_turnos_permitidos (
    empleado_id INT NOT NULL,
    turno_id INT NOT NULL,
    fecha_desde DATE NOT NULL,
    fecha_hasta DATE,
    estado ENUM('Permitido', 'Revocado') NOT NULL DEFAULT 'Permitido',
    PRIMARY KEY (empleado_id, turno_id),
    FOREIGN KEY (empleado_id) REFERENCES empleados(id) ON DELETE CASCADE,
    FOREIGN KEY (turno_id) REFERENCES catalogo_turnos(id) ON DELETE CASCADE,
    INDEX idx_fecha_desde (fecha_desde)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ========================================================================
-- C) ENTIDADES TRANSACCIONALES E HISTÓRICAS
-- ========================================================================

-- Tabla: ASIGNACION_CUADRANTE
-- Matriz principal: Asignación diaria de empleados a puestos y turnos
CREATE TABLE asignacion_cuadrante (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    empleado_id INT NOT NULL,
    puesto_id INT NOT NULL,
    fecha DATE NOT NULL,
    turno_id INT NOT NULL,
    usuario_modifico_id INT,
    estado_cuadrante ENUM('Borrador', 'Publicado', 'Cancelado') NOT NULL DEFAULT 'Borrador',
    observaciones TEXT,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (empleado_id) REFERENCES empleados(id) ON DELETE RESTRICT,
    FOREIGN KEY (puesto_id) REFERENCES puestos_trabajo(id) ON DELETE RESTRICT,
    FOREIGN KEY (turno_id) REFERENCES catalogo_turnos(id) ON DELETE RESTRICT,
    FOREIGN KEY (usuario_modifico_id) REFERENCES usuarios_sistema(id) ON DELETE SET NULL,
    UNIQUE KEY uq_asignacion (empleado_id, puesto_id, fecha),
    INDEX idx_fecha (fecha),
    INDEX idx_estado_cuadrante (estado_cuadrante),
    INDEX idx_puesto_fecha (puesto_id, fecha),
    INDEX idx_empleado_fecha (empleado_id, fecha)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Tabla: NOVEDADES_MEDICAS_PERMISOS
-- Registro de incapacidades, permisos no remunerados, ausencias
CREATE TABLE novedades_medicas_permisos (
    id INT PRIMARY KEY AUTO_INCREMENT,
    empleado_id INT NOT NULL,
    fecha_inicio DATE NOT NULL,
    fecha_fin DATE NOT NULL,
    tipo_novedad ENUM('Incapacidad', 'Permiso No Remunerado', 'Permiso Remunerado', 'Calamidad') NOT NULL,
    documento_soporte VARCHAR(200),
    observaciones TEXT,
    usuario_registro_id INT,
    estado ENUM('Pendiente', 'Aprobada', 'Rechazada') NOT NULL DEFAULT 'Pendiente',
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (empleado_id) REFERENCES empleados(id) ON DELETE RESTRICT,
    FOREIGN KEY (usuario_registro_id) REFERENCES usuarios_sistema(id) ON DELETE SET NULL,
    INDEX idx_empleado_fecha (empleado_id, fecha_inicio),
    INDEX idx_estado (estado),
    INDEX idx_tipo_novedad (tipo_novedad)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Tabla: HISTORIAL_RELEVOS
-- Trazabilidad de cambios de turnos y reemplazos sin borrar registros originales
CREATE TABLE historial_relevos (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    cuadrante_original_id BIGINT NOT NULL,
    guarda_original_id INT NOT NULL,
    guarda_reemplazo_id INT NOT NULL,
    puesto_id INT NOT NULL,
    fecha_cambio DATETIME NOT NULL,
    motivo VARCHAR(300),
    usuario_registro_id INT,
    estado ENUM('Aprobado', 'Pendiente', 'Rechazado') NOT NULL DEFAULT 'Pendiente',
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cuadrante_original_id) REFERENCES asignacion_cuadrante(id) ON DELETE RESTRICT,
    FOREIGN KEY (guarda_original_id) REFERENCES empleados(id) ON DELETE RESTRICT,
    FOREIGN KEY (guarda_reemplazo_id) REFERENCES empleados(id) ON DELETE RESTRICT,
    FOREIGN KEY (puesto_id) REFERENCES puestos_trabajo(id) ON DELETE RESTRICT,
    FOREIGN KEY (usuario_registro_id) REFERENCES usuarios_sistema(id) ON DELETE SET NULL,
    INDEX idx_cuadrante (cuadrante_original_id),
    INDEX idx_fecha_cambio (fecha_cambio),
    INDEX idx_estado (estado)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ========================================================================
-- D) TABLA AUXILIAR: CALENDARIO FESTIVOS
-- ========================================================================

CREATE TABLE calendario_festivos (
    id INT PRIMARY KEY AUTO_INCREMENT,
    fecha DATE UNIQUE NOT NULL,
    nombre_festivo VARCHAR(150) NOT NULL,
    es_nacional BOOLEAN DEFAULT TRUE,
    pais_codigo VARCHAR(3) DEFAULT 'COL'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ========================================================================
-- E) TABLA: TOTALES NÓMINA MENSUAL
-- ========================================================================

CREATE TABLE totales_nomina_mensual (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    empleado_id INT NOT NULL,
    anio_mes CHAR(7) NOT NULL COMMENT 'Formato: YYYY-MM',
    total_horas_diurnas_ordinarias DECIMAL(10, 2) DEFAULT 0,
    total_horas_nocturnas_ordinarias DECIMAL(10, 2) DEFAULT 0,
    total_horas_dominicales_diurnas DECIMAL(10, 2) DEFAULT 0,
    total_horas_dominicales_nocturnas DECIMAL(10, 2) DEFAULT 0,
    total_horas_extras DECIMAL(10, 2) DEFAULT 0,
    total_horas_incapacidad DECIMAL(10, 2) DEFAULT 0,
    total_horas_permiso_no_remunerado DECIMAL(10, 2) DEFAULT 0,
    dias_libres INT DEFAULT 0,
    usuario_genero_id INT,
    fecha_generacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (empleado_id) REFERENCES empleados(id) ON DELETE RESTRICT,
    FOREIGN KEY (usuario_genero_id) REFERENCES usuarios_sistema(id) ON DELETE SET NULL,
    UNIQUE KEY uq_empleado_periodo (empleado_id, anio_mes),
    INDEX idx_anio_mes (anio_mes)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ========================================================================
-- ÍNDICES ADICIONALES PARA OPTIMIZACIÓN
-- ========================================================================

CREATE INDEX idx_asignacion_empleado ON asignacion_cuadrante(empleado_id);

CREATE INDEX idx_asignacion_published ON asignacion_cuadrante(fecha, estado_cuadrante);

-- ========================================================================
-- PERMISOS Y VISTAS
-- ========================================================================

-- Vista: CUADRANTE_ACTIVO (Lectura de supervisores y guardas)
CREATE VIEW cuadrante_activo AS
SELECT 
    ac.id,
    ac.empleado_id,
    e.nombre as empleado_nombre,
    e.rol as empleado_rol,
    ac.puesto_id,
    p.nombre_cliente as puesto_nombre,
    ac.fecha,
    ac.turno_id,
    ct.codigo as turno_codigo,
    ct.descripcion as turno_descripcion,
    ac.estado_cuadrante
FROM asignacion_cuadrante ac
JOIN empleados e ON ac.empleado_id = e.id
JOIN puestos_trabajo p ON ac.puesto_id = p.id
JOIN catalogo_turnos ct ON ac.turno_id = ct.id
WHERE ac.estado_cuadrante = 'Publicado' AND e.estado = 'Activo';

-- Vista: RESUMEN_HORAS_EMPLEADO
CREATE VIEW resumen_horas_empleado AS
SELECT 
    tnm.empleado_id,
    e.nombre,
    tnm.anio_mes,
    tnm.total_horas_diurnas_ordinarias,
    tnm.total_horas_nocturnas_ordinarias,
    tnm.total_horas_dominicales_diurnas,
    tnm.total_horas_dominicales_nocturnas,
    tnm.total_horas_extras,
    (tnm.total_horas_diurnas_ordinarias + tnm.total_horas_nocturnas_ordinarias +
     tnm.total_horas_dominicales_diurnas + tnm.total_horas_dominicales_nocturnas) as total_horas_trabajadas
FROM totales_nomina_mensual tnm
JOIN empleados e ON tnm.empleado_id = e.id;
