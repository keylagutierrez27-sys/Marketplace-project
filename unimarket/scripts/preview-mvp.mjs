import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, mkdir, copyFile, readdir, unlink, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const filename = '20261125000100_product_purchase_requests.sql';
const platform = process.platform === 'win32' ? 'windows' : process.platform;
const binary = path.join(root, 'node_modules', '@supabase', `cli-${platform}-${process.arch}`, 'bin', process.platform === 'win32' ? 'supabase.exe' : 'supabase');
export const supabaseExecutable = existsSync(binary) ? binary : 'supabase';

export function dryRunTargetMatches(args, expectedRef) {
  if (typeof expectedRef !== 'string' || !/^[a-z]{20}$/.test(expectedRef)) return false;
  const targets = args.filter(arg => arg === '--remote' || arg.startsWith('--remote='));
  return targets.length === 1 && targets[0] === `--remote=${expectedRef}`;
}

function withArgumentTarget(result, matches, manualText) {
  // In text mode, do not label absent response metadata as an unknown argument.
  const message = manualText ? result.message.replace(/ destino_coincide=(?:true|false|unknown)\.$/, '') : result.message;
  return { ...result, argumentTargetMatches: matches, message: `${message} argumento_destino_coincide=${matches}.` };
}

function failure(code, stage, category, exitCode) {
  const status = Number.isSafeInteger(exitCode) && exitCode >= 0 ? exitCode : null;
  return {
    ok: false, code, stage, category, exitCode: status,
    message: `Dry-run: etapa=${stage}; categoría=${category}${status === null ? '' : `; salida=${status}`}.`,
  };
}

