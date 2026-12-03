#requires -Version 7.0
# Real PowerShell -> Node child only. No CLI, network, certificate read or SQL.
$ErrorActionPreference='Stop'
$repo=Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
Import-Module (Join-Path $repo 'scripts/explicit-process.psm1') -Force
$secret='SYNTHETIC_ENV_ONLY_'+[Guid]::NewGuid().ToString('N')
$key='sb_publishable_SYNTHETIC_ENV_ONLY'
$values=@{PGPASSWORD=$secret;F03_PUBLISHABLE_KEY=$key;PGSSLMODE='verify-full';PGSSLROOTCERT='C:/synthetic/public.crt';SUPABASE_TELEMETRY_DISABLED='1'}
$checks=0
function Assert-Child([bool]$value){if(-not $value){throw 'offline_child_environment_failed'};$script:checks++}
try{
    $digest=[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData([Text.Encoding]::UTF8.GetBytes($secret))).ToLowerInvariant()
    $inputJson=@{digest=$digest;caPath=$values.PGSSLROOTCERT}|ConvertTo-Json -Compress
    $node=(Get-Command node -CommandType Application).Source
    $result=Invoke-ExplicitChild $node @((Join-Path $repo 'tools/explicit-db-channel/environment-probe.mjs')) $values $repo $inputJson
    Assert-Child ($result.Code -eq 0)
    $row=$result.Out|ConvertFrom-Json
    foreach($name in @('passwordMatches','tlsFull','caMatches','telemetryDisabled','privilegedInputsAbsent')){Assert-Child ($row.$name -eq $true)}
    Assert-Child (-not ($result.Out+$result.Err).Contains($secret))
    Assert-Child (-not ($result.Out+$result.Err).Contains($key))
    @{category='passed_windows_child_environment';checks=$checks;cliExecuted=$false;sqlExecuted=$false;remoteExecuted=$false}|ConvertTo-Json -Compress
}finally{$values.Clear();$secret=$null;$key=$null;$result=$null;$inputJson=$null;$digest=$null}
