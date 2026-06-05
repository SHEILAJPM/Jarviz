/**
 * useSpeechRecognition.js — Whisper via Groq API.
 *
 * webkitSpeechRecognition does not work in Electron (requires Google's
 * internal API key, absent from the open-source Chromium build).
 * This hook uses getUserMedia + MediaRecorder instead, sends the audio
 * blob to Groq's Whisper endpoint, and fires onFinalTranscript with
 * the transcription.
 *
 * Flow:
 *   startListening() → opens mic, starts recording
 *   user speaks       → RMS loop detects voice activity
 *   silence ≥ 1.4 s   → recording stops, blob sent to Whisper
 *   Whisper responds  → onFinalTranscript(text) fired, isListening=false
 *   stopListening()   → aborts immediately at any stage
 */
import { useState, useRef, useCallback } from 'react';

const WHISPER_ENDPOINT  = 'https://api.groq.com/openai/v1/audio/transcriptions';
const VOICE_RMS_FLOOR   = 8;     // 0–255 average; below = silence (más sensible)
const SILENCE_GATE_MS   = 1400;  // ms de silencio post-voz antes de enviar
const MIN_BLOB_BYTES    = 500;   // mínimo bytes para enviar a Whisper
const MAX_RECORD_MS     = 12000; // seguridad: enviar siempre tras 12 s

export default function useSpeechRecognition({ onFinalTranscript, apiKey } = {}) {
  const [isListening, setIsListening] = useState(false);
  const [transcript,  setTranscript]  = useState('');
  const [micError,    setMicError]    = useState(null);

  // Always-fresh refs so async callbacks never capture stale closures
  const apiKeyRef   = useRef(apiKey);
  const callbackRef = useRef(onFinalTranscript);
  apiKeyRef.current   = apiKey;
  callbackRef.current = onFinalTranscript;

  // Session counter — increment to invalidate any in-flight async work
  const sessionRef  = useRef(0);
  const recorderRef = useRef(null);
  const streamRef   = useRef(null);
  const rafRef      = useRef(null);

  const supported = Boolean(
    typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia
  );

  // ── Stop ────────────────────────────────────────────────────────────────
  const stopListening = useCallback(() => {
    sessionRef.current++;
    cancelAnimationFrame(rafRef.current);
    if (recorderRef.current?.state !== 'inactive') {
      try { recorderRef.current.stop(); } catch (_) {}
    }
    streamRef.current?.getTracks().forEach(t => t.stop());
    recorderRef.current = null;
    streamRef.current   = null;
    setIsListening(false);
    setTranscript('');
  }, []);

  // ── Start ────────────────────────────────────────────────────────────────
  const startListening = useCallback(async () => {
    stopListening();                         // cancel previous session
    const sid = ++sessionRef.current;

    setMicError(null);
    setTranscript('');

    // 1. Open microphone
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    } catch (e) {
      if (sessionRef.current !== sid) return;
      setMicError(
        e.name === 'NotAllowedError' || e.name === 'PermissionDeniedError'
          ? 'Permiso de micrófono denegado. Reinicia la app.'
          : `Error al abrir micrófono: ${e.message}`
      );
      return;
    }

    if (sessionRef.current !== sid) { stream.getTracks().forEach(t => t.stop()); return; }

    streamRef.current = stream;
    setIsListening(true);

    // 2. AudioContext for RMS silence detection
    // FIX: Electron crea AudioContext en estado "suspended" — hay que reanudarlo
    let analyser = null, dataArray = null;
    try {
      const ctx = new AudioContext();
      if (ctx.state === 'suspended') await ctx.resume(); // ← fix crítico
      const src = ctx.createMediaStreamSource(stream);
      analyser  = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      dataArray = new Uint8Array(analyser.frequencyBinCount);
    } catch (_) { /* continuar sin detección — el timer de seguridad lo maneja */ }

    // 3. MediaRecorder
    const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg']
      .find(t => MediaRecorder.isTypeSupported(t)) ?? '';
    const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : {});
    recorderRef.current = recorder;
    const chunks = [];
    recorder.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
    recorder.start(100);

    // 4. Finalize: stop recorder → send to Whisper → fire callback
    async function finalize() {
      cancelAnimationFrame(rafRef.current);

      await new Promise(res => {
        recorder.onstop = res;
        if (recorder.state !== 'inactive') recorder.stop(); else res();
      });
      stream.getTracks().forEach(t => t.stop());

      if (sessionRef.current !== sid) return;

      const blob = new Blob(chunks, { type: mime || 'audio/webm' });
      if (blob.size < MIN_BLOB_BYTES || !apiKeyRef.current) {
        setIsListening(false);
        return;
      }

      setTranscript('…');

      try {
        const fd = new FormData();
        fd.append('file', blob, 'speech.webm');
        fd.append('model', 'whisper-large-v3-turbo');
        fd.append('language', 'es');
        fd.append('response_format', 'json');

        const res  = await fetch(WHISPER_ENDPOINT, {
          method:  'POST',
          headers: { Authorization: `Bearer ${apiKeyRef.current}` },
          body:    fd,
        });

        if (sessionRef.current !== sid) return;

        const data = res.ok ? await res.json() : null;
        const text = data?.text?.trim();
        setTranscript('');
        setIsListening(false);
        if (text) callbackRef.current?.(text);
      } catch (err) {
        if (sessionRef.current !== sid) return;
        console.warn('[JARVIZ whisper]', err.message);
        setTranscript('');
        setIsListening(false);
      }
    }

    // 5. Timer de seguridad — envía siempre aunque el análisis falle
    const maxTimer = setTimeout(() => {
      if (sessionRef.current === sid) finalize();
    }, MAX_RECORD_MS);

    // 6. Silence detection rAF loop
    let silenceStart = null;
    let voiceHeard   = false;

    function loop() {
      if (sessionRef.current !== sid) { clearTimeout(maxTimer); return; }

      if (analyser) {
        analyser.getByteFrequencyData(dataArray);
        const rms = dataArray.reduce((s, v) => s + v, 0) / dataArray.length;

        if (rms > VOICE_RMS_FLOOR) {
          voiceHeard   = true;
          silenceStart = null;
        } else if (voiceHeard) {
          if (!silenceStart) silenceStart = Date.now();
          else if (Date.now() - silenceStart >= SILENCE_GATE_MS) {
            clearTimeout(maxTimer);
            finalize();
            return;
          }
        }
      }

      rafRef.current = requestAnimationFrame(loop);
    }

    rafRef.current = requestAnimationFrame(loop);
  }, [stopListening]);

  return { transcript, isListening, micError, startListening, stopListening, supported };
}
