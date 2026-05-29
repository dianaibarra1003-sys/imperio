# 📱 Guía de Configuración - Notificaciones WhatsApp

Este documento explica cómo configurar y usar las notificaciones por WhatsApp en el sistema de gestión de turnos de Grupo Imperio.

## Características

- ✅ **Envío masivo por WhatsApp** a todos los empleados registrados
- ✅ **Automático al publicar cuadrante** - Todos los empleados reciben el cuadrante publicado
- ✅ **Automático en relevos** - Se notifica al empleado reemplazado y al reemplazo
- ✅ **API Gratuita** - Usa CallMeBot (sin costos, sin Twilio)
- ✅ **Sin bloqueos** - Las notificaciones se envían en background
- ✅ **Rate limiting** - Espera 1 segundo entre cada mensaje para evitar throttling
- ✅ **Interfaz admin** - Captura fácil de números de celular en el módulo de Personal

## Requisitos Previos

### Base de Datos
La tabla `empleados` debe tener la columna `celular`:

```sql
ALTER TABLE empleados ADD COLUMN celular VARCHAR(20) AFTER fecha_contratacion;
CREATE INDEX idx_celular ON empleados(celular);
```

O si es instalación nueva, ya viene en el `schema.sql`.

### Obtener API Key de CallMeBot

1. **Visita** https://www.callmebot.com/blog/free-api-whatsapp-messages/
2. **Scanea el código QR** con tu WhatsApp personal
3. **Envía este mensaje** al número que aparece:
   ```
   Hi @Callmebot
   ```
4. **Recibe respuesta** con tu **API Key único**
5. **Guarda el API Key** en tu variable de entorno `CALLMEBOT_APIKEY`

## Configuración

### 1. Variables de Entorno Backend

Edita tu `.env` o `.env.local`:

```bash
# ============================================================================
# NOTIFICACIONES - WHATSAPP CallMeBot (Opcional)
# ============================================================================

# Tu API Key de CallMeBot (obligatorio para activar WhatsApp)
CALLMEBOT_APIKEY=your_api_key_from_callmebot_here

# Tu número personal de WhatsApp (formato internacional, opcional)
# Se usa solo como fallback si algo falla; no recibe notificaciones de empleados
CALLMEBOT_PHONE=+57XXXXXXXXXX
```

### 2. Registrar Números de Celular de Empleados

En el módulo **Personal** (Admin):

1. **Panel Lateral Izquierdo** → **Personal** → **Colaboradores**
2. Para cada empleado, haz clic en el botón **📱 WhatsApp**
3. **Ingresa el número** en formato: `+57XXXXXXXXXX` (10 dígitos)
   - +57 = Código país Colombia
   - 3 dígitos área (300, 301, 302, etc.)
   - 7 dígitos número
4. **Haz clic** en "Guardar"
5. El sistema responde con un mensaje verde de confirmación

### 3. Base de Datos - Migración para BD Existente

Si tu base de datos ya existe y NO tiene la columna `celular`, ejecuta:

```bash
# Opción 1: Via MySQL CLI
mysql -u root -p grupo_imperio_turnos < database/migration-add-celular.sql

# Opción 2: Manualmente
ALTER TABLE empleados ADD COLUMN IF NOT EXISTS celular VARCHAR(20) AFTER fecha_contratacion;
CREATE INDEX idx_celular ON empleados(celular);
```

### 4. Datos de Prueba

El archivo `database/seed.sql` ya incluye números de celular de ejemplo para testing:

```sql
-- Usuarios de prueba con WhatsApp
INSERT INTO empleados (..., celular) VALUES
(1, 'Admin', ..., '+573001234567'),
(2, 'Juan', ..., '+573012345678'),
...
```

Para cargar datos de prueba:

```bash
mysql -u root -p grupo_imperio_turnos < database/seed.sql
```

## Uso en la Aplicación

### Caso 1: Publicar Cuadrante

**Flujo:**
1. Admin accede a **Cuadrante** → **Vista Tabla/Tarjetas**
2. Completa el cuadrante del mes
3. Haz clic en **"📤 Publicar Cuadrante"**
4. El sistema:
   - ✅ Publica en base de datos
   - ✅ Notifica a TODOS los empleados por WhatsApp (en background)
   - ✅ Retorna confirmación inmediata al admin

**Mensaje que reciben:**
```
🔔 Cuadrante de Junio publicado.
Accede a tu turno asignado en la plataforma.
Grupo Imperio - Gestión de Turnos
```

### Caso 2: Registrar Relevo

**Flujo:**
1. Admin accede a **Relevos**
2. Busca el empleado original y selecciona un reemplazo
3. Ingresa el motivo (enfermedad, permiso, etc.)
4. Haz clic en **"Registrar Relevo"**
5. El sistema:
   - ✅ Guarda el relevo en BD
   - ✅ Notifica al empleado ORIGINAL (fue reemplazado)
   - ✅ Notifica al REEMPLAZO (asumió el turno)
   - ✅ Retorna confirmación inmediata

**Mensaje empleado original:**
```
ℹ️ Has sido reemplazado el [fecha].
Motivo: [motivo ingresado]
Grupo Imperio - Gestión de Turnos
```

**Mensaje reemplazo:**
```
✅ Asignado: [puesto] el [fecha]
Reemplazando a [nombre]
Grupo Imperio - Gestión de Turnos
```

### Caso 3: Sin API Key Configurada

Si `CALLMEBOT_APIKEY` **no está configurado**:

- ✅ El sistema **continúa funcionando normalmente**
- ✅ Cuadrante se publica sin error
- ✅ Relevos se registran sin error
- ⚠️ Las notificaciones WhatsApp **se omiten silenciosamente**
- 💡 Usa logs para verificar si está funcionando

