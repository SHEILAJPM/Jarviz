/**
 * App.js
 * Root component — orchestrates TTS, STT, hands-free loop and Groq chat.
 *
 * Hands-free state machine (no race conditions):
 *   shouldListen = autoListen && connected && !isSpeaking && !isLoading && !isListening
 *   When shouldListen becomes true → start mic after short delay.
 *   When AI responds → stopListening() → speak() → isSpeaking = true (shouldListen = false)
 *   When TTS ends   → isSpeaking = false → shouldListen = true → mic restarts.
 */
import React, { useState, useCallback, useEffect, useRef } from 'react';
import './App.css';

import Particles      from './components/Particles';
import HoloCore       from './components/HoloCore';
import WaveCanvas     from './components/WaveCanvas';
import ChatPanel          from './components/ChatPanel';
import CapabilitiesPanel  from './components/CapabilitiesPanel';
import MicButton      from './components/MicButton';
import SidebarLeft    from './components/SidebarLeft';
import SidebarRight   from './components/SidebarRight';
import TitleBar       from './components/TitleBar';

import useSpeechRecognition from './hooks/useSpeechRecognition';
import useSpeechSynthesis   from './hooks/useSpeechSynthesis';
import useGroqChat          from './hooks/useGroqChat';
import { initEnv }          from './hooks/useSystemOps';

const LS_KEY      = 'jarviz_api_key';
const LS_AUTO_KEY = 'jarviz_auto_listen';
const LS_EL_KEY   = 'jarviz_el_key';
const LS_EL_VOICE = 'jarviz_el_voice';
const IS_ELECTRON = Boolean(window.electron?.isElectron);

