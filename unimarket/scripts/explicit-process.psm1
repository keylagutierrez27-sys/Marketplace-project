#requires -Version 7.0
# Shared transport only: no SQL, command mode or application imports.
function Invoke-ExplicitChild {
    param([string]$Program, [string[]]$Arguments, [hashtable]$Environment,
          [string]$Workspace, [string]$InputText = '', [int]$TimeoutMs = 30000)
    $info = [Diagnostics.ProcessStartInfo]::new()
    $info.FileName=$Program; $info.WorkingDirectory=$Workspace
    $info.UseShellExecute=$false; $info.CreateNoWindow=$true
    $info.RedirectStandardInput=$true; $info.RedirectStandardOutput=$true; $info.RedirectStandardError=$true
    $info.Environment.Clear()
    foreach ($name in @('PATH','SystemRoot','WINDIR','ComSpec','PATHEXT')) {
        $value=[Environment]::GetEnvironmentVariable($name,'Process')
        if ($value) { $info.Environment[$name]=$value }
    }
    foreach ($name in @('HOME','USERPROFILE','APPDATA','LOCALAPPDATA','TEMP','TMP')) { $info.Environment[$name]=$Workspace }
    foreach ($name in $Environment.Keys) { $info.Environment[$name]=$Environment[$name] }
    foreach ($argument in $Arguments) { $info.ArgumentList.Add($argument) }
    $process=[Diagnostics.Process]::new(); $process.StartInfo=$info
    try {
        if (-not $process.Start()) { throw 'process_start_failed' }
        $stdout=$process.StandardOutput.ReadToEndAsync(); $stderr=$process.StandardError.ReadToEndAsync()
        if ($InputText) { $process.StandardInput.Write($InputText) }
        $process.StandardInput.Close()
        if (-not $process.WaitForExit($TimeoutMs)) {
            $process.Kill($true); $process.WaitForExit(); throw 'child_timeout'
        }
        return @{Code=$process.ExitCode; Out=$stdout.GetAwaiter().GetResult(); Err=$stderr.GetAwaiter().GetResult()}
    } finally { $info.Environment.Clear(); $process.Dispose() }
}

Export-ModuleMember -Function Invoke-ExplicitChild
