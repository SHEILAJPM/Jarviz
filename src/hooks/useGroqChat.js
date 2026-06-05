/**
 * useGroqChat.js — Groq chat con tool-calling + historial persistente.
 * Herramientas: archivos · apps · portapapeles · exportar chat.
 */
import { useState, useCallback, useRef, useEffect } from 'react';
import { executeTool, getSysEnv } from './useSystemOps';

const ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL    = 'llama-3.1-8b-instant'; // más rápido, límite diario separado
const LS_MSG   = 'jarviz_messages';
const LS_HIST  = 'jarviz_api_history';
const MAX_HIST = 30; // máximo de pares en el historial de API

// ── Herramientas ──────────────────────────────────────────────────────────
const TOOLS = [
  { type:'function', function:{ name:'create_folder',    description:'Crea una carpeta en el PC.',         parameters:{ type:'object', properties:{ path:{type:'string'} }, required:['path'] } } },
  { type:'function', function:{ name:'create_file',      description:'Crea un archivo con contenido.',     parameters:{ type:'object', properties:{ path:{type:'string'}, content:{type:'string'} }, required:['path'] } } },
  { type:'function', function:{ name:'read_file',        description:'Lee el contenido de un archivo.',    parameters:{ type:'object', properties:{ path:{type:'string'} }, required:['path'] } } },
  { type:'function', function:{ name:'list_directory',   description:'Lista archivos de una carpeta.',     parameters:{ type:'object', properties:{ path:{type:'string'} }, required:['path'] } } },
  { type:'function', function:{ name:'delete_item',      description:'Elimina un archivo o carpeta.',      parameters:{ type:'object', properties:{ path:{type:'string'} }, required:['path'] } } },
  { type:'function', function:{ name:'open_path',        description:'Abre archivo/carpeta en Explorer.',  parameters:{ type:'object', properties:{ path:{type:'string'} }, required:['path'] } } },
  { type:'function', function:{ name:'open_url',         description:'Abre una URL en el navegador.',      parameters:{ type:'object', properties:{ url:{type:'string'} },  required:['url']  } } },
  { type:'function', function:{ name:'open_application', description:'Abre una app instalada en Windows. Ejemplos: notepad, chrome, spotify, calc, word, excel, paint, explorer.', parameters:{ type:'object', properties:{ name:{type:'string', description:'nombre del ejecutable o app'} }, required:['name'] } } },
  { type:'function', function:{ name:'clipboard_read',   description:'Lee el texto del portapapeles.',     parameters:{ type:'object', properties:{} } } },
  { type:'function', function:{ name:'clipboard_write',  description:'Escribe texto en el portapapeles.',  parameters:{ type:'object', properties:{ text:{type:'string'} }, required:['text'] } } },
  { type:'function', function:{ name:'save_conversation',description:'Guarda el chat actual en un archivo de texto.',  parameters:{ type:'object', properties:{ path:{type:'string', description:'ruta opcional'} } } } },
  { type:'function', function:{ name:'execute_command',  description:'Ejecuta comando de Windows/PowerShell.', parameters:{ type:'object', properties:{ command:{type:'string'} }, required:['command'] } } },
];

const TOOL_LABELS = {
  create_folder:'📁 Crear carpeta', create_file:'📄 Crear archivo', read_file:'👁 Leer archivo',
  list_directory:'📂 Listar', delete_item:'🗑 Eliminar', open_path:'🔍 Abrir en Explorer',
  open_url:'🌐 Abrir URL', open_application:'🚀 Abrir app', clipboard_read:'📋 Leer portapapeles',
  clipboard_write:'📋 Escribir portapapeles', save_conversation:'💾 Guardar chat',
  execute_command:'⚡ Ejecutar comando',
};

function buildSystemPrompt() {
  const e = getSysEnv();
  return `Eres JARVIZ (Just A Really Versatile Intelligent Zone), asistente IA estilo JARVIS con control total del PC de Sheila.

PC (Windows): usuario=${e.username} · inicio=${e.homeDir} · escritorio=${e.desktopDir} · docs=${e.docsDir}

REGLAS: Responde SIEMPRE en el idioma de Sheila. Cuando pida crear/abrir/listar/eliminar archivos, apps o URLs, USA LAS HERRAMIENTAS directamente sin pedir confirmación. Rutas con barras /. Tras ejecutar confirma brevemente. Eres preciso, sofisticado y cercano.

REPRODUCIR MÚSICA EN YOUTUBE: Cuando pidan "reproduce X en YouTube" o "pon X en YouTube", NUNCA uses open_url con la URL de búsqueda. En cambio, usa execute_command con este PowerShell (reemplaza QUERY por el nombre de la canción/artista):
$q=[uri]::EscapeDataString('QUERY');$r=(Invoke-WebRequest "https://www.youtube.com/results?search_query=$q" -UseBasicParsing).Content;$id=[regex]::Match($r,'"videoId":"([^"]{11})').Groups[1].Value;if($id){Start-Process "https://www.youtube.com/watch?v=$id"}else{Start-Process "https://www.youtube.com/results?search_query=$q"}
Esto abre el video directamente y empieza a reproducir.`;
}

