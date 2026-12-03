#Requires -Version 7.0
[CmdletBinding()]
param([switch]$CheckOnly)

# No env-file loader, CLI migration helper, shell interpolation or remote preflight.
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Read-T034Hidden([string]$Name) {
    $secure = Read-Host "Introduce $Name localmente (entrada oculta)" -AsSecureString
    $pointer = [IntPtr]::Zero
    try {
        $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
        return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
    } finally {
        if ($pointer -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }
        $secure.Dispose()
    }
}

function Get-T034Executor([string]$Root) {
    $executor = Join-Path $Root 'scripts/t034-rls-preflight.mjs'
    $contractFile = Join-Path $Root 'scripts/t034-rls-preflight.contract.json'
    if (-not (Test-Path -LiteralPath $executor -PathType Leaf)) { throw 'executor_missing' }
    if (-not (Test-Path -LiteralPath $contractFile -PathType Leaf)) { throw 'executor_contract_missing' }
    try {
        $contract = Get-Content -LiteralPath $contractFile -Raw | ConvertFrom-Json -AsHashtable
        $expectedCases = @(1..11 | ForEach-Object { 'F{0:D2}' -f $_ })
        $allowed = @('SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_ACCESS_TOKEN')
        if ($contract.protocol -cne 'unimarket-t034-f01-f11-v1' -or
            $contract.reviewed -ne $true -or $contract.targetName -cne 'UniMarket Desarrollo' -or
            $contract.verifyTargetBeforeEachWritePhase -ne $true -or
            ($contract.cases -join ',') -cne ($expectedCases -join ',') -or
            $contract.sha256 -cnotmatch '^[a-f0-9]{64}$' -or
            $contract.requiredVariables -isnot [array] -or
            ($contract.requiredVariables -join ',') -cne ($allowed -join ',') -or
            @($contract.requiredVariables | Where-Object { $_ -cnotin $allowed }).Count -gt 0 -or
            @($contract.requiredVariables | Sort-Object -Unique).Count -ne @($contract.requiredVariables).Count -or
            'SUPABASE_URL' -cnotin $contract.requiredVariables) { throw 'invalid_contract' }
        if ((Get-FileHash -LiteralPath $executor -Algorithm SHA256).Hash.ToLowerInvariant() -cne $contract.sha256) {
            throw 'executor_hash_mismatch'
        }
        if ($contract.files -isnot [array] -or $contract.files.Count -lt 3 -or
            @($contract.files.path | Sort-Object -Unique).Count -ne $contract.files.Count) { throw 'invalid_contract' }
        foreach ($requiredFile in @('scripts/t034/journal.mjs', 'scripts/t034/sql.mjs', 'scripts/t034/transport.mjs')) {
            if ($requiredFile -cnotin $contract.files.path) { throw 'invalid_contract' }
        }
        foreach ($entry in $contract.files) {
            if ($entry.path -cnotmatch '^(scripts/t034/(journal|sql|transport)\.mjs|scripts/t034-manual\.ps1|apps/api/src/[A-Za-z0-9/_-]+\.ts|package-lock\.json|supabase/migrations/20261125000100_product_purchase_requests\.sql)$' -or
                $entry.sha256 -cnotmatch '^[a-f0-9]{64}$') { throw 'invalid_contract' }
            if ((Get-FileHash -LiteralPath (Join-Path $Root $entry.path) -Algorithm SHA256).Hash.ToLowerInvariant() -cne $entry.sha256) { throw 'executor_hash_mismatch' }
        }
        if ($contract.ContainsKey('remoteExecutionReady') -and $contract['remoteExecutionReady'] -ne $true) { throw 'sql_editor_plan_pending' }
        return @{ Path = $executor; Variables = @($contract.requiredVariables) }
    } catch {
        if ($_.Exception.Message -cin @('executor_hash_mismatch','sql_editor_plan_pending')) { throw $_.Exception.Message }
        throw 'invalid_executor_contract'
    }
}

function Test-T034Destination([System.Collections.IDictionary]$Values, [string]$ConfirmedRef) {
    try {
        if ($ConfirmedRef -cnotmatch '^[a-z]{20}$') { return $false }
        $url = [Uri]::new([string]$Values['SUPABASE_URL'], [UriKind]::Absolute)
        if ($url.Scheme -cne 'https' -or $url.Host -cne "$ConfirmedRef.supabase.co" -or
            -not $url.IsDefaultPort -or $url.UserInfo -or $url.Query -or $url.Fragment -or $url.AbsolutePath -cne '/') { return $false }
        if ($Values.Contains('SUPABASE_PROJECT_ID') -and $Values['SUPABASE_PROJECT_ID'] -cne $ConfirmedRef) { return $false }
        return $true
    } catch { return $false }
}

