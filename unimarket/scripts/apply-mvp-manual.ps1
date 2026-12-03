#requires -Version 7.0
param(
    [ValidateSet('diagnostic','application','check-only')][string]$Mode='check-only',
    [switch]$LocalLab,
    [string]$LabRequestPath
)
$ErrorActionPreference='Stop'
if ($args.Count -ne 0) {
    @{category='unsupported_arguments';remoteEnabled=$false;cliExecuted=$false} | ConvertTo-Json -Compress
    return
}
# No real project operation: stop before prompts, copies or CLI invocation.
if (-not $LocalLab) {
    @{category='remote_operation_disabled';remoteEnabled=$false;cliExecuted=$false} | ConvertTo-Json -Compress
    return
}
$root=Split-Path -Parent $PSScriptRoot
$workspace=$null; $password=$null; $stage='local_scope'; $answer=$null
try {
    $requestPath=[IO.Path]::GetFullPath($LabRequestPath)
    $labRoot=Split-Path -Parent $requestPath
    $tempRoot=[IO.Path]::GetFullPath([IO.Path]::GetTempPath()).TrimEnd('\','/')
    if ((Split-Path -Parent $labRoot).TrimEnd('\','/') -ine $tempRoot -or
        (Split-Path -Leaf $labRoot) -notmatch '^unimarket-explicit-windows-[a-f0-9]{32}$' -or
        (Split-Path -Leaf $requestPath) -cne 'request.json' -or
        ((Get-Item -LiteralPath $labRoot).Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw 'lab_scope_invalid' }
    $request=[IO.File]::ReadAllText($requestPath) | ConvertFrom-Json -AsHashtable
    if ($request.Count -ne 4 -or @('profile','expectedHash','confirmedHost','confirmedPort').Where({-not $request.ContainsKey($_)}).Count -gt 0) { throw 'request_override_rejected' }
    $profile=$request.profile
    if ($profile.target -cne 'local-lab' -or $profile.projectRef -cne '' -or $profile.host -cnotin @('localhost','127.0.0.1') -or
        [IO.Path]::GetFullPath((Split-Path -Parent $profile.caPath)) -ine $labRoot -or
        $request.confirmedHost -cne $profile.host -or $request.confirmedPort -ne $profile.port) { throw 'local_target_mismatch' }
    $uniMarketFilename='20261125000100_product_purchase_requests.sql'
    $uniMarketHash='1d799830fc2757086c3ca6aa0b40c1ebdb39a568ecdc300a3342e9833bb54dd4'
    if ((Get-FileHash -LiteralPath (Join-Path $root "supabase/migrations/$uniMarketFilename") -Algorithm SHA256).Hash.ToLowerInvariant() -cne $uniMarketHash) { throw 'protected_migration_hash_mismatch' }
    $filename='20000101000000_lab_only.sql'; $source=Join-Path $labRoot $filename
    $labSql="CREATE TABLE public.explicit_channel_lab_marker (id integer PRIMARY KEY);`n"
    $expectedHash=[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData([Text.Encoding]::UTF8.GetBytes($labSql))).ToLowerInvariant()
    if ($request.expectedHash -cne $expectedHash -or
        (Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash.ToLowerInvariant() -cne $expectedHash) { throw 'candidate_hash_mismatch' }
    $stage='isolation'; $workspace=Join-Path $labRoot ('work-'+[Guid]::NewGuid().ToString('N'))
    $migrations=Join-Path $workspace 'supabase/migrations'
    [void][IO.Directory]::CreateDirectory($migrations)
    Copy-Item -LiteralPath $source -Destination (Join-Path $migrations $filename)
    [IO.File]::WriteAllText((Join-Path $workspace 'supabase/config.toml'),"project_id='explicit_windows_lab'`n[db]`nport=5432`nshadow_port=54320`nmajor_version=17`n[db.seed]`nenabled=false`n")
    $files=@(Get-ChildItem -LiteralPath $migrations -File -Force)
    if ($files.Count -ne 1 -or $files[0].Name -cne $filename -or
        (Get-FileHash -LiteralPath $files[0].FullName -Algorithm SHA256).Hash.ToLowerInvariant() -cne $expectedHash) { throw 'isolated_plan_mismatch' }
    Import-Module (Join-Path $PSScriptRoot 'explicit-db-channel.psm1') -Force
    if ($Mode -eq 'check-only') {
        $null=New-ExplicitPlan $profile $workspace 'diagnostic'
        $answer=@{category='local_plan_ready';remoteEnabled=$false;cliExecuted=$false}
    } else {
        $stage='consent'
        if ($Mode -eq 'application' -and
            (Read-Host "Hash de laboratorio confirmado $expectedHash; escribe APLICAR") -cne 'APLICAR') { throw 'operator_cancelled' }
        $password=Read-ExplicitPassword
        $stage='local_cli'
        $answer=Invoke-ExplicitLocalCli $profile $workspace $Mode $password -ApplicationGuardsPassed:($Mode -eq 'application')
    }
}
catch { $answer=@{category='local_guard_or_execution_failed';stage=$stage;remoteEnabled=$false} }
finally {
    if ($password) { $password.Dispose() }
    if ($workspace -and (Test-Path -LiteralPath $workspace)) {
        $resolved=[IO.Path]::GetFullPath($workspace)
        if ((Split-Path -Parent $resolved) -ine $labRoot -or (Split-Path -Leaf $resolved) -notmatch '^work-[a-f0-9]{32}$') { throw 'cleanup_scope_invalid' }
        Remove-Item -LiteralPath $resolved -Recurse -Force
    }
}
$answer | ConvertTo-Json -Depth 5 -Compress
