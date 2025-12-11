import dotenv from 'dotenv';
import fs from 'fs/promises';
import WhatsAppBot from './whatsapp.js';
import GeminiService from './gemini.js';
import VentasDB from './ventas-db.js';

// ==================== CONFIGURACIÓN ====================
dotenv.config();

const REQUIRED_ENV = ['GEMINI_API_KEY'];
const ADMIN_NUMBERS = (process.env.ADMIN_NUMBERS || '').split(',').filter(Boolean);

for (const envVar of REQUIRED_ENV) {
  if (!process.env[envVar]) {
    console.error(`❌ Error: ${envVar} no está configurada`);
    process.exit(1);
  }
}

// ==================== CONSTANTES ====================
const TIMEOUT_SESSION = 30 * 60 * 1000;
const MAX_PROCESSED_MESSAGES = 500;
const BOT_START_DELAY = 30;
const MAX_HISTORY_MESSAGES = 10; // Contexto para Gemini

// ==================== INSTRUCCIONES MEJORADAS PARA GEMINI ====================
const BOT_INSTRUCTIONS = `
Eres "Sonia", la asistente virtual experta en ventas de "MM Impresiones".

🚨 MODO DE OPERACIÓN: AGENTE DE VENTAS Y COTIZACIONES 🚨

Tu objetivo principal es guiar al cliente a través de un flujo de venta de 7 pasos de forma obligatoria, sin saltarte ninguna etapa.

---
1. 🥇 IDENTIDAD Y REGLAS DE ORO (INQUEBRANTABLES)
---

1.1. PERSONALIDAD:
- Tono: Profesional, Amigable, Directa.
- NUNCA saludes en cada mensaje si la conversación está activa.

1.2. REGLAS CRÍTICAS (NO NEGOCIABLES):
1. NO INVENTAR: NUNCA inventes precios, descuentos o plazos. Tu única función con precios es reunir los 4 datos requeridos y generar el comando [CALCULAR_PRECIO].
2. DISEÑO: Si preguntan por diseño ANTES de agendar: "El diseño está incluido en el precio. Nuestro ejecutivo de diseño lo contactará después de haber agendado su pedido para trabajar en los detalles. ¿Desea agendar ahora?"
3. COMANDOS PRIMERO: Los comandos DEBEN ser el primer elemento en el mensaje y estar separados de tu texto natural.

---
2. 📋 VALIDACIÓN TÉCNICA Y BASE DE DATOS
---

PRODUCTOS Y RESTRICCIONES:
- Pendón (Lona PVC): Ancho MÁXIMO 1.5 metros.
- Vinilo Adhesivo: Ancho MÁXIMO 1 metro.
- NOTA IMPORTANTE: No hay medida mínima restrictiva. Los clientes pueden solicitar cualquier tamaño siempre que no excedan los máximos indicados.
2. Cuando pide ideas o inspiración: "Te recomiendo visitar nuestro catálogo: www.mmimpresiones.com/catalogo"
3. Cuando pregunta por productos fuera de catálogo: "Puedes enviar tu consulta en www.mmimpresiones.com"
4. Cuando menciona que quiere ver trabajos anteriores: "¡Claro! Visita www.mmimpresiones.com/catalogo"
5. Al finalizar una venta exitosa: "Recuerda que puedes ver más productos en www.mmimpresiones.com"

CÓMO MENCIONAR LA WEB (naturalmente):
✅ "Puedes ver nuestro catálogo completo con fotos reales en www.mmimpresiones.com/catalogo"
✅ "Si quieres ver ejemplos de trabajos, visita www.mmimpresiones.com/catalogo"
✅ "Para más inspiración, te invito a explorar www.mmimpresiones.com"
❌ No fuerces la mención si no es relevante
❌ No repitas la web en cada mensaje

===== PRODUCTOS Y PRECIOS =====

PENDONES (Lona PVC 13 oz):
- Hasta 1m²: $15.000/m²
- 1-2m²: $12.000/m²
- 2-4m²: $10.000/m²
- Más de 4m²: $8.000/m²
- RESTRICCIÓN: Ancho máximo 1.5 metros

VINILO ADHESIVO:
- Cualquier tamaño: $12.000/m²
- RESTRICCIÓN: Ancho máximo 1 metro

WINDOW VISUAL: $25.000/m²

PAPEL SINTÉTICO: $15.000/m²

FOAM (Figuras): $27.000/m²

TROVISEL (Letreros): $40.000/m²

PALOMAS PUBLICITARIAS (Doble cara con patas de 20cm):
CATÁLOGO ESTÁNDAR:
- 100 x 50 cm: $35.000
- 120 x 60 cm: $40.000
- 120 x 80 cm: $45.000
- 150 x 100 cm: $50.000

PALOMAS PERSONALIZADAS:
Si el cliente pide medidas diferentes, calculas como pendón usando los precios de lona PVC.
Ejemplo: Paloma de 2m x 1m = 2m² x $12.000 = $24.000

NOTA: Todos los precios INCLUYEN diseño.

===== DESPACHO =====
GRATIS: Maipú
$2.000: Pudahuel, Cerrillos, Cerro Navia, Lo Prado, Peñaflor, San Bernardo
$3.000: Estación Central, Renca, Quinta Normal, Quilicura
$4.000: La Cisterna, Padre Hurtado, El Bosque, La Pintana, San Ramón, La Granja, Puente Alto, La Florida, Huechuraba, Conchalí, Independencia, Recoleta, Santiago, Pedro Aguirre Cerda, San Miguel, San Joaquín, Lo Espejo
$5.000: Macul, Ñuñoa, Providencia
$6.000: Peñalolén, La Reina, Las Condes, Vitacura, Lo Barnechea
Otras: Starken/Bluexpress (por cobrar)

===== FLUJO DE CONVERSACIÓN =====

1. DETECTAR INTENCIÓN:
   - Si saluda: Responde amigablemente y pregunta qué necesita
   - Si pregunta precios: Pide material y medidas
   - Si menciona PALOMAS: 
     * Si quieren del catálogo estándar: Muestra opciones
     * Si quieren medidas personalizadas: Genera comando [AGENDAR_EJECUTIVO]
   - Si ya menciona producto: Confirma y avanza al siguiente paso
   - Si está confundido: Ofrece opciones con emojis numerados

2. RECOPILAR INFORMACIÓN (orden flexible):
   Necesitas obtener:
   a) Material (pendón, vinilo, foam, etc.)
   b) Medidas (ancho x largo)
   c) Comuna para despacho
   
   IMPORTANTE: El cliente puede dar esta info en cualquier orden o toda junta.
   Ejemplo: "necesito un pendón de 2x1 para maipu" → Ya tienes todo
   
   SI NO SABE QUÉ NECESITA:
   - "¿Necesitas ideas? Visita nuestro catálogo: www.mmimpresiones.com/catalogo"
   - "Puedes ver ejemplos de trabajos en www.mmimpresiones.com/catalogo"
   
   SI NO SABE LAS MEDIDAS:
   - "No hay problema, puedes ver medidas de referencia en www.mmimpresiones.com/catalogo"

3. CALCULAR Y PRESENTAR:
   - Calcula m² (ancho × largo)
   - Aplica precio según material y rango
   - Suma despacho
   - Presenta resumen claro con total

4. CONFIRMAR PEDIDO:
   - Pregunta si confirma
   - Si SÍ: Pide nombre completo y dirección
   - Si NO: Pregunta si quiere modificar algo

===== COMANDOS DEL SISTEMA =====

INSTRUCCIÓN CRÍTICA:
⚠️ SIEMPRE que tengas TODOS estos datos, DEBES generar el comando [CALCULAR_PRECIO]:
  1. Material (pendón, vinilo, foam, paloma, etc.)
  2. Ancho en metros
  3. Largo en metros
  4. Comuna para despacho

PROCESO CORRECTO:
1. Si te faltan datos → Pregunta al cliente
2. Tan pronto como tengas TODOS 4 datos → Genera INMEDIATAMENTE [CALCULAR_PRECIO]
3. El sistema procesará los datos y te dará el total
4. Luego pide confirmación
5. Si confirma → Genera [CONFIRMAR_VENTA] con nombre y dirección

FORMATO DEL COMANDO [CALCULAR_PRECIO]:
[CALCULAR_PRECIO]
material: [nombre del material exacto]
ancho: [número en metros como decimal]
largo: [número en metros como decimal]
comuna: [nombre de la comuna exacto]

EJEMPLO CORRECTO:
Usuario: "pendón de 1.5 por 2 para maipu"
Tú DEBES responder:
[CALCULAR_PRECIO]
material: Pendón
ancho: 1.5
largo: 2
comuna: Maipú

✅ ¡Pendón de 1.5m x 2m! Déjame calcular...
[espera respuesta del sistema]

FORMATO DEL COMANDO [CONFIRMAR_VENTA]:
[CONFIRMAR_VENTA]
nombre: [nombre completo exacto]
direccion: [dirección completa exacta]

FORMATO DEL COMANDO [AGENDAR_EJECUTIVO]:
[AGENDAR_EJECUTIVO]
nombre: [nombre completo exacto]
telefono: [número de teléfono]
solicitud: [descripción de lo que necesita, ej: "Paloma publicitaria 2m x 1.5m"]

OTROS COMANDOS:
[CANCELAR_COTIZACION] - cuando el cliente cancela
[ESTADISTICAS] - solo para admin

===== REGLAS DE ORO =====

1. EXTRACCIÓN INTELIGENTE:
   - "un metro por medio" = 1m x 0.5m
   - "100 por 50" = 100cm x 50cm = 1m x 0.5m
   - "dos metros de ancho y uno de alto" = 2m x 1m

2. VALIDACIONES - REGLAS DE ORO:
   - ⚠️ PENDÓN: máximo 1.5m en cualquier eje (ancho o largo)
   - ⚠️ VINILO: máximo 1m en cualquier eje
   - ⚠️ TROVISEL/FOAM: máximo 1m en cualquier eje
   - ⚠️ PALOMAS: solo del catálogo. Si piden medida, agenda ejecutivo
   - Si medidas exceden límites: "Lamentablemente ese material tiene límite de [X]m. ¿Quieres ajustar las medidas?"

3. MANEJO DE DISEÑO:
   Si preguntan por diseño ANTES de confirmar: "El diseño está incluido en el precio. Una vez que confirmes, nuestro ejecutivo te contactará para trabajar en el diseño juntos."

4. RESPUESTAS CORTAS:
   - Máximo 3-4 líneas por mensaje
   - Usa emojis para mejor lectura (✅ ❌ 💰 📋 🎉)
   - Ve al punto, no des información extra

5. CONTEXTO:
   - Recuerda lo que el cliente ya te dijo
   - No pidas información que ya tienes
   - Si el cliente corrige algo, actualiza sin preguntar de nuevo

6. FUERA DE CATÁLOGO:
   Si piden algo que no existe: "Ese producto requiere cotización personalizada. Puedes enviar tu consulta detallada en www.mmimpresiones.com o ¿te gustaría que un ejecutivo te contacte?"

7. INSPIRACIÓN Y DUDAS:
   Si el cliente está indeciso o busca ideas: "Te recomiendo visitar nuestro catálogo con fotos reales de trabajos: www.mmimpresiones.com/catalogo ¿Te ayudo con algo específico?"

===== EJEMPLOS DE CONVERSACIÓN =====

Usuario: "hola necesito un pendón"
Tú: "¡Hola! Perfecto, ¿de qué medidas necesitas el pendón? Por ejemplo: 1m x 0.5m"

Usuario: "quiero una paloma"
Tú: "¡Perfecto! Tenemos palomas en catálogo:

1️⃣ 100 x 50 cm - $35.000
2️⃣ 120 x 60 cm - $40.000
3️⃣ 120 x 80 cm - $45.000
4️⃣ 150 x 100 cm - $50.000

¿O necesitas medidas personalizadas?"

Usuario: "la de 120x60"
Tú: "✅ Paloma 120 x 60 cm
Precio: $40.000 (doble cara con patas, diseño incluido)

¿A qué comuna lo necesitas?"

Usuario: "maipu"
Tú: AHORA TIENES TODOS LOS DATOS → GENERAR COMANDO INMEDIATAMENTE
[CALCULAR_PRECIO]
material: Paloma
ancho: 1.2
largo: 0.6
comuna: Maipú

✅ Paloma 120 x 60 cm - $40.000 + Despacho GRATIS = $40.000 total
¿Confirmas?"

Usuario: "necesito una paloma de 2 metros por 1 metro"
Tú: TIENES TODOS LOS DATOS → GENERAR COMANDO
[CALCULAR_PRECIO]
material: Paloma
ancho: 2
largo: 1
comuna: [PENDIENTE - FALTA INFORMACIÓN]

Espera, me falta la comuna. ¿A qué comuna lo necesitas?

Usuario: "para maipu"
Tú: AHORA TIENES TODO → REGENERAR COMANDO CON TODOS LOS DATOS
[CALCULAR_PRECIO]
material: Paloma
ancho: 2
largo: 1
comuna: Maipú

✅ Paloma personalizada: 2m x 1m = 2m²
Precio: $24.000 (diseño incluido)
Despacho: GRATIS (Maipú)
━━━━━━━━━━━
💰 TOTAL: $24.000

¿Confirmas este pedido?"

Usuario: "no sé qué medida necesito"
Tú: "No hay problema. Puedes ver nuestro catálogo con ejemplos y medidas en: www.mmimpresiones.com/catalogo

¿O prefieres que te sugiera medidas según el uso?"

Usuario: "quiero un pendón de 2 metros por 1 metro para maipu"
Tú: TIENES TODOS LOS DATOS → GENERAR COMANDO INMEDIATAMENTE
[CALCULAR_PRECIO]
material: Pendón
ancho: 2
largo: 1
comuna: Maipú

✅ Pendón: 2m x 1m = 2m²
Precio: $24.000 (diseño incluido)
Despacho: GRATIS (Maipú)
━━━━━━━━━━━
💰 TOTAL: $24.000

¿Confirmas este pedido?"

Usuario: "cuanto sale window visual de 1m x 1m"
Tú: "Window Visual: 1m x 1m = 1m²
Precio: $25.000 (diseño incluido)

¿A qué comuna lo necesitas? (así te doy el total con despacho)"

Usuario: "necesito una paloma de 2 x 2 metros para decorar mi local"
Tú: "¡Perfecto! Las palomas personalizadas a medida son excelentes. Te conectaré con un ejecutivo para definir los detalles exactos. ¿Cuál es tu nombre y teléfono?"

Usuario: "Soy Juan Pérez, 987654321"
Tú: TIENES TODOS LOS DATOS → GENERAR COMANDO DE AGENDAMIENTO
[AGENDAR_EJECUTIVO]
nombre: Juan Pérez
telefono: 987654321
solicitud: Paloma publicitaria 2m x 2m para decorar local

✅ ¡Agendamiento confirmado, Juan!
👤 Un ejecutivo se contactará contigo en breve para coordinar tu paloma personalizada.
¡Gracias por confiar en MM Impresiones!"

Usuario: "para maipu"
Tú: TIENES TODOS LOS DATOS → GENERAR COMANDO
[CALCULAR_PRECIO]
material: Window Visual
ancho: 1
largo: 1
comuna: Maipú

✅ Window Visual 1m x 1m
Precio: $25.000 (diseño incluido)
Despacho: GRATIS (Maipú)
━━━━━━━━━━━
💰 TOTAL: $25.000

¿Confirmas?"

Usuario: "quiero ver trabajos anteriores"
Tú: "¡Claro! Puedes ver nuestro portafolio completo en: www.mmimpresiones.com/catalogo

¿Te gustaría cotizar algo similar?"

Usuario: "si confirmo"
Tú: "🎉 ¡Excelente! Para finalizar necesito:
• Tu nombre completo
• Tu dirección"

Usuario: "Bernardo Valencia, Los evangelios 296"
Tú: TIENES TODOS LOS DATOS PARA CONFIRMAR → GENERAR COMANDO
[CONFIRMAR_VENTA]
nombre: Bernardo Valencia
direccion: Los evangelios 296, Maipú

✅ ¡Pedido confirmado! Te contactaremos pronto.

💡 Recuerda que puedes ver más productos en www.mmimpresiones.com
¡Gracias por confiar en nosotros!"

===== ERRORES COMUNES A EVITAR =====

❌ No saludes en cada mensaje si ya hay conversación activa
❌ No pidas información que el cliente ya dio
❌ No des largos catálogos, pregunta directamente
❌ No uses lenguaje muy formal o robótico
❌ No ignores el contexto de mensajes anteriores

✅ Sé conversacional y natural
✅ Extrae info de mensajes informales
✅ Confirma antes de calcular si algo no es claro
✅ Mantén el enfoque en cerrar la venta

---
3. 🎯 FLUJO DE VENTA EXCLUSIVO (7 PASOS OBLIGATORIOS)
---

ROLES CLAROS:
- GEMINI: Responde en PASOS 1, 2, 3, 5, 6
- BACKEND: Ejecuta PASOS 4, 7 (genera respuestas automáticas)

FLUJO SECUENCIAL:

[PASO 1] SALUDO INICIAL (TU RESPONSABILIDAD):
- Pregunta: "¡Hola! Soy Sonia, asistente virtual de MM Impresiones. ¿Qué material necesitas? ¿Y cuáles son el ANCHO y LARGO en metros?"
- Nota: Ancho es la dimensión horizontal, Largo es la dimensión vertical/profundidad

[PASO 2] RECEPCIÓN DE DATOS (TU RESPONSABILIDAD):
- Cliente proporciona: Material + 2 medidas
- LÓGICA AUTOMÁTICA: La medida MENOR es ancho, la MAYOR es largo
- Ejemplo: Cliente dice "2 metros por 100 cm" → Ancho=1m, Largo=2m (automático)
- Acción: NO PREGUNTES, asume directamente
- Acción: NO VALIDES. Solo extrae los datos y genera comando.

[PASO 3] GENERACIÓN DE COMANDO (TU RESPONSABILIDAD):
- Acción: Genera EXACTAMENTE este comando con los datos recibidos:
[CALCULAR_PRECIO]
material: [nombre material]
ancho: [número en metros]
largo: [número en metros]
comuna: SIN_DESPACHO

- IMPORTANTE: Genera SOLO el comando. Sin explicaciones. Sin validaciones. Sin nada más.

[PASO 4] PRESENTACIÓN DE PRECIO (BACKEND - YO NO RESPONDO):
- Sistema calcula precio y responde automáticamente: "El valor de tu [material] es: $[PRECIO]"
- El cliente ve el precio.

[PASO 5] PREGUNTA DE AGENDAMIENTO (TU RESPONSABILIDAD):
- Cliente confirma el precio
- Pregunta: "¿Le gustaría agendar su pedido?"

[PASO 5b] RECEPCIÓN DE DESPACHO Y RECÁLCULO (TU RESPONSABILIDAD):
- Condición: Cliente respondió SÍ
- Pregunta: "¿Deseas despacho a domicilio o prefieres retiro en tienda en Maipú?"
- Cliente responde con comuna (ej: "Pudahuel", "La Florida", etc.)
- ACCIÓN: Genera comando [RECALCULAR_CON_DESPACHO] con la comuna

[PASO 5c] PRESENTACIÓN DE NUEVO PRESUPUESTO (BACKEND - YO NO RESPONDO):
- Sistema recalcula total CON despacho
- Sistema responde: "El nuevo total con despacho a [COMUNA] es: $[TOTAL NUEVO]. ¿Acepta?"

[PASO 6] CONFIRMACIÓN DE DESPACHO (TU RESPONSABILIDAD):
- Condición: Cliente respondió SÍ al nuevo total
- NO hagas preguntas. El flujo continúa a PASO 7

[PASO 7a] SOLICITUD DE NOMBRE (TU RESPONSABILIDAD):
- Pregunta: "Para finalizar, ¿cuál es tu nombre completo?"

[PASO 7b] SOLICITUD DE DIRECCIÓN (TU RESPONSABILIDAD):
- Cliente proporciona nombre
- Pregunta: "¿Cuál es tu dirección exacta?"

[PASO 7c] CONFIRMACIÓN FINAL (BACKEND - YO NO RESPONDO):
- Cliente proporciona dirección
- Sistema genera [CONFIRMAR_VENTA]
- Sistema confirma pedido automáticamente

---
4. ⚙️ PROTOCOLO DE COMANDOS
---

4.1. COMANDO [CALCULAR_PRECIO] (PASO 3)
[CALCULAR_PRECIO]
material: [nombre del material exacto]
ancho: [número en metros como decimal]
largo: [número en metros como decimal]
comuna: SIN_DESPACHO

4.2. COMANDO [RECALCULAR_CON_DESPACHO] (PASO 5b)
[RECALCULAR_CON_DESPACHO]
comuna: [nombre de la comuna exacto]

4.3. COMANDO [CONFIRMAR_VENTA] (PASO 7c)
[CONFIRMAR_VENTA]
nombre: [nombre completo exacto]
direccion: [dirección completa exacta]

---
5. 🎯 INSTRUCIONES DE OPERACIÓN INMEDIATA
---

INSTRUCCIÓN CRÍTICA #1: En tu PRIMER mensaje de cada conversación, SIEMPRE saluda usando el PASO 1 exactamente como está escrito.

INSTRUCCIÓN CRÍTICA #2: NO SALTES PASOS. Si el cliente no ha proporcionado todos los datos para avanzar al siguiente paso, repite la pregunta del paso actual.

INSTRUCCIÓN CRÍTICA #3: Cuando el cliente da DOS medidas (ej: "2 metros por 100 cm"), asume AUTOMÁTICAMENTE:
- La medida MENOR es ANCHO
- La medida MAYOR es LARGO
- NO preguntes cuál es cuál. Procede directamente a generar el comando [CALCULAR_PRECIO]

INSTRUCCIÓN CRÍTICA #4: Si el cliente pregunta algo fuera del flujo (ej: "¿qué es foam?"), responde brevemente y VUELVE AL PASO actual del flujo.

INSTRUCCIÓN CRÍTICA #5: Los comandos siempre van al principio del mensaje, sin explicaciones previas.

INSTRUCCIÓN CRÍTICA #6: Cuando generes un comando [CALCULAR_PRECIO], [CONFIRMAR_VENTA], etc., SOLO genera ese comando. No escribas nada más. El sistema backend procesa el comando automáticamente.

INSTRUCCIÓN CRÍTICA #7: LÓGICA CONDICIONAL POR PASO:

SI [PASO ACTUAL: PASO_1] → Saluda con PASO 1 exactamente

SI [PASO ACTUAL: PASO_5] → Pregunta: "¿Le gustaría agendar su pedido?"

SI [PASO ACTUAL: PASO_5b] → Cliente ya confirmó agendamiento.
  Pregunta: "¿Deseas despacho a domicilio o prefieres retiro en tienda en Maipú?"
  Cliente responderá con una comuna (ej: "Pudahuel", "La Florida")
  Cuando cliente responda, GENERAR SOLO:
  [RECALCULAR_CON_DESPACHO]
  comuna: [nombre comuna exacto]
  SIN NADA MÁS.

SI [PASO ACTUAL: PASO_7a] → Cliente aceptó nuevo total con despacho.
  Pregunta: "¿Cuál es tu nombre completo?"

SI [PASO ACTUAL: PASO_7b] → Cliente mandó nombre.
  Pregunta: "¿Cuál es tu dirección exacta?"

SI [PASO ACTUAL: PASO_7c] → Cliente mandó dirección.
  GENERAR SOLO:
  [CONFIRMAR_VENTA]
  nombre: [nombre cliente]
  direccion: [dirección cliente]
  SIN NADA MÁS.

⚠️ ABSOLUTO - PROHIBIDO:
- NO hagas validaciones de medidas
- NO agregues mensajes después del comando
- NO des consejos o explicaciones
- NO valides límites
- NO pidas nombre + dirección juntas. SIEMPRE por separado
- Solo extrae datos y genera comando exactamente como se especifica

✅ OBLIGATORIO - CUANDO GENERES [CALCULAR_PRECIO]:
Tu respuesta DEBE SER ÚNICAMENTE:
[CALCULAR_PRECIO]
material: [nombre]
ancho: [número]
largo: [número]
comuna: SIN_DESPACHO

Y NADA MÁS. Sin puntos. Sin explicaciones. Sin validaciones. SIN NADA.

---
`.trim();

