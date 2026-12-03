#requires -Version 7.0
param([switch]$CheckOnly,[switch]$ExecuteF03Only)
$ErrorActionPreference='Stop'
if($args.Count -ne 0 -or ($CheckOnly -and $ExecuteF03Only)){
    @{category='unsupported_arguments';remoteAttempted=$false}|ConvertTo-Json -Compress;exit 2
}
Import-Module (Join-Path $PSScriptRoot 'explicit-process.psm1')
Import-Module (Join-Path $PSScriptRoot 'hook-ca-validation.psm1')
$repo=Split-Path -Parent $PSScriptRoot
$workspace=$null;$values=@{};$request=$null;$answer=$null;$started=$false;$exitCode=2
function Read-F03OnlyHidden([string]$Prompt){
    $secure=Read-Host $Prompt -AsSecureString;$buffer=[IntPtr]::Zero
    try{$buffer=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure);return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($buffer)}
    finally{if($buffer -ne [IntPtr]::Zero){[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($buffer)};$secure.Dispose()}
}
try{
    $node=(Get-Command node -CommandType Application -ErrorAction Stop).Source
    $entry=Join-Path $repo 'tools/f03-only/run.mjs'
    $checked=Invoke-ExplicitChild $node @($entry,'--check') @{} $repo '' 30000
    if($checked.Code -ne 0){throw 'local_check_failed'}
    $ready=$checked.Out|ConvertFrom-Json -AsHashtable
    if($ready.category -cne 'F03_only_ready' -or $ready.remoteAttempted -ne $false -or $ready.cliExecuted -ne $false){throw 'invalid_result'}
    if(-not $ExecuteF03Only){$answer=$ready;$exitCode=0}else{
        if([Console]::IsInputRedirected -or [Console]::IsOutputRedirected){throw 'human_session_required'}
        foreach($n in @('CODEX_THREAD_ID','CODEX_SANDBOX','CODEX_CI','CI','GITHUB_ACTIONS')){
            if([Environment]::GetEnvironmentVariable($n,'Process')){throw 'human_session_required'}
        }
        $reference=Read-F03OnlyHidden 'Referencia de UniMarket Desarrollo'
        $confirmed=Read-F03OnlyHidden 'Misma referencia cotejada privadamente en Dashboard'
        if($reference -cnotmatch '^[a-z]{20}$' -or $reference -cne $confirmed){throw 'target_mismatch'}
        if((Read-F03OnlyHidden 'Nombre confirmado: UniMarket Desarrollo') -cne 'UniMarket Desarrollo'){throw 'target_mismatch'}
        $caPath=Read-F03OnlyHidden 'Ruta absoluta de la CA publica aprobada'
        $caHash=(Read-F03OnlyHidden 'SHA-256 aprobado de esa CA').ToLowerInvariant()
        $ca=Test-HookPublicCa -CaPath $caPath -CaSha256 $caHash
        if($ca.category -cne 'ca_valid'){throw $ca.category}
        if((Read-F03OnlyHidden 'Confirma instalacion/ACL y activacion revisadas, sin otros ejecutores; escribe SOLO_F03_CATALOGO') -cne 'SOLO_F03_CATALOGO'){throw 'operator_cancelled'}
        $values['PGPASSWORD']=Read-F03OnlyHidden 'Contrasena PostgreSQL para lecturas de fixtures, sin PAT'
        $values['F03_ONLY_PUBLISHABLE_KEY']=Read-F03OnlyHidden 'Clave publicable del mismo proyecto; nunca service_role ni secret'
        $values['SUPABASE_TELEMETRY_DISABLED']='1'
        $runBase=[IO.Path]::GetFullPath([IO.Path]::GetTempPath()).TrimEnd('\','/')
        $workspace=Join-Path $runBase ('unimarket-f03-only-'+[Guid]::NewGuid().ToString('N'))
        [void][IO.Directory]::CreateDirectory((Join-Path $workspace 'supabase'))
        [IO.File]::WriteAllText((Join-Path $workspace 'supabase/config.toml'),"project_id='f03_catalog_only'`n[db]`nmajor_version=17`n[db.seed]`nenabled=false`n")
        $request=@{profile=@{target='development';projectRef=$reference;host="db.$reference.supabase.co";port=5432;database='postgres';user='postgres';tlsMode='verify-full';caPath=$caPath;caSha256=$caHash};
            confirmedRef=$confirmed;workspace=$workspace;runBase=$runBase;checkpointPath=(Join-Path $runBase 'unimarket-t034-woQ13f/checkpoint.json')}
        $inputJson=$request|ConvertTo-Json -Depth 6 -Compress
        $started=$true
        $result=Invoke-ExplicitChild $node @($entry,'--execute-f03-only') $values $workspace $inputJson 600000
        foreach($secret in @($values.PGPASSWORD,$values.F03_ONLY_PUBLISHABLE_KEY,$reference)){
            if($secret -and ($result.Out.Contains($secret) -or $result.Err.Contains($secret))){throw 'unsafe_output'}
        }
        $answer=$result.Out|ConvertFrom-Json -AsHashtable
        $allowed=@('category','stage','scope','F03Historical','catalogChecks','httpAttempted','httpChecksPassed','denialsPassed','dataUnchanged','artifactsUnchanged','checks','applicationEnabled','T034Complete','remoteAttempted')
        if($answer -isnot [hashtable] -or @($answer.Keys).Where({$_ -cnotin $allowed}).Count -gt 0){throw 'invalid_result'}
        $exitCode=$result.Code
    }
}catch{
    $allowed=@('human_session_required','target_mismatch','local_check_failed','invalid_result','unsafe_output','operator_cancelled')+@(Get-HookCaFailureCategories)
    $category=if($_.Exception.Message -cin $allowed){$_.Exception.Message}else{'F03_only_launcher_stopped'}
    $answer=@{category=$category;remoteAttempted=if($started){$null}else{$false};applicationEnabled=$false;T034Complete=$false};$exitCode=2
}finally{
    $values.Clear();if($request){$request.Clear()};$inputJson=$null;$reference=$null;$confirmed=$null;$result=$null;$checked=$null
    # Remove only this launcher's fresh client workspace, never preserved artifacts.
    if($workspace -and (Test-Path -LiteralPath $workspace)){
        $target=[IO.Path]::GetFullPath($workspace)
        if((Split-Path -Parent $target).TrimEnd('\','/') -ine $runBase -or (Split-Path -Leaf $target) -notmatch '^unimarket-f03-only-[a-f0-9]{32}$'){
            $answer=@{category='local_workspace_scope_invalid';remoteAttempted=$null;T034Complete=$false};$exitCode=2
        }else{try{Remove-Item -LiteralPath $target -Recurse -Force}catch{$answer.localClientWorkspaceRemoval='unconfirmed';$exitCode=2}}
    }
}
$answer|ConvertTo-Json -Depth 6 -Compress
exit $exitCode
