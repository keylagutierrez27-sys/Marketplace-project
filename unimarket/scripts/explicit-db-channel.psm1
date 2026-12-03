#requires -Version 7.0
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$script:Repo = Split-Path -Parent $PSScriptRoot
$script:CliHash = '8a8c5c9f630881ac2dc943236e3aa905d7336bd0e4ed3a978bad08d3def8c7aa'

function Read-ExplicitPassword { Read-Host 'Contrasena PostgreSQL (entrada oculta)' -AsSecureString }

Import-Module (Join-Path $PSScriptRoot 'explicit-process.psm1') -Force

function New-ExplicitPlan {
    param([hashtable]$Profile,[string]$Workspace,[ValidateSet('diagnostic','application')][string]$Mode)
    $node=(Get-Command node -CommandType Application).Source
    $bridge=Join-Path $script:Repo 'tools/explicit-db-channel/prepare-plan.mjs'
    $inputJson=@{profile=$Profile; workspace=$Workspace; mode=$Mode} | ConvertTo-Json -Depth 5 -Compress
    $result=Invoke-ExplicitChild $node @($bridge) @{'SUPABASE_TELEMETRY_DISABLED'='1'} $Workspace $inputJson
    if ($result.Code -ne 0) { throw 'profile_rejected' }
    $plan=$result.Out | ConvertFrom-Json -AsHashtable
    if ($plan.remoteEnabled -ne $false -or $plan.cliVersion -cne '3.4.0' -or $plan.cliSha256 -cne $script:CliHash) { throw 'plan_invalid' }
    return $plan
}

function Invoke-ExplicitLocalCli {
    param([hashtable]$Profile,[string]$Workspace,[ValidateSet('diagnostic','application')][string]$Mode,
          [Security.SecureString]$Password,[switch]$ApplicationGuardsPassed)
    if ($Profile.target -cne 'local-lab' -or $Profile.projectRef -cne '' -or
        $Profile.host -cnotin @('localhost','127.0.0.1')) { throw 'remote_operation_disabled' }
    if ($Mode -eq 'application' -and -not $ApplicationGuardsPassed) { throw 'application_guards_required' }
    $resolved=[IO.Path]::GetFullPath($Workspace)
    $labDirectory=Split-Path -Parent $resolved
    if ((Split-Path -Leaf $resolved) -notmatch '^work-[a-f0-9]{32}$' -or
        (Split-Path -Leaf $labDirectory) -notmatch '^unimarket-explicit-windows-[a-f0-9]{32}$' -or
        (Split-Path -Parent $labDirectory).TrimEnd('\','/') -ine ([IO.Path]::GetFullPath([IO.Path]::GetTempPath())).TrimEnd('\','/')) { throw 'workspace_scope_invalid' }
    $migrationFiles=@(Get-ChildItem -LiteralPath (Join-Path $Workspace 'supabase/migrations') -File -Force)
    $labSql="CREATE TABLE public.explicit_channel_lab_marker (id integer PRIMARY KEY);`n"
    $labHash=[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData([Text.Encoding]::UTF8.GetBytes($labSql))).ToLowerInvariant()
    if ($migrationFiles.Count -ne 1 -or $migrationFiles[0].Name -cne '20000101000000_lab_only.sql' -or
        (Get-FileHash -LiteralPath $migrationFiles[0].FullName -Algorithm SHA256).Hash.ToLowerInvariant() -cne $labHash) { throw 'isolated_plan_mismatch' }
    $cli=Join-Path $script:Repo 'node_modules/@supabase/cli-windows-x64/bin/supabase.exe'
    if ((Get-FileHash -LiteralPath $cli -Algorithm SHA256).Hash.ToLowerInvariant() -cne $script:CliHash) { throw 'cli_hash_mismatch' }
    if ((Get-FileHash -LiteralPath $Profile.caPath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $Profile.caSha256) { throw 'ca_hash_mismatch' }
    $plan=New-ExplicitPlan $Profile $Workspace $Mode
    $environment=@{}; $buffer=[IntPtr]::Zero; $plain=$null; $result=$null
    try {
        foreach ($name in $plan.env.Keys) { $environment[$name]=[string]$plan.env[$name] }
        $buffer=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($Password)
        $plain=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($buffer)
        if ([string]::IsNullOrWhiteSpace($plain) -or $plain.Contains("`n") -or $plain.Contains("`r")) { throw 'password_invalid' }
        if (($plan | ConvertTo-Json -Depth 8 -Compress).Contains($plain)) { throw 'secret_in_public_plan' }
        $environment['PGPASSWORD']=$plain
        $arguments=@($plan.args)
        if ($Mode -eq 'application') { $arguments+='--yes' } # Only caller's guarded local migration.
        $result=Invoke-ExplicitChild $cli $arguments $environment $Workspace $plan.stdin $plan.timeoutMs
        if ($result.Out.Contains($plain) -or $result.Err.Contains($plain) -or
            $result.Out.Contains([Uri]::EscapeDataString($plain)) -or $result.Err.Contains([Uri]::EscapeDataString($plain))) { throw 'secret_in_child_output' }
        $category='success'
        if ($result.Code -ne 0) {
            $category='execution_failed'; $text=$result.Out+"`n"+$result.Err
            if ($text -match 'expired|CERT_HAS_EXPIRED') { $category='tls_expired' }
            elseif ($text -match 'altname|hostname|does not match|IP address mismatch') { $category='tls_hostname' }
            elseif ($text -match 'certificate|issuer|trusted CA|self.signed') { $category='tls_ca_or_certificate' }
            elseif ($text -match '28P01|password authentication failed|invalid database password') { $category='password_rejected' }
            $text=$null
        }
        $identity=$null
        if ($Mode -eq 'diagnostic' -and $result.Code -eq 0) {
            $rows=@($result.Out | ConvertFrom-Json)
            if ($rows.Count -ne 1 -or $rows[0].current_user -cne 'postgres' -or $rows[0].session_user -cne 'postgres' -or
                $rows[0].version -notmatch '^17\.12(?:\D|$)') { throw 'identity_unexpected' }
            $identity=@{current_user='postgres';session_user='postgres';version='17.12'}
        }
        foreach ($file in Get-ChildItem -LiteralPath $Workspace -File -Recurse -Force) {
            $content=[IO.File]::ReadAllText($file.FullName)
            if ($content.Contains($plain) -or $content.Contains([Uri]::EscapeDataString($plain))) { throw 'secret_in_child_file' }
        }
        return @{category=$category;exitCode=$result.Code;identity=$identity;remoteEnabled=$false;
                 secretAbsentFromArgumentsAndOutput=$true;isolatedMigrationVerified=[bool]$ApplicationGuardsPassed}
    } finally {
        $environment.Clear(); $plain=$null; $result=$null
        if ($buffer -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($buffer) }
    }
}
Export-ModuleMember -Function Read-ExplicitPassword,New-ExplicitPlan,Invoke-ExplicitLocalCli