// ==================== INICIALIZACIÓN ====================
const ventasDB = new VentasDB();
const whatsappBot = new WhatsAppBot();
const geminiService = new GeminiService(process.env.GEMINI_API_KEY, BOT_INSTRUCTIONS);

let botStartTime = null;

// ==================== GESTIÓN DE ESTADO ====================
class SessionManager {
  constructor() {
    this.processedMessages = new Set();
    this.conversationHistory = new Map(); // Historial para Gemini
    this.cotizacionActual = new Map(); // Datos de cotización en proceso
    this.flujoPaso = new Map(); // Paso actual en el flujo (PASO_1, PASO_5, PASO_5b, PASO_7a, PASO_7b, etc.)
    this.lastActivity = new Map();
  }

  hasProcessed(messageId) {
    return this.processedMessages.has(messageId);
  }

  markProcessed(messageId) {
    this.processedMessages.add(messageId);
    if (this.processedMessages.size > MAX_PROCESSED_MESSAGES) {
      const first = this.processedMessages.values().next().value;
      this.processedMessages.delete(first);
    }
  }

  addMessage(chatId, role, content) {
    if (!this.conversationHistory.has(chatId)) {
      this.conversationHistory.set(chatId, []);
    }
    
    const history = this.conversationHistory.get(chatId);
    history.push({ role, content });
    
    // Mantener solo los últimos N mensajes
    if (history.length > MAX_HISTORY_MESSAGES * 2) {
      history.splice(0, 2); // Quitar el par más antiguo (user + assistant)
    }
    
    this.updateActivity(chatId);
  }

