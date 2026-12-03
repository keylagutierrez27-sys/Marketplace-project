#requires -Version 7.0
param([switch]$OfflineOnly)
$ErrorActionPreference='Stop'
if (-not $IsWindows) { throw 'windows_required' }
$repo=Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$root=Join-Path ([IO.Path]::GetTempPath()) ('unimarket-explicit-windows-'+[Guid]::NewGuid().ToString('N'))
[void][IO.Directory]::CreateDirectory($root)
$report=@{status='stopped';powershell=$PSVersionTable.PSVersion.ToString();platform='windows';cases=@();
    cliVersionPinned='3.4.0';cliSha256Pinned='8a8c5c9f630881ac2dc943236e3aa905d7336bd0e4ed3a978bad08d3def8c7aa';
    remoteEnabled=$false;fixturesRemoved=$true;temporaryFilesRemoved=$false;F03='failed';runState='blocked';T034='pending'}
$fixture=$null; $stage='prepare'; $global:LabSecret='windows-synthetic-'+[Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(20)).ToLowerInvariant()
$global:HiddenPrompts=0; $global:ConsentPrompts=0
$global:LabConsent='APLICAR'
function global:Read-Host {
    param([string]$Prompt,[switch]$AsSecureString)
    if ($AsSecureString) {
        $global:HiddenPrompts++
        return ConvertTo-SecureString $global:LabSecret -AsPlainText -Force
    }
    $global:ConsentPrompts++
    return $global:LabConsent
}
function Assert-Lab([bool]$Value,[string]$Category) { if (-not $Value) { throw $Category } }
function Read-FixtureLine($Process) {
    $task=$Process.StandardOutput.ReadLineAsync()
    if (-not $task.Wait(45000)) { throw 'fixture_timeout' }
    if (-not $task.Result) { throw 'fixture_closed' }
    return $task.Result | ConvertFrom-Json -AsHashtable
}
function Send-Fixture($Process,[string]$Operation) {
    $Process.StandardInput.WriteLine((@{op=$Operation}|ConvertTo-Json -Compress))
    return Read-FixtureLine $Process
}
function Start-Fixture([string]$Variant) {
    $pathInfo=[Diagnostics.ProcessStartInfo]::new()
    $pathInfo.FileName='wsl.exe';$pathInfo.UseShellExecute=$false;$pathInfo.CreateNoWindow=$true
    $pathInfo.RedirectStandardOutput=$true;$pathInfo.RedirectStandardError=$true
    foreach($arg in @('-d','Ubuntu','-u','root','--exec','wslpath','-u',$root)) { $pathInfo.ArgumentList.Add($arg) }
    $pathProcess=[Diagnostics.Process]::Start($pathInfo)
    $linuxRoot=$pathProcess.StandardOutput.ReadToEnd().Trim();$null=$pathProcess.StandardError.ReadToEnd();$pathProcess.WaitForExit()
    Assert-Lab ($pathProcess.ExitCode -eq 0 -and $linuxRoot.StartsWith('/mnt/')) 'wsl_path_failed'
    $pathProcess.Dispose()
    $info=[Diagnostics.ProcessStartInfo]::new()
    $info.FileName='wsl.exe';$info.UseShellExecute=$false;$info.CreateNoWindow=$true
    $info.RedirectStandardInput=$true;$info.RedirectStandardOutput=$true;$info.RedirectStandardError=$true
    $info.Environment.Clear()
    foreach($name in @('PATH','SystemRoot','WINDIR','ComSpec','PATHEXT')) {
        $value=[Environment]::GetEnvironmentVariable($name,'Process');if($value){$info.Environment[$name]=$value}
    }
    foreach($arg in @('-d','Ubuntu','-u','root','--exec','python3','-B',
        '/mnt/e/UniMarket/tools/explicit-db-channel/windows_lab_server.py','--certificate-dir',$linuxRoot,'--variant',$Variant)) { $info.ArgumentList.Add($arg) }
    $process=[Diagnostics.Process]::new();$process.StartInfo=$info
    $null=$process.Start();$null=$process.StandardError.ReadToEndAsync()
    # Synthetic bootstrap only, not CLI input or a credential file.
    $process.StandardInput.WriteLine((@{syntheticPassword=$global:LabSecret}|ConvertTo-Json -Compress))
    $ready=Read-FixtureLine $process
    Assert-Lab ($ready.ready -eq $true -and $ready.certificateActiveVerified -eq $true) 'fixture_not_ready'
    return @{process=$process;port=$ready.port}
}
function Stop-Fixture($Fixture) {
    if (-not $Fixture) { return }
    $process=$Fixture.process
    try {
        $process.StandardInput.WriteLine('{"op":"stop"}');$process.StandardInput.Close()
        $result=Read-FixtureLine $process
        Assert-Lab ($result.fixtureRemoved -eq $true -and $result.fixtureFilesRemoved -eq $true) 'fixture_cleanup_unconfirmed'
        Assert-Lab ($process.WaitForExit(15000)) 'fixture_cleanup_timeout'
    } finally { $process.Dispose() }
}
try {
    & (Join-Path $repo 'tools/tls-policy-lab/New-SyntheticCertificates.ps1') -OutputDirectory $root -DnsName localhost
    $migration="CREATE TABLE public.explicit_channel_lab_marker (id integer PRIMARY KEY);`n"
    [IO.File]::WriteAllText((Join-Path $root '20000101000000_lab_only.sql'),$migration)
    $expectedHash=[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData([Text.Encoding]::UTF8.GetBytes($migration))).ToLowerInvariant()
    $helper=Join-Path $repo 'scripts/apply-mvp-manual.ps1'
    foreach($mode in @('diagnostic','application')) {
        $disabled=& $helper -Mode $mode | ConvertFrom-Json
        Assert-Lab ($disabled.category -ceq 'remote_operation_disabled' -and -not $disabled.cliExecuted) 'remote_gate_failed'
    }
    $extra=& $helper -Mode diagnostic -UnsupportedOverride 'ignored' | ConvertFrom-Json
    Assert-Lab ($extra.category -ceq 'unsupported_arguments' -and -not $extra.cliExecuted) 'argument_guard_failed'
    Import-Module (Join-Path $repo 'scripts/explicit-db-channel.psm1') -Force
    $module=Get-Module explicit-db-channel
    $stage='environment_probe'
    $node=(Get-Command node -CommandType Application).Source
    $probe=Join-Path $PSScriptRoot 'environment-probe.mjs'
    $probeEnv=@{PGPASSWORD=$global:LabSecret;PGSSLMODE='verify-full';PGSSLROOTCERT=(Join-Path $root 'ca.pem');SUPABASE_TELEMETRY_DISABLED='1'}
    $digest=[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData([Text.Encoding]::UTF8.GetBytes($global:LabSecret))).ToLowerInvariant()
    $expected=@{digest=$digest;caPath=$probeEnv.PGSSLROOTCERT}|ConvertTo-Json -Compress
    $observed=& $module {param($node,$probe,$childEnv,$dir,$inputJson) Invoke-ExplicitChild $node @($probe) $childEnv $dir $inputJson} $node $probe $probeEnv $root $expected
    Assert-Lab ($observed.Code -eq 0 -and -not $observed.Out.Contains($global:LabSecret)) 'environment_probe_failed'
    $flags=$observed.Out|ConvertFrom-Json -AsHashtable
    Assert-Lab (-not ($flags.Values -contains $false)) 'environment_propagation_failed'
    $probeEnv.Clear();$report.environmentProbe=$flags
    $stage='offline_guards'
    $testProfile=@{target='local-lab';projectRef='';host='localhost';port=15432;database='postgres';user='postgres';tlsMode='verify-full';
        caPath=(Join-Path $root 'ca.pem');caSha256=(Get-FileHash -LiteralPath (Join-Path $root 'ca.pem') -Algorithm SHA256).Hash.ToLowerInvariant()}
    $testRequest=@{profile=$testProfile;expectedHash=$expectedHash;confirmedHost='localhost';confirmedPort=15432}
    $requestPath=Join-Path $root 'request.json'
    [IO.File]::WriteAllText($requestPath,($testRequest|ConvertTo-Json -Depth 6 -Compress))
    $prepared=& $helper -LocalLab -LabRequestPath $requestPath -Mode check-only | ConvertFrom-Json
    Assert-Lab ($prepared.category -ceq 'local_plan_ready' -and -not $prepared.cliExecuted) 'offline_plan_failed'
    $diagnostic=New-ExplicitPlan $testProfile $root diagnostic
    $application=New-ExplicitPlan $testProfile $root application
    Assert-Lab ($diagnostic.args[2] -ceq $application.args[2] -and
        $diagnostic.env.PGSSLROOTCERT -ceq $application.env.PGSSLROOTCERT -and $diagnostic.env.PGSSLMODE -ceq 'verify-full') 'shared_plan_failed'
    $testRequest.expectedHash='0'*64
    [IO.File]::WriteAllText($requestPath,($testRequest|ConvertTo-Json -Depth 6 -Compress))
    $rejected=& $helper -LocalLab -LabRequestPath $requestPath -Mode check-only | ConvertFrom-Json
    Assert-Lab ($rejected.category -ceq 'local_guard_or_execution_failed' -and $rejected.stage -ceq 'local_scope') 'hash_guard_failed'
    $testRequest.expectedHash=$expectedHash;$testRequest.profile.host='remote.invalid'
    [IO.File]::WriteAllText($requestPath,($testRequest|ConvertTo-Json -Depth 6 -Compress))
    $rejected=& $helper -LocalLab -LabRequestPath $requestPath -Mode check-only | ConvertFrom-Json
    Assert-Lab ($rejected.category -ceq 'local_guard_or_execution_failed' -and $rejected.stage -ceq 'local_scope') 'target_guard_failed'
    $testRequest.profile.host='localhost';$testRequest['env']=@{PGSSLMODE='disable'}
    [IO.File]::WriteAllText($requestPath,($testRequest|ConvertTo-Json -Depth 6 -Compress))
    $rejected=& $helper -LocalLab -LabRequestPath $requestPath -Mode check-only | ConvertFrom-Json
    Assert-Lab ($rejected.category -ceq 'local_guard_or_execution_failed' -and $rejected.stage -ceq 'local_scope') 'override_guard_failed'
    $testRequest.Remove('env')
    [IO.File]::WriteAllText($requestPath,($testRequest|ConvertTo-Json -Depth 6 -Compress))
    $global:LabConsent='NO';$beforePrompts=$global:HiddenPrompts
    $rejected=& $helper -LocalLab -LabRequestPath $requestPath -Mode application | ConvertFrom-Json
    Assert-Lab ($rejected.category -ceq 'local_guard_or_execution_failed' -and $rejected.stage -ceq 'consent' -and
        $global:HiddenPrompts -eq $beforePrompts) 'consent_guard_failed'
    $global:LabConsent='APLICAR';$report.offlineGuardsPassed=$true
    if (-not $OfflineOnly) {
        foreach($certificate in @('valid','expired')) {
            $stage='fixture_start';$fixture=Start-Fixture $certificate
            $variants=if($certificate -eq 'valid'){@('valid','wrong_password','wrong_ca','wrong_hostname')}else{@('expired')}
            foreach($variant in $variants) {
                foreach($mode in @('diagnostic','application')) {
                    $stage='helper_'+$variant+'_'+$mode
                    $ca=Join-Path $root $(if($variant -eq 'wrong_ca'){'other-ca.pem'}else{'ca.pem'})
                    $hostName=if($variant -eq 'wrong_hostname'){'127.0.0.1'}else{'localhost'}
                    $request=@{profile=@{target='local-lab';projectRef='';host=$hostName;port=[int]$fixture.port;database='postgres';user='postgres';tlsMode='verify-full';caPath=$ca;caSha256=(Get-FileHash -LiteralPath $ca -Algorithm SHA256).Hash.ToLowerInvariant()};
                        expectedHash=$expectedHash;confirmedHost=$hostName;confirmedPort=[int]$fixture.port}
                    $requestPath=Join-Path $root 'request.json'
                    [IO.File]::WriteAllText($requestPath,($request|ConvertTo-Json -Depth 5 -Compress))
                    $before=Send-Fixture $fixture.process 'stats'
                    $snapshot=Send-Fixture $fixture.process 'verify'
                    $real=$global:LabSecret
                    if($variant -eq 'wrong_password'){$global:LabSecret='windows-synthetic-'+('f'*40)}
                    try { $output=& $helper -LocalLab -LabRequestPath $requestPath -Mode $mode }
                    finally { $global:LabSecret=$real }
                    Assert-Lab (-not ($output -join "`n").Contains($real)) 'secret_in_helper_output'
                    $result=$output|ConvertFrom-Json -AsHashtable
                    $after=Send-Fixture $fixture.process 'stats'
                    $newSnapshot=Send-Fixture $fixture.process 'verify'
                    $expectedCategory=switch($variant){'valid'{'success'} 'wrong_password'{'password_rejected'} 'wrong_ca'{'tls_ca_or_certificate'} 'wrong_hostname'{'tls_hostname'} 'expired'{'tls_expired'}}
                    $report.cases+=@{case=$variant;mode=$mode;category=$result.category;exitCode=$result.exitCode;
                        sslRequests=$after.ssl-$before.ssl;plaintextRequests=$after.plaintext_or_other-$before.plaintext_or_other}
                    Assert-Lab ($result.category -ceq $expectedCategory) 'unexpected_helper_result'
                    Assert-Lab (($after.ssl-$before.ssl) -gt 0 -and $after.plaintext_or_other -eq $before.plaintext_or_other) 'transport_or_fallback_failed'
                    if($variant -ne 'valid'){Assert-Lab (($snapshot|ConvertTo-Json -Compress) -ceq ($newSnapshot|ConvertTo-Json -Compress)) 'negative_case_changed_schema'}
                    if($variant -eq 'valid' -and $mode -eq 'application'){Assert-Lab ($newSnapshot.marker -and $newSnapshot.migrationCount -eq 1 -and $result.isolatedMigrationVerified) 'migration_verification_failed'}
                }
            }
            $stage='fixture_cleanup';Stop-Fixture $fixture;$fixture=$null
        }
    }
    $report.hiddenPasswordPrompts=$global:HiddenPrompts;$report.hashConsentPrompts=$global:ConsentPrompts
    $report.status=if($OfflineOnly){'passed_windows_offline'}else{'passed_windows_helper_integration'}
}
catch {
    $report.status='stopped';$report.stage=$stage
    $allowed=@('unexpected_helper_result','fixture_not_ready','fixture_timeout','fixture_closed','environment_probe_failed','environment_propagation_failed','remote_gate_failed','transport_or_fallback_failed','negative_case_changed_schema','migration_verification_failed','fixture_cleanup_unconfirmed','fixture_cleanup_timeout')
    $report.category=if($_.Exception.Message -cin $allowed){$_.Exception.Message}else{'windows_lab_failed'}
}
finally {
    if($fixture){try{Stop-Fixture $fixture}catch{$report.fixturesRemoved=$false}}
    Remove-Item Function:\Read-Host -ErrorAction SilentlyContinue
    Remove-Variable LabSecret,HiddenPrompts,ConsentPrompts,LabConsent -Scope Global -ErrorAction SilentlyContinue
    $resolved=[IO.Path]::GetFullPath($root)
    Assert-Lab ((Split-Path -Parent $resolved).TrimEnd('\','/') -ieq ([IO.Path]::GetFullPath([IO.Path]::GetTempPath())).TrimEnd('\','/')) 'cleanup_scope_invalid'
    Assert-Lab ((Split-Path -Leaf $resolved) -match '^unimarket-explicit-windows-[a-f0-9]{32}$') 'cleanup_scope_invalid'
    Remove-Item -LiteralPath $resolved -Recurse -Force
    $report.temporaryFilesRemoved=-not(Test-Path -LiteralPath $resolved)
}
$report | ConvertTo-Json -Depth 8
if($report.status -notlike 'passed_*'){exit 1}