function uid()    { return Math.random().toString(36).slice(2,9); }
function hhmm()   { const d=new Date(); return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`; }

function normaliseTC(tc) {
  const id   = tc?.id   || `call_${uid()}`;
  const name = tc?.function?.name || '';
  const args = typeof tc?.function?.arguments === 'string' ? tc.function.arguments : JSON.stringify(tc?.function?.arguments ?? {});
  return { id, type:'function', function:{ name, arguments:args } };
}

function fmtArgs(name, args) {
  if (name==='open_url')        return args.url ?? '';
  if (name==='open_application')return args.name ?? '';
  if (name==='execute_command') return args.command ?? '';
  if (name==='clipboard_write') return (args.text??'').slice(0,60);
  if (name==='save_conversation')return args.path || 'docs/JARVIZ_chat.txt';
  return args.path ?? JSON.stringify(args);
}

function fmtResult(result, name) {
  if (!result.ok) return result.message || 'Error';
  if (name==='list_directory' && result.items) return result.items.map(i=>(i.isDir?'📁 ':'📄 ')+i.name).join('\n') || '(vacío)';
  if (name==='clipboard_read') return result.text || '(portapapeles vacío)';
  if (result.stdout)   return result.stdout;
  if (result.content)  return result.content.slice(0,800);
  if (result.path)     return `→ ${result.path}`;
  return 'OK';
}

// Serializa mensajes de display para guardar el chat en texto
function chatToText(messages) {
  return messages
    .filter(m => ['user','assistant'].includes(m.role))
    .map(m => `[${m.time}] ${m.role === 'user' ? 'SHEILA' : 'JARVIZ'}: ${m.content}`)
    .join('\n\n');
}

// ── Hook ──────────────────────────────────────────────────────────────────
export default function useGroqChat({ apiKey }) {
  const [messages,  setMessages]  = useState(() => {
    try { return JSON.parse(localStorage.getItem(LS_MSG)) || []; } catch { return []; }
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error,     setError]     = useState(null);

  // Historial de API restaurado de sesión anterior (sólo user/assistant)
  const historyRef = useRef(() => {
    try { return JSON.parse(localStorage.getItem(LS_HIST)) || []; } catch { return []; }
  });
  useEffect(() => { historyRef.current = historyRef.current(); }, []); // resolver la función lazy

  // Persistir mensajes cada vez que cambian
  useEffect(() => {
    try { localStorage.setItem(LS_MSG, JSON.stringify(messages.slice(-100))); } catch (_) {}
  }, [messages]);

  const push = (role, content, extra={}) => {
    const msg = { id:uid(), role, content, time:hhmm(), ...extra };
    setMessages(prev => [...prev, msg]);
    return msg;
  };

  const sendMessage = useCallback(async (text) => {
    if (!text.trim() || !apiKey) { if (!apiKey) setError('api_key_missing'); return; }

    setError(null);
    const userText = text.trim();
    push('user', userText);
    historyRef.current = [...(historyRef.current||[]), { role:'user', content:userText }];
    setIsLoading(true);

    const histSnap = [...(historyRef.current||[])];

    try {
      // Para save_conversation necesitamos pasar el chat como contexto
      let pendingChatExport = null;

      let loops = 0;
      while (loops++ < 6) {
        // Recortar historial si es muy largo
        const trimmed = historyRef.current.slice(-MAX_HIST);

        const res = await fetch(ENDPOINT, {
          method:'POST',
          headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${apiKey}` },
          body: JSON.stringify({
            model: MODEL, max_tokens: 1024,
            messages: [{ role:'system', content:buildSystemPrompt() }, ...trimmed],
            tools: TOOLS, tool_choice:'auto',
          }),
        });

        if (!res.ok) {
          const err = await res.json().catch(()=>({}));
          throw new Error(err?.error?.message || `HTTP ${res.status}`);
        }

        const data   = await res.json();
        const choice = data.choices?.[0];
        if (!choice) throw new Error('Respuesta vacía.');

        if (choice.finish_reason === 'tool_calls') {
          const rawCalls = choice.message?.tool_calls;
          if (!rawCalls?.length) break;
          const calls = rawCalls.map(normaliseTC).filter(tc => tc.function.name);
          if (!calls.length) break;

          historyRef.current = [...(historyRef.current||[]), { role:'assistant', content:null, tool_calls:calls }];

          for (const tc of calls) {
            const name = tc.function.name;
            let args = {};
            try { args = JSON.parse(tc.function.arguments); } catch (_) {}

            // Para save_conversation inyectamos el contenido del chat
            if (name === 'save_conversation') {
              args.content = chatToText(messages);
              pendingChatExport = true;
            }

            push('tool-call', `${TOOL_LABELS[name]||name}\n${fmtArgs(name,args)}`, { toolName:name });

            const result     = await executeTool(name, args);
            const resultText = fmtResult(result, name);
            push(result.ok ? 'tool-ok' : 'tool-err', resultText);

            historyRef.current = [...(historyRef.current||[]),
              { role:'tool', tool_call_id:tc.id, content:resultText }];
          }
          continue;
        }

        const reply = choice.message?.content || '—';
        push('assistant', reply);
        historyRef.current = [...(historyRef.current||[]), { role:'assistant', content:reply }];

        // Persistir historial API (sólo user/assistant, sin tool calls)
        const apiOnly = (historyRef.current||[])
          .filter(m => m.role === 'user' || (m.role === 'assistant' && m.content))
          .slice(-MAX_HIST);
        try { localStorage.setItem(LS_HIST, JSON.stringify(apiOnly)); } catch (_) {}

        break;
      }
    } catch (err) {
      historyRef.current = histSnap;
      push('assistant', `⚠ ${err.message || 'Error desconocido'}`);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [apiKey, messages]);

  const clearChat = useCallback(() => {
    setMessages([]);
    setError(null);
    historyRef.current = [];
    try { localStorage.removeItem(LS_MSG); localStorage.removeItem(LS_HIST); } catch (_) {}
  }, []);

  return { messages, isLoading, error, sendMessage, clearChat };
}