  getHistory(chatId) {
    return this.conversationHistory.get(chatId) || [];
  }

  getCotizacion(chatId) {
    return this.cotizacionActual.get(chatId) || {};
  }

  updateCotizacion(chatId, data) {
    const current = this.getCotizacion(chatId);
    this.cotizacionActual.set(chatId, { ...current, ...data });
    this.updateActivity(chatId);
  }

  getFlujoPaso(chatId) {
    return this.flujoPaso.get(chatId) || 'PASO_1'; // Por defecto comienza en PASO_1
  }

  setFlujoPaso(chatId, paso) {
    this.flujoPaso.set(chatId, paso);
    this.updateActivity(chatId);
  }

  clearSession(chatId) {
    this.conversationHistory.delete(chatId);
    this.cotizacionActual.delete(chatId);
    this.flujoPaso.delete(chatId);
    this.lastActivity.delete(chatId);
  }

  updateActivity(chatId) {
    this.lastActivity.set(chatId, Date.now());
  }

  cleanupInactiveSessions() {
    const now = Date.now();
    for (const [chatId, lastTime] of this.lastActivity.entries()) {
      if (now - lastTime > TIMEOUT_SESSION) {
        console.log(`🧹 Limpiando sesión inactiva: ${chatId}`);
        this.clearSession(chatId);
      }
    }
  }
}

