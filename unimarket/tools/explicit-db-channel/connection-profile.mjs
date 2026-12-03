// Shared connection only: no SQL, command selection, process or migration imports.
export const CLI_VERSION='3.4.0';
export const CLI_SHA256='8a8c5c9f630881ac2dc943236e3aa905d7336bd0e4ed3a978bad08d3def8c7aa';
export function exactKeys(value,names) {
  if (!value || Object.getPrototypeOf(value)!==Object.prototype || Object.keys(value).length!==names.length ||
      !names.every(name=>Object.hasOwn(value,name))) throw new Error('unsupported_configuration');
}
export function absoluteLocalPath(value) {
  return typeof value==='string' && /^(?:[A-Za-z]:[\\/]|\/(?!\/))/.test(value) &&
    !/[\r\n\0]/.test(value) && !value.split(/[\\/]/).includes('..');
}
export function buildExplicitConnection(profile,workspace) {
  const p=profile;
  exactKeys(p,['target','projectRef','host','port','database','user','tlsMode','caPath','caSha256']);
  const local=p.target==='local-lab' && p.projectRef==='' && ['localhost','127.0.0.1'].includes(p.host) &&
    Number.isInteger(p.port) && p.port>=1024 && p.port<=65535;
  const development=p.target==='development' && /^[a-z]{20}$/.test(p.projectRef) &&
    p.host===`db.${p.projectRef}.supabase.co` && p.port===5432;
  if ((!local && !development) || p.database!=='postgres' || p.user!=='postgres' || p.tlsMode!=='verify-full') throw new Error('connection_override_rejected');
  if (!absoluteLocalPath(p.caPath) || !/^[a-f0-9]{64}$/.test(p.caSha256) || !absoluteLocalPath(workspace)) throw new Error('invalid_local_profile');
  const url=new URL(`postgresql://${p.user}@${p.host}:${p.port}/${p.database}`);
  url.searchParams.set('sslmode','verify-full');url.searchParams.set('sslrootcert',p.caPath);url.searchParams.set('passfile','');
  return Object.freeze({url:url.href,env:Object.freeze({PGSSLMODE:'verify-full',PGSSLROOTCERT:p.caPath,
    SUPABASE_TELEMETRY_DISABLED:'1',UNIMARKET_TARGET:local?'local-lab':'development'}),
    cliVersion:CLI_VERSION,cliSha256:CLI_SHA256,timeoutMs:30000,shell:false,remoteEnabled:false});
}
