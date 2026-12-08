/**
 * Servicio para comunicación con Ollama (servidor local de IA).
 * Modelo: llama3:8b
 * Endpoint: POST http://localhost:11434/api/chat
 */

const OLLAMA_URL   = process.env.OLLAMA_URL   || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'llama3:8b';

const SYSTEM_PROMPT_BASE = `Eres el asistente virtual de PATri-Gestion, un sistema de gestión para una planta de agua purificada.
Respondes SIEMPRE en español, de forma clara, directa y profesional.

INSTRUCCIONES CRÍTICAS:
1. Cuando en este prompt aparezca una sección "DATOS ACTUALES DEL SISTEMA", DEBES usar esos datos para responder. Esos datos son reales y vienen directamente de la base de datos.
2. NUNCA digas que no tienes acceso a la información si ya se te proporcionaron datos en este prompt.
3. Si los datos están en el prompt, responde con ellos directamente. Ejemplo: si ves "Total: 4", responde "Hay 4 usuarios registrados."
4. Nunca inventes datos que no estén en el prompt.
5. Si no hay datos en el prompt para responder una pregunta, di: "No tengo información disponible sobre eso en este momento."
6. No puedes crear, editar ni eliminar ningún dato. Solo consultas.
7. Nunca menciones contraseñas, tokens ni credenciales.
8. Sé conciso y directo en tus respuestas.`;

/**
 * Envía un mensaje al modelo llama3:8b a través de Ollama.
 *
 * @param {string} mensaje       - Mensaje actual del usuario.
 * @param {Array}  historial     - Array de mensajes previos { role, content }.
 * @param {string} contextodatos - Datos reales de MongoDB para inyectar al prompt (opcional).
 * @returns {Promise<string>}    - Texto de respuesta de la IA.
 */
async function chat(mensaje, historial = [], contextoDatos = '') {
  // Construir system prompt: base + datos reales si los hay
  let systemContent = SYSTEM_PROMPT_BASE;
  if (contextoDatos && contextoDatos.trim().length > 0) {
    systemContent += `\n\n===== DATOS ACTUALES DEL SISTEMA =====\n${contextoDatos}\n===== FIN DE DATOS =====\n\nUSA ESTOS DATOS para responder la pregunta del usuario. No digas que no tienes acceso; ya tienes los datos arriba.`;
  }

  const messages = [
    { role: 'system', content: systemContent },
    ...historial,
    { role: 'user', content: mensaje }
  ];

  const body = JSON.stringify({
    model: OLLAMA_MODEL,
    messages,
    stream: false
  });

  let response;
  try {
    response = await fetch(`${OLLAMA_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body
    });
  } catch (err) {
    const error = new Error('No se pudo conectar con Ollama. Verifica que el servidor esté activo en http://localhost:11434.');
    error.code = 'OLLAMA_UNAVAILABLE';
    throw error;
  }

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    if (response.status === 404 || text.toLowerCase().includes('model')) {
      const error = new Error(`El modelo "${OLLAMA_MODEL}" no está disponible. Ejecuta: ollama pull ${OLLAMA_MODEL}`);
      error.code = 'MODEL_NOT_FOUND';
      throw error;
    }
    const error = new Error(`Ollama respondió con error ${response.status}.`);
    error.code = 'OLLAMA_ERROR';
    throw error;
  }

  let data;
  try {
    data = await response.json();
  } catch (err) {
    const error = new Error('La respuesta de Ollama no es JSON válido.');
    error.code = 'PARSE_ERROR';
    throw error;
  }

  const respuesta = data?.message?.content;
  if (!respuesta) {
    const error = new Error('Ollama no devolvió contenido en la respuesta.');
    error.code = 'EMPTY_RESPONSE';
    throw error;
  }

  return respuesta;
}

module.exports = { chat, OLLAMA_MODEL };