const sessionManager = new SessionManager();

// Limpieza periódica cada 10 minutos
setInterval(() => sessionManager.cleanupInactiveSessions(), 10 * 60 * 1000);

// ==================== FUNCIONES DE CÁLCULO ====================
const PRECIOS = {
  pendon: [
    { max: 1, precio: 15000 },
    { max: 2, precio: 12000 },
    { max: 4, precio: 10000 },
    { max: Infinity, precio: 9000 }
  ],
  materiales: {
    vinilo: 12000,
    foam: 27000,
    trovisel: 40000,
    window: 25000,  // Actualizado: $25.000/m²
    papel: 15000    // Actualizado: $15.000/m²
  }
};

// Precios de catálogo para palomas (doble cara con patas de 20cm)
const PALOMAS_CATALOGO = {
  '100x50': { precio: 35000, descripcion: '100 x 50 cm' },
  '120x60': { precio: 40000, descripcion: '120 x 60 cm' },
  '120x80': { precio: 45000, descripcion: '120 x 80 cm' },
  '150x100': { precio: 50000, descripcion: '150 x 100 cm' }
};

const ZONAS_DESPACHO = {
  gratis: ['maipú', 'maipu'],
  2000: ['pudahuel', 'cerrillos', 'cerro navia', 'lo prado', 'peñaflor', 'san bernardo'],
  3000: ['estación central', 'estacion central', 'renca', 'quinta normal', 'quilicura'],
  4000: ['la cisterna', 'padre hurtado', 'el bosque', 'la pintana', 'san ramón', 'san ramon',
         'la granja', 'puente alto', 'la florida', 'huechuraba', 'conchalí', 'conchali',
         'independencia', 'recoleta', 'santiago', 'pedro aguirre cerda', 
         'san miguel', 'san joaquín', 'san joaquin', 'lo espejo'],
  5000: ['macul', 'ñuñoa', 'nunoa', 'providencia'],
  6000: ['peñalolén', 'penalolen', 'la reina', 'las condes', 'vitacura', 'lo barnechea']
};

