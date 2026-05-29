#!/bin/bash
# ========================================================================
# Script de Migración - Agregar soporte WhatsApp a BD existente
# ========================================================================
# Este script ejecuta la migración necesaria para agregar la columna 
# 'celular' a la tabla empleados, permitiendo almacenar números de 
# celular de empleados para notificaciones por WhatsApp.
#
# Uso:
#   chmod +x migrate-whatsapp.sh
#   ./migrate-whatsapp.sh
# ========================================================================

set -e  # Exit on error

echo "=========================================="
echo "🔄 Migración WhatsApp - Grupo Imperio"
echo "=========================================="
echo ""

# Verificar que MySQL está disponible
if ! command -v mysql &> /dev/null; then
    echo "❌ Error: MySQL cliente no encontrado"
    echo "Por favor instala mysql-client:"
    echo "   Ubuntu/Debian: sudo apt-get install mysql-client"
    echo "   macOS: brew install mysql-client"
    exit 1
fi

# Solicitar credenciales
read -p "Usuario MySQL (default: root): " DB_USER
DB_USER=${DB_USER:-root}

read -s -p "Contraseña MySQL: " DB_PASSWORD
echo ""

read -p "Host MySQL (default: localhost): " DB_HOST
DB_HOST=${DB_HOST:-localhost}

read -p "Puerto MySQL (default: 3306): " DB_PORT
DB_PORT=${DB_PORT:-3306}

read -p "Base de datos (default: grupo_imperio_turnos): " DB_NAME
DB_NAME=${DB_NAME:-grupo_imperio_turnos}

echo ""
echo "Conectando a: $DB_USER@$DB_HOST:$DB_PORT / $DB_NAME"
echo ""

# Verificar conexión
if ! mysql -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" -p"$DB_PASSWORD" -e "USE $DB_NAME;" 2>/dev/null; then
    echo "❌ Error: No se pudo conectar a la base de datos"
    exit 1
fi

echo "✅ Conexión establecida"
echo ""

# Ejecutar migración
echo "🔄 Ejecutando migración..."
echo ""

mysql -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" -p"$DB_PASSWORD" "$DB_NAME" << EOF

-- Agregar columna celular si no existe
ALTER TABLE empleados 
ADD COLUMN IF NOT EXISTS celular VARCHAR(20) 
AFTER fecha_contratacion;

-- Crear índice para búsquedas rápidas
CREATE INDEX IF NOT EXISTS idx_celular ON empleados(celular);

-- Mostrar resultado
SELECT 'Migración completada ✅' AS resultado;
SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE 
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_NAME='empleados' 
AND TABLE_SCHEMA='$DB_NAME' 
AND COLUMN_NAME='celular';

EOF

echo ""
echo "✅ Migración completada exitosamente"
echo ""
echo "Próximos pasos:"
echo "1. Edita tu archivo .env con:"
echo "   CALLMEBOT_APIKEY=tu_api_key_aqui"
echo "   CALLMEBOT_PHONE=+57XXXXXXXXXX"
echo ""
echo "2. Reinicia tu servidor backend:"
echo "   cd backend && npm run dev"
echo ""
echo "3. Registra números de celular en Personal → 📱 WhatsApp"
echo ""
echo "4. Publica un cuadrante y verifica que WhatsApp se envía"
echo ""
echo "📖 Para más detalles: ver WHATSAPP_SETUP.md"
echo "=========================================="
