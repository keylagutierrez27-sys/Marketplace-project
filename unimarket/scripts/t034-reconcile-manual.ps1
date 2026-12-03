#Requires -Version 7.0
[CmdletBinding()]
param([string]$ManifestPath, [switch]$CheckOnly, [switch]$ResumeCleanupOnly, [switch]$AuthOnly)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Invoke-T034Reconciliation {
    $root = Split-Path -Parent $PSScriptRoot
    $values = @{}
    $process = $null; $info = $null; $stdout = $null; $stderr = $null
    try {
        $reconciliationCheckOnly = $CheckOnly
        $authOnlyMode = $AuthOnly
        if ($authOnlyMode -and $ResumeCleanupOnly) { throw 'invalid_mode' }
        # Dot sourcing defines only the hidden input helper; it never starts F01–F11.
        . (Join-Path $PSScriptRoot 't034-manual.ps1')
        $node = Get-Command node -CommandType Application -ErrorAction Stop | Select-Object -First 1
        if (-not $ManifestPath) {
            $locks = @(Get-ChildItem -LiteralPath ([IO.Path]::GetTempPath()) -File |
                Where-Object { $_.Name -cmatch '^unimarket-t034-[a-f0-9]{64}\.lock$' })
            if ($locks.Count -ne 1) { throw 'manifest_selection_required' }
            $lock = Get-Content -LiteralPath $locks[0].FullName -Raw | ConvertFrom-Json
            if ($lock.directory -cnotmatch '^unimarket-t034-[A-Za-z0-9]+$') { throw 'manifest_invalid' }
            $ManifestPath = Join-Path ([IO.Path]::GetTempPath()) "$($lock.directory)/manifest.json"
        }
        $info = [Diagnostics.ProcessStartInfo]::new()
        $info.FileName = $node.Source; $info.WorkingDirectory = $root
        $info.UseShellExecute = $false; $info.CreateNoWindow = $true
        $info.RedirectStandardInput = $true; $info.RedirectStandardOutput = $true; $info.RedirectStandardError = $true
        $info.Environment.Clear()
        foreach ($name in @('PATH','SystemRoot','WINDIR','ComSpec','TEMP','TMP')) {
            $v = [Environment]::GetEnvironmentVariable($name, 'Process')
            if ($v) { $info.Environment[$name] = $v }
        }
        if ($reconciliationCheckOnly) {
            if ($authOnlyMode) { $values['T034_AUTH_ONLY_CHECK_ONLY'] = '1' }
            else { $values['T034_RECONCILE_CHECK_ONLY'] = '1' }
        }
        else {
            foreach ($name in @('SUPABASE_URL','SUPABASE_ACCESS_TOKEN','UNIMARKET_CONFIRMED_PROJECT_REF')) {
                $values[$name] = Read-T034Hidden $name
                if ([string]::IsNullOrWhiteSpace($values[$name])) { throw 'missing_input' }
            }
            if (-not (Test-T034Destination $values $values['UNIMARKET_CONFIRMED_PROJECT_REF'])) { throw 'target_mismatch' }
        }
        foreach ($name in $values.Keys) { $info.Environment[$name] = $values[$name] }
        $info.Environment['UNIMARKET_TARGET'] = 'development'
        $info.Environment['SUPABASE_TELEMETRY_DISABLED'] = '1'
        $childScript = if ($authOnlyMode) { 't034-auth-only.mjs' } else { 't034-reconcile.mjs' }
        $info.ArgumentList.Add((Join-Path $PSScriptRoot $childScript))
        $info.ArgumentList.Add($ManifestPath)
        if ($ResumeCleanupOnly) { $info.ArgumentList.Add('--resume-cleanup-only') }
        $process = [Diagnostics.Process]::new(); $process.StartInfo = $info
        if (-not $process.Start()) { throw 'process_unavailable' }
        $process.StandardInput.Close()
        $outTask = $process.StandardOutput.ReadToEndAsync(); $errTask = $process.StandardError.ReadToEndAsync()
        $process.WaitForExit(); $stdout = $outTask.GetAwaiter().GetResult(); $stderr = $errTask.GetAwaiter().GetResult()
        $r = $stdout | ConvertFrom-Json -AsHashtable
        $categories = @('ready_for_inputs','ready_auth_only','aborted_clean','manifest_invalid','manifest_changed','target_mismatch',
            'identity_mismatch','inventory_mismatch','cleanup_partial','provider_rejected','auth_rejected','admin_key_ambiguous','reconciliation_stopped',
            'authority_insufficient','execution_role_changed','backup_mismatch','resume_state_invalid','resume_busy',
            'cleanup_busy','progress_invalid','different_cleanup_progress','missing_or_invalid_input','request_not_allowed',
            'upstream_error','invalid_response','management_rejected','absence_not_confirmed','auth_only_stopped','sql_editor_confirmation_mismatch')
        $category = if ($r -is [System.Collections.IDictionary] -and $r.ContainsKey('category') -and $r['category'] -cin $categories) { $r['category'] } else { 'invalid_result' }
        if ($category -cin @('ready_for_inputs','ready_auth_only','aborted_clean') -and $process.ExitCode -ne 0) { $category = 'invalid_result' }
        if ($authOnlyMode) {
            if (-not $r.ContainsKey('protocol') -or $r['protocol'] -cne 'unimarket-t034-auth-only-v1') { $category = 'invalid_result' }
            if ($category -ceq 'aborted_clean' -and ($r['accountsAbsenceVerified'] -ne 5 -or $r['lockReleased'] -ne $true -or $r['stage'] -cne 'completed')) { $category = 'invalid_result' }
        }
        $safe = [ordered]@{ categoria = $category; salida = $process.ExitCode }
        if ($category -ceq 'invalid_result') {
            Write-Output ($safe | ConvertTo-Json -Compress)
            return 2
        }
        foreach ($key in @('accountsDeleted','accountsAbsenceVerified','membershipsDeleted','productsDeleted','requestsDeleted')) {
            if ($r.ContainsKey($key) -and $r[$key] -is [long] -and $r[$key] -ge 0 -and $r[$key] -le 5) { $safe[$key] = $r[$key] }
        }
        if ($authOnlyMode) {
            if ($r.ContainsKey('lockReleased') -and $r['lockReleased'] -is [bool]) { $safe['lock_liberado'] = $r['lockReleased'] }
            if ($r.ContainsKey('stage') -and $r['stage'] -cin @('local_validation','target','admin_keys','auth_inspection','auth_deletion','completed')) { $safe['etapa'] = $r['stage'] }
        }
        if ($r.ContainsKey('step') -and $r.step -cin @('local_validation','target','sql_authority','admin_keys','account_inspection','inventory','members_cleanup','account_cleanup')) { $safe['etapa'] = $r.step }
        if ($r.ContainsKey('httpStatus') -and $r.httpStatus -ge 100 -and $r.httpStatus -le 599) { $safe['httpStatus'] = $r.httpStatus }
        # Provider code is already strictly allowlisted by the child; filter it again here.
        if ($r.ContainsKey('providerCode') -and $r.providerCode -cin @('42601','42P01','42703','42501','23503','23505','23514','25006','25P02','57014','P0001',
            'HostedMutationConsentRequiredError','HostedReadConsentRequiredError','invalid_json','invalid_request','unauthorized','forbidden',
            'user_not_found','not_admin','bad_jwt','invalid_credentials','invalid_api_key','unexpected_failure','over_request_rate_limit')) { $safe['providerCode'] = $r.providerCode }
        Write-Output ($safe | ConvertTo-Json -Compress)
        if ($category -ceq 'invalid_result') { return 2 }
        return [int]$process.ExitCode
    } catch {
        $category = if ($_.Exception.Message -cin @('manifest_selection_required','manifest_invalid','missing_input','target_mismatch','invalid_mode')) { $_.Exception.Message } else { 'local_preflight_failed' }
        Write-Output "categoria=$category; salida=2"
        return 2
    } finally {
        if ($process) {
            if (-not $process.HasExited) { $process.Kill($true); $process.WaitForExit() }
            $process.Dispose()
        }
        if ($info) { $info.Environment.Clear() }
        $values.Clear(); $stdout = $null; $stderr = $null
    }
}
if ($MyInvocation.InvocationName -ne '.') {
    $result = @(Invoke-T034Reconciliation)
    $result | Select-Object -SkipLast 1 | ForEach-Object { Write-Output $_ }
    exit [int]$result[-1]
}
