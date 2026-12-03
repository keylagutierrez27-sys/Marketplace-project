#requires -Version 7.0
$ErrorActionPreference='Stop'
$repo=Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$root=Join-Path ([IO.Path]::GetTempPath()) ('unimarket-prequery-test-'+[Guid]::NewGuid().ToString('N'))
[void][IO.Directory]::CreateDirectory($root)
$password=$null;$module=$null;$checks=0
function Assert-Prequery([bool]$Value){if(-not $Value){throw 'prequery_offline_assertion_failed'};$script:checks++}
try{
    $ca=Join-Path $root 'public ca+test.pem'
    [IO.File]::WriteAllText($ca,"-----BEGIN CERTIFICATE-----`nSYNTHETIC PUBLIC CA TEST DOUBLE`n-----END CERTIFICATE-----")
    $connection=@{target='development';projectRef=('a'*20);host=('db.'+('a'*20)+'.supabase.co');port=5432;
        database='postgres';user='postgres';tlsMode='verify-full';caPath=$ca;caSha256=(Get-FileHash -LiteralPath $ca -Algorithm SHA256).Hash.ToLowerInvariant()}
    Import-Module (Join-Path $repo 'scripts/hook-details-prequery.psm1') -Force
    $module=Get-Module hook-details-prequery
    Assert-Prequery (@(Get-Module -Name explicit-db-channel).Count -eq 0)
    $plan=New-HookDetailsPrequeryPlan $connection $root # Real Node builder; no CLI or socket.
    Assert-Prequery ($plan.args[1] -ceq 'query' -and $plan.args[5] -ceq '--read-only')
    Assert-Prequery (-not (Get-Command -Module hook-details-prequery).Name.Contains('Invoke-ExplicitLocalCli'))
    $secret='SYNTHETIC_PREQUERY_ONLY_!not-a-real-credential'
    $password=ConvertTo-SecureString $secret -AsPlainText -Force
    & $module {
        param($plan,$secret)
        $script:FakePlan=$plan;$script:FakeSecret=$secret;$script:CliCalls=0;$script:NodeCalls=0;$script:FakeExit=0;$script:SecretOutput=$false
        $script:FakeRow=@{current_user='postgres';session_user='postgres';is_superuser=$false;has_createrole=$true;
            authenticator_exists=$true;direct_admin_option=$true;role_default_catalog_authority=$true;
            database_default_catalog_authority=$false;server_alter_system_acl=$false;parameter_context=$null;explicit_parameter_set_acl=$null;postgres_reload_conf_execute=$false;settings=@();functions=@()}
        function script:Invoke-ExplicitChild {
            param($Program,$Arguments,$Environment,$Workspace,$InputText,$TimeoutMs)
            if([IO.Path]::GetFileName($Program) -ceq 'supabase.exe'){
                $script:CliCalls++
                if($Arguments.Count -ne 8 -or $Arguments[1] -cne 'query' -or $Arguments[5] -cne '--read-only' -or
                   $InputText -cne $script:FakePlan.stdin -or $Environment.PGPASSWORD -cne $script:FakeSecret -or
                   ($Arguments -join ' ').Contains($script:FakeSecret)){throw 'forbidden_child_spec'}
                $out=if($script:SecretOutput){$script:FakeSecret}else{ConvertTo-Json -InputObject @($script:FakeRow) -Depth 8 -Compress}
                return @{Code=$script:FakeExit;Out=$out;Err=$(if($script:FakeExit){'42501 permission denied'}else{''})}
            }
            $script:NodeCalls++
            return @{Code=0;Out=($script:FakePlan|ConvertTo-Json -Depth 8 -Compress);Err=''}
        }
        function script:Invoke-ExplicitLocalCli {throw 'application_path_reached'}
        function script:New-ExplicitPlan {throw 'application_path_reached'}
        function script:Copy-Item {throw 'copy_path_reached'}
    } $plan $secret
    $result=Invoke-HookDetailsPrequery $connection $root $password
    Assert-Prequery ($result.category -ceq 'hook_details_prequery_completed' -and $result.applicationEnabled -eq $false -and $result.runtime_configuration -ceq 'no observable')
    Assert-Prequery (-not ($result|ConvertTo-Json -Depth 12 -Compress).Contains($secret))
    Assert-Prequery ((& $module {$script:CliCalls}) -eq 1)
    & $module {
      $script:FakeRow.settings=@(@{scope='role';origin='role_database_catalog';hook_present=$true;hook_name='synthetic.prior_hook';value_understood=$true})
      $script:FakeRow.functions=@(@{hook_name='synthetic.prior_hook';function_count=1;details=@(@{owner='postgres';acl_is_default=$false;
         acl=@(@{grantee='PUBLIC';privilege='EXECUTE';grantable=$false});api_permissions=@(@{role='anon';role_exists=$true;schema_usage=$true;execute=$true})})})
    }
    $result=Invoke-HookDetailsPrequery $connection $root $password
    Assert-Prequery ($result.functions[0].details[0].api_permissions[0].execute -eq $true)
    & $module {$script:FakeRow.functions[0].details[0].owner='https://private.invalid/secret'}
    $blocked=$false
    try{$null=Invoke-HookDetailsPrequery $connection $root $password}catch{$blocked=$_.Exception.Message -ceq 'hook_response_invalid'}
    Assert-Prequery $blocked
    & $module {$script:FakeRow.settings=@();$script:FakeRow.functions=@()}
    & $module {$script:FakeExit=1}
    $result=Invoke-HookDetailsPrequery $connection $root $password
    Assert-Prequery ($result.category -ceq 'permissions' -and $result.exitCode -eq 1)
    & $module {$script:FakeExit=0;$script:SecretOutput=$true}
    $blocked=$false
    try{$null=Invoke-HookDetailsPrequery $connection $root $password}catch{$blocked=$_.Exception.Message -ceq 'secret_detected'}
    Assert-Prequery $blocked
    & $module {$script:SecretOutput=$false}
    $calls=& $module {$script:CliCalls}
    & $module {$script:FakePlan.args[1]='push'}
    $blocked=$false
    try{$null=Invoke-HookDetailsPrequery $connection $root $password}catch{$blocked=$_.Exception.Message -ceq 'hook_plan_rejected'}
    Assert-Prequery ($blocked -and (& $module {$script:CliCalls}) -eq $calls)
    & $module {$script:FakePlan.args[1]='query';$script:OriginalTarget=$script:FakePlan.args[2];$script:FakePlan.args[2]='--remote=postgresql://postgres@other.invalid:5432/postgres'}
    $blocked=$false
    try{$null=Invoke-HookDetailsPrequery $connection $root $password}catch{$blocked=$_.Exception.Message -ceq 'hook_plan_rejected'}
    Assert-Prequery ($blocked -and (& $module {$script:CliCalls}) -eq $calls)
    & $module {$script:FakePlan.args[2]=$script:OriginalTarget;$script:FakePlan.env['PGSERVICE']='unapproved'}
    $blocked=$false
    try{$null=Invoke-HookDetailsPrequery $connection $root $password}catch{$blocked=$_.Exception.Message -ceq 'hook_plan_rejected'}
    Assert-Prequery ($blocked -and (& $module {$script:CliCalls}) -eq $calls)
    & $module {$script:FakePlan.env.Remove('PGSERVICE');$script:FakePlan.args[5]='--read-only=false'}
    $blocked=$false
    try{$null=Invoke-HookDetailsPrequery $connection $root $password}catch{$blocked=$_.Exception.Message -ceq 'hook_plan_rejected'}
    Assert-Prequery ($blocked -and (& $module {$script:CliCalls}) -eq $calls)
    & $module {$script:FakePlan.args[5]='--read-only';$script:FakePlan.args+= '--yes'}
    $blocked=$false
    try{$null=Invoke-HookDetailsPrequery $connection $root $password}catch{$blocked=$_.Exception.Message -ceq 'hook_plan_rejected'}
    Assert-Prequery ($blocked -and (& $module {$script:CliCalls}) -eq $calls)
    & $module {$script:FakePlan.args=@($script:FakePlan.args[0..7])}
    & $module {$script:FakePlan.args[1]='query';$script:FakePlan.stdin='select 2;'}
    $blocked=$false
    try{$null=Invoke-HookDetailsPrequery $connection $root $password}catch{$blocked=$_.Exception.Message -ceq 'hook_plan_rejected'}
    Assert-Prequery ($blocked -and (& $module {$script:CliCalls}) -eq $calls)
    $blocked=$false
    try{$null=Invoke-HookDetailsPrequery $connection $root $password -Mode application}catch{$blocked=$true}
    Assert-Prequery ($blocked -and (& $module {$script:CliCalls}) -eq $calls)
    # Separate script default/check-only doesn't call the fake CLI or ask for a password.
    $ready=& (Join-Path $repo 'scripts/prequery-hook-details-manual.ps1') -CheckOnly | ConvertFrom-Json
    Assert-Prequery ($ready.remoteExecuted -eq $false -and $ready.applicationEnabled -eq $false -and $ready.cliHashMatches)
    $unsupported=& (Join-Path $repo 'scripts/prequery-hook-details-manual.ps1') -Mode application | ConvertFrom-Json
    Assert-Prequery ($unsupported.category -ceq 'unsupported_arguments')
    Assert-Prequery (@(Get-ChildItem -LiteralPath $root -Filter '*.sql' -Recurse).Count -eq 0)
    @{status='passed_hook_details_prequery_offline';checks=$checks;cliExecuted=$false;remoteExecuted=$false;applicationReached=$false}|ConvertTo-Json -Compress
}finally{
    if($password){$password.Dispose()}
    if($module){Remove-Module hook-details-prequery -ErrorAction SilentlyContinue}
    $target=[IO.Path]::GetFullPath($root)
    if((Split-Path -Parent $target).TrimEnd('\','/') -ine ([IO.Path]::GetFullPath([IO.Path]::GetTempPath())).TrimEnd('\','/') -or
       (Split-Path -Leaf $target) -notmatch '^unimarket-prequery-test-[a-f0-9]{32}$'){throw 'cleanup_scope_invalid'}
    Remove-Item -LiteralPath $target -Recurse -Force
}
