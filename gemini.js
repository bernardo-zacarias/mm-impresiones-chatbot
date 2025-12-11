import { GoogleGenerativeAI } from '@google/generative-ai';

class GeminiService {
  constructor(apiKey, customInstructions = '') {
    this.genAI = new GoogleGenerativeAI(apiKey);
    this.customInstructions = customInstructions;
    this.model = this.genAI.getGenerativeModel({ 
      model: 'gemini-2.5-flash',
      systemInstruction: customInstructions
    });
    this.chats = new Map(); // Almacenar sesiones de chat por usuario
  }

  async sendMessage(message, userId) {
    try {
      // Si no existe una sesión de chat para este usuario, crearla
      if (!this.chats.has(userId)) {
        this.chats.set(userId, this.model.startChat({
          history: [],
        }));
      }

      const chat = this.chats.get(userId);
      const result = await chat.sendMessage(message);
      const response = await result.response;
      const text = response.text();
      return text;
    } catch (error) {
      console.error('❌ Error detallado al comunicarse con Gemini:');
      console.error('Mensaje:', error.message);
      console.error('Stack:', error.stack);
      if (error.response) {
        console.error('Response:', error.response);
      }
      throw error;
    }
  }

  async chat(messages) {
    try {
      const chat = this.model.startChat({
        history: messages,
        generationConfig: {
          maxOutputTokens: 1000,
        },
      });

      return chat;
    } catch (error) {
      console.error('Error al iniciar chat con Gemini:', error);
      throw error;
    }
  }
}

export default GeminiService;