export default function App() {
  // Cargar rutas reales del PC via IPC al arrancar
  useEffect(() => { initEnv(); }, []);

  // Saludo de bienvenida al iniciar
  useEffect(() => {
    const t = setTimeout(() => {
      speak('Hola Sheila, ¿en qué vamos a trabajar hoy?');
    }, 1200);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── API Key ──────────────────────────────────────────
  const [apiKey, setApiKey] = useState(() => localStorage.getItem(LS_KEY) || '');
  const connected = Boolean(apiKey);

  const handleApiKey = useCallback((key) => {
    setApiKey(key);
    localStorage.setItem(LS_KEY, key);
  }, []);

  // ── ElevenLabs ───────────────────────────────────────
  const [elKey,   setElKey]   = useState(() => localStorage.getItem(LS_EL_KEY)   || '');
  const [elVoice, setElVoice] = useState(() => localStorage.getItem(LS_EL_VOICE) || '');

  const handleElKey = useCallback((key) => {
    setElKey(key);
    localStorage.setItem(LS_EL_KEY, key);
  }, []);

  const handleElVoice = useCallback((id) => {
    setElVoice(id);
    localStorage.setItem(LS_EL_VOICE, id);
  }, []);

  // ── Chat ─────────────────────────────────────────────
  const { messages, isLoading, sendMessage, clearChat } = useGroqChat({ apiKey });

  // ── Input text ───────────────────────────────────────
  const [inputText, setInputText]         = useState('');
  const [commandHistory, setCommandHistory] = useState([]);

  // ── TTS ──────────────────────────────────────────────
  const {
    speak,
    cancel: cancelSpeech,
    isSpeaking,
    voices,
    selectedVoice,
    setSelectedVoice,
    voiceQualityLabel,
  } = useSpeechSynthesis({ elevenLabsKey: elKey, elevenLabsVoiceId: elVoice });

  // ── Compact mode ─────────────────────────────────────
  const [compact, setCompact] = useState(false);

  // ── View toggle (chat | capabilities) ────────────────
  const [view, setView] = useState('chat');

  // ── Hands-free toggle ────────────────────────────────
  const [autoListen, setAutoListen] = useState(
    () => localStorage.getItem(LS_AUTO_KEY) === 'true'
  );
  const toggleAutoListen = () => {
    setAutoListen((prev) => {
      const next = !prev;
      localStorage.setItem(LS_AUTO_KEY, String(next));
      if (!next) cancelSpeech();
      return next;
    });
  };

  // ── Speech recognition ───────────────────────────────
  const onFinalTranscript = useCallback(
    (text) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      setInputText('');
      setCommandHistory((prev) => [...prev, trimmed]);
      sendMessage(trimmed);
    },
    [sendMessage]
  );

  const { transcript, isListening, micError, startListening, stopListening, supported } =
    useSpeechRecognition({ onFinalTranscript, apiKey });

  // Reflect interim transcript in textarea while mic is on
  useEffect(() => {
    if (isListening) setInputText(transcript);
  }, [transcript, isListening]);

  // ── Auto-speak AI responses ───────────────────────────
  const prevMsgCount = useRef(0);
  useEffect(() => {
    const last = messages[messages.length - 1];
    if (messages.length > prevMsgCount.current && last?.role === 'assistant') {
      // Stop mic immediately — AI is about to speak
      stopListening();
      // Strip warning emoji prefix if present
      const text = last.content.startsWith('⚠')
        ? last.content.replace(/^⚠\s*/, '')
        : last.content;
      speak(text);
    }
    prevMsgCount.current = messages.length;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages]);

  // ── Hands-free loop (shouldListen pattern) ────────────
  // Derives a single boolean; effect fires ONLY when it flips true.
  const shouldListen =
    autoListen && connected && supported && !isSpeaking && !isLoading && !isListening;

  useEffect(() => {
    if (!shouldListen) return;
    // Brief pause so the user knows the AI finished before we start recording
    const t = setTimeout(() => startListening(), 700);
    return () => clearTimeout(t);
  }, [shouldListen, startListening]);

  // ── Manual send ──────────────────────────────────────
  const handleSend = useCallback(
    (overrideText) => {
      const trimmed = (overrideText !== undefined ? overrideText : inputText).trim();
      if (!trimmed || !apiKey) return;
      cancelSpeech();
      setCommandHistory((prev) => [...prev, trimmed]);
      sendMessage(trimmed);
      setInputText('');
    },
    [inputText, apiKey, sendMessage, cancelSpeech]
  );

  const toggleMic = useCallback(() => {
    if (isListening) { stopListening(); }
    else             { cancelSpeech(); startListening(); }
  }, [isListening, startListening, stopListening, cancelSpeech]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // ── Status indicator ─────────────────────────────────
  const statusLabel = isLoading   ? '◈ PROCESANDO'
    : isSpeaking                  ? '◉ TRANSMITIENDO'
    : isListening                 ? '◎ ESCUCHANDO'
    : autoListen                  ? '◉ HANDS-FREE'
    : connected                   ? '◉ ONLINE'
    :                               '◌ OFFLINE';

  const statusClass = isLoading   ? 'status--thinking'
    : isSpeaking                  ? 'status--speaking'
    : isListening                 ? 'status--listening'
    : autoListen                  ? 'status--auto'
    : connected                   ? 'status--online'
    :                               'status--offline';

  return (
    <div className={`app-root${IS_ELECTRON ? ' is-electron' : ''}`}>
      <Particles />
      <TitleBar onCompactChange={(c) => setCompact(c)} />

      <div className={`app-grid${compact ? ' app-grid--compact' : ''}`}>
        {/* ── LEFT SIDEBAR ── */}
        <SidebarLeft
          messageCount={messages.length}
          onClear={() => { clearChat(); cancelSpeech(); }}
          onExport={() => sendMessage('guarda la conversación actual en un archivo')}
          isLoading={isLoading}
        />

        {/* ── MAIN COLUMN ── */}
        <main className="main-col">
          <header className="main-header">
            <div className="header-title">
              <span className="header-badge">SYS</span>
              JARVIZ &mdash; JUST A REALLY VERSATILE INTELLIGENT ZONE
            </div>
            <nav className="header-nav">
              <button
                className={`header-nav-btn ${view === 'chat' ? 'header-nav-btn--active' : ''}`}
                onClick={() => setView('chat')}
              >CHAT</button>
              <button
                className={`header-nav-btn ${view === 'capabilities' ? 'header-nav-btn--active' : ''}`}
                onClick={() => setView('capabilities')}
              >CAPACIDADES</button>
            </nav>
            <div className={`header-status ${statusClass}`}>{statusLabel}</div>
          </header>

          {view === 'capabilities' && <CapabilitiesPanel />}

          {view === 'chat' && (
            <div className="holo-section">
              <HoloCore isThinking={isLoading} isSpeaking={isSpeaking} isListening={isListening} />
            </div>
          )}

          {view === 'chat' && (
            <div className="wave-section">
              <WaveCanvas isLoading={isLoading} isListening={isListening || isSpeaking} />
            </div>
          )}

          {view === 'chat' && (
            <ChatPanel
              messages={messages}
              isLoading={isLoading}
              interimText={isListening ? transcript : ''}
            />
          )}

          {view === 'chat' && (
            <div className="input-zone">
              {!apiKey && (
                <div className="input-warn">
                  ⚠&nbsp; Conecta tu API Key de Groq en el panel derecho para comenzar.
                </div>
              )}
              {micError && (
                <div className="input-warn">
                  ⚠&nbsp; {micError}
                </div>
              )}

              {autoListen && (
                <div className="handsfree-banner">
                  <span className="handsfree-dot" />
                  {isSpeaking
                    ? 'JARVIZ está hablando…'
                    : isListening
                    ? 'Escuchando — habla ahora'
                    : isLoading
                    ? 'Procesando respuesta…'
                    : 'Listo — habla cuando quieras'}
                </div>
              )}

              <div className="input-row">
                <button
                  className={`btn-auto ${autoListen ? 'btn-auto--active' : ''}`}
                  onClick={toggleAutoListen}
                  title={autoListen ? 'Desactivar manos libres' : 'Activar manos libres'}
                  disabled={!apiKey || !supported}
                >
                  <AutoIcon active={autoListen} />
                  <span>{autoListen ? 'LIBRE' : 'AUTO'}</span>
                </button>

                <MicButton
                  isListening={isListening}
                  supported={supported}
                  onToggle={toggleMic}
                />

                <textarea
                  className="input-textarea"
                  placeholder={
                    autoListen
                      ? 'Modo manos libres activo — habla directamente…'
                      : apiKey
                      ? 'Escribe tu mensaje… (Enter para enviar)'
                      : 'API Key requerida en el panel derecho'
                  }
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={handleKeyDown}
                  disabled={!apiKey || isListening || autoListen}
                  rows={2}
                />

                <button
                  className="btn-send"
                  onClick={() => handleSend()}
                  disabled={!apiKey || !inputText.trim() || isLoading || autoListen}
                  title={!apiKey ? 'Conecta tu API Key primero' : 'Enviar mensaje'}
                >
                  <SendIcon />
                  <span>ENVIAR</span>
                </button>
              </div>
            </div>
          )}
        </main>

        {/* ── RIGHT SIDEBAR ── */}
        <SidebarRight
          apiKey={apiKey}
          onApiKey={handleApiKey}
          connected={connected}
          commandHistory={commandHistory}
        />
      </div>
    </div>
  );
}

function SendIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  );
}

function AutoIcon({ active }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke={active ? 'var(--warn)' : 'currentColor'}
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83" />
    </svg>
  );
}