function classifyRemote(result, expectedRef) {
  const candidates = new Set();
  let jsonSeen = false;
  let hasError = false;
  let targetMatches = null;
  const plainOutputs = [];
  const categories = new Map([
    ['authentication', 'authentication'], ['authentication_rejected', 'authentication'], ['invalid_access_token', 'authentication'],
    ['password', 'password'], ['database_password_rejected', 'password'], ['invalid_password', 'password'],
    ['permissions', 'permissions'], ['access_denied', 'permissions'], ['permission_denied', 'permissions'],
    ['target', 'target'], ['target_unresolved', 'target'], ['project_not_found', 'target'],
    ['connectivity', 'connectivity'], ['connectivity_failure', 'connectivity'], ['network', 'connectivity'],
    ['migration_conflict', 'migration_conflict'], ['migration_history_conflict', 'migration_conflict'],
    ['arguments', 'arguments'], ['arguments_rejected', 'arguments'],
    ['consent_required', 'consent'], ['consent_declined', 'declined'],
  ]);
  const knownErrorNames = new Map([
    ['HostedMutationConsentRequiredError', 'consent'],
    ['HostedMutationDeclinedError', 'declined'],
    ['CliConfigValueError', 'cli_configuration'],
  ]);
  for (const output of [result.stdout, result.stderr]) {
    if (typeof output !== 'string') continue;
    try {
      const data = JSON.parse(output);
      jsonSeen = true;
      const error = data?.error;
      hasError ||= error !== undefined && error !== null;
      const category = typeof error?.category === 'string' ? categories.get(error.category) : undefined;
      if (category) candidates.add(category);
      // Narrow exception to category-only parsing: exact documented CLI names.
      // Never echo arbitrary codes, tags, names or details.
      for (const name of [error?.name, error?.code, error?._tag, typeof error === 'string' ? error : undefined]) {
        if (typeof name === 'string' && knownErrorNames.has(name)) candidates.add(knownErrorNames.get(name));
      }
      const ref = data?.target?.project_ref;
      if (typeof ref === 'string') {
        const matches = ref === expectedRef;
        targetMatches = targetMatches === false ? false : matches;
      }
    } catch { plainOutputs.push(output); }
  }
  // A JSON response is authoritative: never infer a cause from its message,
  // nested details, arbitrary codes, or an accompanying free-text stream.
  for (const output of jsonSeen ? [] : plainOutputs) {
    const text = output.replace(/\x1b\[[0-?]*[ -/]*[@-~]/g, '');
    if (/password authentication failed|invalid database password|incorrect database password|SQLSTATE\s*[:=]?\s*28P01/i.test(text)) candidates.add('password');
    if (/invalid access token|access token (?:has )?expired|access token (?:is )?(?:invalid|missing|not provided)|not logged in|authentication token (?:is )?invalid/i.test(text)) candidates.add('authentication');
    if (/permission denied|insufficient privilege|must be owner of|not authorized to access|do not have permission to access|access denied|\bforbidden\b/i.test(text)) candidates.add('permissions');
    if (/project (?:ref(?:erence)? |id )?(?:not found|is invalid|does not exist)|invalid project ref|project ref (?:is )?not linked|database .{0,100} does not exist/i.test(text)) candidates.add('target');
    if (/\b(?:ECONNREFUSED|ECONNRESET|ENOTFOUND|EAI_AGAIN|ETIMEDOUT|EHOSTUNREACH|ENETUNREACH)\b|connection (?:refused|timed out|reset by peer)|network is unreachable|could not (?:translate host name|resolve host)|TLS handshake|certificate (?:verify failed|has expired)|unable to get local issuer certificate|self.signed certificate|i\/o timeout/i.test(text)) candidates.add('connectivity');
    if (/remote migration versions? not found|migration history .{0,80}(?:mismatch|conflict|does not match)|local migrations? .{0,80}(?:before|out of order)|duplicate migration version|migration version .{0,80}already exists/i.test(text)) candidates.add('migration_conflict');
    if (/unknown (?:flag|option|argument)|unrecognized (?:flag|option|argument)/i.test(text)) candidates.add('arguments');
    if (/\bHostedMutationConsentRequiredError\b/.test(text)) candidates.add('consent');
    if (/\bHostedMutationDeclinedError\b/.test(text)) candidates.add('declined');
    if (/\bCliConfigValueError\b/.test(text)) candidates.add('cli_configuration');
    if (/failed to (?:parse|decode|load) config|unknown config(?:uration)? (?:key|field)/i.test(text)) candidates.add('cli_configuration');
  }
  const diagnoses = {
    password: ['authentication', 'database_password_rejected'],
    authentication: ['authentication', 'authentication_rejected'],
    permissions: ['access', 'access_denied'], target: ['target', 'target_unresolved'],
    connectivity: ['execution', 'connectivity_failure'],
    migration_conflict: ['execution', 'migration_history_conflict'],
    arguments: ['cli', 'arguments_rejected'],
    consent: ['consent', 'hosted_consent_required'],
    declined: ['consent', 'hosted_consent_declined'],
    cli_configuration: ['configuration', 'cli_configuration_invalid'],
  };
  if (targetMatches === false) return ['target', 'target_mismatch', false, hasError];
  if (candidates.size > 1) return ['execution', 'ambiguous_remote_failure', targetMatches, hasError];
  if (candidates.size === 1) return [...diagnoses[[...candidates][0]], targetMatches, hasError];
  return ['execution', 'nonzero_or_missing_exit', targetMatches, hasError];
}

function withTarget(result, targetMatches) {
  return { ...result, targetMatches, message: `${result.message} destino_coincide=${targetMatches === null ? 'unknown' : targetMatches}.` };
}

function commandFailure(code, stage, result, expectedRef) {
  const systemCategories = {
    ENOENT: 'executable_not_found', EACCES: 'process_permission_denied',
    EPERM: 'process_permission_denied', ETIMEDOUT: 'timeout', ENOBUFS: 'output_limit',
  };
  if (result.error) {
    const name = result.error.code;
    const category = typeof name === 'string' && Object.hasOwn(systemCategories, name) ? systemCategories[name] : 'process_error';
    return failure(code, stage, category, result.status);
  }
  if (result.signal) return failure(code, stage, 'process_terminated', result.status);
  // Output is inspected only in memory; the result is always a fixed enum.
  if (stage === 'execution') {
    const [remoteStage, category, targetMatches] = classifyRemote(result, expectedRef);
    return withTarget(failure(code, remoteStage, category, result.status), targetMatches);
  }
  return failure(code, stage, 'nonzero_or_missing_exit', result.status);
}

export async function previewMvp(options) {
  try { return await runPreviewMvp(options); }
  catch { return failure('workspace', 'preparation_or_cleanup', 'local_workspace_error'); }
}

async function runPreviewMvp({ env = process.env, execute = spawnSync, manualText = false } = {}) {
  // CLI runs in an isolated copy so it cannot discover the repository's .env files.
  const workspace = await mkdtemp(path.join(tmpdir(), 'unimarket-dry-run-'));
  const directory = path.join(workspace, 'supabase');
  const migrations = path.join(directory, 'migrations');
  let stage = 'preparation';
  let argumentTargetMatches = null;
  try {
    await mkdir(migrations, { recursive: true });
    await copyFile(path.join(root, 'supabase/config.toml'), path.join(directory, 'config.toml'));
    await copyFile(path.join(root, 'supabase/migrations', filename), path.join(migrations, filename));
    const cliEnv = {
      PATH: env.PATH ?? env.Path,
      SystemRoot: env.SystemRoot,
      TEMP: workspace, TMP: workspace, HOME: workspace, USERPROFILE: workspace, APPDATA: workspace,
      SUPABASE_ENV: 'test', NODE_ENV: 'test',
      SUPABASE_TELEMETRY_DISABLED: '1',
      SUPABASE_ACCESS_TOKEN: env.SUPABASE_ACCESS_TOKEN,
      SUPABASE_DB_PASSWORD: env.SUPABASE_DB_PASSWORD,
    };
    const options = { cwd: workspace, env: cliEnv, encoding: 'utf8', timeout: 60000, windowsHide: true };
    stage = 'cli';
    const version = await execute(supabaseExecutable, ['--version'], options);
    if (version.error || version.status !== 0) {
      return commandFailure('cli', stage, version);
    }
    if (typeof version.stdout !== 'string' || !/^3\.\d+\.\d+(?:[-+][\w.-]+)?\s*$/.test(version.stdout.trim())) {
      return failure('cli_version', 'cli', 'unsupported_version');
    }
    stage = 'configuration';
    const missing = ['SUPABASE_PROJECT_ID', 'SUPABASE_ACCESS_TOKEN', 'SUPABASE_DB_PASSWORD', 'UNIMARKET_TARGET']
      .filter((name) => !env[name]?.trim());
    if (missing.length) return {
      ...failure('configuration', 'configuration', 'missing_variables'), missing,
      message: `Dry-run: etapa=configuration; categoría=missing_variables; nombres=${missing.join(', ')}.`,
    };
    stage = 'target';
    if (env.UNIMARKET_TARGET !== 'development' || !/^[a-z]{20}$/.test(env.SUPABASE_PROJECT_ID)) {
      return failure('target', 'target', 'invalid_development_target');
    }
    const operationArgs = [
      'db', 'push', '--dry-run', `--remote=${env.SUPABASE_PROJECT_ID}`, '--workdir', workspace,
      ...(manualText ? [] : ['--output-format', 'json']),
    ];
    argumentTargetMatches = dryRunTargetMatches(operationArgs, env.SUPABASE_PROJECT_ID);
    if (!argumentTargetMatches) return withArgumentTarget(failure('target', 'target', 'argument_target_mismatch'), false, manualText);
    const annotate = result => withArgumentTarget(result, argumentTargetMatches, manualText);
    stage = 'execution';
    const result = await execute(supabaseExecutable, operationArgs, options);
    if (manualText && result.manualPromptCancelled) return annotate(failure('cancelled', 'consent', 'application_prompt_cancelled', result.status));
    if (result.error || result.status !== 0) {
      return annotate(commandFailure('remote', stage, result, env.SUPABASE_PROJECT_ID));
    }
    if (manualText) return annotate({
      ok: true, code: 'manual_preview', stage: 'execution', exitCode: 0, operatorReviewRequired: true,
      message: 'Dry-run texto finalizado; salida=0. T005 pendiente de recibir y revisar el resultado manual.',
    });
    const [remoteStage, category, targetMatches, hasError] = classifyRemote(result, env.SUPABASE_PROJECT_ID);
    if (targetMatches !== true) return annotate(withTarget(failure('target', 'target', targetMatches === false ? 'target_mismatch' : 'target_unconfirmed', 0), targetMatches));
    if (hasError) return annotate(withTarget(failure('remote', remoteStage, category, 0), targetMatches));
    return annotate(withTarget({ ok: true, code: 'preview', stage: 'execution', exitCode: 0, message: 'Dry-run: etapa=execution; categoría=preview_completed; salida=0. No se aplicó SQL; no acredita RLS.' }, true));
  } catch (error) {
    const result = commandFailure('execution_error', stage, { error });
    return argumentTargetMatches === null ? result : withArgumentTarget(result, argumentTargetMatches, manualText);
  } finally {
    // Only the known files created by this helper; never delete a computed repository path.
    for (const file of await readdir(migrations)) await unlink(path.join(migrations, file));
    await rmdir(migrations);
    await unlink(path.join(directory, 'config.toml'));
    // CLI may create metadata; retain it in the OS temp directory rather than recurse.
    try { await rmdir(directory); await rmdir(workspace); } catch { /* Temporary CLI metadata is not committed. */ }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const result = await previewMvp();
    console.info(result.message);
    process.exitCode = result.ok ? 0 : 2;
  } catch {
    console.error('Dry-run: etapa=preparation_or_cleanup; categoría=local_workspace_error.');
    process.exitCode = 2;
  }
}
