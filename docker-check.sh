#!/bin/bash

# Script para validar que Docker está correctamente instalado y configurado
# Uso: chmod +x docker-check.sh && ./docker-check.sh

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

print_header() {
  echo -e "\n${BLUE}════════════════════════════════════════${NC}"
  echo -e "${BLUE}$1${NC}"
  echo -e "${BLUE}════════════════════════════════════════${NC}\n"
}

print_check() {
  echo -e "${GREEN}✓ $1${NC}"
}

print_error() {
  echo -e "${RED}✗ $1${NC}"
}

print_warning() {
  echo -e "${YELLOW}⚠ $1${NC}"
}

print_header "Validación de Docker"

# 1. Verificar Docker
echo "Verificando Docker..."
if command -v docker &> /dev/null; then
  docker_version=$(docker --version)
  print_check "$docker_version"
else
  print_error "Docker no está instalado"
  echo "Descárgalo en: https://www.docker.com/products/docker-desktop"
  exit 1
fi

# 2. Verificar Docker Compose
echo ""
echo "Verificando Docker Compose..."
if command -v docker-compose &> /dev/null; then
  compose_version=$(docker-compose --version)
  print_check "$compose_version"
else
  print_error "Docker Compose no está instalado"
  exit 1
fi

# 3. Verificar que Docker daemon está corriendo
echo ""
echo "Verificando que Docker daemon está corriendo..."
if docker ps &> /dev/null; then
  print_check "Docker daemon está activo"
else
  print_error "Docker daemon no está corriendo"
  echo "Por favor abre Docker Desktop y vuelve a intentar"
  exit 1
fi

# 4. Verificar recursos disponibles
echo ""
echo "Verificando recursos disponibles..."
available_memory=$(free -h | awk 'NR==2 {print $7}')
print_check "Memoria disponible: $available_memory"

# 5. Verificar puertos
echo ""
echo "Verificando puertos disponibles..."

check_port() {
  local port=$1
  if netstat -an 2>/dev/null | grep -q ":$port "; then
    print_warning "Puerto $port está en uso"
    return 1
  else
    print_check "Puerto $port disponible"
    return 0
  fi
}

check_port 3306 || true  # MySQL
check_port 3001 || true  # Backend
check_port 5173 || true  # Frontend

# 6. Verificar imágenes base
echo ""
echo "Verificando imágenes Docker necesarias..."
print_warning "Las imágenes se descargarán cuando ejecutes docker-compose up"

# 7. Verificar docker-compose.yml
echo ""
echo "Verificando archivo docker-compose.yml..."
if [ -f "docker-compose.yml" ]; then
  print_check "docker-compose.yml encontrado"
else
  print_error "docker-compose.yml no encontrado"
  echo "Asegúrate de ejecutar este script desde la raíz del proyecto"
  exit 1
fi

# 8. Validar sintaxis docker-compose.yml
echo ""
echo "Validando sintaxis de docker-compose.yml..."
if docker-compose config > /dev/null 2>&1; then
  print_check "docker-compose.yml es válido"
else
  print_error "Error en docker-compose.yml"
  docker-compose config
  exit 1
fi

# Summary
print_header "✅ Verificación completada"

echo "Sistema listo para ejecutar Docker"
echo ""
echo "Próximo paso:"
echo -e "${YELLOW}  ./docker-run.sh up${NC}"
echo ""
echo "O manualmente:"
echo -e "${YELLOW}  docker-compose up --build${NC}"
echo ""
