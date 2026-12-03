// Pinned local CLI instrumentation: stamp at enqueue, not at HTTP completion.
export const generationKey='__unimarket_local_generation';
export const generationHook=Symbol.for('unimarket.local.control-generation');
export function instrumentControlEnqueue(source){
  if(source.includes(generationKey)||source.includes('unimarket.local.control-generation'))throw new Error('local_observer_source_mismatch');
  const start=source.indexOf('ProxyController = class extends Controller');
  const marker='async sendMessageToProxyWorker(message, retries = 3) {';
  const index=source.indexOf(marker,start);
  if(start<0||index<0)throw new Error('local_observer_source_mismatch');
  return source.slice(0,index)+marker+"\n message=globalThis[Symbol.for('unimarket.local.control-generation')](message);\n"+source.slice(index+marker.length);
}
