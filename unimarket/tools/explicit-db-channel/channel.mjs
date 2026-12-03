// Shared tooling facade; the independent prequery never imports this facade.
import {inspect} from 'node:util';
import {CLI_VERSION,CLI_SHA256,exactKeys,absoluteLocalPath,buildExplicitConnection} from './connection-profile.mjs';
import {buildIdentityPlan,DIAGNOSTIC_SELECT} from './identity-plan.mjs';
export {CLI_VERSION,CLI_SHA256,DIAGNOSTIC_SELECT};
export const READINESS=Object.freeze({diagnosticEnabled:false,applicationEnabled:false});
function reject(category){throw new Error(category);}
export function buildPasswordFreePlan(input){
  exactKeys(input,['profile','workspace','mode']);
  const {profile,workspace,mode}=input;
  if(mode==='diagnostic')return buildIdentityPlan({profile,workspace});
  if(mode!=='application')reject('unsupported_mode');
  const connection=buildExplicitConnection(profile,workspace);
  return Object.freeze({...connection,args:Object.freeze(['db','push',`--remote=${connection.url}`,'--workdir',workspace,'--skip-vault']),stdin:''});
}

class OfflineChannel {
  #profile;
  #password;
  #workspace;
  #closed = false;
  constructor(profile, password, workspace) {
    this.#profile = Object.freeze({ ...profile });
    this.#password = password;
    this.#workspace = workspace;
    Object.freeze(this);
  }
  describe() {
    return Object.freeze({ ...READINESS, cliVersion: CLI_VERSION, targetMatches: true,
      tlsMode: 'verify-full', kind: 'offline_preparation_only', credentialTransport: 'child_environment_only' });
  }
  toJSON() { return this.describe(); }
  [inspect.custom]() { return this.describe(); }
  runDiagnostic() { reject('real_execution_disabled'); }
  runApplication() { reject('real_execution_disabled'); }
  dispose() { this.#password = null; this.#closed = true; }

  // Explicit test seam. It NEVER starts a process; the supplied double is trusted test code.
  // This is not an approved launcher and must not be wired to spawn/exec.
  async simulateWithDouble(mode, double) {
    if (this.#closed) reject('channel_disposed');
    if (!['diagnostic', 'application'].includes(mode) || typeof double !== 'function') reject('unsupported_simulation');
    const plan = buildPasswordFreePlan({profile: this.#profile, workspace: this.#workspace, mode});
    const env = {PGPASSWORD: this.#password, ...plan.env};
    try {
      const result = await double(Object.freeze({...plan, env}));
      // No stdout, stderr, exception message, URL or profile can reach returned output.
      const code = Number.isInteger(result?.code) && result.code >= 0 && result.code <= 255 ? result.code : null;
      return Object.freeze({ stage: `offline_${mode}`, category: code === 0 ? 'double_completed' : 'double_failed',
        exitCode: code, remoteExecuted: false });
    } catch {
      return Object.freeze({ stage: `offline_${mode}`, category: 'double_error', exitCode: null, remoteExecuted: false });
    } finally {
      for (const name of Object.keys(env)) delete env[name];
    }
  }
}

export function prepareOfflineChannel(input) {
  exactKeys(input, ['profile', 'confirmation', 'password', 'workspace']);
  const { profile: p, confirmation: c, password, workspace } = input;
  exactKeys(p, ['target', 'projectRef', 'host', 'port', 'database', 'user', 'tlsMode', 'caPath', 'caSha256']);
  exactKeys(c, ['projectName', 'projectRef']);
  if (p.target !== 'development' || c.projectName !== 'UniMarket Desarrollo' ||
      !/^[a-z]{20}$/.test(p.projectRef) || p.projectRef !== c.projectRef) reject('target_mismatch');
  if (p.host !== `db.${p.projectRef}.supabase.co` || p.port !== 5432 ||
      p.database !== 'postgres' || p.user !== 'postgres' || p.tlsMode !== 'verify-full') reject('connection_override_rejected');
  if (!absoluteLocalPath(p.caPath) || !/^[a-f0-9]{64}$/.test(p.caSha256) || !absoluteLocalPath(workspace)) reject('invalid_local_profile');
  if (typeof password !== 'string' || password.trim().length === 0 || /[\r\n\0]/.test(password)) reject('invalid_password_input');
  // Do not allow the supplied secret to coincide with any visible profile/argument value.
  if ([...Object.values(p), ...Object.values(c), workspace].some(value => String(value).includes(password))) reject('secret_in_visible_configuration');
  return new OfflineChannel(p, password, workspace);
}