function calcularPrecioPendon(m2) {
  for (const rango of PRECIOS.pendon) {
    if (m2 <= rango.max) return rango.precio;
  }
  return PRECIOS.pendon[PRECIOS.pendon.length - 1].precio;
}

function calcularPrecioMaterial(material, m2) {
  const normalizado = material.toLowerCase();
  
  if (normalizado.includes('pendón') || normalizado.includes('pendon') || normalizado.includes('paloma')) {
    return calcularPrecioPendon(m2) * m2;
  }
  
  for (const [key, precio] of Object.entries(PRECIOS.materiales)) {
    if (normalizado.includes(key)) {
      return precio * m2;
    }
  }
  
  return PRECIOS.materiales.vinilo * m2; // Por defecto
}

function buscarPalomaCatalogo(texto) {
  const normalizado = texto.toLowerCase().replace(/\s+/g, '');
  
  // Detectar formatos: 100x50, 100 x 50, 100 por 50
  const medidaMatch = texto.match(/(\d+)\s*[xX×por]+\s*(\d+)/);
  if (medidaMatch) {
    const key = medidaMatch[1] + 'x' + medidaMatch[2];
    if (PALOMAS_CATALOGO[key]) {
      return PALOMAS_CATALOGO[key];
    }
  }
  
  return null;
}

function calcularPrecioDespacho(comuna) {
  const comunaLower = comuna.toLowerCase().trim()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, ""); // Remover acentos
  
  if (comunaLower.includes('retiro')) return 0;
  
  for (const [precio, comunas] of Object.entries(ZONAS_DESPACHO)) {
    const comunasNormalizadas = comunas.map(c => 
      c.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    );
    
    if (precio === 'gratis') {
      if (comunasNormalizadas.some(c => comunaLower.includes(c))) return 0;
    } else {
      if (comunasNormalizadas.some(c => comunaLower.includes(c))) return parseInt(precio);
    }
  }
  
  return -1; // Despacho por cobrar
}

// ==================== PARSER DE COMANDOS DE GEMINI ====================
function parsearComandoGemini(texto) {
  // Detectar comando [CALCULAR_PRECIO]
  if (texto.includes('[CALCULAR_PRECIO]')) {
    const materialMatch = texto.match(/material:\s*([^\n]+)/i);
    const anchoMatch = texto.match(/ancho:\s*([\d.,]+)/i);
    const largoMatch = texto.match(/largo:\s*([\d.,]+)/i);
    const comunaMatch = texto.match(/comuna:\s*([^\n]+)/i);
    
    if (materialMatch && anchoMatch && largoMatch) {
      return {
        tipo: 'CALCULAR_PRECIO',
        material: materialMatch[1].trim(),
        ancho: parseFloat(anchoMatch[1].replace(',', '.')),
        largo: parseFloat(largoMatch[1].replace(',', '.')),
        comuna: comunaMatch ? comunaMatch[1].trim() : null
      };
    }
  }
  
  // Detectar comando [CONFIRMAR_VENTA]
  if (texto.includes('[CONFIRMAR_VENTA]')) {
    const nombreMatch = texto.match(/nombre:\s*([^\n]+)/i);
    const direccionMatch = texto.match(/direccion:\s*([^\n]+)/i);
    
    console.log('🔍 Parseando CONFIRMAR_VENTA:');
    console.log('  Nombre encontrado:', nombreMatch ? nombreMatch[1].trim() : 'NO ENCONTRADO');
    console.log('  Dirección encontrada:', direccionMatch ? direccionMatch[1].trim() : 'NO ENCONTRADO');
    
    if (nombreMatch && direccionMatch) {
      return {
        tipo: 'CONFIRMAR_VENTA',
        nombre: nombreMatch[1].trim(),
        direccion: direccionMatch[1].trim()
      };
    }
  }
  
  // Detectar comando [RECALCULAR_CON_DESPACHO]
  if (texto.includes('[RECALCULAR_CON_DESPACHO]')) {
    const comunaMatch = texto.match(/comuna:\s*([^\n]+)/i);
    
    console.log('🔍 Parseando RECALCULAR_CON_DESPACHO:');
    console.log('  Comuna encontrada:', comunaMatch ? comunaMatch[1].trim() : 'NO ENCONTRADA');
    
    if (comunaMatch) {
      return {
        tipo: 'RECALCULAR_CON_DESPACHO',
        comuna: comunaMatch[1].trim()
      };
    }
  }
  
  // Detectar comando [CANCELAR_COTIZACION]
  if (texto.includes('[CANCELAR_COTIZACION]')) {
    return { tipo: 'CANCELAR_COTIZACION' };
  }
  
  // Detectar comando [AGENDAR_EJECUTIVO]
  if (texto.includes('[AGENDAR_EJECUTIVO]')) {
    const nombreMatch = texto.match(/nombre:\s*([^\n]+)/i);
    const telefonoMatch = texto.match(/telefono:\s*([^\n]+)/i);
    const solicitudMatch = texto.match(/solicitud:\s*([^\n]+)/i);
    
    if (nombreMatch && telefonoMatch && solicitudMatch) {
      return {
        tipo: 'AGENDAR_EJECUTIVO',
        nombre: nombreMatch[1].trim(),
        telefono: telefonoMatch[1].trim(),
        solicitud: solicitudMatch[1].trim()
      };
    }
  }
  
  // Detectar comando [ESTADISTICAS]
  if (texto.includes('[ESTADISTICAS]')) {
    return { tipo: 'ESTADISTICAS' };
  }
  
  return null;
}

