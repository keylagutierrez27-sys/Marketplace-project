// Deployment entry: reuse T062's real Express composition, never its probes.
import { createWorkerHandler } from '../../spikes/t062-workers/application.ts';
import { withWebOriginCors } from './worker-cors.mjs';

export default withWebOriginCors(createWorkerHandler(globalThis.fetch));