function ConvertTo-T034SafeDiagnostic($Value) {
    if ($Value -isnot [System.Collections.IDictionary]) { return $null }
    $steps = @('local_inputs', 'target_project', 'initial_counts', 'public_head', 'admin_keys', 'admin_auth_probe',
        'auth_create', 'auth_login', 'auth_identity', 'members_prepare', 'technical_changes', 'inventory_read',
        'data_api', 'api_request', 'api_bundle', 'api_artifact_write', 'api_import', 'api_listen', 'business_cleanup', 'auth_delete', 'local_cleanup')
    $categories = @('none', 'in_progress', 'ok', 'authentication', 'permissions', 'endpoint_missing', 'rate_limit',
        'provider_error', 'http_rejected', 'dns', 'connectivity', 'timeout', 'tls', 'request_setup', 'local_permissions',
        'local_io', 'tool_missing', 'build_failure', 'module_import_failure', 'listen_failure', 'malformed_response',
        'target_mismatch', 'missing_input', 'count_mismatch', 'case_failed', 'manifest_invalid', 'pending_manifest', 'execution_failed')
    $codes = @('ENOTFOUND', 'EAI_AGAIN', 'ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'EHOSTUNREACH', 'ENETUNREACH',
        'UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_HEADERS_TIMEOUT', 'UND_ERR_BODY_TIMEOUT', 'UND_ERR_SOCKET',
        'DEPTH_ZERO_SELF_SIGNED_CERT', 'SELF_SIGNED_CERT_IN_CHAIN', 'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
        'UNABLE_TO_GET_ISSUER_CERT_LOCALLY', 'CERT_HAS_EXPIRED', 'ERR_TLS_CERT_ALTNAME_INVALID', 'EACCES', 'EPERM', 'ENOENT',
        'EADDRINUSE', 'EADDRNOTAVAIL', 'ERR_INVALID_CHAR', 'ERR_INVALID_URL', 'ERR_INVALID_ARG_TYPE', 'INVALID_JSON')
    $safe = [ordered]@{ step = 'local_inputs'; category = 'execution_failed'; code = $null; httpStatus = $null; fetchCalls = 0; responses = 0 }
    if ($Value['step'] -is [string] -and $Value['step'] -cin $steps) { $safe.step = $Value['step'] }
    if ($Value['category'] -is [string] -and $Value['category'] -cin $categories) { $safe.category = $Value['category'] }
    if ($Value['code'] -is [string] -and ($Value['code'] -cin $codes -or $Value['code'] -cmatch '^HTTP_[1-5]\d\d$')) { $safe.code = $Value['code'] }
    foreach ($name in @('httpStatus', 'fetchCalls', 'responses')) {
        $number = $Value[$name]
        if (($number -is [int] -or $number -is [long] -or $number -is [double]) -and [Math]::Floor($number) -eq $number) {
            if ($name -ceq 'httpStatus' -and $number -ge 100 -and $number -le 599) { $safe.httpStatus = [int]$number }
            elseif ($name -cne 'httpStatus' -and $number -ge 0 -and $number -le 1000000) { $safe[$name] = [int]$number }
        }
    }
    return $safe
}

function Invoke-T034Child([string]$Node, [string[]]$ChildArguments, [System.Collections.IDictionary]$Values, [string]$Root) {
    $info = [Diagnostics.ProcessStartInfo]::new()
    $process = [Diagnostics.Process]::new()
    $started = $false
    $stdout = $null; $stderr = $null
    try {
        $info.FileName = $Node
        $info.WorkingDirectory = $Root
        $info.UseShellExecute = $false
        $info.CreateNoWindow = $true
        $info.RedirectStandardInput = $true
        $info.RedirectStandardOutput = $true
        $info.RedirectStandardError = $true
        $info.Environment.Clear()
        foreach ($name in @('PATH', 'SystemRoot', 'WINDIR', 'ComSpec', 'TEMP', 'TMP')) {
            $value = [Environment]::GetEnvironmentVariable($name, 'Process')
            if ($value) { $info.Environment[$name] = $value }
        }
        foreach ($name in $Values.Keys) { $info.Environment[[string]$name] = [string]$Values[$name] }
        $info.Environment['UNIMARKET_TARGET'] = 'development'
        $info.Environment['UNIMARKET_ENV_SOURCE'] = 'process'
        $info.Environment['SUPABASE_TELEMETRY_DISABLED'] = '1'
        foreach ($argument in $ChildArguments) { $info.ArgumentList.Add($argument) }
        $process.StartInfo = $info
        $started = $process.Start()
        if (-not $started) { throw 'process_unavailable' }
        # No inherited console: the child cannot obtain secrets or prompt consent.
        $process.StandardInput.Close()
        $stdoutTask = $process.StandardOutput.ReadToEndAsync()
        $stderrTask = $process.StandardError.ReadToEndAsync()
        $process.WaitForExit()
        $stdout = $stdoutTask.GetAwaiter().GetResult()
        $stderr = $stderrTask.GetAwaiter().GetResult()
        $exitCode = $process.ExitCode
        $category = 'invalid_result'; $stage = 'execution'; $matches = 'unknown'
        $cases = [ordered]@{}; $cleanup = 'unknown'; $manifestKept = $false; $cause = 'unknown'; $diagnostic = $null
        try {
            $result = $stdout | ConvertFrom-Json -AsHashtable
            if ($result.protocol -ceq 'unimarket-t034-f01-f11-v1') {
                if ($result.stage -cin @('target', 'preparation', 'tests', 'cleanup', 'completed')) { $stage = $result.stage }
                if ($result.category -cin @('passed', 'target_mismatch', 'missing_input', 'count_mismatch',
                    'case_failed', 'cleanup_partial', 'execution_failed', 'pending_manifest')) { $category = $result.category }
                if ($result.targetMatches -is [bool]) { $matches = $result.targetMatches }
                foreach ($number in 1..11) {
                    $id = 'F{0:D2}' -f $number
                    if ($result.cases -is [System.Collections.IDictionary] -and
                        $result.cases[$id] -cin @('not_run', 'running', 'observed', 'passed', 'failed')) { $cases[$id] = $result.cases[$id] }
                }
                if ($result.cleanup -cin @('not_started', 'business_deleted', 'partial', 'complete')) { $cleanup = $result.cleanup }
                if ($result.manifestConserved -is [bool]) { $manifestKept = $result.manifestConserved }
                if ($result.cause -cin @('target_mismatch', 'missing_input', 'count_mismatch', 'case_failed', 'execution_failed')) { $cause = $result.cause }
                $diagnostic = ConvertTo-T034SafeDiagnostic $result.diagnostic
            }
        } catch { }
        if ($category -ceq 'passed' -and ($exitCode -ne 0 -or $stage -cne 'completed' -or $matches -ne $true -or
            $cleanup -cne 'complete' -or $cases.Count -ne 11 -or @($cases.Values | Where-Object { $_ -cne 'passed' }).Count -ne 0)) {
            $category = 'invalid_result'
        }
        if ($category -cne 'passed' -and $exitCode -eq 0) { $exitCode = 2 }
        return [ordered]@{ etapa = $stage; categoria = $category; salida = $exitCode; destino_coincide = $matches;
            casos = $cases; limpieza = $cleanup; manifiesto_conservado = $manifestKept; causa = $cause; diagnostico = $diagnostic }
    } finally {
        if ($started -and -not $process.HasExited) { $process.Kill($true); $process.WaitForExit() }
        $info.Environment.Clear()
        $Values.Clear()
        $stdout = $null; $stderr = $null
        $process.Dispose()
    }
}