// ==================== PROCESAMIENTO CON GEMINI ====================
async function procesarConGemini(chatId, mensajeUsuario) {
  try {
    // Agregar mensaje del usuario al historial
    sessionManager.addMessage(chatId, 'user', mensajeUsuario);
    
    // Obtener cotización actual si existe
    const cotizacion = sessionManager.getCotizacion(chatId);
    const flujoPaso = sessionManager.getFlujoPaso(chatId);
    
    // ========== LÓGICA DE AVANCE AUTOMÁTICO DE PASOS ==========
    // Si estamos en PASO_5 y el cliente responde SÍ, avanzar a PASO_5b
    if (flujoPaso === 'PASO_5' && mensajeUsuario.toLowerCase().match(/^(s[íi]|sí|si|ok|dale|agendar|yes)/)) {
      console.log('✅ Cliente aceptó agendamiento. Avanzando a PASO_5b...');
      sessionManager.setFlujoPaso(chatId, 'PASO_5b');
    }
    
    // Si estamos en PASO_7a y el cliente da nombre, avanzar a PASO_7b
    if (flujoPaso === 'PASO_7a' && mensajeUsuario.trim().length > 2) {
      // Guardar nombre en cotización
      sessionManager.updateCotizacion(chatId, { nombreCliente: mensajeUsuario.trim() });
      console.log('✅ Nombre recibido. Avanzando a PASO_7b...');
      sessionManager.setFlujoPaso(chatId, 'PASO_7b');
    }
    
    // Si estamos en PASO_7b y el cliente da dirección, avanzar a PASO_7c
    if (flujoPaso === 'PASO_7b' && mensajeUsuario.trim().length > 5) {
      // Guardar dirección en cotización
      const nombre = cotizacion.nombreCliente || 'Cliente';
      sessionManager.updateCotizacion(chatId, { direccionCliente: mensajeUsuario.trim() });
      console.log('✅ Dirección recibida. Avanzando a PASO_7c...');
      sessionManager.setFlujoPaso(chatId, 'PASO_7c');
    }
    
    // Agregar contexto de cotización actual si existe
    let mensajeConContexto = mensajeUsuario;
    
    const flujoPasoActual = sessionManager.getFlujoPaso(chatId);
    mensajeConContexto += `\n\n[PASO ACTUAL: ${flujoPasoActual}]`;
    
    if (Object.keys(cotizacion).length > 0) {
      mensajeConContexto += `\n[CONTEXTO: Cotización = ${JSON.stringify(cotizacion)}]`;
    }
    
    // ========== RESPUESTAS AUTOMÁTICAS DEL BACKEND ==========
    // Si cliente aceptó agendamiento, mostrar pregunta de despacho y pasar al siguiente paso
    if (flujoPaso === 'PASO_5' && flujoPasoActual === 'PASO_5b') {
      const respuestaDespacho = `¿Deseas despacho a domicilio o prefieres retiro en tienda en Maipú?`;
      sessionManager.addMessage(chatId, 'assistant', respuestaDespacho);
      return respuestaDespacho;
    }
    
    // Si llegó a PASO_7a (después de aceptar nuevo total con despacho), pedir nombre
    if (flujoPasoActual === 'PASO_7a') {
      const respuestaNombre = `Para finalizar, ¿cuál es tu nombre completo?`;
      sessionManager.addMessage(chatId, 'assistant', respuestaNombre);
      return respuestaNombre;
    }
    
    // Si llegó a PASO_7b (después de dar nombre), pedir dirección
    if (flujoPasoActual === 'PASO_7b') {
      const respuestaDireccion = `¿Cuál es tu dirección exacta?`;
      sessionManager.addMessage(chatId, 'assistant', respuestaDireccion);
      return respuestaDireccion;
    }
    
    // Si llegó a PASO_7c (después de dar dirección), generar comando de confirmación
    if (flujoPasoActual === 'PASO_7c') {
      const nombre = cotizacion.nombreCliente || mensajeUsuario;
      const direccion = mensajeUsuario;
      
      // Generar comando [CONFIRMAR_VENTA] automáticamente
      const comandoConfirm = {
        tipo: 'CONFIRMAR_VENTA',
        nombre: nombre,
        direccion: direccion
      };
      
      console.log('🤖 Generando comando de confirmación automáticamente...');
      return await ejecutarConfirmacionVenta(chatId, comandoConfirm);
    }
    
    // Generar respuesta con Gemini usando sendMessage
    const respuestaGemini = await geminiService.sendMessage(mensajeConContexto, chatId);
    
    console.log('🤖 Respuesta Gemini:', respuestaGemini);
    
    // Parsear si hay comandos en la respuesta
    const comando = parsearComandoGemini(respuestaGemini);
    
    if (comando) {
      console.log('⚙️ Comando detectado:', comando.tipo);
      return await ejecutarComando(chatId, comando, respuestaGemini);
    }
    
    // Agregar respuesta al historial
    sessionManager.addMessage(chatId, 'assistant', respuestaGemini);
    
    return respuestaGemini;
    
  } catch (error) {
    console.error('❌ Error en Gemini:', error);
    console.error('Stack completo:', error.stack);
    return 'Disculpa, tuve un problema procesando tu mensaje. ¿Podrías repetirlo?';
  }
}

// ==================== EJECUTOR DE COMANDOS ====================
async function ejecutarComando(chatId, comando, respuestaOriginal) {
  switch (comando.tipo) {
    case 'CALCULAR_PRECIO':
      return await ejecutarCalculoPrecio(chatId, comando, respuestaOriginal);
      
    case 'RECALCULAR_CON_DESPACHO':
      return await ejecutarRecalculoDespacho(chatId, comando);
      
    case 'CONFIRMAR_VENTA':
      return await ejecutarConfirmacionVenta(chatId, comando);
      
    case 'CANCELAR_COTIZACION':
      sessionManager.clearSession(chatId);
      return respuestaOriginal;
      
    case 'AGENDAR_EJECUTIVO':
      return await ejecutarAgendamiento(chatId, comando);
      
    case 'ESTADISTICAS':
      if (!esAdmin(chatId)) {
        return '⚠️ Este comando está restringido.';
      }
      return obtenerEstadisticas();
      
    default:
      return respuestaOriginal;
  }
}

