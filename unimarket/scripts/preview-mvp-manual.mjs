import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { previewMvp, dryRunTargetMatches } from './preview-mvp.mjs';

function applicationPrompt(text) {
  const clean = text.replace(/\x1b\[[0-?]*[ -/]*[@-~]/g, '');
  return /do you want|are you sure|(?:proceed|continue|confirm|apply|aplicar|continuar|confirmar)[^\r\n]{0,160}\?|\[[ynYN]\/[ynYN]\]|\([ynYN]\/[ynYN]\)|password\s*:|contrase[ñn]a\s*:/i.test(clean);
}

// CLI sees a terminal; output stays in memory and no input is ever written.
export function createManualExecutor({ spawnPty, expectedRef, version = spawnSync, onCancel = () => () => {} }) {
  return (command, args, options) => {
    if (args.length === 1 && args[0] === '--version') return version(command, args, options);
    if (args.length !== 6 || args[0] !== 'db' || args[1] !== 'push' || args[2] !== '--dry-run'
      || !dryRunTargetMatches(args, expectedRef) || args[4] !== '--workdir' || args[5] !== options.cwd) {
      throw new Error('Manual dry-run arguments rejected');
    }
    return new Promise((resolve, reject) => {
      let terminal;
      try { terminal = spawnPty(command, args, { cwd: options.cwd, env: options.env, cols: 120, rows: 30, name: 'xterm' }); }
      catch { reject(new Error('Manual terminal unavailable')); return; }
      let output = '';
      let finished = false;
      let cancelled = false;
      let processError;
      let disposeCancel = () => {};
      const stop = () => { if (!cancelled) { cancelled = true; terminal.kill(); } };
      const timer = setTimeout(() => { processError = { code: 'ETIMEDOUT' }; terminal.kill(); }, options.timeout);
      terminal.onData(chunk => {
        if (finished) return;
        if (output.length + chunk.length > 1024 * 1024) {
          processError = { code: 'ENOBUFS' }; terminal.kill(); return;
        }
        output += chunk;
        if (applicationPrompt(output)) stop();
      });
      terminal.onExit(({ exitCode }) => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        disposeCancel();
        resolve({ status: exitCode, stdout: output, stderr: '', manualPromptCancelled: cancelled, ...(processError ? { error: processError } : {}) });
        output = '';
      });
      disposeCancel = onCancel(stop);
      // Deliberately no terminal.write(), including no y/Enter/yes or passwords.
    });
  };
}

export async function runManualPreview({ env = process.env, terminal = Boolean(process.stdin.isTTY && process.stdout.isTTY), spawnPty, version, onCancel } = {}) {
  if (!terminal || ['CODEX_THREAD_ID', 'CODEX_SANDBOX', 'CODEX_CI', 'GITHUB_ACTIONS', 'CI'].some(name => env[name])) {
    return { ok: false, message: 'Se requiere PowerShell humana independiente, con terminal real y fuera de Codex/CI.' };
  }
  try {
    const nativeSpawn = spawnPty ?? (await import('node-pty')).spawn;
    return await previewMvp({ env, manualText: true, execute: createManualExecutor({ spawnPty: nativeSpawn, expectedRef: env.SUPABASE_PROJECT_ID, ...(version ? { version } : {}), ...(onCancel ? { onCancel } : {}) }) });
  } catch {
    return { ok: false, message: 'No se pudo preparar la terminal manual. No se confirma ninguna operación.' };
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  if (process.argv.length !== 2) {
    console.error('El comando manual no admite argumentos ni credenciales en línea.');
    process.exitCode = 2;
  } else {
    console.info('Solo dry-run. Salida filtrada; Ctrl+C cancela. Cualquier prompt de confirmación se cancela sin responder.');
    const onCancel = stop => {
      const wasRaw = process.stdin.isRaw;
      process.stdin.setRawMode?.(true);
      process.stdin.resume();
      const listener = data => { if (data.includes(3)) stop(); };
      process.stdin.on('data', listener); // All other input is discarded, never forwarded.
      return () => {
        process.stdin.off('data', listener);
        process.stdin.setRawMode?.(Boolean(wasRaw));
        process.stdin.pause();
      };
    };
    const result = await runManualPreview({ onCancel });
    // Flush the safe summary before closing native ConPTY helper handles.
    process.stdout.write(`${result.message}\n`, () => process.exit(result.ok ? 0 : 2));
  }
}
