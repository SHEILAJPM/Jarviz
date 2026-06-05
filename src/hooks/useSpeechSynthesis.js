/**
 * useSpeechSynthesis.js — Voz JARVIS Iron Man
 *
 * Sin API key → Web Speech: Álvaro / Jorge (neurales, graves) + parámetros JARVIS
 * Con ElevenLabs key → Adam voice + cadena Web Audio:
 *   HPF 100Hz · Presencia +5dB@4.5kHz · Aire +2dB@10kHz · Compresor · Reverb 18%wet
 */
import { useState, useCallback, useEffect, useRef } from 'react';

const EL_ENDPOINT = 'https://api.elevenlabs.io/v1/text-to-speech';
// Adam — grave, autoritario, eleven_multilingual_v2 suena perfecto en español
const EL_DEFAULT  = 'pNInz6obpgDQGcFmaJgB';

export const EL_VOICES_JARVIS = [
  { id: 'pNInz6obpgDQGcFmaJgB', label: 'Adam — grave, autoridad JARVIS (recomendado)' },
  { id: 'JBFqnCBsd6RMkjVDRZzb', label: 'George — británico, cálido y autoritario' },
  { id: 'onwK4e9ZLuTAKqWW03F9', label: 'Daniel — británico neutro' },
  { id: 'N2lVS1w4EtoT3dr4eOWO', label: 'Callum — masculino neutro' },
  { id: 'bIHbv24MWmeRgasZH58o', label: 'Will — profesional' },
];

// Prioriza voces neurales graves españolas (Álvaro > Jorge > Raúl > Pablo)
function pickVoice(voices) {
  return (
    voices.find(v => /alvaro/i.test(v.name))  ??
    voices.find(v => /jorge/i.test(v.name))   ??
    voices.find(v => /raul/i.test(v.name))    ??
    voices.find(v => /pablo/i.test(v.name))   ??
    voices.find(v => v.lang === 'es-ES')      ??
    voices.find(v => v.lang.startsWith('es')) ??
    voices[0] ?? null
  );
}

export function voiceQualityLabel(voice, elKey) {
  if (elKey)  return '★ ElevenLabs JARVIS activo';
  if (!voice) return '— Cargando voz…';
  if (/alvaro/i.test(voice.name)) return '★ JARVIS · Microsoft Álvaro';
  if (/jorge/i.test(voice.name))  return '★ JARVIS · Microsoft Jorge';
  return `○ ${voice.name}`;
}

// Parámetros Web Speech: pitch bajo + cadencia pausada = JARVIS
const JARVIS_WS = { lang: 'es-ES', rate: 0.88, pitch: 0.45, volume: 1.0 };

// ── Web Audio ─────────────────────────────────────────────────────────────

// Genera una respuesta de impulso corta para el convolver (reverb de sala electrónica)
function makeImpulse(ctx, duration = 0.25, decay = 3.0) {
  const len = Math.floor(ctx.sampleRate * duration);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const ch = buf.getChannelData(c);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
  }
  return buf;
}

// Cadena de procesado JARVIS:
//   source → HPF → presencia → aire → compresor → (seco 82% + reverb 18%) → salida
async function buildJarvisChain(arrayBuffer, audioCtx, impulse, onEnd) {
  const decoded = await audioCtx.decodeAudioData(arrayBuffer.slice(0));
  const source  = audioCtx.createBufferSource();
  source.buffer = decoded;

  // High-pass: elimina barro por debajo de 100 Hz
  const hpf = audioCtx.createBiquadFilter();
  hpf.type = 'highpass';
  hpf.frequency.value = 100;
  hpf.Q.value = 0.707;

  // Presencia JARVIS: +5 dB @ 4.5 kHz → claridad y autoridad características
  const pres = audioCtx.createBiquadFilter();
  pres.type = 'peaking';
  pres.frequency.value = 4500;
  pres.gain.value = 5;
  pres.Q.value = 1.2;

  // Aire: +2 dB @ 10 kHz → nitidez electrónica
  const air = audioCtx.createBiquadFilter();
  air.type = 'peaking';
  air.frequency.value = 10000;
  air.gain.value = 2;
  air.Q.value = 2;

  // Compresor dinámico: consistencia y punch
  const comp = audioCtx.createDynamicsCompressor();
  comp.threshold.value = -20;
  comp.ratio.value = 4;
  comp.knee.value = 6;
  comp.attack.value = 0.004;
  comp.release.value = 0.12;

  // Reverb sutil (18% wet)
  const conv = audioCtx.createConvolver();
  conv.buffer = impulse;
  const dry = audioCtx.createGain(); dry.gain.value = 0.82;
  const wet = audioCtx.createGain(); wet.gain.value = 0.18;

  source.connect(hpf);
  hpf.connect(pres);
  pres.connect(air);
  air.connect(comp);
  comp.connect(dry);
  comp.connect(conv);
  conv.connect(wet);
  dry.connect(audioCtx.destination);
  wet.connect(audioCtx.destination);

  source.onended = onEnd;
  return source;
}

