#Requires -Version 7.0
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '../scripts/t034-manual.ps1')
$checks = 0
function Assert-Local([bool]$value) { if (-not $value) { throw 'local_assertion_failed' }; $script:checks++ }
try {
    $safe = ConvertTo-T034SafeDiagnostic @{ step = 'initial_counts'; category = 'permissions'; code = 'HTTP_403'; httpStatus = 403; fetchCalls = 2; responses = 2; message = 'PRIVATE_DIAGNOSTIC_MARKER' }
    Assert-Local ($safe.step -ceq 'initial_counts')
    Assert-Local ($safe.category -ceq 'permissions')
    Assert-Local ($safe.code -ceq 'HTTP_403' -and $safe.httpStatus -eq 403)
    Assert-Local ($safe.fetchCalls -eq 2 -and $safe.responses -eq 2)
    Assert-Local (($safe | ConvertTo-Json -Compress) -cnotmatch 'PRIVATE_DIAGNOSTIC_MARKER')
    $safe = ConvertTo-T034SafeDiagnostic @{ step = 'PRIVATE_DIAGNOSTIC_MARKER'; category = 'PRIVATE_DIAGNOSTIC_MARKER'; code = 'PRIVATE_DIAGNOSTIC_MARKER'; httpStatus = 'PRIVATE_DIAGNOSTIC_MARKER'; fetchCalls = -1; responses = 2000000; token = 'PRIVATE_DIAGNOSTIC_MARKER' }
    Assert-Local ($safe.step -ceq 'local_inputs' -and $safe.category -ceq 'execution_failed')
    Assert-Local ($null -eq $safe.code -and $null -eq $safe.httpStatus)
    Assert-Local ($safe.fetchCalls -eq 0 -and $safe.responses -eq 0)
    Assert-Local (($safe | ConvertTo-Json -Compress) -cnotmatch 'PRIVATE_DIAGNOSTIC_MARKER')
    Assert-Local ($null -eq (ConvertTo-T034SafeDiagnostic $null))
    Write-Output "T034_DIAGNOSTICS_PS_PASS checks=$checks remote=false files_written=false"
    exit 0
} catch {
    Write-Output 'T034_DIAGNOSTICS_PS_FAIL category=local_assertion'
    exit 1
}
