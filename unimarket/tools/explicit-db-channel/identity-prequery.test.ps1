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
    Import-Module (Join-Path $repo 'scripts/identity-prequery.psm1') -Force
    $module=Get-Module identity-prequery
    Assert-Prequery (@(Get-Module -Name explicit-db-channel).Count -eq 0)
    $plan=New-IdentityPrequeryPlan $connection $root # Real Node builder; no CLI or socket.
    Assert-Prequery ($plan.args[1] -ceq 'query' -and $plan.args[5] -ceq '--read-only')
    Assert-Prequery (-not (Get-Command -Module identity-prequery).Name.Contains('Invoke-ExplicitLocalCli'))
    $secret='SYNTHETIC_PREQUERY_ONLY_!not-a-real-credential'
    $password=ConvertTo-SecureString $secret -AsPlainText -Force
    & $module {
        param($plan,$secret)
        $script:FakePlan=$plan;$script:FakeSecret=$secret;$script:CliCalls=0;$script:NodeCalls=0;$script:FakeExit=0;$script:SecretOutput=$false
        $script:FakeRow=@{current_user='postgres';session_user='postgres';version='17.12 (synthetic)';
            is_superuser=$false;view_trigger=$false;private_create=$true;private_usage=$true}
        function script:Invoke-ExplicitChild {
            param($Program,$Arguments,$Environment,$Workspace,$InputText,$TimeoutMs)
            if([IO.Path]::GetFileName($Program) -ceq 'supabase.exe'){
                $script:CliCalls++
                if($Arguments.Count -ne 8 -or $Arguments[1] -cne 'query' -or $Arguments[5] -cne '--read-only' -or
                   $InputText -cne $script:FakePlan.stdin -or $Environment.PGPASSWORD -cne $script:FakeSecret -or
                   ($Arguments -join ' ').Contains($script:FakeSecret)){throw 'forbidden_child_spec'}
                $out=if($script:SecretOutput){$script:FakeSecret}else{ConvertTo-Json -InputObject @($script:FakeRow) -Compress}
                return @{Code=$script:FakeExit;Out=$out;Err=$(if($script:FakeExit){'42501 permission denied'}else{''})}
            }
            $script:NodeCalls++
            return @{Code=0;Out=($script:FakePlan|ConvertTo-Json -Depth 8 -Compress);Err=''}
        }
        function script:Invoke-ExplicitLocalCli {throw 'application_path_reached'}
        function script:New-ExplicitPlan {throw 'application_path_reached'}
        function script:Copy-Item {throw 'copy_path_reached'}
    } $plan $secret
    $result=Invoke-IdentityPrequery $connection $root $password
    Assert-Prequery ($result.category -ceq 'identity_prequery_completed' -and $result.view_trigger -eq $false -and $result.applicationEnabled -eq $false)
    Assert-Prequery (-not ($result|ConvertTo-Json -Compress).Contains($secret))
    Assert-Prequery ((& $module {$script:CliCalls}) -eq 1)
    & $module {$script:FakeRow.view_trigger=$null;$script:FakeRow.private_create=$null;$script:FakeRow.private_usage=$null}
    $result=Invoke-IdentityPrequery $connection $root $password
    Assert-Prequery ($null -eq $result.view_trigger -and $null -eq $result.private_create)
    & $module {$script:FakeRow.current_user='supabase_read_only_user';$script:FakeRow.session_user='supabase_read_only_user'}
    $result=Invoke-IdentityPrequery $connection $root $password
    Assert-Prequery ($result.identityMatchesExpected -eq $false -and $result.current_user -ceq 'supabase_read_only_user')
    & $module {$script:FakeExit=1}
    $result=Invoke-IdentityPrequery $connection $root $password
    Assert-Prequery ($result.category -ceq 'permissions' -and $result.exitCode -eq 1)
    & $module {$script:FakeExit=0;$script:SecretOutput=$true}
    $blocked=$false
    try{$null=Invoke-IdentityPrequery $connection $root $password}catch{$blocked=$_.Exception.Message -ceq 'secret_detected'}
    Assert-Prequery $blocked
    & $module {$script:SecretOutput=$false}
    $calls=& $module {$script:CliCalls}
    & $module {$script:FakePlan.args[1]='push'}
    $blocked=$false
    try{$null=Invoke-IdentityPrequery $connection $root $password}catch{$blocked=$_.Exception.Message -ceq 'identity_plan_rejected'}
    Assert-Prequery ($blocked -and (& $module {$script:CliCalls}) -eq $calls)
    & $module {$script:FakePlan.args[1]='query';$script:OriginalTarget=$script:FakePlan.args[2];$script:FakePlan.args[2]='--remote=postgresql://postgres@other.invalid:5432/postgres'}
    $blocked=$false
    try{$null=Invoke-IdentityPrequery $connection $root $password}catch{$blocked=$_.Exception.Message -ceq 'identity_plan_rejected'}
    Assert-Prequery ($blocked -and (& $module {$script:CliCalls}) -eq $calls)
    & $module {$script:FakePlan.args[2]=$script:OriginalTarget;$script:FakePlan.env['PGSERVICE']='unapproved'}
    $blocked=$false
    try{$null=Invoke-IdentityPrequery $connection $root $password}catch{$blocked=$_.Exception.Message -ceq 'identity_plan_rejected'}
    Assert-Prequery ($blocked -and (& $module {$script:CliCalls}) -eq $calls)
    & $module {$script:FakePlan.env.Remove('PGSERVICE');$script:FakePlan.args[5]='--read-only=false'}
    $blocked=$false
    try{$null=Invoke-IdentityPrequery $connection $root $password}catch{$blocked=$_.Exception.Message -ceq 'identity_plan_rejected'}
    Assert-Prequery ($blocked -and (& $module {$script:CliCalls}) -eq $calls)
    & $module {$script:FakePlan.args[5]='--read-only';$script:FakePlan.args+= '--yes'}
    $blocked=$false
    try{$null=Invoke-IdentityPrequery $connection $root $password}catch{$blocked=$_.Exception.Message -ceq 'identity_plan_rejected'}
    Assert-Prequery ($blocked -and (& $module {$script:CliCalls}) -eq $calls)
    & $module {$script:FakePlan.args=@($script:FakePlan.args[0..7])}
    & $module {$script:FakePlan.args[1]='query';$script:FakePlan.stdin='select 2;'}
    $blocked=$false
    try{$null=Invoke-IdentityPrequery $connection $root $password}catch{$blocked=$_.Exception.Message -ceq 'identity_plan_rejected'}
    Assert-Prequery ($blocked -and (& $module {$script:CliCalls}) -eq $calls)
    $blocked=$false
    try{$null=Invoke-IdentityPrequery $connection $root $password -Mode application}catch{$blocked=$true}
    Assert-Prequery ($blocked -and (& $module {$script:CliCalls}) -eq $calls)
    # Separate script default/check-only doesn't call the fake CLI or ask for a password.
    $ready=& (Join-Path $repo 'scripts/prequery-identity-manual.ps1') -CheckOnly | ConvertFrom-Json
    Assert-Prequery ($ready.remoteExecuted -eq $false -and $ready.applicationEnabled -eq $false -and $ready.cliHashMatches)
    $unsupported=& (Join-Path $repo 'scripts/prequery-identity-manual.ps1') -Mode application | ConvertFrom-Json
    Assert-Prequery ($unsupported.category -ceq 'unsupported_arguments')
    Assert-Prequery (@(Get-ChildItem -LiteralPath $root -Filter '*.sql' -Recurse).Count -eq 0)
    @{status='passed_identity_prequery_offline';checks=$checks;cliExecuted=$false;remoteExecuted=$false;applicationReached=$false}|ConvertTo-Json -Compress
}finally{
    if($password){$password.Dispose()}
    if($module){Remove-Module identity-prequery -ErrorAction SilentlyContinue}
    $target=[IO.Path]::GetFullPath($root)
    if((Split-Path -Parent $target).TrimEnd('\','/') -ine ([IO.Path]::GetFullPath([IO.Path]::GetTempPath())).TrimEnd('\','/') -or
       (Split-Path -Leaf $target) -notmatch '^unimarket-prequery-test-[a-f0-9]{32}$'){throw 'cleanup_scope_invalid'}
    Remove-Item -LiteralPath $target -Recurse -Force
}
