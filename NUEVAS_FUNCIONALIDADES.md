# Bot de WhatsApp - MM Impresiones

Bot inteligente con IA Gemini para cotizaciones automáticas y atención al cliente de MM Impresiones.

## 🆕 Nuevas Funcionalidades

### 📋 Listado de Materiales Mejorado

El bot ahora presenta los materiales con un formato visual numerado que permite al cliente elegir por número o por nombre:

```
Materiales disponibles:
1️⃣ Pendón (lona de PVC 13 oz)
2️⃣ Vinilo adhesivo
3️⃣ Window visual
4️⃣ Papel sintético
5️⃣ Figuras foam
6️⃣ Letreros trovisel

Puede escribir el número o el nombre del material.
```

**El cliente puede responder:**
- Por número: `1` o `3`
- Por nombre: `vinilo` o `foam`

### 📏 Flujo de Medidas Optimizado

**ANTES:** El bot pedía medidas directamente
**AHORA:** Pregunta primero si el cliente conoce las medidas

```
¿Ya conoce las medidas que necesita? (ancho y largo en metros o centímetros)
```

**Si responde SÍ:** Solicita las medidas
**Si responde NO:** Ofrece el catálogo web

```
No hay problema. Puede ver nuestro catálogo completo con ejemplos y medidas en:
🌐 www.mmimpresiones.com/catalogo

También puedo ayudarlo a:
• Generar una cotización aproximada si me dice el uso
• Agendarlo con nuestro ejecutivo de diseño para asesoría personalizada

¿Qué prefiere?
```

### 🌐 Integración con Sitio Web

El bot ahora dirige a los clientes al sitio web en dos casos:

1. **Cuando no conocen medidas:**
   - `www.mmimpresiones.com/catalogo` - Ver productos y medidas

2. **Para cotizaciones especiales:**
   - `www.mmimpresiones.com` - Enviar cotización detallada

### 📅 Sistema de Agendamiento con Ejecutivo

Los clientes pueden agendar una conversación directa con el ejecutivo de diseño.

**Flujo de agendamiento:**

1. Cliente escribe `2` o menciona "agendar" o "ejecutivo"
2. Bot solicita datos:
   ```
   ✅ Perfecto, anotaré sus datos para que el ejecutivo lo contacte hoy:

   Por favor envíeme:
   • Nombre completo:
   • Descripción breve de lo que necesita:
   ```

3. Cliente envía sus datos
4. Bot confirma:
   ```
   ✅ ¡Agendamiento confirmado!

   📋 Datos registrados:
   Nombre: Juan Pérez
   Consulta: Necesito letrero corporeo para negocio

   Nuestro ejecutivo de diseño lo contactará por este WhatsApp 
   lo más pronto posible. ¡Gracias por su confianza! 🎉
   ```

5. Los datos quedan guardados en `agendamientos.json`

### 💼 Cotizaciones Fuera de Catálogo

Para productos no estándar o especiales, el bot ofrece 3 opciones:

```
Entiendo que necesita [producto/servicio]. Tengo 3 opciones para ayudarlo:

1️⃣ Puede enviar su cotización detallada en:
   🌐 www.mmimpresiones.com
   
2️⃣ Puedo agendarle una conversación con nuestro ejecutivo de diseño
   (Le responderá directo por este WhatsApp)
   
3️⃣ Si tiene las medidas aproximadas, puedo intentar una cotización estimada

¿Qué opción prefiere? (Escriba 1, 2 o 3)
```

## 📊 Ver Agendamientos

Nuevo comando para administradores:

```bash
npm run ver-agendamientos
```

Muestra todos los agendamientos con:
- Estado (pendiente/completado)
- Fecha y hora
- Teléfono del cliente
- Nombre completo
- Descripción de la consulta
- ID del agendamiento

## 🎯 Flujo Completo de Interacción

### Ejemplo 1: Cliente que sabe lo que quiere

```
Cliente: "Hola, necesito un pendón"
Bot: "Materiales disponibles:
      1️⃣ Pendón (lona de PVC 13 oz)
      2️⃣ Vinilo adhesivo
      ..."
      
Cliente: "1"
Bot: "¿Ya conoce las medidas que necesita?"

Cliente: "Sí, 150 x 100 cm"
Bot: [Genera cotización automática]
```

### Ejemplo 2: Cliente que no sabe medidas

```
Cliente: "Necesito vinilo"
Bot: "¿Ya conoce las medidas que necesita?"

Cliente: "No estoy seguro"
Bot: "No hay problema. Puede ver nuestro catálogo completo en:
      🌐 www.mmimpresiones.com/catalogo
      
      También puedo:
      • Generar cotización aproximada
      • Agendarlo con ejecutivo de diseño"
```

### Ejemplo 3: Producto fuera de catálogo

```
Cliente: "Necesito un letrero corpóreo"
Bot: "Entiendo que necesita letrero corpóreo. 
      Tengo 3 opciones:
      1️⃣ Enviar cotización en www.mmimpresiones.com
      2️⃣ Agendar con ejecutivo
      3️⃣ Cotización estimada con medidas"

Cliente: "2"
Bot: [Solicita datos para agendamiento]
```

## 🔄 Archivos de Datos

### `agendamientos.json`
Almacena todos los agendamientos con ejecutivo:
```json
[
  {
    "id": 1733348123456,
    "fecha": "2025-12-04T10:30:00.000Z",
    "telefono": "56912345678@c.us",
    "nombreCompleto": "Juan Pérez",
    "descripcion": "Necesito letrero corpóreo 3D",
    "estado": "pendiente"
  }
]
```

### `cotizaciones.json`
Almacena cotizaciones pendientes de confirmación

### `ventas.json`
Almacena ventas confirmadas con datos del cliente

## 🚀 Comandos Disponibles

```bash
npm start                    # Iniciar bot
npm run ver-ventas          # Ver ventas confirmadas
npm run ver-agendamientos   # Ver agendamientos pendientes
```

## 💡 Ventajas del Nuevo Sistema

✅ **Más intuitivo:** Cliente puede elegir por número o nombre
✅ **Menos frustración:** No pide medidas si el cliente no las sabe
✅ **Mejor conversión:** Dirige al catálogo web cuando es necesario
✅ **Escalamiento eficiente:** Sistema de agendamiento automático
✅ **Flexibilidad:** Maneja productos dentro y fuera de catálogo
✅ **Seguimiento:** Todo queda registrado en archivos JSON

## 📱 Casos de Uso Cubiertos

1. ✅ Cliente conoce producto y medidas → Cotización automática
2. ✅ Cliente conoce producto pero no medidas → Catálogo web
3. ✅ Cliente necesita asesoría → Agendamiento con ejecutivo
4. ✅ Producto especial/fuera de catálogo → 3 opciones claras
5. ✅ Cliente indeciso → Bot lo guía paso a paso

## 🎨 Personalización

Para modificar los materiales disponibles, edita en `index.js`:

```javascript
MATERIALES PERSONALIZADOS (requieren medidas):
1. Pendón (lona de PVC 13 oz)
2. Vinilo adhesivo
3. Window visual
4. Papel sintético
5. Figuras foam
6. Letreros trovisel
```

Y actualiza el formato de presentación:

```javascript
"Materiales disponibles:
1️⃣ Pendón (lona de PVC 13 oz)
2️⃣ Vinilo adhesivo
..."
```

---

**Desarrollado para MM Impresiones**
Bot: Bernardo | IA: Google Gemini 2.5 Flash
