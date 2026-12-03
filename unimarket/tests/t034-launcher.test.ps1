#Requires -Version 7.0
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '../scripts/t034-manual.ps1')
$checks = 0
function Assert-Local([bool]$Condition) {
    if (-not $Condition) { throw 'local_assertion_failed' }
    $script:checks++
}
function Assert-Category([scriptblock]$Operation, [string]$Expected) {
    $category = ''
    try { $null = & $Operation } catch { $category = $_.Exception.Message }
    Assert-Local ($category -ceq $Expected)
}
$temporary = Join-Path ([IO.Path]::GetTempPath()) ('unimarket-t034-launcher-test-' + [Guid]::NewGuid().ToString('N'))
try {
    $null = New-Item -ItemType Directory -Path (Join-Path $temporary 'scripts')
    Assert-Category { Get-T034Executor $temporary } 'executor_missing'
    $executorPath = Join-Path $temporary 'scripts/t034-rls-preflight.mjs'
    $contractPath = Join-Path $temporary 'scripts/t034-rls-preflight.contract.json'
    # Local mock process only; not an implementation of F01-F11.
    $mock = @'
const ok = process.env.SUPABASE_PUBLISHABLE_KEY === 'LOCAL_TEST_MARKER'
  && process.env.UNIMARKET_TARGET === 'development'
  && process.env.UNIMARKET_ENV_SOURCE === 'process'
  && process.env.SUPABASE_TELEMETRY_DISABLED === '1'
  && !process.env.NODE_OPTIONS && !process.env.SUPABASE_ACCESS_TOKEN;
process.stderr.write('LOCAL_TEST_MARKER');
process.stdout.write(JSON.stringify({protocol:'unimarket-t034-f01-f11-v1',stage:'completed',category:ok?'passed':'execution_failed',targetMatches:true,
  cases:Object.fromEntries(Array.from({length:11},(_,i)=>['F'+String(i+1).padStart(2,'0'),'passed'])),cleanup:'complete',manifestConserved:true}));
'@
    Set-Content -LiteralPath $executorPath -Value $mock -Encoding utf8NoBOM
    Assert-Category { Get-T034Executor $temporary } 'executor_contract_missing'
    $null = New-Item -ItemType Directory -Path (Join-Path $temporary 'scripts/t034')
    $modulePins = @(foreach ($moduleName in @('journal', 'sql', 'transport')) {
        $relative = "scripts/t034/$moduleName.mjs"
        Set-Content -LiteralPath (Join-Path $temporary $relative) -Value '// local mock' -Encoding utf8NoBOM
        @{ path = $relative; sha256 = (Get-FileHash -LiteralPath (Join-Path $temporary $relative) -Algorithm SHA256).Hash.ToLowerInvariant() }
    })
    $contract = @{
        protocol = 'unimarket-t034-f01-f11-v1'; reviewed = $true; targetName = 'UniMarket Desarrollo'
        verifyTargetBeforeEachWritePhase = $true
        cases = @(1..11 | ForEach-Object { 'F{0:D2}' -f $_ })
        sha256 = (Get-FileHash -LiteralPath $executorPath -Algorithm SHA256).Hash.ToLowerInvariant()
        requiredVariables = @('SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_ACCESS_TOKEN')
        files = $modulePins
    }
    $contract.cases = @('F01', 'T035')
    $contract | ConvertTo-Json | Set-Content -LiteralPath $contractPath -Encoding utf8NoBOM
    Assert-Category { Get-T034Executor $temporary } 'invalid_executor_contract'
    $contract.cases = @(1..11 | ForEach-Object { 'F{0:D2}' -f $_ })
    $contract.requiredVariables = @('SUPABASE_URL', 'NODE_OPTIONS')
    $contract | ConvertTo-Json | Set-Content -LiteralPath $contractPath -Encoding utf8NoBOM
    Assert-Category { Get-T034Executor $temporary } 'invalid_executor_contract'
    $contract.requiredVariables = @('SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_ACCESS_TOKEN')
    $contract | ConvertTo-Json | Set-Content -LiteralPath $contractPath -Encoding utf8NoBOM
    $descriptor = Get-T034Executor $temporary
    Assert-Local (($descriptor.Variables -join ',') -ceq 'SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,SUPABASE_ACCESS_TOKEN')
    Add-Content -LiteralPath $executorPath -Value '// changed'
    Assert-Category { Get-T034Executor $temporary } 'executor_hash_mismatch'
    Set-Content -LiteralPath $executorPath -Value $mock -Encoding utf8NoBOM
    Add-Content -LiteralPath (Join-Path $temporary $modulePins[0].path) -Value '// tamper'
    Assert-Category { Get-T034Executor $temporary } 'executor_hash_mismatch'
    Set-Content -LiteralPath (Join-Path $temporary $modulePins[0].path) -Value '// local mock' -Encoding utf8NoBOM
    $originalPath = $modulePins[0].path
    $modulePins[0].path = '../forbidden-file'
    $contract | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $contractPath -Encoding utf8NoBOM
    Assert-Category { Get-T034Executor $temporary } 'invalid_executor_contract'
    $modulePins[0].path = $originalPath
    $contract | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $contractPath -Encoding utf8NoBOM

    $reference = 'a' * 20
    $values = @{ SUPABASE_URL = "https://$reference.supabase.co"; SUPABASE_PUBLISHABLE_KEY = 'LOCAL_TEST_MARKER' }
    Assert-Local (Test-T034Destination $values $reference)
    Assert-Local (-not (Test-T034Destination $values ('b' * 20)))
    $values.SUPABASE_PROJECT_ID = 'b' * 20
    Assert-Local (-not (Test-T034Destination $values $reference))
    $values.Remove('SUPABASE_PROJECT_ID')
    $values.SUPABASE_URL = "https://$reference.supabase.co/?private=LOCAL_TEST_MARKER"
    Assert-Local (-not (Test-T034Destination $values $reference))
    $values.SUPABASE_URL = "https://$reference.supabase.co"
    $node = (Get-Command node -CommandType Application | Select-Object -First 1).Source
    $parentBefore = [Environment]::GetEnvironmentVariable('UNIMARKET_TARGET', 'Process')
    $safe = Invoke-T034Child $node @($executorPath) $values $temporary
    Assert-Local ($safe.salida -eq 0 -and $safe.categoria -ceq 'passed')
    Assert-Local ($values.Count -eq 0)
    Assert-Local (($safe | ConvertTo-Json -Compress) -cnotmatch 'LOCAL_TEST_MARKER')
    $values = @{}
    $safe = Invoke-T034Child $node @('-e', 'console.log(JSON.stringify({protocol:"unimarket-t034-f01-f11-v1",stage:"completed",category:"passed",targetMatches:true,cleanup:"complete"}))') $values $temporary
    Assert-Local ($safe.salida -eq 2 -and $safe.categoria -ceq 'invalid_result')
    Assert-Local ([Environment]::GetEnvironmentVariable('UNIMARKET_TARGET', 'Process') -ceq $parentBefore)

    $values = @{ SUPABASE_PUBLISHABLE_KEY = 'LOCAL_TEST_MARKER' }
    $safe = Invoke-T034Child $node @('-e', 'process.stdout.write(process.env.SUPABASE_PUBLISHABLE_KEY);process.stderr.write(process.env.SUPABASE_PUBLISHABLE_KEY)') $values $temporary
    Assert-Local ($safe.salida -eq 2 -and $safe.categoria -ceq 'invalid_result')
    Assert-Local ($values.Count -eq 0)
    Assert-Local (($safe | ConvertTo-Json -Compress) -cnotmatch 'LOCAL_TEST_MARKER')
    $values = @{}
    $safe = Invoke-T034Child $node @('-e', 'console.log(JSON.stringify({protocol:"unimarket-t034-f01-f11-v1",stage:"cleanup",category:"cleanup_partial",targetMatches:true}))') $values $temporary
    Assert-Local ($safe.salida -eq 2 -and $safe.categoria -ceq 'cleanup_partial')
    $values = @{ SUPABASE_PUBLISHABLE_KEY = 'LOCAL_TEST_MARKER' }
    $failed = $false
    try { $null = Invoke-T034Child (Join-Path $temporary 'missing-node.exe') @() $values $temporary } catch { $failed = $true }
    Assert-Local $failed
    Assert-Local ($values.Count -eq 0)
    Write-Output "T034_LAUNCHER_LOCAL_TESTS_PASS checks=$checks remote=false"
    exit 0
} catch {
    Write-Output 'T034_LAUNCHER_LOCAL_TESTS_FAIL category=local_assertion_or_process'
    exit 1
} finally {
    # Only our verified, unique local temporary directory; never a remote manifest.
    $resolved = [IO.Path]::GetFullPath($temporary)
    $tempRoot = [IO.Path]::GetFullPath([IO.Path]::GetTempPath())
    if ($resolved.StartsWith($tempRoot, [StringComparison]::OrdinalIgnoreCase) -and
        [IO.Path]::GetFileName($resolved).StartsWith('unimarket-t034-launcher-test-')) {
        Remove-Item -LiteralPath $resolved -Recurse -Force
    }
}