// ── Hook ──────────────────────────────────────────────────────────────────
export default function useSpeechSynthesis({ elevenLabsKey = '', elevenLabsVoiceId = '' } = {}) {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const [isSpeaking,    setIsSpeaking]    = useState(false);
  const [voices,        setVoices]        = useState([]);
  const [selectedVoice, setSelectedVoice] = useState(null);

  const keepAliveRef = useRef(null);
  const sourceRef    = useRef(null);   // AudioBufferSourceNode activo
  const audioCtxRef  = useRef(null);   // AudioContext singleton
  const impulseRef   = useRef(null);   // Impulse response (creado una vez)
  const elKeyRef     = useRef(elevenLabsKey);
  const elVoiceRef   = useRef(elevenLabsVoiceId || EL_DEFAULT);
  elKeyRef.current   = elevenLabsKey;
  elVoiceRef.current = elevenLabsVoiceId || EL_DEFAULT;

  // AudioContext singleton — se crea en el primer speak (tras gesto del usuario)
  function getAudioCtx() {
    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
      impulseRef.current  = makeImpulse(audioCtxRef.current);
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  }

  // ── Cargar la mejor voz disponible ──────────────────────────────────────
  useEffect(() => {
    if (!supported) return;
    function load() {
      const v = window.speechSynthesis.getVoices();
      if (!v.length) return;
      setVoices(v);
      setSelectedVoice(pickVoice(v));
    }
    load();
    window.speechSynthesis.addEventListener('voiceschanged', load);
    const t = setTimeout(load, 800);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', load);
      clearTimeout(t);
    };
  }, [supported]);

  // ── Cancel ──────────────────────────────────────────────────────────────
  const cancel = useCallback(() => {
    if (supported) window.speechSynthesis.cancel();
    clearInterval(keepAliveRef.current);
    keepAliveRef.current = null;
    if (sourceRef.current) {
      try { sourceRef.current.stop(); } catch (_) {}
      sourceRef.current = null;
    }
    setIsSpeaking(false);
  }, [supported]);

  // ── Web Speech (fallback sin API key) ────────────────────────────────────
  function webSpeak(text) {
    if (!supported) return;
    const u = new SpeechSynthesisUtterance(text);
    if (selectedVoice) u.voice = selectedVoice;
    u.lang   = JARVIS_WS.lang;
    u.rate   = JARVIS_WS.rate;
    u.pitch  = JARVIS_WS.pitch;
    u.volume = JARVIS_WS.volume;

    keepAliveRef.current = setInterval(() => {
      if (window.speechSynthesis.speaking) window.speechSynthesis.resume();
    }, 10000);

    const done = () => {
      clearInterval(keepAliveRef.current);
      keepAliveRef.current = null;
      setIsSpeaking(false);
    };
    u.onstart = () => setIsSpeaking(true);
    u.onend   = done;
    u.onerror = done;
    window.speechSynthesis.speak(u);
  }

  // ── Speak (ElevenLabs + procesado JARVIS → Web Speech) ──────────────────
  const speak = useCallback(async (text) => {
    if (!text) return;
    cancel();

    if (elKeyRef.current) {
      setIsSpeaking(true);
      try {
        const res = await fetch(`${EL_ENDPOINT}/${elVoiceRef.current}`, {
          method:  'POST',
          headers: { 'Content-Type': 'application/json', 'xi-api-key': elKeyRef.current },
          body: JSON.stringify({
            text,
            model_id: 'eleven_multilingual_v2',
            voice_settings: {
              stability: 0.45,
              similarity_boost: 0.90,
              style: 0.15,
              use_speaker_boost: true,
            },
          }),
        });
        if (!res.ok) throw new Error(`ElevenLabs ${res.status}`);

        const arrayBuffer = await res.arrayBuffer();
        const ctx    = getAudioCtx();
        const source = await buildJarvisChain(arrayBuffer, ctx, impulseRef.current, () => {
          sourceRef.current = null;
          setIsSpeaking(false);
        });
        sourceRef.current = source;
        source.start(0);
        return;
      } catch (e) {
        console.warn('[JARVIZ el]', e.message);
        setIsSpeaking(false);
        // Cae automáticamente al Web Speech
      }
    }

    webSpeak(text);
  }, [supported, selectedVoice, cancel]); // eslint-disable-line

  return {
    speak,
    cancel,
    isSpeaking,
    voices,
    selectedVoice,
    setSelectedVoice,
    voiceQualityLabel: voiceQualityLabel(selectedVoice, elevenLabsKey),
    supported,
  };
}