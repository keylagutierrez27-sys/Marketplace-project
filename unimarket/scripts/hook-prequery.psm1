#requires -Version 7.0
# Independent read-only path. Imports only generic process transport.
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$script:Repo=Split-Path -Parent $PSScriptRoot
$script:CliHash='8a8c5c9f630881ac2dc943236e3aa905d7336bd0e4ed3a978bad08d3def8c7aa'
$script:SqlHash='05a0da0fb74f1a85cffcdf8d3f97588bfb75f95a033d7d6d9d4bcd801bdd009b'
Import-Module (Join-Path $PSScriptRoot 'explicit-process.psm1') -Force

function Get-HookPrequeryReadiness {
    $cli=Join-Path $script:Repo 'node_modules/@supabase/cli-windows-x64/bin/supabase.exe'
    $matches=(Test-Path -LiteralPath $cli -PathType Leaf) -and
        (Get-FileHash -LiteralPath $cli -Algorithm SHA256).Hash.ToLowerInvariant() -ceq $script:CliHash
    return @{category='hook_prequery_prepared';cliHashMatches=$matches;cliVersionPinned='3.4.0';
        fixedSelectSha256=$script:SqlHash;applicationEnabled=$false;remoteExecuted=$false;explicitConsentRequired=$true}
}

function New-HookPrequeryPlan {
    param([hashtable]$Connection,[string]$Workspace)
    $node=(Get-Command node -CommandType Application).Source
    $bridge=Join-Path $script:Repo 'tools/explicit-db-channel/prepare-hook-plan.mjs'
    $inputJson=@{profile=$Connection;workspace=$Workspace}|ConvertTo-Json -Depth 5 -Compress
    $result=Invoke-ExplicitChild $node @($bridge) @{'SUPABASE_TELEMETRY_DISABLED'='1'} $Workspace $inputJson
    if($result.Code -ne 0){throw 'hook_plan_rejected'}
    $plan=$result.Out|ConvertFrom-Json -AsHashtable
    $a=@($plan.args)
    if($a.Count -ne 8 -or $a[0] -cne 'db' -or $a[1] -cne 'query' -or
       -not $a[2].StartsWith('--remote=postgresql://postgres@') -or $a[3] -cne '--workdir' -or
       $a[4] -cne $Workspace -or $a[5] -cne '--read-only' -or $a[6] -cne '--output-format' -or $a[7] -cne 'json' -or
       $plan.cliVersion -cne '3.4.0' -or $plan.cliSha256 -cne $script:CliHash){throw 'hook_plan_rejected'}
    $destination=[Uri]$plan.url
    if($a[2] -cne "--remote=$($plan.url)" -or $destination.Scheme -cne 'postgresql' -or
       $destination.UserInfo -cne 'postgres' -or $destination.Host -cne $Connection.host -or
       $destination.Port -ne $Connection.port -or $destination.AbsolutePath -cne '/postgres' -or $destination.Fragment){throw 'hook_plan_rejected'}
    $parameters=@{}
    foreach($pair in $destination.Query.TrimStart('?').Split('&')){
        $parts=$pair.Split('=',2);$key=[Uri]::UnescapeDataString($parts[0].Replace('+',' '));$value=if($parts.Count -eq 2){[Uri]::UnescapeDataString($parts[1].Replace('+',' '))}else{''}
        if($parameters.ContainsKey($key)){throw 'hook_plan_rejected'};$parameters[$key]=$value
    }
    if($parameters.Count -ne 3 -or $parameters.sslmode -cne 'verify-full' -or
       $parameters.sslrootcert -cne $Connection.caPath -or $parameters.passfile -cne ''){throw 'hook_plan_rejected'}
    $hash=[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData([Text.Encoding]::UTF8.GetBytes($plan.stdin))).ToLowerInvariant()
    if($hash -cne $script:SqlHash -or $plan.env.Count -ne 4 -or
       $plan.env.PGSSLMODE -cne 'verify-full' -or $plan.env.PGSSLROOTCERT -cne $Connection.caPath -or
       $plan.env.SUPABASE_TELEMETRY_DISABLED -cne '1' -or $plan.env.UNIMARKET_TARGET -cne $Connection.target){throw 'hook_plan_rejected'}
    return $plan
}

