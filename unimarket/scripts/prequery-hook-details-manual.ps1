#requires -Version 7.0
param([switch]$CheckOnly,[switch]$ExecuteReadOnly)
$ErrorActionPreference='Stop'
if($args.Count -ne 0 -or ($CheckOnly -and $ExecuteReadOnly)){
    @{category='unsupported_arguments';remoteExecuted=$false;applicationEnabled=$false}|ConvertTo-Json -Compress;return
}
Import-Module (Join-Path $PSScriptRoot 'hook-details-prequery.psm1') -Force
if(-not $ExecuteReadOnly){Get-HookDetailsPrequeryReadiness|ConvertTo-Json -Compress;return}
$workspace=$null;$password=$null;$connection=$null;$reference=$null;$confirmed=$null;$stage='human_session';$answer=$null
function Read-PrivateText([string]$Prompt){
    $value=Read-Host $Prompt -AsSecureString;$buffer=[IntPtr]::Zero
    try{$buffer=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($value);return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($buffer)}
    finally{if($buffer -ne [IntPtr]::Zero){[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($buffer)};$value.Dispose()}
}
try{
    if([Console]::IsInputRedirected -or [Console]::IsOutputRedirected){throw 'human_session_required'}
    foreach($marker in @('CODEX_THREAD_ID','CODEX_SANDBOX','CODEX_CI','CI','GITHUB_ACTIONS')){
        if([Environment]::GetEnvironmentVariable($marker,'Process')){throw 'human_session_required'}
    }
    $stage='target'
    $reference=Read-PrivateText 'Referencia de UniMarket Desarrollo (oculta)'
    $confirmed=Read-PrivateText 'Referencia comparada independientemente en Dashboard (oculta)'
    if($reference -cnotmatch '^[a-z]{20}$' -or $reference -cne $confirmed){throw 'target_mismatch'}
    $caPath=Read-PrivateText 'Ruta absoluta del archivo CA publico aprobado (oculta)'
    $caHash=(Read-PrivateText 'SHA-256 de la CA confirmado independientemente (oculto)').ToLowerInvariant()
    if((Read-Host 'Solo UniMarket Desarrollo, una inspeccion de configuracion del hook: escribe INSPECCION_HOOK_DETALLES') -cne 'INSPECCION_HOOK_DETALLES'){throw 'operator_cancelled'}
    $workspace=Join-Path ([IO.Path]::GetTempPath()) ('unimarket-prequery-'+[Guid]::NewGuid().ToString('N'))
    [void][IO.Directory]::CreateDirectory((Join-Path $workspace 'supabase'))
    [IO.File]::WriteAllText((Join-Path $workspace 'supabase/config.toml'),"project_id='hook_details_prequery'`n[db]`nport=5432`nshadow_port=54320`nmajor_version=17`n[db.seed]`nenabled=false`n")
    $connection=@{target='development';projectRef=$reference;host="db.$reference.supabase.co";port=5432;database='postgres';user='postgres';
        tlsMode='verify-full';caPath=$caPath;caSha256=$caHash}
    $password=Read-Host 'Contrasena PostgreSQL (entrada oculta)' -AsSecureString
    $stage='hook_details_prequery'
    $answer=Invoke-HookDetailsPrequery -Connection $connection -Workspace $workspace -Password $password
}catch{
    $allowed=@('human_session_required','target_mismatch','operator_cancelled','cli_hash_mismatch','ca_hash_mismatch','public_ca_required',
        'hook_plan_rejected','password_invalid','secret_detected','hook_response_invalid','child_timeout')
    $category=if($_.Exception.Message -cin $allowed){$_.Exception.Message}else{'prequery_stopped'}
    $answer=@{category=$category;stage=$stage;applicationEnabled=$false}
}finally{
    if($password){$password.Dispose()};if($connection){$connection.Clear()}
    $reference=$null;$confirmed=$null
    if($workspace -and (Test-Path -LiteralPath $workspace)){
        try{
            $target=[IO.Path]::GetFullPath($workspace)
            if((Split-Path -Parent $target).TrimEnd('\','/') -ine ([IO.Path]::GetFullPath([IO.Path]::GetTempPath())).TrimEnd('\','/') -or
               (Split-Path -Leaf $target) -notmatch '^unimarket-prequery-[a-f0-9]{32}$'){throw 'cleanup_scope_invalid'}
            Remove-Item -LiteralPath $target -Recurse -Force
        }catch{$answer=@{category='local_cleanup_unconfirmed';applicationEnabled=$false}}
    }
}
$answer|ConvertTo-Json -Depth 12 -Compress
