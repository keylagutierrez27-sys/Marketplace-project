#requires -Version 7.0
param([switch]$CheckOnly,[switch]$Run)
$ErrorActionPreference='Stop'
$exitCode=1
$stage='arguments'
try{
    if($args.Count -ne 0 -or ($Run -and $CheckOnly)){throw 'invalid_arguments'}
    $stage='local_paths'
    $repo=Split-Path -Parent $PSScriptRoot
    $node=(Get-Command node -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source
    $wsl=(Get-Command wsl.exe -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source
    function Convert-LabPath([string]$path){
        $full=[IO.Path]::GetFullPath($path)
        if($full -cnotmatch '^[A-Za-z]:\\'){throw 'local_path_unavailable'}
        return '/mnt/'+$full.Substring(0,1).ToLowerInvariant()+'/'+$full.Substring(3).Replace('\','/')
    }
    Import-Module (Join-Path $PSScriptRoot 'explicit-process.psm1')
    $script=Convert-LabPath (Join-Path $repo 'tools/f03-activation/psql-integration-local.py')
    $nodeLinux=Convert-LabPath $node
    $exporter=Join-Path $repo 'tools/f03-activation/export-psql-lab-plan.mjs'
    $mode=if($Run){'--run'}else{'--check'}
    $stage='local_process'
    $result=Invoke-ExplicitChild $wsl @('-d','Ubuntu','-u','root','--exec','python3',$script,$mode,'--node',$nodeLinux,'--exporter',$exporter) @{} $repo '' 240000
    $stage='sanitized_result'
    $answer=$result.Out|ConvertFrom-Json -AsHashtable
    if($answer -isnot [System.Collections.IDictionary] -or $answer.supabaseContacted -ne $false){throw 'invalid_result'}
    $answer|ConvertTo-Json -Depth 8 -Compress;$exitCode=$result.Code
}catch{
    @{status='stopped';category='local_lab_unavailable';stage=$stage;exceptionType=$_.Exception.GetType().Name;supabaseContacted=$false;downloaded=$false}|ConvertTo-Json -Compress
}
exit $exitCode
