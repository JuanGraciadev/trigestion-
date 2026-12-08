import React, { useState, useRef, useEffect } from 'react';
import api from '../../servicios/api';

// ── Burbuja de mensaje ──────────────────────────────────────────────────────
function MessageBubble({ mensaje }) {
  const esUsuario = mensaje.role === 'user';
  return (
    <div className={`flex items-end gap-2 ${esUsuario ? 'flex-row-reverse' : 'flex-row'}`}>
      {/* Avatar */}
      <div
        className={`w-7 h-7 rounded-lg flex items-center justify-center text-[11px] shrink-0 shadow ${
          esUsuario
            ? 'bg-gradient-to-br from-sky-500 to-indigo-600 text-white'
            : 'bg-gradient-to-br from-violet-600 to-purple-700 text-white'
        }`}
      >
        <i className={`fas ${esUsuario ? 'fa-user' : 'fa-robot'}`}></i>
      </div>

      {/* Burbuja */}
      <div
        className={`max-w-[78%] px-3 py-2 rounded-2xl text-xs leading-relaxed shadow-sm whitespace-pre-wrap break-words ${
          esUsuario
            ? 'bg-gradient-to-br from-sky-500 to-indigo-600 text-white rounded-br-sm'
            : 'bg-[#1a2235] border border-white/10 text-slate-200 rounded-bl-sm'
        }`}
      >
        {mensaje.content}
      </div>
    </div>
  );
}

// ── Indicador "Pensando…" ───────────────────────────────────────────────────
function TypingIndicator() {
  return (
    <div className="flex items-end gap-2">
      <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-600 to-purple-700 text-white flex items-center justify-center text-[11px] shrink-0 shadow">
        <i className="fas fa-robot"></i>
      </div>
      <div className="bg-[#1a2235] border border-white/10 px-3 py-2 rounded-2xl rounded-bl-sm shadow-sm">
        <div className="flex items-center gap-1">
          <span className="text-[10px] text-slate-400 mr-0.5">Pensando</span>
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

// ── Panel flotante principal ────────────────────────────────────────────────
export default function ChatIAPanel({ isOpen, onClose }) {
  const [mensajes, setMensajes] = useState([
    {
      role: 'assistant',
      content: '¡Hola! Soy el asistente virtual de PATri-Gestion. ¿En qué puedo ayudarte?'
    }
  ]);
  const [input, setInput] = useState('');
  const [cargando, setCargando] = useState(false);
  const mensajesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Scroll al último mensaje
  useEffect(() => {
    mensajesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [mensajes, cargando]);

  // Foco al abrir
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen]);

  const buildHistorial = () =>
    mensajes.map((m) => ({ role: m.role, content: m.content }));

  const enviarMensaje = async () => {
    const texto = input.trim();
    if (!texto || cargando) return;

    const historialActual = buildHistorial();
    setMensajes((prev) => [...prev, { role: 'user', content: texto }]);
    setInput('');
    setCargando(true);

    try {
      const data = await api.post('/ia/chat', {
        mensaje: texto,
        historial: historialActual
      });

      setMensajes((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.ok
            ? data.respuesta
            : `⚠️ ${data.message || 'Error del servidor.'}`
        }
      ]);
    } catch (err) {
      setMensajes((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `⚠️ ${err.message || 'No se pudo conectar con la IA. Verifica que Ollama esté activo.'}`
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

  const limpiar = () => {
    setMensajes([
      {
        role: 'assistant',
        content: '¡Hola! Soy el asistente virtual de PATri-Gestion. ¿En qué puedo ayudarte?'
      }
    ]);
    inputRef.current?.focus();
  };

  return (
    <>
      {/* Panel */}
      <div
        className={`fixed bottom-24 right-6 z-50 w-[360px] max-w-[calc(100vw-3rem)] flex flex-col rounded-3xl overflow-hidden shadow-2xl shadow-black/40 border border-white/10 bg-[#090e17] transition-all duration-300 origin-bottom-right
          ${isOpen ? 'opacity-100 scale-100 pointer-events-auto' : 'opacity-0 scale-90 pointer-events-none'}`}
        style={{ height: '520px' }}
      >
        {/* Header del panel */}
        <div className="flex items-center gap-3 px-4 py-3 bg-[#0d1320] border-b border-white/8 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-purple-700 flex items-center justify-center text-white text-sm shadow-lg shadow-purple-900/40">
            <i className="fas fa-robot"></i>
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold text-white leading-tight">Asistente IA</p>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="bg-violet-500/20 border border-violet-500/30 text-violet-300 text-[10px] font-bold px-2 py-0.5 rounded-full">
                llama3:8b
              </span>
              <span className="flex items-center gap-1 text-[10px] text-slate-500">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                Ollama local
              </span>
            </div>
          </div>
          {/* Botón limpiar */}
          <button
            onClick={limpiar}
            title="Nueva conversación"
            className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/8 text-slate-500 hover:text-white flex items-center justify-center transition-all"
          >
            <i className="fas fa-rotate-right text-[11px]"></i>
          </button>
          {/* Botón cerrar */}
          <button
            onClick={onClose}
            title="Cerrar"
            className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-rose-500/20 border border-white/8 text-slate-500 hover:text-rose-400 flex items-center justify-center transition-all"
          >
            <i className="fas fa-xmark text-[11px]"></i>
          </button>
        </div>

        {/* Área de mensajes */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 custom-scrollbar">
          {mensajes.map((msg, idx) => (
            <MessageBubble key={idx} mensaje={msg} />
          ))}
          {cargando && <TypingIndicator />}
          <div ref={mensajesEndRef}></div>
        </div>

        {/* Input */}
        <div className="px-3 py-3 border-t border-white/8 shrink-0 bg-[#0d1320]">
          <div className="flex gap-2 rounded-xl bg-[#131a27] border border-white/10 px-3 py-2 focus-within:border-violet-500/50 transition-colors">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Escribe tu mensaje..."
              disabled={cargando}
              rows={1}
              className="flex-1 bg-transparent text-white text-xs placeholder-slate-600 resize-none outline-none leading-relaxed min-h-[1.5rem] max-h-24 overflow-y-auto custom-scrollbar disabled:opacity-40"
            />
            <button
              onClick={enviarMensaje}
              disabled={!input.trim() || cargando}
              className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-purple-700 text-white flex items-center justify-center shadow-md hover:opacity-90 active:scale-95 transition-all disabled:opacity-30 disabled:cursor-not-allowed shrink-0 self-end"
            >
              {cargando
                ? <i className="fas fa-spinner fa-spin text-[11px]"></i>
                : <i className="fas fa-paper-plane text-[11px]"></i>
              }
            </button>
          </div>
          <p className="text-center text-[10px] text-slate-700 mt-1.5">
            Enter para enviar · Shift+Enter para nueva línea
          </p>
        </div>
      </div>
    </>
  );
}
