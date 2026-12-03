#requires -Version 7.0
# Delegate every CA rule to the same local-only JS validator used by run.mjs.
# Do not unload the transport already imported by the parent launcher.
Import-Module (Join-Path $PSScriptRoot 'explicit-process.psm1')
function Get-HookCaFailureCategories {
    @('ca_path_quoted','ca_path_invalid','ca_path_unavailable','ca_hash_invalid','ca_hash_mismatch','ca_pem_invalid',
      'ca_not_valid','ca_dates_invalid','ca_not_yet_valid','ca_expired','ca_input_invalid','ca_validator_unavailable')
}
function Test-HookPublicCa {
    param([AllowEmptyString()][string]$CaPath,[AllowEmptyString()][string]$CaSha256)
    try{
        $repo=Split-Path -Parent $PSScriptRoot
        $node=(Get-Command node -CommandType Application -ErrorAction Stop).Source
        $inputJson=@{caPath=$CaPath;caSha256=$CaSha256}|ConvertTo-Json -Compress
        $result=Invoke-ExplicitChild $node @((Join-Path $repo 'tools/f03-activation/check-ca.mjs')) @{} $repo $inputJson 30000
        $row=$result.Out|ConvertFrom-Json -AsHashtable
        if($row -isnot [hashtable] -or $row.stage -cne 'local_ca_validation' -or $row.remoteAttempted -ne $false -or
           $row.category -cnotin (@('ca_valid')+@(Get-HookCaFailureCategories))){throw 'invalid_result'}
        if($row.category -ceq 'ca_valid'){
            if($result.Code -ne 0 -or $row.exitCode -ne 0 -or $row.Count -ne 7 -or $row.hashMatches -ne $true -or
               $row.certificateAuthority -ne $true -or $row.withinValidity -ne $true){throw 'invalid_result'}
            return @{category='ca_valid';stage='local_ca_validation';exitCode=0;hashMatches=$true;certificateAuthority=$true;withinValidity=$true;remoteAttempted=$false}
        }
        if($result.Code -ne 1 -or $row.exitCode -ne 1 -or $row.Count -ne 4){throw 'invalid_result'}
        return @{category=$row.category;stage='local_ca_validation';exitCode=1;remoteAttempted=$false}
    }catch{return @{category='ca_validator_unavailable';stage='local_ca_validation';exitCode=1;remoteAttempted=$false}}
    finally{$CaPath=$null;$CaSha256=$null;$inputJson=$null;$result=$null}
}
Export-ModuleMember -Function Test-HookPublicCa,Get-HookCaFailureCategories
