// Spike-only deadline; not an approved production timeout/retry policy.
export function createBoundedTransport(transport: typeof fetch, timeoutMs: number) {
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) throw new Error('Invalid probe deadline');
  let active = 0;
  let timers = 0;
  const bounded: typeof fetch = async (input, init) => {
    const parent = init?.signal ?? (input instanceof Request ? input.signal : undefined);
    if (parent?.aborted) throw new DOMException('Transport cancelled', 'AbortError');
    const controller = new AbortController();
    let rejectAbort: (error: Error) => void = () => {};
    const cancelled = new Promise<never>((_resolve, reject) => { rejectAbort = reject; });
    const abort = () => {
      controller.abort();
      rejectAbort(new DOMException('Transport cancelled', 'AbortError'));
    };
    parent?.addEventListener('abort', abort, { once: true });
    active++; timers++;
    const timer = setTimeout(abort, timeoutMs);
    let finished = false;
    try {
      const operation = Promise.resolve().then(() => transport(input, { ...init, signal: controller.signal }));
      // A transport ignoring abort must not return a late response or leave a body.
      const guarded = operation.then(response => {
        if (finished) { void response.body?.cancel().catch(() => {}); throw new DOMException('Late response', 'AbortError'); }
        return response;
      });
      return await Promise.race([guarded, cancelled]);
    } finally {
      finished = true;
      clearTimeout(timer); timers--; active--;
      parent?.removeEventListener('abort', abort);
    }
  };
  return { fetch: bounded, state: () => ({ active, timers }) };
}
