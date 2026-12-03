#requires -Version 7.0
param([switch]$CheckOnly,[switch]$Execute,[string]$CheckpointPath)
$ErrorActionPreference='Stop'
if($args.Count -ne 0 -or ($Execute -and $CheckOnly)){
    @{category='unsupported_arguments';remoteAttempted=$false}|ConvertTo-Json -Compress;exit 2
}
Import-Module (Join-Path $PSScriptRoot 'explicit-process.psm1') -Force
Import-Module (Join-Path $PSScriptRoot 'hook-ca-validation.psm1') -Force
$repo=Split-Path -Parent $PSScriptRoot
$workspace=$null;$values=@{};$request=$null;$result=$null;$answer=$null;$started=$false;$nodeExit=2
function Read-HookHidden([string]$Prompt){
    $secure=Read-Host $Prompt -AsSecureString;$buffer=[IntPtr]::Zero
    try{$buffer=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure);return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($buffer)}
    finally{if($buffer -ne [IntPtr]::Zero){[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($buffer)};$secure.Dispose()}
}
try{
    $node=(Get-Command node -CommandType Application -ErrorAction Stop).Source
    $entry=Join-Path $repo 'tools/f03-activation/run.mjs'
    $checked=Invoke-ExplicitChild $node @($entry,'--check') @{} $repo '' 30000
    if($checked.Code -ne 0){
        $blocked=$checked.Out|ConvertFrom-Json -AsHashtable
        if($blocked.category -cin @('cli_batch_protocol_incompatible','cli_batch_protocol_unproven','transactional_installation_review_pending')){throw $blocked.category}
        throw 'local_check_failed'
    }
    $ready=$checked.Out|ConvertFrom-Json -AsHashtable
    if($ready.category -cne 'hook_F03_launcher_ready' -or $ready.remoteExecuted -ne $false -or $ready.cliExecuted -ne $false){throw 'invalid_result'}
    $checked=$null
    if(-not $Execute){
        $answer=$ready
        $nodeExit=0
    }else{
        if([Console]::IsInputRedirected -or [Console]::IsOutputRedirected){throw 'human_session_required'}
        foreach($n in @('CODEX_THREAD_ID','CODEX_SANDBOX','CODEX_CI','CI','GITHUB_ACTIONS')){
            if([Environment]::GetEnvironmentVariable($n,'Process')){throw 'human_session_required'}
        }
        $reference=Read-HookHidden 'Referencia del proyecto dedicado UniMarket Desarrollo'
        $confirmed=Read-HookHidden 'Misma referencia comparada en Dashboard'
        if($reference -cnotmatch '^[a-z]{20}$' -or $reference -cne $confirmed){throw 'target_mismatch'}
        if((Read-HookHidden 'Nombre de proyecto confirmado: UniMarket Desarrollo') -cne 'UniMarket Desarrollo'){throw 'target_mismatch'}
        $caPath=Read-HookHidden 'Ruta absoluta de la CA publica aprobada'
        $caHash=(Read-HookHidden 'SHA-256 aprobado de esa CA').ToLowerInvariant()
        $caCheck=Test-HookPublicCa -CaPath $caPath -CaSha256 $caHash
        if($caCheck.category -cne 'ca_valid'){throw $caCheck.category}
        # Dormant while review gate is false; never discover/execute a client via PATH.
        $psqlPath=Read-HookHidden 'Ruta absoluta del psql 17.12 aprobado'
        $psqlHash=(Read-HookHidden 'SHA-256 aprobado de ese binario psql').ToLowerInvariant()
        $runBase=[IO.Path]::GetFullPath([IO.Path]::GetTempPath()).TrimEnd('\','/')
        if(-not $CheckpointPath){$CheckpointPath=Join-Path $runBase 'unimarket-t034-woQ13f/checkpoint.json'}
        $expected=Join-Path $runBase 'unimarket-t034-woQ13f/checkpoint.json'
        if([IO.Path]::GetFullPath($CheckpointPath) -ine [IO.Path]::GetFullPath($expected)){throw 'checkpoint_scope_invalid'}
        if((Read-HookHidden 'Cierra otros ejecutores de la corrida; escribe SIN_CONCURRENCIA') -cne 'SIN_CONCURRENCIA'){throw 'operator_cancelled'}
        if((Read-HookHidden 'Confirma en Data API que unimarket_http_guard NO esta expuesto; escribe ESQUEMA_NO_EXPUESTO') -cne 'ESQUEMA_NO_EXPUESTO'){throw 'operator_cancelled'}
        if((Read-HookHidden 'Hash autorizado 85223947b4ef0d085f093dc9cc86d04b7275f987dca92827764d89678195c0fd; escribe ACTIVAR_SOLO_F03') -cne 'ACTIVAR_SOLO_F03'){throw 'operator_cancelled'}
        $values['PGPASSWORD']=Read-HookHidden 'Contrasena PostgreSQL (no token ni clave service_role)'
        $values['F03_PUBLISHABLE_KEY']=Read-HookHidden 'Clave publicable del mismo proyecto (sb_publishable_)'
        $values['SUPABASE_TELEMETRY_DISABLED']='1'
        $workspace=Join-Path $runBase ('unimarket-hook-f03-'+[Guid]::NewGuid().ToString('N'))
        [void][IO.Directory]::CreateDirectory((Join-Path $workspace 'supabase'))
        [IO.File]::WriteAllText((Join-Path $workspace 'supabase/config.toml'),"project_id='hook_f03_only'`n[db]`nport=5432`nshadow_port=54320`nmajor_version=17`n[db.seed]`nenabled=false`n")
        $request=@{profile=@{target='development';projectRef=$reference;host="db.$reference.supabase.co";port=5432;database='postgres';user='postgres';
            tlsMode='verify-full';caPath=$caPath;caSha256=$caHash};confirmedRef=$confirmed;workspace=$workspace;runBase=$runBase;checkpointPath=$CheckpointPath;
            psqlClient=@{path=$psqlPath;sha256=$psqlHash;version='17.12'}}
        $inputJson=$request|ConvertTo-Json -Depth 6 -Compress
        $started=$true
        $result=Invoke-ExplicitChild $node @($entry,'--execute') $values $workspace $inputJson 1800000
        foreach($secret in @($values.PGPASSWORD,$values.F03_PUBLISHABLE_KEY,$reference,$confirmed)){
            if($secret -and ($result.Out.Contains($secret) -or $result.Err.Contains($secret))){throw 'unsafe_output'}
        }
        $answer=$result.Out|ConvertFrom-Json -AsHashtable
        $allowed=@('category','stage','candidateInstalled','hookConfigured','reloadNotified','F03','httpChecksPassed','dataUnchanged','rollback','historicalRunUnchanged','remoteAttempted','diagnostic')
        if($answer -isnot [hashtable] -or @($answer.Keys).Where({$_ -cnotin $allowed}).Count -gt 0){throw 'invalid_result'}
        $nodeExit=$result.Code
    }
}catch{
    $allowed=@('human_session_required','target_mismatch','checkpoint_scope_invalid','operator_cancelled','local_check_failed','unsafe_output','invalid_result',
        'cli_batch_protocol_incompatible','cli_batch_protocol_unproven','transactional_installation_review_pending')+@(Get-HookCaFailureCategories)
    $category=if($_.Exception.Message -cin $allowed){$_.Exception.Message}else{'launcher_stopped'}
    $answer=@{category=$category;stage=if($started){'execution_unconfirmed'}else{'local_preflight'};remoteAttempted=if($started){$null}else{$false};rollback=if($started){'verify_result_required'}else{'not_needed'}}
    $nodeExit=2
}finally{
    $values.Clear();if($request){$request.Clear()};$inputJson=$null;$reference=$null;$confirmed=$null;$result=$null;$checked=$null
    if($workspace -and (Test-Path -LiteralPath $workspace)){
        $target=[IO.Path]::GetFullPath($workspace)
        if((Split-Path -Parent $target).TrimEnd('\','/') -ine $runBase -or (Split-Path -Leaf $target) -notmatch '^unimarket-hook-f03-[a-f0-9]{32}$'){
            $answer=@{category='local_workspace_cleanup_unconfirmed';remoteAttempted=$null};$nodeExit=2
        }else{
            try{Remove-Item -LiteralPath $target -Recurse -Force}catch{$answer.localWorkspaceCleanup='unconfirmed';$nodeExit=2}
        }
    }
}
$answer|ConvertTo-Json -Depth 5 -Compress
exit $nodeExit
