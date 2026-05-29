-- ========================================================================
-- MIGRACIÓN: Agregar columna celular a tabla empleados
-- Versión: 1.0
-- Fecha: 2024
-- Descripción: Agrega soporte para almacenar números de celular de empleados
--              y permite el envío de notificaciones por WhatsApp
-- ========================================================================

-- Verificar si la columna no existe (MySQL)
-- ALTER TABLE empleados ADD COLUMN celular VARCHAR(20) AFTER fecha_contratacion;

-- O versión simplificada si ya existe:
ALTER TABLE empleados ADD COLUMN IF NOT EXISTS celular VARCHAR(20) AFTER fecha_contratacion;

-- Crear índice para búsquedas por celular (opcional)
CREATE INDEX idx_celular ON empleados(celular);

-- Verificar la migración
SELECT id, nombre, cedula_rut, celular FROM empleados LIMIT 5;
