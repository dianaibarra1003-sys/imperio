@echo off
REM ========================================================================
REM Script de Migración - Agregar soporte WhatsApp a BD existente (Windows)
REM ========================================================================
REM Este script ejecuta la migración necesaria para agregar la columna 
REM 'celular' a la tabla empleados, permitiendo almacenar números de 
REM celular de empleados para notificaciones por WhatsApp.
REM
REM Uso:
REM   1. Abre PowerShell o Command Prompt
REM   2. Navega a la carpeta del proyecto
REM   3. Ejecuta: migrate-whatsapp.bat
REM ========================================================================

cls
color 0A
echo.
echo ==========================================
echo WhatsApp Migration - Grupo Imperio
echo ==========================================
echo.

REM Verificar que mysql está disponible
where mysql >nul 2>nul
if errorlevel 1 (
    echo Error: MySQL client no encontrado
    echo.
    echo Por favor instala MySQL:
    echo   https://dev.mysql.com/downloads/mysql/
    echo.
    echo O instala MySQL CLI via:
    echo   https://dev.mysql.com/downloads/shell/
    echo.
    pause
    exit /b 1
)

REM Solicitar credenciales
set DB_USER=root
set DB_HOST=localhost
set DB_PORT=3306
set DB_NAME=grupo_imperio_turnos

echo.
set /p DB_USER="Usuario MySQL (default: root): "
set /p DB_HOST="Host MySQL (default: localhost): "
set /p DB_PORT="Puerto MySQL (default: 3306): "
set /p DB_NAME="Base de datos (default: grupo_imperio_turnos): "

echo.
set /p DB_PASSWORD="Contraseña MySQL: "

echo.
echo Conectando a: %DB_USER%@%DB_HOST%:%DB_PORT%/%DB_NAME%
echo.

REM Verificar conexión
mysql -h %DB_HOST% -P %DB_PORT% -u %DB_USER% -p%DB_PASSWORD% -e "USE %DB_NAME%;" >nul 2>nul
if errorlevel 1 (
    echo Error: No se pudo conectar a la base de datos
    echo.
    echo Verifica:
    echo   - Usuario y contraseña correctos
    echo   - Host y puerto correctos
    echo   - Base de datos existe
    echo.
    pause
    exit /b 1
)

echo Conexion establecida OK
echo.

REM Crear archivo temporal con SQL
setlocal enabledelayedexpansion
set tempfile=%temp%\migrate-whatsapp-%random%.sql

echo ALTER TABLE empleados >> "%tempfile%"
echo ADD COLUMN IF NOT EXISTS celular VARCHAR(20) >> "%tempfile%"
echo AFTER fecha_contratacion; >> "%tempfile%"
echo. >> "%tempfile%"
echo CREATE INDEX IF NOT EXISTS idx_celular ON empleados(celular); >> "%tempfile%"
echo. >> "%tempfile%"
echo SELECT 'Migracion completada OK' AS resultado; >> "%tempfile%"

REM Ejecutar migración
echo.
echo Ejecutando migracion...
echo.

mysql -h %DB_HOST% -P %DB_PORT% -u %DB_USER% -p%DB_PASSWORD% %DB_NAME% < "%tempfile%"

if errorlevel 1 (
    echo.
    echo Error durante la migracion
    echo.
    pause
    exit /b 1
)

REM Limpiar archivo temporal
del "%tempfile%"

echo.
echo ==========================================
echo Migracion completada exitosamente
echo ==========================================
echo.
echo Proximos pasos:
echo.
echo 1. Edita tu archivo .env con:
echo    CALLMEBOT_APIKEY=tu_api_key_aqui
echo    CALLMEBOT_PHONE=+57XXXXXXXXXX
echo.
echo 2. Reinicia tu servidor backend:
echo    cd backend
echo    npm run dev
echo.
echo 3. Registra numeros de celular en Personal -^> WhatsApp
echo.
echo 4. Publica un cuadrante y verifica que WhatsApp se envia
echo.
echo Para mas detalles: ver WHATSAPP_SETUP.md
echo ==========================================
echo.
pause