function Invoke-T034Manual([switch]$CheckOnly) {
    $root = Split-Path -Parent $PSScriptRoot
    $values = @{}
    $confirmedRef = $null
    try {
        # Fail before prompting or launching anything when the actual executor is absent.
        $executor = Get-T034Executor $root
        $node = Get-Command node -CommandType Application -ErrorAction Stop | Select-Object -First 1
        foreach ($dependency in @('node_modules/@supabase/supabase-js/package.json', 'node_modules/esbuild/lib/main.js')) {
            if (-not (Test-Path -LiteralPath (Join-Path $root $dependency) -PathType Leaf)) { throw 'tool_missing' }
        }
        $tasks = Get-Content -LiteralPath (Join-Path $root 'specs/002-first-delivery/tasks.md') -Raw
        foreach ($id in @('T006', 'T041', 'T069')) {
            if ($tasks -notmatch "(?m)^- \[[xX]\] $id\b") { throw 'sdd_gate_missing' }
        }
        if ($CheckOnly) {
            Write-Output 'etapa=local_preflight; categoria=ready_for_inputs; salida=0'
            return 0
        }
        foreach ($name in $executor.Variables) {
            $values[$name] = Read-T034Hidden $name
            if ([string]::IsNullOrWhiteSpace($values[$name])) { throw 'missing_input' }
        }
        $confirmedRef = Read-T034Hidden 'referencia de UniMarket Desarrollo comparada privadamente con Dashboard'
        if (-not (Test-T034Destination $values $confirmedRef)) { throw 'target_mismatch' }
        $values['UNIMARKET_CONFIRMED_PROJECT_REF'] = $confirmedRef
        # Recheck the reviewed file after input; never invoke the generic integration runner.
        $null = Get-T034Executor $root
        $safe = Invoke-T034Child $node.Source @($executor.Path, '--execute-f01-f11') $values $root
        Write-Output ($safe | ConvertTo-Json -Compress)
        return [int]$safe.salida
    } catch {
        $category = $_.Exception.Message
        if ($category -cnotin @('executor_missing', 'executor_contract_missing', 'invalid_executor_contract',
            'executor_hash_mismatch', 'missing_input', 'target_mismatch', 'tool_missing', 'sdd_gate_missing', 'sql_editor_plan_pending')) { $category = 'local_preflight_failed' }
        Write-Output "etapa=local_preflight; categoria=$category; salida=2"
        return 2
    } finally {
        $values.Clear()
        $confirmedRef = $null
    }
}

# Dot-sourcing defines functions only, for isolated local tests.
if ($MyInvocation.InvocationName -ne '.') {
    $output = @(Invoke-T034Manual -CheckOnly:$CheckOnly)
    $output | Select-Object -SkipLast 1 | ForEach-Object { Write-Output $_ }
    exit [int]$output[-1]
}