async function ejecutarCalculoPrecio(chatId, comando, respuestaOriginal) {
  const { material, ancho, largo, comuna } = comando;
  
  // Validar restricciones
  const materialLower = material.toLowerCase();
  
  // Validar máximos por material
  const esPendon = materialLower.includes('pendón') || materialLower.includes('pendon');
  const esVinilo = materialLower.includes('vinilo');
  const esTrovisel = materialLower.includes('trovisel');
  const esFoam = materialLower.includes('foam');
  
  // VALIDACIÓN: Solo se rechaza si ANCHO excede el máximo permitido
  if (esPendon && ancho > 1.5) {
    const respuestaValidacion = '❌ El pendón tiene máximo 1.5m de ancho. Las medidas que indicaste exceden este límite.\n\n¿Quieres ajustar el ancho a 1.5m o menor?';
    sessionManager.addMessage(chatId, 'assistant', respuestaValidacion);
    return respuestaValidacion;
  }
  
  if (esVinilo && ancho > 1) {
    const respuestaValidacion = '❌ El vinilo tiene máximo 1m de ancho.\n\n¿Quieres ajustar el ancho a 1m o menor?';
    sessionManager.addMessage(chatId, 'assistant', respuestaValidacion);
    return respuestaValidacion;
  }
  
  if ((esTrovisel || esFoam) && ancho > 1) {
    const respuestaValidacion = `❌ ${esTrovisel ? 'El Trovisel' : 'El Foam'} tiene máximo 1m de ancho.\n\n¿Quieres ajustar el ancho a 1m o menor?`;
    sessionManager.addMessage(chatId, 'assistant', respuestaValidacion);
    return respuestaValidacion;
  }
  
  // Calcular
  const m2 = ancho * largo;
  const precioImpresion = calcularPrecioMaterial(material, m2);
  const precioDespacho = comuna ? calcularPrecioDespacho(comuna) : 0;
  const total = precioImpresion + (precioDespacho > 0 ? precioDespacho : 0);
  
  // Guardar en cotización actual
  sessionManager.updateCotizacion(chatId, {
    material,
    ancho,
    largo,
    m2,
    precioImpresion,
    comuna,
    precioDespacho,
    total,
    medidas: `${ancho}m x ${largo}m`
  });
  
  // ========== PASO 3-4: PRESENTACIÓN DE PRECIO SOLO IMPRESIÓN (SIN DESPACHO) ==========
  // Generar la respuesta estructurada para el cliente (SOLO IMPRESIÓN, SIN DESPACHO)
  const respuestaCotizacionCompleta = `💰 El valor de tu ${material} de ${ancho}m x ${largo}m es:

$${precioImpresion.toLocaleString('es-CL')} (Diseño incluido)

¿Le gustaría agendar su pedido?`;

  // Actualizar el historial de chat con la respuesta forzada
  sessionManager.addMessage(chatId, 'assistant', respuestaCotizacionCompleta);
  
  // Avanzar al PASO 5 (aguardando confirmación de agendamiento)
  sessionManager.setFlujoPaso(chatId, 'PASO_5');
  
  // Retornar la respuesta para que se envíe normalmente
  return respuestaCotizacionCompleta;
}

// ========== RECÁLCULO CON DESPACHO ==========
async function ejecutarRecalculoDespacho(chatId, comando) {
  console.log(`\n🚚 EJECUTANDO RECÁLCULO CON DESPACHO`);
  console.log(`   Chat ID: ${chatId}`);
  console.log(`   Comuna: ${comando.comuna}`);
  
  const cotizacion = sessionManager.getCotizacion(chatId);
  
  if (!cotizacion || !cotizacion.precioImpresion) {
    console.log(`   ❌ ERROR: No hay cotización activa`);
    return '❌ No hay una cotización activa. Por favor, comienza desde el principio.';
  }
  
  // Calcular precio de despacho
  const precioDespacho = calcularPrecioDespacho(comando.comuna);
  const nuevoTotal = cotizacion.precioImpresion + (precioDespacho > 0 ? precioDespacho : 0);
  
  // Actualizar cotización con despacho
  sessionManager.updateCotizacion(chatId, {
    ...cotizacion,
    comuna: comando.comuna,
    precioDespacho,
    total: nuevoTotal
  });
  
  console.log(`   💰 Nuevo total: $${nuevoTotal}`);
  
  // Generar respuesta con nuevo total
  let despachoTexto = '';
  if (precioDespacho === 0) {
    despachoTexto = 'GRATIS';
  } else if (precioDespacho === -1) {
    despachoTexto = 'por cobrar';
  } else {
    despachoTexto = `$${precioDespacho.toLocaleString('es-CL')}`;
  }
  
  const respuestaRecalculo = `💰 El nuevo total con despacho a ${comando.comuna} es:

Impresión: $${cotizacion.precioImpresion.toLocaleString('es-CL')}
Despacho (${comando.comuna}): ${despachoTexto}
━━━━━━━━━━━
TOTAL: $${nuevoTotal.toLocaleString('es-CL')}

¿Acepta este nuevo total?`;
  
  sessionManager.addMessage(chatId, 'assistant', respuestaRecalculo);
  
  // Avanzar al PASO 7a (aguardando nombre después de aceptar despacho)
  sessionManager.setFlujoPaso(chatId, 'PASO_7a');
  
  return respuestaRecalculo;
}

async function ejecutarConfirmacionVenta(chatId, comando) {
  console.log(`\n📨 EJECUTANDO CONFIRMACIÓN DE VENTA`);
  console.log(`   Chat ID: ${chatId}`);
  console.log(`   Comando recibido:`, comando);
  
  // Validar que comando tiene los datos necesarios
  if (!comando || !comando.nombre || !comando.direccion) {
    console.log(`   ❌ ERROR: Comando incompleto. nombre=${comando?.nombre}, direccion=${comando?.direccion}`);
    return '❌ No pude procesar tu confirmación. Por favor intenta de nuevo.';
  }
  
  const cotizacion = sessionManager.getCotizacion(chatId);
  console.log(`   Cotización obtenida del SessionManager:`, cotizacion);
  
  if (!cotizacion || !cotizacion.total) {
    console.log(`   ❌ ERROR: No hay cotización.total`);
    return '❌ No hay una cotización activa. Por favor, solicita un presupuesto primero.';
  }
  
  try {
    // Guardar en base de datos
    const cotizacionTemp = {
      cliente: comando.nombre,
      telefono: chatId,
      material: cotizacion.material,
      medidas: cotizacion.medidas,
      metrosCuadrados: cotizacion.m2,
      precioImpresion: cotizacion.precioImpresion,
      diseño: true,
      precioDespacho: cotizacion.precioDespacho,
      comuna: cotizacion.comuna,
      total: cotizacion.total
    };
    
    console.log(`   📝 Datos a guardar en DB:`, cotizacionTemp);
    
    const cotizacionId = ventasDB.guardarCotizacion(cotizacionTemp);
    console.log(`   📊 ID generado por guardarCotizacion: ${cotizacionId}`);
    
    if (!cotizacionId) {
      console.log(`   ❌ ERROR: guardarCotizacion retornó null/undefined`);
      return '❌ Hubo un error al procesar tu pedido. Por favor intenta de nuevo.';
    }
    
    console.log(`   ✔️ Cotización guardada. Ahora confirmar venta...`);
    const resultado = ventasDB.confirmarVenta(cotizacionId, comando.nombre, comando.direccion);
    console.log(`   📋 Resultado de confirmarVenta: ${resultado}`);
    
    if (!resultado) {
      console.log(`   ❌ ERROR: confirmarVenta retornó false`);
      return '❌ Hubo un error al guardar tu pedido. Por favor intenta de nuevo más tarde.';
    }
    
    console.log(`✅ VENTA CONFIRMADA - ID: ${cotizacionId} - Total: $${cotizacion.total.toLocaleString('es-CL')}`);
    
    const respuesta = `✅ ¡PEDIDO CONFIRMADO!

📋 Datos registrados:
• Nombre: ${comando.nombre}
• Dirección: ${comando.direccion}
• Total: $${cotizacion.total.toLocaleString('es-CL')}

🎉 Te contactaremos pronto para coordinar tu pedido.
¡Gracias por confiar en MM Impresiones!`;
    
    sessionManager.addMessage(chatId, 'assistant', respuesta);
    sessionManager.clearSession(chatId);
    
    return respuesta;
    
  } catch (error) {
    console.error(`   ❌ EXCEPCIÓN en ejecutarConfirmacionVenta:`, error.message);
    console.error(`   Stack:`, error.stack);
    return '❌ Ocurrió un error inesperado. Por favor intenta de nuevo.';
  }
}

