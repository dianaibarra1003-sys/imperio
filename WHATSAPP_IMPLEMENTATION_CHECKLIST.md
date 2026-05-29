# ✅ Checklist de Implementación - WhatsApp Notifications

## Fase 1: Preparación (5 minutos)

### Obtener API Key
- [ ] Abre en celular: https://www.callmebot.com/blog/free-api-whatsapp-messages/
- [ ] Escanea código QR con WhatsApp
- [ ] Envía: "Hi @Callmebot"
- [ ] Recibes API Key (ejemplo: 3956156_xxxxxx)
- [ ] **GUARDAR API KEY** en lugar seguro

## Fase 2: Migración de Base de Datos (5-10 minutos)

### Opción A: Script automatizado (RECOMENDADO)

#### En Linux/Mac:
```bash
chmod +x migrate-whatsapp.sh
./migrate-whatsapp.sh
# Ingresa credenciales cuando se solicite
```

#### En Windows:
```bash
migrate-whatsapp.bat
# Ingresa credenciales cuando se solicite
```

### Opción B: Manual (si los scripts no funcionan)

#### Opción B1: MySQL CLI
```bash
mysql -h localhost -u root -p grupo_imperio_turnos < database/migration-add-celular.sql
```

#### Opción B2: MySQL Workbench / Editor
Ejecuta este SQL en la base de datos grupo_imperio_turnos:
```sql
ALTER TABLE empleados 
ADD COLUMN IF NOT EXISTS celular VARCHAR(20) 
AFTER fecha_contratacion;

CREATE INDEX IF NOT EXISTS idx_celular ON empleados(celular);
```

### Verificación
```bash
mysql -u root -p grupo_imperio_turnos -e "
DESCRIBE empleados;
SELECT * FROM empleados LIMIT 1\G
"
```

**Deberías ver:**
- [ ] Columna `celular` en tabla empleados
- [ ] Tipo: `VARCHAR(20)`
- [ ] Índice `idx_celular` creado

---

## Fase 3: Configuración Backend (5 minutos)

### 1. Editar .env

Abre archivo `backend/.env` (o `.env.local`):

```bash
# Agregar o actualizar:

# WhatsApp notifications
CALLMEBOT_APIKEY=<tu_api_key_aqui>
CALLMEBOT_PHONE=+57XXXXXXXXXX

# Email (opcional)
NOTIFY_EMAIL=admin@grupoimperio.com
```

**Campos requeridos:**
- [ ] CALLMEBOT_APIKEY = Tu API Key de CallMeBot
- [ ] CALLMEBOT_PHONE = Tu número +57 (fallback)

### 2. Reiniciar Backend

```bash
cd backend
npm run dev
```

**En los logs deberías ver:**
- [ ] Server listening on port 3001
- [ ] Database connected
- [ ] Sin errores de configuración

---

## Fase 4: Registrar Números de Empleados (10-30 minutos)

### Desde el Admin Portal

1. **Login** como Administrador
2. Panel izquierdo → **Personal** → **Colaboradores**
3. Para cada empleado:
   - [ ] Click en botón **"📱 WhatsApp"**
   - [ ] Ingresa número: `+57 3001234567`
     - Formato: +57 + 3 dígitos área + 7 dígitos
     - Ejemplo correcto: +573001234567
     - Ejemplo incorrecto: 300-1234567 (sin +57)
   - [ ] Click **"Guardar"**
   - [ ] Ver confirmación: "✅ Número de celular guardado"
   - [ ] Continuar con siguiente empleado

### Verificación en BD
```sql
SELECT id, nombre, celular 
FROM empleados 
WHERE celular IS NOT NULL;
```

**Deberías ver:**
- [ ] Lista de empleados con números registrados
- [ ] Formatos consistentes: +57XXXXXXXXXX

---

## Fase 5: Testing (10 minutos)

### Test 1: Verificar backend lee empleados
```bash
# En backend, busca en logs cuando inicia:
curl http://localhost:3001/api/admin/colaboradores

# Deberías ver empleados CON celular en respuesta
```

### Test 2: Publicar cuadrante y esperar notificación
1. **Frontend** → **Cuadrante** → Completa mes actual
2. Click **"📤 Publicar Cuadrante"**
3. **Revisa logs del backend**, debe mostrar:
   ```
   📤 Iniciando envío de WhatsApp a N empleados...
   [1/N] WhatsApp enviado a +573001234567
   [2/N] WhatsApp enviado a +573012345678
   ...
   ✅ Completado: N mensajes enviados
   ```
4. **Espera 30 segundos** y revisa tu WhatsApp:
   - [ ] Recibes mensaje: "🔔 Cuadrante de [MES] publicado"

### Test 3: Registrar relevo
1. **Frontend** → **Relevos**
2. Selecciona empleado original y reemplazo
3. Ingresa motivo: "Test WhatsApp"
4. Click **"Registrar Relevo"**
5. **Revisa logs del backend:**
   ```
   📤 Iniciando envío de WhatsApp a 2 empleados...
   [1/2] WhatsApp enviado a +573001234567
   [2/2] WhatsApp enviado a +573012345678
   ✅ Completado
   ```
