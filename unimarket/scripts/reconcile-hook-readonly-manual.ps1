#requires -Version 7.0
param([switch]$CheckOnly,[switch]$ReadOnly)
$ErrorActionPreference='Stop'
if($args.Count -ne 0 -or ($CheckOnly -and $ReadOnly)){
    @{category='unsupported_arguments';remoteAttempted=$false}|ConvertTo-Json -Compress;exit 2
}
Import-Module (Join-Path $PSScriptRoot 'explicit-process.psm1')
Import-Module (Join-Path $PSScriptRoot 'hook-ca-validation.psm1')
$repo=Split-Path -Parent $PSScriptRoot
$workspace=$null;$values=@{};$request=$null;$answer=$null;$started=$false;$exitCode=2
function Read-ReconcileHidden([string]$Prompt){
    $secure=Read-Host $Prompt -AsSecureString;$buffer=[IntPtr]::Zero
    try{$buffer=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure);return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($buffer)}
    finally{if($buffer -ne [IntPtr]::Zero){[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($buffer)};$secure.Dispose()}
}
try{
    $node=(Get-Command node -CommandType Application -ErrorAction Stop).Source
    $entry=Join-Path $repo 'tools/f03-reconciliation/run.mjs'
    $readyResult=Invoke-ExplicitChild $node @($entry,'--check') @{} $repo '' 30000
    if($readyResult.Code -ne 0){throw 'local_check_failed'}
    $ready=$readyResult.Out|ConvertFrom-Json -AsHashtable
    if($ready.category -cne 'hook_reconciliation_ready' -or $ready.readOnly -ne $true -or $ready.remoteAttempted -ne $false){throw 'invalid_result'}
    if(-not $ReadOnly){$answer=$ready;$exitCode=0}else{
        if([Console]::IsInputRedirected -or [Console]::IsOutputRedirected){throw 'human_session_required'}
        foreach($n in @('CODEX_THREAD_ID','CODEX_SANDBOX','CODEX_CI','CI','GITHUB_ACTIONS')){
            if([Environment]::GetEnvironmentVariable($n,'Process')){throw 'human_session_required'}
        }
        $reference=Read-ReconcileHidden 'Referencia de UniMarket Desarrollo'
        $confirmed=Read-ReconcileHidden 'Misma referencia comparada privadamente en Dashboard'
        if($reference -cnotmatch '^[a-z]{20}$' -or $reference -cne $confirmed){throw 'target_mismatch'}
        if((Read-ReconcileHidden 'Nombre de proyecto confirmado: UniMarket Desarrollo') -cne 'UniMarket Desarrollo'){throw 'target_mismatch'}
        $caPath=Read-ReconcileHidden 'Ruta absoluta de la CA publica aprobada'
        $caHash=(Read-ReconcileHidden 'SHA-256 aprobado de esa CA').ToLowerInvariant()
        $ca=Test-HookPublicCa -CaPath $caPath -CaSha256 $caHash
        if($ca.category -cne 'ca_valid'){throw $ca.category}
        $runBase=[IO.Path]::GetFullPath([IO.Path]::GetTempPath()).TrimEnd('\','/')
        $workspace=Join-Path $runBase ('unimarket-hook-reconcile-'+[Guid]::NewGuid().ToString('N'))
        [void][IO.Directory]::CreateDirectory((Join-Path $workspace 'supabase'))
        [IO.File]::WriteAllText((Join-Path $workspace 'supabase/config.toml'),"project_id='hook_readonly_reconciliation'`n[db]`nport=5432`nshadow_port=54320`nmajor_version=17`n[db.seed]`nenabled=false`n")
        $request=@{profile=@{target='development';projectRef=$reference;host="db.$reference.supabase.co";port=5432;database='postgres';user='postgres';tlsMode='verify-full';caPath=$caPath;caSha256=$caHash};
          confirmedRef=$confirmed;workspace=$workspace;runBase=$runBase;checkpointPath=(Join-Path $runBase 'unimarket-t034-woQ13f/checkpoint.json')}
        $values['PGPASSWORD']=Read-ReconcileHidden 'Contrasena PostgreSQL (sin PAT o clave API)'
        $values['SUPABASE_TELEMETRY_DISABLED']='1'
        $inputJson=$request|ConvertTo-Json -Depth 6 -Compress
        $started=$true
        $result=Invoke-ExplicitChild $node @($entry,'--read-only') $values $workspace $inputJson 360000
        foreach($secret in @($values.PGPASSWORD,$reference)){
            if($secret -and ($result.Out.Contains($secret) -or $result.Err.Contains($secret))){throw 'unsafe_output'}
        }
        $answer=$result.Out|ConvertFrom-Json -AsHashtable
        if($answer -isnot [hashtable] -or ($result.Code -eq 0 -and $answer.category -cne 'hook_reconciliation_completed')){throw 'invalid_result'}
        $exitCode=$result.Code
    }
}catch{
    $allowed=@('human_session_required','target_mismatch','local_check_failed','invalid_result','unsafe_output')+@(Get-HookCaFailureCategories)
    $category=if($_.Exception.Message -cin $allowed){$_.Exception.Message}else{'readonly_launcher_stopped'}
    $answer=@{category=$category;remoteAttempted=if($started){$null}else{$false};applicationEnabled=$false};$exitCode=2
}finally{
    $values.Clear();if($request){$request.Clear()};$inputJson=$null;$reference=$null;$confirmed=$null;$result=$null;$readyResult=$null
    # Only our fresh client workspace. Never the preserved run or its lock.
    if($workspace -and (Test-Path -LiteralPath $workspace)){
        $target=[IO.Path]::GetFullPath($workspace)
        if((Split-Path -Parent $target).TrimEnd('\','/') -ine $runBase -or (Split-Path -Leaf $target) -notmatch '^unimarket-hook-reconcile-[a-f0-9]{32}$'){
            $answer=@{category='local_workspace_scope_invalid';remoteAttempted=$null};$exitCode=2
        }else{try{Remove-Item -LiteralPath $target -Recurse -Force}catch{$answer.localClientWorkspaceRemoval='unconfirmed';$exitCode=2}}
    }
}
$answer|ConvertTo-Json -Depth 12 -Compress
exit $exitCode
