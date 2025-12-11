# 🤖 Chatbot de WhatsApp con Gemini AI

Bot de WhatsApp completamente **gratuito** que se conecta a la API de Gemini de Google, funcionando localmente en tu computador.

## 📋 Requisitos

- Node.js 18 o superior
- Una cuenta de WhatsApp
- API Key de Gemini (gratuita)

## 🚀 Instalación

### 1. Instalar dependencias

```bash
npm install
```

### 2. Obtener API Key de Gemini (GRATIS)

1. Ve a [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Inicia sesión con tu cuenta de Google
3. Haz clic en "Create API Key"
4. Copia tu API key

### 3. Configurar variables de entorno

Crea un archivo `.env` en la raíz del proyecto:

```bash
cp .env.example .env
```

Edita el archivo `.env` y añade tu API key:

```
GEMINI_API_KEY=tu_api_key_aqui
```

## ▶️ Uso

### Iniciar el bot

```bash
npm start
```

### Primer uso

1. Ejecuta `npm start`
2. Aparecerá un código QR en la terminal
3. Abre WhatsApp en tu teléfono
4. Ve a **Configuración > Dispositivos vinculados > Vincular un dispositivo**
5. Escanea el código QR
6. ¡Listo! El bot está conectado

### Usar el bot

- Envía un mensaje al número de WhatsApp conectado
- El bot responderá automáticamente usando Gemini AI
- Funciona solo con mensajes individuales (no grupos)

## 📁 Estructura del proyecto

```
chatbot/
├── index.js          # Archivo principal del bot
├── whatsapp.js       # Configuración de WhatsApp
├── gemini.js         # Integración con Gemini AI
├── package.json      # Dependencias del proyecto
├── .env              # Variables de entorno (crear manualmente)
├── .env.example      # Ejemplo de variables de entorno
└── README.md         # Este archivo
```

## 🔧 Configuración avanzada

### Cambiar modelo de Gemini

En `gemini.js`, puedes cambiar el modelo:

```javascript
this.model = this.genAI.getGenerativeModel({ model: 'gemini-pro' });
```

Modelos disponibles:
- `gemini-pro` - Modelo de texto general
- `gemini-pro-vision` - Modelo con soporte para imágenes

### Habilitar grupos

En `index.js`, elimina esta línea para permitir mensajes de grupos:

```javascript
if (message.from.includes('@g.us') || message.fromMe) {
  return;
}
```

## ⚠️ Notas importantes

- **Totalmente gratuito**: Gemini ofrece una cuota gratuita generosa
- **Local**: Todo funciona en tu computador, no en la nube
- **Privacidad**: Los mensajes se envían directamente a la API de Gemini
- **Sesión persistente**: Una vez conectado, la sesión se guarda localmente
- **Límites de API**: Gemini tiene límites de uso en el plan gratuito

## 🐛 Solución de problemas

### Error: "GEMINI_API_KEY no está configurada"
- Verifica que creaste el archivo `.env`
- Asegúrate de que la API key sea válida

### No aparece el código QR
- Verifica que tienes Node.js 18 o superior
- Instala las dependencias: `npm install`

### El bot no responde
- Verifica tu conexión a internet
- Revisa que la API key de Gemini sea válida
- Comprueba los logs en la consola

### Error de Puppeteer en Linux
Si tienes problemas con Puppeteer, instala las dependencias del sistema:

```bash
sudo apt-get install -y \
  ca-certificates \
  fonts-liberation \
  libappindicator3-1 \
  libasound2 \
  libatk-bridge2.0-0 \
  libatk1.0-0 \
  libc6 \
  libcairo2 \
  libcups2 \
  libdbus-1-3 \
  libexpat1 \
  libfontconfig1 \
  libgbm1 \
  libgcc1 \
  libglib2.0-0 \
  libgtk-3-0 \
  libnspr4 \
  libnss3 \
  libpango-1.0-0 \
  libpangocairo-1.0-0 \
  libstdc++6 \
  libx11-6 \
  libx11-xcb1 \
  libxcb1 \
  libxcomposite1 \
  libxcursor1 \
  libxdamage1 \
  libxext6 \
  libxfixes3 \
  libxi6 \
  libxrandr2 \
  libxrender1 \
  libxss1 \
  libxtst6 \
  lsb-release \
  wget \
  xdg-utils
```

## 📝 Licencia

MIT - Uso libre

## 🤝 Contribuciones

¡Las contribuciones son bienvenidas! Siéntete libre de abrir issues o pull requests.
