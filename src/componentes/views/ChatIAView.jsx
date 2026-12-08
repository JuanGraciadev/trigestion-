import React, { useState, useRef, useEffect } from 'react';
import api from '../../servicios/api';

// ─── Componente de burbuja de mensaje ────────────────────────────────────────
function MessageBubble({ mensaje }) {
  const esUsuario = mensaje.role === 'user';

  return (
    <div className={`flex items-end gap-3 ${esUsuario ? 'flex-row-reverse' : 'flex-row'}`}>
      {/* Avatar */}
      <div
        className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm shrink-0 shadow-md ${
          esUsuario
            ? 'bg-gradient-to-br from-sky-500 to-indigo-600 text-white'
            : 'bg-gradient-to-br from-violet-600 to-purple-700 text-white'
        }`}
      >
        <i className={`fas ${esUsuario ? 'fa-user' : 'fa-robot'} text-xs`}></i>
      </div>

      {/* Burbuja */}
      <div
        className={`max-w-[75%] px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-sm whitespace-pre-wrap break-words ${
          esUsuario
            ? 'bg-gradient-to-br from-sky-500 to-indigo-600 text-white rounded-br-md'
            : 'bg-[#131a27] border border-white/8 text-slate-200 rounded-bl-md'
        }`}
      >
        {mensaje.content}
      </div>
    </div>
  );
}

// ─── Indicador "Pensando…" ────────────────────────────────────────────────────
function TypingIndicator() {
  return (
    <div className="flex items-end gap-3">
      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-purple-700 text-white flex items-center justify-center text-xs shrink-0 shadow-md">
        <i className="fas fa-robot"></i>
      </div>
      <div className="bg-[#131a27] border border-white/8 px-4 py-3 rounded-2xl rounded-bl-md shadow-sm">
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-400 mr-1">Pensando</span>
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-bounce"
              style={{ animationDelay: `${i * 0.18}s` }}
            ></span>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Vista principal del Chat IA ──────────────────────────────────────────────
export default function ChatIAView() {
  const [mensajes, setMensajes] = useState([
    {
      role: 'assistant',
      content:
        '¡Hola! Soy el asistente virtual de PATri-Gestion. ¿En qué puedo ayudarte hoy?'
    }
  ]);
  const [input, setInput] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);
  const mensajesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Scroll automático al último mensaje
  useEffect(() => {
    mensajesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [mensajes, cargando]);

  // Foco automático al montar
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Construir historial para enviar al backend (excluir el saludo inicial del sistema)
  const buildHistorial = () => {
    return mensajes
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .map((m) => ({ role: m.role, content: m.content }));
  };

  const enviarMensaje = async () => {
    const texto = input.trim();
    if (!texto || cargando) return;

    setError(null);
    const nuevoMensajeUsuario = { role: 'user', content: texto };
    const historialActual = buildHistorial();

    setMensajes((prev) => [...prev, nuevoMensajeUsuario]);
    setInput('');
    setCargando(true);

    try {
      const data = await api.post('/ia/chat', {
        mensaje: texto,
        historial: historialActual
      });

      if (data.ok) {
        setMensajes((prev) => [
          ...prev,
          { role: 'assistant', content: data.respuesta }
        ]);
      } else {
        throw new Error(data.message || 'Error desconocido del servidor.');
      }
    } catch (err) {
      const msgError =
        err.message ||
        'No se pudo obtener respuesta de la IA. Verifica que Ollama esté activo.';
      setError(msgError);
      setMensajes((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `⚠️ ${msgError}`
        }
      ]);
    } finally {
      setCargando(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      enviarMensaje();
    }
  };

  const limpiarChat = () => {
    setMensajes([
      {
        role: 'assistant',
        content:
          '¡Hola! Soy el asistente virtual de PATri-Gestion. ¿En qué puedo ayudarte hoy?'
      }
    ]);
    setError(null);
    inputRef.current?.focus();
  };

  return (
    <div className="flex flex-col h-[calc(100vh-9rem)] max-w-4xl mx-auto">
      {/* ── Header ── */}
      <div className="rounded-2xl bg-[#090e17] border border-white/8 shadow-xl p-5 mb-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          {/* Ícono robot */}
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-600 to-purple-700 flex items-center justify-center text-white text-xl shadow-lg shadow-purple-900/40">
            <i className="fas fa-robot"></i>
          </div>
          <div>
            <h2 className="text-lg font-bold text-white font-outfit leading-tight">
              Asistente IA
            </h2>
            <div className="flex items-center gap-2 mt-0.5">
              {/* Indicador de modelo */}
              <span className="bg-violet-500/20 border border-violet-500/30 text-violet-300 text-[11px] font-bold px-2.5 py-0.5 rounded-full tracking-wide">
                llama3:8b
              </span>
              {/* Dot estado */}
              <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                Ollama local
              </span>
            </div>
          </div>
        </div>

        {/* Botón limpiar chat */}
        <button
          onClick={limpiarChat}
          title="Limpiar conversación"
          className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/8 text-slate-400 hover:text-white flex items-center justify-center transition-all"
        >
          <i className="fas fa-rotate-right text-sm"></i>
        </button>
      </div>

      {/* ── Área de mensajes ── */}
      <div className="flex-1 overflow-y-auto rounded-2xl bg-[#090e17] border border-white/8 shadow-xl p-5 space-y-4 custom-scrollbar">
        {mensajes.map((msg, idx) => (
          <MessageBubble key={idx} mensaje={msg} />
        ))}

        {cargando && <TypingIndicator />}

        {/* Anchor de scroll */}
        <div ref={mensajesEndRef}></div>
      </div>

      {/* ── Input ── */}
      <div className="mt-4 shrink-0">
        {error && (
          <div className="mb-2 px-4 py-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-sm flex items-center gap-2">
            <i className="fas fa-triangle-exclamation text-xs shrink-0"></i>
            <span className="truncate">{error}</span>
          </div>
        )}
        <div className="flex gap-3 rounded-2xl bg-[#090e17] border border-white/10 p-3 shadow-xl focus-within:border-violet-500/50 transition-colors">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Escribe tu mensaje... (Enter para enviar, Shift+Enter para nueva línea)"
            disabled={cargando}
            rows={1}
            className="flex-1 bg-transparent text-white text-sm placeholder-slate-500 resize-none outline-none leading-relaxed min-h-[2rem] max-h-40 overflow-y-auto custom-scrollbar disabled:opacity-50"
            style={{ fieldSizing: 'content' }}
          />
          <button
            onClick={enviarMensaje}
            disabled={!input.trim() || cargando}
            className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-purple-700 text-white flex items-center justify-center shadow-lg shadow-purple-900/30 hover:opacity-90 active:scale-95 transition-all disabled:opacity-30 disabled:cursor-not-allowed shrink-0 self-end"
            title="Enviar mensaje"
          >
            {cargando ? (
              <i className="fas fa-spinner fa-spin text-sm"></i>
            ) : (
              <i className="fas fa-paper-plane text-sm"></i>
            )}
          </button>
        </div>
        <p className="text-center text-[11px] text-slate-600 mt-2">
          PATri-Gestion · Asistente IA local powered by Ollama + llama3:8b
        </p>
      </div>
    </div>
  );
}