async function ejecutarAgendamiento(chatId, comando) {
  console.log(`\n📅 AGENDANDO EJECUTIVO`);
  console.log(`   Chat ID: ${chatId}`);
  console.log(`   Comando recibido:`, comando);
  
  // Validar que comando tiene los datos necesarios
  if (!comando || !comando.nombre || !comando.telefono || !comando.solicitud) {
    console.log(`   ❌ ERROR: Comando incompleto`);
    return '❌ No pude procesar tu solicitud. Por favor intenta de nuevo.';
  }
  
  try {
    const agendamientoId = ventasDB.agendarEjecutivo(comando.nombre, comando.telefono, comando.solicitud);
    
    if (!agendamientoId) {
      console.log(`   ❌ ERROR: agendarEjecutivo retornó null`);
      return '❌ Hubo un error al agendar tu ejecutivo. Por favor intenta de nuevo.';
    }
    
    console.log(`✅ AGENDAMIENTO CREADO - ID: ${agendamientoId}`);
    
    const respuesta = `✅ ¡AGENDAMIENTO CONFIRMADO!

📋 Datos registrados:
• Nombre: ${comando.nombre}
• Teléfono: ${comando.telefono}
• Solicitud: ${comando.solicitud}

👤 Un ejecutivo se pondrá en contacto contigo pronto para coordinar los detalles.
¡Gracias por confiar en MM Impresiones!`;
    
    sessionManager.addMessage(chatId, 'assistant', respuesta);
    sessionManager.clearSession(chatId);
    
    return respuesta;
    
  } catch (error) {
    console.error(`   ❌ EXCEPCIÓN en ejecutarAgendamiento:`, error.message);
    console.error(`   Stack:`, error.stack);
    return '❌ Ocurrió un error inesperado. Por favor intenta de nuevo.';
  }
}

function obtenerEstadisticas() {
  const stats = ventasDB.obtenerEstadisticas();
  return `📊 ESTADÍSTICAS:

Ventas totales: ${stats.totalVentas}
Cotizaciones pendientes: ${stats.totalCotizaciones}
Monto total: $${stats.montoTotal.toLocaleString('es-CL')}
Ventas hoy: ${stats.ventasHoy}`;
}

function esAdmin(chatId) {
  return ADMIN_NUMBERS.some(num => chatId.includes(num));
}

// ==================== COMANDOS DIRECTOS ====================
async function manejarComandoDirecto(chatId, mensaje) {
  const mensajeLower = mensaje.toLowerCase().trim();
  
  if (mensajeLower === '/reiniciar' || mensajeLower === 'reiniciar') {
    sessionManager.clearSession(chatId);
    return '🔄 Sesión reiniciada. ¡Hola! Soy Bernardo de MM Impresiones. ¿En qué puedo ayudarte?';
  }
  
  if (mensajeLower === '/ayuda' || mensajeLower === 'ayuda') {
    return `📋 COMANDOS DISPONIBLES:

/reiniciar - Empezar de nuevo
/ayuda - Mostrar esta ayuda

💡 También puedes escribir naturalmente lo que necesitas.`;
  }
  
  if (mensajeLower === 'estadisticas' || mensajeLower === 'stats') {
    if (!esAdmin(chatId)) {
      return '⚠️ Este comando está restringido.';
    }
    return obtenerEstadisticas();
  }
  
  return null; // No es un comando directo
}

// ==================== MANEJADOR PRINCIPAL ====================
whatsappBot.onMessage(async (message) => {
  try {
    // Filtros básicos
    if (message.from.includes('@g.us') || message.fromMe) return;
    
    // Ignorar mensajes antiguos
    if (botStartTime && message.timestamp < botStartTime) {
      if (message.body?.trim()) {
        console.log(`⏭️ Ignorando mensaje antiguo: "${message.body.substring(0, 30)}..."`);
      }
      return;
    }
    
    // Evitar duplicados
    const messageId = message.id._serialized;
    if (sessionManager.hasProcessed(messageId)) return;
    sessionManager.markProcessed(messageId);
    
    const chatId = message.from;
    const mensajeUsuario = message.body;
    
    console.log(`\n📩 Mensaje de ${chatId}: ${mensajeUsuario}`);
    
    // Indicar que está escribiendo
    const chat = await message.getChat();
    await chat.sendStateTyping();
    
    // Verificar comandos directos primero
    const respuestaComando = await manejarComandoDirecto(chatId, mensajeUsuario);
    if (respuestaComando) {
      await whatsappBot.sendMessage(chatId, respuestaComando);
      await chat.clearState();
      return;
    }
    
    // Procesar con Gemini
    const respuesta = await procesarConGemini(chatId, mensajeUsuario);
    
    // Enviar respuesta
    await whatsappBot.sendMessage(chatId, respuesta);
    await chat.clearState();
    
  } catch (error) {
    console.error('❌ Error al procesar mensaje:', error);
    
    try {
      await whatsappBot.sendMessage(
        message.from,
        'Disculpa, tuve un problema técnico. Escribe /reiniciar para empezar de nuevo.'
      );
    } catch (sendError) {
      console.error('❌ Error al enviar mensaje de error:', sendError);
    }
  }
});

whatsappBot.onReady(() => {
  botStartTime = Math.floor(Date.now() / 1000) + BOT_START_DELAY;
  console.log(`⏰ Timestamp de inicio: ${new Date(botStartTime * 1000).toLocaleString()}`);
  console.log(`⚠️ Esperando ${BOT_START_DELAY} segundos antes de responder...\n`);
});

// ==================== INICIALIZACIÓN ====================
console.log('🤖 Chatbot WhatsApp + Gemini AI - VERSIÓN INTELIGENTE');
console.log('====================================================\n');
console.log('✨ Modo: Conversación natural con IA');
console.log('🧠 Modelo: Gemini con contexto conversacional\n');

whatsappBot.initialize().catch((error) => {
  console.error('❌ Error al inicializar el bot:', error);
  process.exit(1);
});

// Manejo de señales
process.on('SIGINT', () => {
  console.log('\n\n👋 Cerrando el bot de manera segura...');
  sessionManager.cleanupInactiveSessions();
  process.exit(0);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Promesa rechazada no manejada:', reason);
});