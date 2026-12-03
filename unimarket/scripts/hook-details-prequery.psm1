#requires -Version 7.0
# Independent read-only path. Imports only generic process transport.
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$script:Repo=Split-Path -Parent $PSScriptRoot
$script:CliHash='8a8c5c9f630881ac2dc943236e3aa905d7336bd0e4ed3a978bad08d3def8c7aa'
$script:SqlHash='4329ed40f0cefc601e0a402680e78b808744caaebfba4c1a706cb7eb8e2faedb'
Import-Module (Join-Path $PSScriptRoot 'explicit-process.psm1') -Force

function Get-HookDetailsPrequeryReadiness {
    $cli=Join-Path $script:Repo 'node_modules/@supabase/cli-windows-x64/bin/supabase.exe'
    $matches=(Test-Path -LiteralPath $cli -PathType Leaf) -and
        (Get-FileHash -LiteralPath $cli -Algorithm SHA256).Hash.ToLowerInvariant() -ceq $script:CliHash
    return @{category='hook_details_prequery_prepared';cliHashMatches=$matches;cliVersionPinned='3.4.0';
        fixedSelectSha256=$script:SqlHash;applicationEnabled=$false;remoteExecuted=$false;explicitConsentRequired=$true}
}

function New-HookDetailsPrequeryPlan {
    param([hashtable]$Connection,[string]$Workspace)
    $node=(Get-Command node -CommandType Application).Source
    $bridge=Join-Path $script:Repo 'tools/explicit-db-channel/prepare-hook-details-plan.mjs'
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

function Invoke-HookDetailsPrequery {
    [CmdletBinding()]
    param([Parameter(Mandatory)][hashtable]$Connection,[Parameter(Mandatory)][string]$Workspace,
          [Parameter(Mandatory)][Security.SecureString]$Password)
    $ready=Get-HookDetailsPrequeryReadiness
    if(-not $ready.cliHashMatches){throw 'cli_hash_mismatch'}
    if(-not [IO.Path]::IsPathFullyQualified($Connection.caPath) -or
       [IO.Path]::GetExtension($Connection.caPath) -cnotin @('.pem','.crt','.cer')){throw 'public_ca_required'}
    if((Get-FileHash -LiteralPath $Connection.caPath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $Connection.caSha256){throw 'ca_hash_mismatch'}
    $certificateText=[IO.File]::ReadAllText($Connection.caPath)
    if($certificateText -notmatch '-----BEGIN CERTIFICATE-----' -or $certificateText -match 'PRIVATE KEY'){throw 'public_ca_required'}
    $certificateText=$null
    $plan=New-HookDetailsPrequeryPlan $Connection $Workspace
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
            'role_default_catalog_authority','database_default_catalog_authority','server_alter_system_acl','parameter_context','explicit_parameter_set_acl','postgres_reload_conf_execute','settings','functions')
        if($rows.Count -ne 1 -or $rows[0].Count -ne $fields.Count -or $fields.Where({-not $rows[0].ContainsKey($_)}).Count -gt 0){throw 'hook_response_invalid'}
        $row=$rows[0]
        foreach($name in @('current_user','session_user')){if($row[$name] -cnotmatch '^[a-z_][a-z0-9_]{0,62}$'){throw 'hook_response_invalid'}}
        foreach($name in @('is_superuser','has_createrole','authenticator_exists','direct_admin_option','database_default_catalog_authority','server_alter_system_acl','postgres_reload_conf_execute')){
            if($row[$name] -isnot [bool]){throw 'hook_response_invalid'}
        }
        foreach($name in @('role_default_catalog_authority','explicit_parameter_set_acl')){
            if($null -ne $row[$name] -and $row[$name] -isnot [bool]){throw 'hook_response_invalid'}
        }
        if($null -ne $row.parameter_context -and $row.parameter_context -cnotin @('internal','postmaster','sighup','superuser-backend','backend','superuser','user')){throw 'hook_response_invalid'}
        # Validate every nested key/value; never forward arbitrary CLI output.
        function Test-SafeDetails($Value,[string]$Key='root',[int]$Depth=0){
            if($Depth -gt 10){throw 'hook_response_invalid'}
            if($null -eq $Value){return}
            if($Value -is [hashtable]){
                $allowed=@('scope','origin','hook_present','hook_name','value_understood','function_count','details','owner','acl_is_default','acl','grantee','privilege','grantable','api_permissions','role','role_exists','schema_usage','execute')
                foreach($k in $Value.Keys){if($k -cnotin $allowed){throw 'hook_response_invalid'};Test-SafeDetails $Value[$k] $k ($Depth+1)}
                return
            }
            if($Value -is [array]){if($Value.Count -gt 256){throw 'hook_response_invalid'};foreach($v in $Value){Test-SafeDetails $v $Key ($Depth+1)};return}
            if($Key -cin @('hook_present','value_understood','acl_is_default','grantable','role_exists','schema_usage','execute') -and $Value -is [bool]){return}
            if($Key -ceq 'function_count' -and ($Value -is [long] -or $Value -is [int]) -and $Value -ge 0 -and $Value -le 256){return}
            if($Value -isnot [string]){throw 'hook_response_invalid'}
            if($Key -ceq 'hook_name' -and $Value -cmatch '^[a-z_][a-z0-9_]*([.][a-z_][a-z0-9_]*)?$'){return}
            $values=@{
                scope=@('global','database','role','role_database','server_session_visible');
                origin=@('role_database_catalog','pg_settings_current_session');
                owner=@('postgres','supabase_admin','authenticator','anon','authenticated','service_role','unimarket_public_reader','other_role');
                grantee=@('PUBLIC','postgres','supabase_admin','authenticator','anon','authenticated','service_role','unimarket_public_reader','other_role');
                role=@('anon','authenticated','service_role');privilege=@('EXECUTE')
            }
            if($values.ContainsKey($Key) -and $Value -cin $values[$Key]){return}
            throw 'hook_response_invalid'
        }
        if($row.settings -isnot [array] -or $row.functions -isnot [array]){throw 'hook_response_invalid'}
        Test-SafeDetails $row.settings
        Test-SafeDetails $row.functions
        $row.category='hook_details_prequery_completed';$row.exitCode=0;$row.applicationEnabled=$false
        $row.runtime_configuration='no observable'
        $row.configuration_change_effective='pending_parameter_and_provider_verification'
        $row.postgrest_reload_authority='no observable'
        $row.hookInvoked=$false;$row.hookPreserved=$true
        return $row

    } finally {
        $environment.Clear();$plain=$null;$result=$null
        if($buffer -ne [IntPtr]::Zero){[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($buffer)}
    }
}
Export-ModuleMember -Function Get-HookDetailsPrequeryReadiness,New-HookDetailsPrequeryPlan,Invoke-HookDetailsPrequery