6. **Espera 30 segundos** y revisa tu WhatsApp:
   - [ ] Empleado original recibe: "ℹ️ Has sido reemplazado"
   - [ ] Empleado reemplazo recibe: "✅ Asignado: [puesto]"

---

## Fase 6: Troubleshooting (Si algo falla)

### Problema: "API Key no válido"
- [ ] Revisa que CALLMEBOT_APIKEY en .env coincida exactamente con lo que recibiste
- [ ] Sin espacios, sin caracteres especiales
- [ ] Re-genera en https://www.callmebot.com si expiró
- [ ] Reinicia backend después de cambiar .env

### Problema: "Failed to send WhatsApp"
- [ ] ¿El número de empleado tiene formato correcto? (+57XXXXXXXXXX)
- [ ] ¿El número está registrado en BD? Ver:
  ```sql
  SELECT * FROM empleados WHERE celular IS NOT NULL;
  ```
- [ ] ¿Tienes 10 dígitos después del +57?

### Problema: "No se recibe ningún mensaje"
1. Verifica CALLMEBOT_APIKEY está configurado
2. Verifica que al menos un empleado tiene celular registrado
3. Intenta publicar cuadrante nuevamente
4. Revisa **logs del servidor** (busca "📤" o "❌")
5. Si no hay logs, backend no está corriendo - reinicia

### Problema: "Columna celular no existe"
- [ ] ¿Ejecutaste la migración? Ver Fase 2
- [ ] ¿Reiniciaste el servidor backend después de migrar?
- [ ] Verifica: `DESCRIBE empleados;` (debe mostrar celular)

### Problema: "Error de permisos en migración"
- [ ] Usuario MySQL debe tener permisos ALTER TABLE
- [ ] Intenta con usuario root o admin
- [ ] Si usas servidor remoto, contacta hosting provider

---

## Fase 7: Validación Final (5 minutos)

Checklist de seguridad:

- [ ] **Seguridad:** API Key NO está commiteado a Git (usar .env.local)
- [ ] **Logs:** Backend muestra mensajes cuando envía WhatsApp
- [ ] **Graceful degradation:** Sin API Key → sistema sigue funcionando
- [ ] **Rate limiting:** Logs muestran delay de ~1 seg entre mensajes
- [ ] **Datos:** Números guardados en BD con formato correcto
- [ ] **BD:** Columnca celular tiene valores correctos

---

## 📊 Checklist de Integraciones

### Backend Integrations ✅
- [ ] `notificaciones.service.ts` → enviarWhatsappATodos()
- [ ] `empleado.controller.ts` → actualizarColaborador(celular)
- [ ] `cuadrante.controller.ts` → publisharCuadrante() → notificar
- [ ] `relevo.controller.ts` → registrarRelevo() → notificar
- [ ] `models/index.ts` → Empleado tiene campo celular

### Frontend Integrations ✅
- [ ] `ModuloPersonal.tsx` → Botón 📱 WhatsApp
- [ ] `ModuloPersonal.tsx` → Modal de entrada
- [ ] `ModuloPersonal.tsx` → guardarCelular()
- [ ] TypeScript types → Colaborador type tiene celular

### Database ✅
- [ ] Columna celular en tabla empleados
- [ ] Índice idx_celular creado
- [ ] Datos de prueba con números

### Documentation ✅
- [ ] README.md menciona WhatsApp
- [ ] WHATSAPP_SETUP.md disponible (guía completa)
- [ ] WHATSAPP_QUICK_START.md (esta lista)
- [ ] .env.example tiene variables

---

## 🚀 Status Final

Una vez completado TODO, tu sistema estará:

✅ **Completamente configurado para enviar WhatsApp gratis**
✅ **Sin restricciones de horario**
✅ **A todos los empleados automáticamente**
✅ **Listo para producción**

---

## 📞 Soporte

Si algo no funciona:

1. **Revisa los logs del backend** (terminal donde corre npm run dev)
2. **Consulta WHATSAPP_SETUP.md** - Sección Troubleshooting
3. **Verifica BD:** 
   ```sql
   SELECT * FROM empleados WHERE celular IS NOT NULL LIMIT 1\G
   ```
4. **Verifica .env:** 
   ```bash
   grep CALLMEBOT backend/.env
   ```

---

## 📈 Métricas Esperadas

Después de implementar, deberías ver:

- ✅ Al publicar cuadrante: WhatsApp a ~8 empleados en 8 segundos
- ✅ Al registrar relevo: WhatsApp a 2 empleados en 2 segundos
- ✅ Cero tiempo de bloqueo UI (todo background)
- ✅ Cero costo monetario (API gratuita)

---

**Versión:** 1.0
**Última actualización:** 2024
**Status:** Listo para implementar
