-- Usuarios de Administración (Contraseña: Imperio2026!)
-- Ejecutar después de schema.sql en instalaciones nuevas.

USE grupo_imperio_turnos;

-- Empleados base: Solo usuarios del sistema
INSERT IGNORE INTO empleados (id, nombre, cedula_rut, rol, estado, fecha_contratacion) VALUES
(1, 'Administrador Sistema', '1000000001', 'Supervisor', 'Activo', CURDATE()),
(2, 'Supervisor Jefe', '1000000002', 'Supervisor', 'Activo', CURDATE()),
(3, 'Usuario Guarda', '1000000003', 'Guarda', 'Activo', CURDATE());

-- Usuarios del Sistema
-- password_hash = bcrypt('Imperio2026!', 10)
INSERT IGNORE INTO usuarios_sistema (empleado_id, email, password_hash, rol_acceso, estado) VALUES
(1, 'admin@imperio.com', '$2a$10$4U4H35px3v552maQd36W7u3PXaNHb41o1J581Ca3Bx38N.9FBac3y', 'Admin', 'Activo'),
(2, 'supervisor@imperio.com', '$2a$10$4U4H35px3v552maQd36W7u3PXaNHb41o1J581Ca3Bx38N.9FBac3y', 'Supervisor', 'Activo'),
(3, 'guarda@imperio.com', '$2a$10$4U4H35px3v552maQd36W7u3PXaNHb41o1J581Ca3Bx38N.9FBac3y', 'Guarda', 'Activo');
