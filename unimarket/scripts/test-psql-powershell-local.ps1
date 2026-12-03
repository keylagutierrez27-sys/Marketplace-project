#requires -Version 7.0
param()
$ErrorActionPreference='Stop'
$process=$null;$syntheticPassword=$null
try {
    if($args.Count){throw 'unsupported_arguments'}
    $repo=Split-Path -Parent $PSScriptRoot
    function Convert-LabPath([string]$p){
        $full=[IO.Path]::GetFullPath($p)
        if($full -cnotmatch '^[A-Za-z]:\\'){throw 'windows_path_required'}
        '/mnt/'+$full.Substring(0,1).ToLowerInvariant()+'/'+$full.Substring(3).Replace('\','/')
    }
    $node=(Get-Command node -CommandType Application -ErrorAction Stop|Select-Object -First 1).Source
    $wsl=(Get-Command wsl.exe -CommandType Application -ErrorAction Stop|Select-Object -First 1).Source
    $argv=@('-d','Ubuntu','-u','root','--exec','python3',
        (Convert-LabPath (Join-Path $repo 'tools/f03-activation/psql-powershell-integration-local.py')),
        '--node',(Convert-LabPath $node),
        '--exporter',(Join-Path $repo 'tools/f03-activation/export-psql-lab-plan.mjs'))
    $syntheticPassword='synthetic-'+[Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(24)).ToLowerInvariant()
    # Orchestration protocol contains no password; actual client calls below use
    # the unchanged production Invoke-ExplicitChild through the local test client.
    $info=[Diagnostics.ProcessStartInfo]::new()
    $info.FileName=$wsl;$info.WorkingDirectory=$repo;$info.UseShellExecute=$false
    $info.RedirectStandardInput=$true;$info.RedirectStandardOutput=$true;$info.RedirectStandardError=$true
    $info.Environment.Clear()
    foreach($name in @('PATH','SystemRoot','WINDIR','ComSpec','PATHEXT')){
        $v=[Environment]::GetEnvironmentVariable($name,'Process');if($v){$info.Environment[$name]=$v}
    }
    $info.Environment['PSQL_LAB_PASSWORD']=$syntheticPassword
    $info.Environment['WSLENV']='PSQL_LAB_PASSWORD'
    foreach($a in $argv){$info.ArgumentList.Add($a)}
    $process=[Diagnostics.Process]::new();$process.StartInfo=$info
    if(-not $process.Start()){throw 'local_start_failed'}
    $errors=$process.StandardError.ReadToEndAsync()
    $answer=$null
    while($null -ne ($line=$process.StandardOutput.ReadLine())){
        if($line.Contains($syntheticPassword)){throw 'unsafe_output'}
        $message=$line|ConvertFrom-Json -AsHashtable
        if($message.operation -ceq 'invoke_powershell_transport'){
            $result=& (Join-Path $repo 'tools/f03-activation/psql-windows-lab-client.ps1') -Packet $message.packet -SyntheticPassword $syntheticPassword
            $reply=$result|ConvertTo-Json -Depth 6 -Compress
            if($reply.Contains($syntheticPassword)){throw 'unsafe_output'}
            $process.StandardInput.WriteLine($reply);$process.StandardInput.Flush()
        }elseif($message.operation -ceq 'result'){$answer=$message.report}
        else{throw 'invalid_protocol'}
    }
    $process.StandardInput.Close()
    if(-not $process.WaitForExit(30000)){throw 'local_timeout'}
    if($errors.GetAwaiter().GetResult().Contains($syntheticPassword)){throw 'unsafe_output'}
    if($answer -isnot [Collections.IDictionary] -or $answer.supabaseContacted -ne $false){throw 'invalid_result'}
    $answer|ConvertTo-Json -Depth 8 -Compress
    $exitCode=$process.ExitCode
} catch {
    @{status='stopped';category='local_powershell_lab_failed';supabaseContacted=$false;downloaded=$false}|ConvertTo-Json -Compress
    $exitCode=1
} finally {
    if($process){
        if(-not $process.HasExited){$process.StandardInput.Close();if(-not $process.WaitForExit(30000)){$process.Kill($true)}}
        $process.StartInfo.Environment.Clear();$process.Dispose()
    }
    $syntheticPassword=$null
}
exit $exitCode
