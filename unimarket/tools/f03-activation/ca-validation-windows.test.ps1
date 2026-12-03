#requires -Version 7.0
$ErrorActionPreference='Stop'
$repo=Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
Import-Module (Join-Path $repo 'scripts/hook-ca-validation.psm1') -Force
$fixtureRoot=Join-Path $PSScriptRoot 'ca-fixtures'
$good=Join-Path $fixtureRoot 'valid-ca.pem'
$goodHash=(Get-FileHash -LiteralPath $good -Algorithm SHA256).Hash.ToLowerInvariant()
$cases=@(
    @{path=$good;hash=$goodHash;category='ca_valid'},
    @{path=('"'+$good+'"');hash=$goodHash;category='ca_path_quoted'},
    @{path='relative.crt';hash=$goodHash;category='ca_path_invalid'},
    @{path=$good;hash=('0'*64);category='ca_hash_mismatch'}
)
foreach($item in @(@{file='invalid.pem';category='ca_pem_invalid'},@{file='not-ca.pem';category='ca_not_valid'},@{file='expired-ca.pem';category='ca_expired'})){
    $file=Join-Path $fixtureRoot $item.file
    $cases+=@{path=$file;hash=(Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash.ToLowerInvariant();category=$item.category}
}
$checks=0
foreach($case in $cases){
    $row=Test-HookPublicCa -CaPath $case.path -CaSha256 $case.hash
    if($row.category -cne $case.category -or $row.remoteAttempted -ne $false){throw 'offline_ca_category_failed'}
    $encoded=$row|ConvertTo-Json -Compress
    if($encoded.Contains($case.path) -or $encoded.Contains($case.hash) -or $encoded.Contains('BEGIN CERTIFICATE')){throw 'offline_ca_output_failed'}
    $checks++
}
$readyText=& pwsh -NoProfile -File (Join-Path $repo 'scripts/activate-hook-f03-manual.ps1') -CheckOnly
if($LASTEXITCODE -ne 2){throw 'offline_launcher_check_failed'}
$ready=$readyText|ConvertFrom-Json
if($ready.category -cne 'transactional_installation_review_pending' -or $ready.remoteAttempted -ne $false){throw 'offline_launcher_check_failed'}
$checks++
@{category='passed_ca_windows_bridge';checks=$checks;cliExecuted=$false;remoteAttempted=$false}|ConvertTo-Json -Compress
