import pkg from 'whatsapp-web.js';
const { Client, LocalAuth } = pkg;
import qrcode from 'qrcode-terminal';

class WhatsAppBot {
  constructor() {
    this.client = new Client({
      authStrategy: new LocalAuth(),
      puppeteer: {
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--disable-gpu'
        ]
      }
    });

    this.setupEventHandlers();
  }

  setupEventHandlers() {
    this.client.on('qr', (qr) => {
      console.log('\n🔗 Escanea este código QR con WhatsApp:\n');
      qrcode.generate(qr, { small: true });
      console.log('\nAbre WhatsApp > Dispositivos vinculados > Vincular un dispositivo\n');
    });

    this.client.on('ready', () => {
      console.log('✅ Bot de WhatsApp conectado y listo!');
      console.log('📅 Solo se responderán mensajes nuevos (desde ahora)\n');
      // Llamar callback de ready si está definido
      if (this.onReadyCallback) {
        this.onReadyCallback();
      }
    });

    this.client.on('authenticated', () => {
      console.log('🔐 Autenticación exitosa');
    });

    this.client.on('auth_failure', (msg) => {
      console.error('❌ Error de autenticación:', msg);
    });

    this.client.on('disconnected', (reason) => {
      console.log('🔌 Cliente desconectado:', reason);
    });
  }

  onMessage(callback) {
    this.client.on('message', callback);
  }

  onReady(callback) {
    this.onReadyCallback = callback;
  }

  async initialize() {
    console.log('🚀 Iniciando bot de WhatsApp...');
    await this.client.initialize();
  }

  async sendMessage(chatId, message) {
    await this.client.sendMessage(chatId, message);
  }
}

export default WhatsAppBot;
