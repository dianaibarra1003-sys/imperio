#!/bin/bash

# Script para ejecutar Grupo Imperio en Docker
# Uso: ./docker-run.sh [build|start|stop|logs|clean]

set -e

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
COMPOSE_FILE="$PROJECT_DIR/docker-compose.yml"

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Funciones
print_header() {
  echo -e "\n${BLUE}════════════════════════════════════════${NC}"
  echo -e "${BLUE}$1${NC}"
  echo -e "${BLUE}════════════════════════════════════════${NC}\n"
}

print_success() {
  echo -e "${GREEN}✓ $1${NC}"
}

print_warning() {
  echo -e "${YELLOW}⚠ $1${NC}"
}

print_error() {
  echo -e "${RED}✗ $1${NC}"
}

# Validar Docker
check_docker() {
  if ! command -v docker &> /dev/null; then
    print_error "Docker no está instalado"
    exit 1
  fi
  
  if ! command -v docker-compose &> /dev/null; then
    print_error "Docker Compose no está instalado"
    exit 1
  fi
  
  print_success "Docker y Docker Compose están instalados"
}

# Construir imágenes
build() {
  print_header "Construyendo imágenes Docker"
  
  cd "$PROJECT_DIR"
  docker-compose -f "$COMPOSE_FILE" build
  
  print_success "Imágenes construidas exitosamente"
}

# Iniciar servicios
start() {
  print_header "Iniciando servicios"
  
  cd "$PROJECT_DIR"
  docker-compose -f "$COMPOSE_FILE" up -d
  
  print_success "Servicios iniciados"
  
  # Esperar a que MySQL esté listo
  print_warning "Esperando a que MySQL esté listo..."
  sleep 10
  
  # Esperar a que el backend se inicie
  print_warning "Esperando a que Backend esté listo..."
  sleep 15
  
  print_header "Aplicación Grupo Imperio iniciada"
  
  echo -e "${GREEN}URLs disponibles:${NC}"
  echo -e "  Frontend: ${BLUE}http://localhost:5173${NC}"
  echo -e "  Backend:  ${BLUE}http://localhost:3001${NC}"
  echo -e "  MySQL:    ${BLUE}localhost:3306${NC}"
  
  echo -e "\n${YELLOW}Para ver logs: docker-compose logs -f${NC}"
  echo -e "${YELLOW}Para detener: docker-compose down${NC}\n"
}

# Build y start
up() {
  print_header "Build + Start - Grupo Imperio"
  build
  start
}

# Detener servicios
stop() {
  print_header "Deteniendo servicios"
  
  cd "$PROJECT_DIR"
  docker-compose -f "$COMPOSE_FILE" down
  
  print_success "Servicios detenidos"
}

# Ver logs
logs() {
  print_header "Mostrando logs (Ctrl+C para salir)"
  
  cd "$PROJECT_DIR"
  docker-compose -f "$COMPOSE_FILE" logs -f
}

# Logs de servicio específico
logs_service() {
  if [ -z "$1" ]; then
    print_error "Especificar servicio: backend, frontend o mysql"
    exit 1
  fi
  
  print_header "Logs de $1"
  
  cd "$PROJECT_DIR"
  docker-compose -f "$COMPOSE_FILE" logs -f "$1"
}

# Limpiar todo
clean() {
  print_header "Limpiando contenedores y volúmenes"
  
  read -p "¿Estás seguro? Esto eliminará todos los contenedores y datos (s/n): " -n 1 -r
  echo
  
  if [[ $REPLY =~ ^[Ss]$ ]]; then
    cd "$PROJECT_DIR"
    docker-compose -f "$COMPOSE_FILE" down -v
    
    print_success "Limpieza completada"
  else
    print_warning "Operación cancelada"
  fi
}

# Estado
status() {
  print_header "Estado de servicios"
  
  cd "$PROJECT_DIR"
  docker-compose -f "$COMPOSE_FILE" ps
}

# Seed data
seed() {
  print_header "Insertando datos de prueba"
  
  # Aquí iría lógica para insertar datos de prueba
  print_warning "Función en desarrollo"
}

# Restart
restart() {
  print_header "Reiniciando servicios"
  
  cd "$PROJECT_DIR"
  docker-compose -f "$COMPOSE_FILE" restart
  
  print_success "Servicios reiniciados"
}

# Main
main() {
  check_docker
  
  case "${1:-start}" in
    build)
      build
      ;;
    start)
      start
      ;;
    up)
      up
      ;;
    stop)
      stop
      ;;
    down)
      stop
      ;;
    restart)
      restart
      ;;
    logs)
      logs
      ;;
    logs:backend)
      logs_service backend
      ;;
    logs:frontend)
      logs_service frontend
      ;;
    logs:mysql)
      logs_service mysql
      ;;
    status)
      status
      ;;
    ps)
      status
      ;;
    clean)
      clean
      ;;
    seed)
      seed
      ;;
    *)
      print_header "Uso: $0 [comando]"
      
      echo "Comandos disponibles:"
      echo "  build            - Construir imágenes Docker"
      echo "  start            - Iniciar servicios"
      echo "  up               - Build + Start"
      echo "  stop / down      - Detener servicios"
      echo "  restart          - Reiniciar servicios"
      echo "  logs             - Ver todos los logs"
      echo "  logs:backend     - Ver logs del backend"
      echo "  logs:frontend    - Ver logs del frontend"
      echo "  logs:mysql       - Ver logs de MySQL"
      echo "  status / ps      - Ver estado de servicios"
      echo "  clean            - Eliminar todo (contenedores + volúmenes)"
      echo "  seed             - Insertar datos de prueba"
      echo ""
      echo "Ejemplo:"
      echo "  $0 up        # Inicia la aplicación"
      echo "  $0 logs      # Ver logs en tiempo real"
      echo ""
      ;;
  esac
}

# Ejecutar
main "$@"
