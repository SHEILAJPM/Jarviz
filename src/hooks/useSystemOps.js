/**
 * useSystemOps.js — ejecutores de herramientas del sistema.
 * initEnv() obtiene las rutas reales del proceso principal via IPC.
 */

let _env = null;

export async function initEnv() {
  try {
    const r = await window.electron?.sys?.getEnv?.();
    if (r?.homeDir) {
      _env = {
        homeDir:    r.homeDir.replace(/\\/g, '/'),
        desktopDir: r.desktopDir.replace(/\\/g, '/'),
        docsDir:    r.docsDir.replace(/\\/g, '/'),
        username:   r.username,
      };
      return;
    }
  } catch (_) {}
  // Fallback: preload síncrono
  const e = window.electron?.env;
  if (e?.homeDir) {
    _env = {
      homeDir:    e.homeDir.replace(/\\/g, '/'),
      desktopDir: e.desktopDir.replace(/\\/g, '/'),
      docsDir:    e.docsDir.replace(/\\/g, '/'),
      username:   e.username,
    };
  }
}

export function getSysEnv() {
  return _env ?? {
    homeDir:    'C:/Users/sheil',
    desktopDir: 'C:/Users/sheil/Desktop',
    docsDir:    'C:/Users/sheil/Documents',
    username:   'sheil',
  };
}

export function isSysAvailable() {
  return Boolean(window.electron?.sys);
}

export async function executeTool(toolName, args) {
  const sys = window.electron?.sys;
  if (!sys) return { ok: false, message: 'Sistema no disponible.' };

  try {
    switch (toolName) {
      case 'create_folder':    return await sys.mkdir(args.path);
      case 'create_file':      return await sys.writeFile(args.path, args.content ?? '');
      case 'read_file':        return await sys.readFile(args.path);
      case 'list_directory':   return await sys.listDir(args.path);
      case 'delete_item':      return await sys.delete(args.path);
      case 'open_path':        return await sys.openPath(args.path);
      case 'open_url':         return await sys.openUrl(args.url);
      case 'open_application': return await sys.openApp(args.name);
      case 'clipboard_read':   return await sys.clipboardRead();
      case 'clipboard_write':  return await sys.clipboardWrite(args.text);
      case 'save_conversation':{
        const env = getSysEnv();
        const ts  = new Date().toISOString().slice(0,10);
        const fp  = args.path || `${env.docsDir}/JARVIZ_chat_${ts}.txt`;
        return await sys.saveText(fp, args.content);
      }
      case 'execute_command':  return await sys.exec(args.command);
      default: return { ok: false, message: `Herramienta desconocida: ${toolName}` };
    }
  } catch (e) { return { ok: false, message: e.message }; }
}
