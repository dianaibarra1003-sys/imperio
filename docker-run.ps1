# Script para ejecutar Grupo Imperio en Docker (Windows)
# Uso: .\docker-run.ps1 -Command "build|start|stop|logs|clean"

param(
    [string]$Command = "start"
)

# Colores
$Green = [ConsoleColor]::Green
$Red = [ConsoleColor]::Red
$Yellow = [ConsoleColor]::Yellow
$Blue = [ConsoleColor]::Cyan

function Write-Header {
    param([string]$Text)
    Write-Host "`n" -ForegroundColor $Blue
    Write-Host "════════════════════════════════════════" -ForegroundColor $Blue
    Write-Host $Text -ForegroundColor $Blue
    Write-Host "════════════════════════════════════════" -ForegroundColor $Blue
    Write-Host "`n"
}

function Write-Success {
    param([string]$Text)
    Write-Host "✓ $Text" -ForegroundColor $Green
}

function Write-Warning {
    param([string]$Text)
    Write-Host "⚠ $Text" -ForegroundColor $Yellow
}

function Write-Error {
    param([string]$Text)
    Write-Host "✗ $Text" -ForegroundColor $Red
}

# Validar Docker
function Check-Docker {
    Write-Header "Verificando Docker"
    
    try {
        $dockerVersion = docker --version
        Write-Success "Docker instalado: $dockerVersion"
        
        $composeVersion = docker-compose --version
        Write-Success "Docker Compose: $composeVersion"
    }
    catch {
        Write-Error "Docker no está instalado o no está en el PATH"
        exit 1
    }
}

# Construir imágenes
function Build-Images {
    Write-Header "Construyendo imágenes Docker"
    
    docker-compose build
    
    if ($LASTEXITCODE -eq 0) {
        Write-Success "Imágenes construidas exitosamente"
    }
    else {
        Write-Error "Error en construcción"
        exit 1
    }
}

# Iniciar servicios
function Start-Services {
    Write-Header "Iniciando servicios"
    
    docker-compose up -d
    
    Write-Success "Servicios iniciados"
    Write-Warning "Esperando a que MySQL esté listo (10 segundos)..."
    Start-Sleep -Seconds 10
    
    Write-Warning "Esperando a que Backend esté listo (15 segundos)..."
    Start-Sleep -Seconds 15
    
    Write-Header "Aplicación Grupo Imperio iniciada"
    
    Write-Host "URLs disponibles:" -ForegroundColor $Green
    Write-Host "  Frontend: http://localhost:5173" -ForegroundColor $Blue
    Write-Host "  Backend:  http://localhost:3001" -ForegroundColor $Blue
    Write-Host "  MySQL:    localhost:3306" -ForegroundColor $Blue
    
    Write-Host "`n"
    Write-Warning "Para ver logs: docker-compose logs -f"
    Write-Warning "Para detener: docker-compose down"
    Write-Host "`n"
}

# Detener servicios
function Stop-Services {
    Write-Header "Deteniendo servicios"
    
    docker-compose down
    
    Write-Success "Servicios detenidos"
}

# Ver logs
function Show-Logs {
    Write-Header "Mostrando logs (Ctrl+C para salir)"
    
    docker-compose logs -f
}

# Logs de servicio específico
function Show-ServiceLogs {
    param([string]$Service)
    
    Write-Header "Logs de $Service"
    
    docker-compose logs -f $Service
}

# Limpiar todo
function Clean-All {
    Write-Header "Limpiando contenedores y volúmenes"
    
    $response = Read-Host "¿Estás seguro? Esto eliminará todos los datos (s/n)"
    
    if ($response -eq "s" -or $response -eq "S") {
        docker-compose down -v
        
        Write-Success "Limpieza completada"
    }
    else {
        Write-Warning "Operación cancelada"
    }
}

# Estado
function Show-Status {
    Write-Header "Estado de servicios"
    
    docker-compose ps
}

# Restart
function Restart-Services {
    Write-Header "Reiniciando servicios"
    
    docker-compose restart
    
    Write-Success "Servicios reiniciados"
}

# Procesar comando
switch ($Command.ToLower()) {
    "build" {
        Check-Docker
        Build-Images
    }
    "start" {
        Check-Docker
        Start-Services
    }
    "up" {
        Check-Docker
        Build-Images
        Start-Services
    }
    "stop" {
        Check-Docker
        Stop-Services
    }
    "down" {
        Check-Docker
        Stop-Services
    }
    "restart" {
        Check-Docker
        Restart-Services
    }
    "logs" {
        Check-Docker
        Show-Logs
    }
    "logs:backend" {
        Check-Docker
        Show-ServiceLogs "backend"
    }
    "logs:frontend" {
        Check-Docker
        Show-ServiceLogs "frontend"
    }
    "logs:mysql" {
        Check-Docker
        Show-ServiceLogs "mysql"
    }
    "status" {
        Check-Docker
        Show-Status
    }
    "ps" {
        Check-Docker
        Show-Status
    }
    "clean" {
        Check-Docker
        Clean-All
    }
    default {
        Write-Header "Uso: .\docker-run.ps1 -Command [comando]"
        
        Write-Host "Comandos disponibles:" -ForegroundColor $Green
        Write-Host "  build            - Construir imágenes Docker"
        Write-Host "  start            - Iniciar servicios"
        Write-Host "  up               - Build + Start"
        Write-Host "  stop / down      - Detener servicios"
        Write-Host "  restart          - Reiniciar servicios"
        Write-Host "  logs             - Ver todos los logs"
        Write-Host "  logs:backend     - Ver logs del backend"
        Write-Host "  logs:frontend    - Ver logs del frontend"
        Write-Host "  logs:mysql       - Ver logs de MySQL"
        Write-Host "  status / ps      - Ver estado de servicios"
        Write-Host "  clean            - Eliminar todo (contenedores + volúmenes)"
        Write-Host ""
        Write-Host "Ejemplos:" -ForegroundColor $Green
        Write-Host "  .\docker-run.ps1 -Command up     # Inicia la aplicación"
        Write-Host "  .\docker-run.ps1 -Command logs   # Ver logs en tiempo real"
        Write-Host ""
    }
}
