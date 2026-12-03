// Local journal only: no network, SQL or credentials.
import { readFile, writeFile, rename, unlink, open } from 'node:fs/promises';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { ensure } from './journal.mjs';
const aliases = ['A','B','C','D','E'];
const hash = b => createHash('sha256').update(b).digest('hex');
export async function createCleanupJournal({ directory, manifestPath, lockPath, raw, lockRaw, manifest, state, mode = 'ResumeCleanupOnly', stateFile = 'cleanup-resume.json' }) {
  const guardPath = path.join(directory, 'resume-cleanup.lock');
  const token = Buffer.from(JSON.stringify({ token: randomUUID() }));
  let handle;
  try { handle = await open(guardPath, 'wx', 0o600); }
  catch (error) { if (error.code === 'EEXIST') ensure(false, 'resume_busy'); throw error; }
  try { await handle.writeFile(token); } finally { await handle.close(); }
  const unchanged = async () => {
    ensure((await readFile(manifestPath)).equals(raw) && (await readFile(lockPath)).equals(lockRaw) &&
      (await readFile(path.join(directory, 'manifest.before-reconciliation.json'))).equals(raw) &&
      (await readFile(guardPath)).equals(token), 'manifest_changed');
  };
  const statePath = path.join(directory, stateFile);
  const atomic = async (destination, content) => {
    const next = path.join(directory, `resume-${randomUUID()}.next`);
    await writeFile(next, content, { flag: 'wx', mode: 0o600 }); await rename(next, destination);
  };
  return {
    async save(step) { await unchanged(); state.step = step; await atomic(statePath, JSON.stringify(state)); },
    async complete(counts) {
      await unchanged();
      const clean = structuredClone(manifest);
      clean.outcome = 'aborted_clean'; clean.cleanup = 'complete'; clean.phase = 'completed'; clean.pending = null;
      for (const a of aliases) clean.users[a].state = 'deleted';
      clean.reconciliation = { status: 'aborted_clean', mode, originalSha256: hash(raw), functionalCasesExecuted: false, ...counts };
      state.status = 'cleanup_verified'; await this.save('cleanup_verified');
      await unchanged();
      await atomic(manifestPath, JSON.stringify(clean, null, 2));
      try {
        ensure((await readFile(lockPath)).equals(lockRaw), 'manifest_changed');
        await unlink(lockPath); // final fallible completion step; original backup never changes
      } catch (error) { await atomic(manifestPath, raw); throw error; }
    },
    async releaseGuard() {
      ensure((await readFile(guardPath)).equals(token), 'manifest_changed'); await unlink(guardPath);
    },
  };
}
