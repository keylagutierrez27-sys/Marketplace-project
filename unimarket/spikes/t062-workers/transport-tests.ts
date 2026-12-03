import assert from 'node:assert/strict';
import { createBoundedTransport } from './bounded-transport.ts';

export async function testTransportLifecycle() {
  let checks = 0;
  const clean = (value: ReturnType<typeof createBoundedTransport>) => {
    assert.deepEqual(value.state(), { active: 0, timers: 0 }); checks++;
  };
  const good = createBoundedTransport(async () => new Response('ok'), 100);
  assert.equal(await (await good.fetch('https://probe.invalid')).text(), 'ok'); checks++; clean(good);
  const failed = createBoundedTransport(async () => { throw new TypeError('private-error-marker'); }, 100);
  await assert.rejects(failed.fetch('https://probe.invalid'), { name: 'TypeError' }); checks++; clean(failed);

  let calls = 0;
  let aborts = 0;
  const blocked = createBoundedTransport(async (_input, init) => {
    calls++;
    return new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => { aborts++; reject(new DOMException('Cancelled', 'AbortError')); }, { once: true });
    });
  }, 20);
  await assert.rejects(blocked.fetch('https://probe.invalid'), { name: 'AbortError' }); checks++;
  assert.equal(aborts, 1); checks++; clean(blocked);
  const pre = new AbortController(); pre.abort();
  await assert.rejects(blocked.fetch(new Request('https://probe.invalid', { signal: pre.signal })), { name: 'AbortError' }); checks++;
  assert.equal(calls, 1); checks++; clean(blocked);
  const mid = new AbortController();
  const pending = blocked.fetch('https://probe.invalid', { signal: mid.signal });
  const rejected = assert.rejects(pending, { name: 'AbortError' });
  await Promise.resolve(); mid.abort(); await rejected; checks++;
  assert.equal(aborts, 2); checks++; clean(blocked);

  let resolveLate: (response: Response) => void = () => {};
  let bodyCancelled = false;
  const ignoresAbort = createBoundedTransport(async () => new Promise<Response>(resolve => { resolveLate = resolve; }), 20);
  await assert.rejects(ignoresAbort.fetch('https://probe.invalid'), { name: 'AbortError' }); checks++; clean(ignoresAbort);
  resolveLate(new Response(new ReadableStream({ cancel() { bodyCancelled = true; } })));
  await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
  assert.equal(bodyCancelled, true); checks++; clean(ignoresAbort);

  const parallel = createBoundedTransport(async input => {
    if (String(input).endsWith('/slow')) return new Promise<Response>(() => {});
    return new Response('fresh');
  }, 20);
  const slow = assert.rejects(parallel.fetch('https://probe.invalid/slow'), { name: 'AbortError' });
  assert.equal(await (await parallel.fetch('https://probe.invalid/fast')).text(), 'fresh'); checks++;
  await slow; checks++; clean(parallel);
  assert.equal(await (await parallel.fetch('https://probe.invalid/recovered')).text(), 'fresh'); checks++; clean(parallel);
  return checks;
}