function Invoke-HookPrequery {
    [CmdletBinding()]
    param([Parameter(Mandatory)][hashtable]$Connection,[Parameter(Mandatory)][string]$Workspace,
          [Parameter(Mandatory)][Security.SecureString]$Password)
    $ready=Get-HookPrequeryReadiness
    if(-not $ready.cliHashMatches){throw 'cli_hash_mismatch'}
    if(-not [IO.Path]::IsPathFullyQualified($Connection.caPath) -or
       [IO.Path]::GetExtension($Connection.caPath) -cnotin @('.pem','.crt','.cer')){throw 'public_ca_required'}
    if((Get-FileHash -LiteralPath $Connection.caPath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $Connection.caSha256){throw 'ca_hash_mismatch'}
    $certificateText=[IO.File]::ReadAllText($Connection.caPath)
    if($certificateText -notmatch '-----BEGIN CERTIFICATE-----' -or $certificateText -match 'PRIVATE KEY'){throw 'public_ca_required'}
    $certificateText=$null
    $plan=New-HookPrequeryPlan $Connection $Workspace
    $cli=Join-Path $script:Repo 'node_modules/@supabase/cli-windows-x64/bin/supabase.exe'
    $environment=@{};$buffer=[IntPtr]::Zero;$plain=$null;$result=$null
    try {
        foreach($name in $plan.env.Keys){$environment[$name]=[string]$plan.env[$name]}
        $buffer=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($Password)
        $plain=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($buffer)
        if([string]::IsNullOrWhiteSpace($plain) -or $plain.Contains("`n") -or $plain.Contains("`r")){throw 'password_invalid'}
        if(($plan|ConvertTo-Json -Depth 6 -Compress).Contains($plain)){throw 'secret_detected'}
        $environment['PGPASSWORD']=$plain
        # Exactly one CLI invocation, fixed command/SELECT; no retry or alternate target.
        $result=Invoke-ExplicitChild $cli @($plan.args) $environment $Workspace $plan.stdin $plan.timeoutMs
        if($result.Out.Contains($plain) -or $result.Err.Contains($plain) -or
           $result.Out.Contains([Uri]::EscapeDataString($plain)) -or $result.Err.Contains([Uri]::EscapeDataString($plain))){throw 'secret_detected'}
        foreach($file in Get-ChildItem -LiteralPath $Workspace -File -Recurse -Force){
            $content=[IO.File]::ReadAllText($file.FullName)
            if($content.Contains($plain) -or $content.Contains([Uri]::EscapeDataString($plain))){throw 'secret_detected'}
        }
        if($result.Code -ne 0){
            $category='prequery_failed';$text=$result.Out+"`n"+$result.Err
            if($text -match 'expired|CERT_HAS_EXPIRED'){$category='tls_expired'}
            elseif($text -match 'altname|hostname|does not match'){$category='tls_hostname'}
            elseif($text -match 'certificate|issuer|trusted CA'){$category='tls_ca_or_certificate'}
            elseif($text -match '28P01|password authentication failed'){$category='authentication'}
            elseif($text -match '42501|permission denied'){$category='permissions'}
            $text=$null
            return @{category=$category;exitCode=$result.Code;applicationEnabled=$false}
        }
        $rows=@($result.Out|ConvertFrom-Json -AsHashtable)
        $fields=@('current_user','session_user','is_superuser','has_createrole','authenticator_exists','direct_admin_option',
            'catalog_role_setting_authority','registered_parameter_context','settings','effective_catalog_scope')
        if($rows.Count -ne 1 -or $rows[0].Count -ne $fields.Count -or $fields.Where({-not $rows[0].ContainsKey($_)}).Count -gt 0){throw 'hook_response_invalid'}
        $row=$rows[0]
        foreach($name in @('current_user','session_user')){if($row[$name] -cnotmatch '^[a-z_][a-z0-9_]{0,62}$'){throw 'hook_response_invalid'}}
        foreach($name in @('is_superuser','has_createrole','authenticator_exists','direct_admin_option')){
            if($row[$name] -isnot [bool]){throw 'hook_response_invalid'}
        }
        if($null -ne $row.catalog_role_setting_authority -and $row.catalog_role_setting_authority -isnot [bool]){throw 'hook_response_invalid'}
        if($null -ne $row.registered_parameter_context -and $row.registered_parameter_context -cnotin @('internal','postmaster','sighup','superuser-backend','backend','superuser','user')){throw 'hook_response_invalid'}
        $scopes=@('global','database','role','role_database')
        if($null -ne $row.effective_catalog_scope -and $row.effective_catalog_scope -cnotin $scopes){throw 'hook_response_invalid'}
        $settings=@();$seen=@{}
        foreach($entry in @($row.settings)){
            if($entry -isnot [hashtable] -or $entry.Count -ne 4 -or $entry.scope -cnotin $scopes -or $seen.ContainsKey($entry.scope) -or
               $entry.hook_present -isnot [bool] -or $entry.value_understood -isnot [bool]){throw 'hook_response_invalid'}
            if($null -ne $entry.hook_function -and $entry.hook_function -cnotmatch '^[a-z_][a-z0-9_]*([.][a-z_][a-z0-9_]*)?$'){throw 'hook_response_invalid'}
            $seen[$entry.scope]=$true
            $settings+=@{scope=$entry.scope;hook_present=$entry.hook_present;hook_function=$entry.hook_function;value_understood=$entry.value_understood}
        }
        if($settings.Count -gt 4){throw 'hook_response_invalid'}
        return @{category='hook_prequery_completed';exitCode=0;current_user=$row.current_user;session_user=$row.session_user;
            is_superuser=$row.is_superuser;has_createrole=$row.has_createrole;authenticator_exists=$row.authenticator_exists;
            direct_admin_option=$row.direct_admin_option;catalog_role_setting_authority=$row.catalog_role_setting_authority;
            registered_parameter_context=$row.registered_parameter_context;settings=@($settings);effective_catalog_scope=$row.effective_catalog_scope;
            authorityConfirmation='catalog_only_no_change_attempted';runtimeHookConfirmation='pending_postgrest_configuration_review';
            hookPreserved=$true;applicationEnabled=$false}

    } finally {
        $environment.Clear();$plain=$null;$result=$null
        if($buffer -ne [IntPtr]::Zero){[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($buffer)}
    }
}
Export-ModuleMember -Function Get-HookPrequeryReadiness,New-HookPrequeryPlan,Invoke-HookPrequery
