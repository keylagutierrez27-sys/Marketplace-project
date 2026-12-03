#requires -Version 7.0
# Test-only: production transport, synthetic SQL, Linux psql in an isolated container.
param([System.Collections.IDictionary]$Packet,[string]$SyntheticPassword)
$ErrorActionPreference='Stop'
$answer=$null;$environment=@{};$sql=$null
try {
    $raw=[Convert]::FromBase64String($packet.sqlBase64)
    $sql=[Text.UTF8Encoding]::new($false,$true).GetString($raw)
    if(-not $sql.StartsWith('-- SYNTHETIC_POWERSHELL_PSQL_LAB_ONLY') -or
       [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($raw)).ToLowerInvariant() -cne $packet.expectedHash){throw 'synthetic_file_invalid'}
    $password=$SyntheticPassword
    if($packet.badPassword){$password+='-wrong'}
    if($password -cnotmatch '^synthetic-[a-f0-9]{48}(?:-wrong)?$'){throw 'synthetic_password_required'}
    if($packet.container -cnotmatch '^um-psql-transaction-[a-f0-9]{12}$' -or
       $packet.config -cnotmatch '^/tmp/um-psql-powershell-[a-zA-Z0-9_-]+/docker-config$'){throw 'local_scope_invalid'}
    Import-Module (Join-Path $PSScriptRoot '../../scripts/explicit-process.psm1')
    $wsl=(Get-Command wsl.exe -CommandType Application -ErrorAction Stop|Select-Object -First 1).Source
    $repo=Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
    $bridge=Join-Path $PSScriptRoot 'psql-windows-lab-bridge.py'
    $bridgeFull=[IO.Path]::GetFullPath($bridge)
    if($bridgeFull -cnotmatch '^[A-Za-z]:\\'){throw 'local_path_invalid'}
    $bridgeLinux='/mnt/'+$bridgeFull.Substring(0,1).ToLowerInvariant()+'/'+$bridgeFull.Substring(3).Replace('\','/')
    $environment.PGPASSWORD=$password
    $environment.WSLENV='PGPASSWORD'
    # Deliberate forbidden parent overrides must not propagate through the real transport.
    [Environment]::SetEnvironmentVariable('PGHOST','forbidden.invalid','Process')
    [Environment]::SetEnvironmentVariable('PGSSLMODE','disable','Process')
    [Environment]::SetEnvironmentVariable('PGSERVICE','forbidden','Process')
    $public=@{container=$packet.container;config=$packet.config;plan=$packet.plan;expectedHash=$packet.expectedHash}
    $encoded=[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes(($public|ConvertTo-Json -Depth 8 -Compress)))
    $arguments=@('-d','Ubuntu','-u','root','--exec','python3',$bridgeLinux,'--request',$encoded)
    if(($arguments -join ' ').Contains($password)){throw 'secret_in_arguments'}
    $r=Invoke-ExplicitChild $wsl $arguments $environment $repo $sql 45000
    if($r.Out.Contains($password) -or $r.Err.Contains($password)){throw 'secret_in_output'}
    if($r.Code -ne 0){throw 'local_bridge_failed'}
    $answer=$r.Out|ConvertFrom-Json -AsHashtable
    $answer.powerShell7Used=($PSVersionTable.PSVersion.Major -eq 7)
    $answer.productionPowerShellTransportUsed=$true
} catch {
    $allowed=@('synthetic_file_invalid','synthetic_password_required','local_scope_invalid','local_path_invalid','secret_in_arguments','secret_in_output','local_bridge_failed')
    $category=if($_.Exception.Message -cin $allowed){$_.Exception.Message}else{'local_adapter_failed'}
    $answer=@{category=$category;status='stopped'}
} finally {
    $environment.Clear();$password=$null;$sql=$null;$packet=$null;$raw=$null
}
$answer