**Verificar en logs del servidor:**
```
📤 Iniciando envío de WhatsApp a 8 empleados...
[1/8] WhatsApp enviado a +573001234567
[2/8] WhatsApp enviado a +573012345678
...
✅ Completado: 8 mensajes enviados
```

## Troubleshooting

### Problema: "API Key no válido"

**Síntomas:** Logs muestran `"Invalid API key from CallMeBot"`

**Solución:**
1. Verifica que el API Key esté correcto en `.env`
2. El formato debe ser exacto: sin espacios, sin caracteres especiales
3. Visita https://www.callmebot.com nuevamente y re-genera si es necesario
4. Reinicia el servidor después de cambiar `.env`

### Problema: "Error 403 - This number has not been registered"

**Síntomas:** Logs muestran errores 403

**Solución:**
1. El número de empleado (`CALLMEBOT_PHONE`) no scannó el QR correctamente
2. O el número ya expiró (requiere re-registro cada cierto tiempo)
3. Vuelve a https://www.callmebot.com y repite el proceso del QR
4. Usa el nuevo API Key en `.env`

### Problema: "No se envían los mensajes"

**Verificar:**
1. ¿Está `CALLMEBOT_APIKEY` configurado en `.env`?
2. ¿Los empleados tienen `celular` registrado en BD? (`SELECT * FROM empleados WHERE celular IS NULL`)
3. ¿El formato de celular es válido? (Debe ser `+57XXXXXXXXXX`)
4. Revisa los logs del servidor: busca líneas con "📤" o "✅"

**Comando para verificar números nulos:**
```sql
SELECT id, nombre, celular FROM empleados WHERE celular IS NULL;
```

### Problema: "Demasiados mensajes rechazados"

**Síntomas:** CallMeBot rechaza después de 10+ mensajes

**Causa:** Rate limiting por hora

**Solución:**
1. El sistema ya incluye espera de 1 segundo entre mensajes
2. Si necesitas enviar a 100+ empleados, es mejor distribuir a lo largo del día
3. Contacta a CallMeBot si necesitas aumentar límites

## Límites y Consideraciones

| Aspecto | Detalle |
|--------|---------|
| **Costo** | Gratis (CallMeBot API) |
| **Velocidad** | ~1 msg/segundo (respeta rate limit) |
| **Máximo empleados** | Ilimitado (limitado por CallMeBot) |
| **Formato número** | +57XXXXXXXXXX (10 dígitos) |
| **Idioma** | Español |
| **Bloqueo en UI** | No (background async) |
| **Reintentos** | Automáticos por CallMeBot |

## Ejemplo Completo - Código

### Backend: Envío automático en publicar cuadrante

```typescript
// En: backend/src/controllers/cuadrante.controller.ts
async publisharCuadrante(req, res) {
  // ... validaciones y lógica
  
  // Publica cuadrante
  await db.updateCuadrante({ estado: 'Publicado' });
  
  // Notifica empleados en background (no bloquea)
  notificacionesService.notificarPublicacionCuadrante(año, mes, turnos);
  
  // Retorna inmediatamente
  return res.json({ ok: true, msg: 'Cuadrante publicado' });
}
```

### Backend: Servicio de notificaciones

```typescript
// En: backend/src/services/notificaciones.service.ts
async notificarPublicacionCuadrante(anio, mes, turnos) {
  // Inicia en background
  this.enviarWhatsappATodos(`🔔 Cuadrante de ${MESES[mes]} publicado...`);
}

async enviarWhatsappATodos(mensaje) {
  if (!process.env.CALLMEBOT_APIKEY) return; // Graceful degradation
  
  const empleados = await Empleado.findAll({ where: { estado: 'Activo' } });
  
  for (let i = 0; i < empleados.length; i++) {
    if (!empleados[i].celular) continue; // Skip sin celular
    
    await this.enviarWhatsappIndividual(
      empleados[i].celular,
      mensaje,
      process.env.CALLMEBOT_APIKEY
    );
    
    // Rate limit: 1 segundo entre mensajes
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  
  console.log(`✅ Completado: ${empleados.length} mensajes enviados`);
}
```

### Frontend: Interfaz para registrar celular

```typescript
// En: frontend/src/components/personal/ModuloPersonal.tsx
<button
  onClick={() => {
    setCelularEditandoId(c.id);
    setNuevoCelular(c.celular || '');
  }}
>
  📱 WhatsApp
</button>

{celularEditandoId ? (
  <div className="gi-card p-4 space-y-3 bg-green-50">
    <Input
      placeholder="+57 3001234567"
      value={nuevoCelular}
      onChange={(e) => setNuevoCelular(e.target.value)}
    />
    <Button onClick={guardarCelular}>Guardar</Button>
  </div>
) : null}
```

## FAQ

**P: ¿Es seguro guardar números de celular en BD?**
R: Sí. Solo se usan para WhatsApp. Se almacenan como texto plano (no es PII crítico). Para mayor seguridad en producción, considera cifrar.

**P: ¿Qué pasa si el celular es incorrecto?**
R: CallMeBot rechaza silenciosamente. El mensaje se marca como no entregado en los logs, pero no causa errores.

**P: ¿Puedo usar WhatsApp Business?**
R: CallMeBot usa WhatsApp personal. Para Business (20+ empleados), requiere Twilio o similar (pago).

**P: ¿Caducan los API Keys?**
R: Generalmente no, a menos que cambies el número de WhatsApp o lo elimines del registro.

**P: ¿Cómo envío mensajes personalizados?**
R: Modifica las strings de mensaje en `notificaciones.service.ts` e incluye variables como `${empleado.nombre}`.

---

**Última actualización:** 2024
**Versión:** 1.0
**Compatible con:** Grupo Imperio v2.0+
