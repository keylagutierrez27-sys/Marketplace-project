#Requires -Version 7.0
[CmdletBinding()]
param([ValidateSet('Check','New','Continue','CheckTechnicalReady','ConfirmTechnical','Cleanup','AuthOnly')][string]$Action='Check',[string]$CheckpointPath,[switch]$CheckOnly)
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
function Invoke-PhaseChild([string]$Node,[string[]]$Arguments,[hashtable]$Values){
    $info=[Diagnostics.ProcessStartInfo]::new();$p=[Diagnostics.Process]::new();$started=$false;$stdout=$null;$stderr=$null
    try{
        $info.FileName=$Node;$info.WorkingDirectory=Split-Path -Parent $PSScriptRoot
        $info.UseShellExecute=$false;$info.CreateNoWindow=$true;$info.RedirectStandardInput=$true;$info.RedirectStandardOutput=$true;$info.RedirectStandardError=$true
        $info.Environment.Clear()
        foreach($n in @('PATH','SystemRoot','WINDIR','ComSpec','TEMP','TMP')){$v=[Environment]::GetEnvironmentVariable($n,'Process');if($v){$info.Environment[$n]=$v}}
        foreach($n in $Values.Keys){$info.Environment[$n]=$Values[$n]}
        $info.Environment['UNIMARKET_TARGET']='development';$info.Environment['UNIMARKET_ENV_SOURCE']='process';$info.Environment['SUPABASE_TELEMETRY_DISABLED']='1'
        $info.ArgumentList.Add((Join-Path $PSScriptRoot 't034-phased.mjs'));foreach($a in $Arguments){$info.ArgumentList.Add($a)}
        $p.StartInfo=$info;$started=$p.Start();if(-not $started){throw 'local_preflight_failed'};$p.StandardInput.Close()
        $outTask=$p.StandardOutput.ReadToEndAsync();$errTask=$p.StandardError.ReadToEndAsync();$p.WaitForExit()
        $stdout=$outTask.GetAwaiter().GetResult();$stderr=$errTask.GetAwaiter().GetResult();$r=$stdout|ConvertFrom-Json -AsHashtable
        if($r -isnot [System.Collections.IDictionary] -or $r['protocol'] -cne 'unimarket-t034-phases-v1'){throw 'invalid_result'}
        $categories=@('local_ready_remote_review_required','awaiting_sql_editor','ready_auth_only','technical_session_ready','technical_acknowledged','passed','aborted_clean','remote_review_required',
          'phase_contract_invalid','phase_hash_mismatch','phase_action_invalid','missing_synthetic_password','missing_checkpoint','pending_manifest','controller_busy','closed_run',
          'phase_state_invalid','target_mismatch','missing_input','checkpoint_changed','phased_entry_stopped','identity_mismatch','inventory_invalid','inventory_mismatch',
          'unexpected_resources','fixture_identity_mismatch','fixture_write_rejected','fixture_response_uncertain','uncertain_account_requires_reconciliation',
          'uncertain_write_requires_reconciliation','phase_requires_review','business_absence_unconfirmed','business_resources_present','absence_not_confirmed',
          'sql_artifact_changed','functional_cases_failed','inventory_visibility_unconfirmed','manual_sql_required','count_mismatch','cleanup_partial','phase_execution_failed',
          'pre_disable_session_lost','pre_disable_session_expired','technical_change_not_confirmed','technical_wait_timeout','technical_signal_invalid','cleanup_snapshot_mismatch')
        if($r['category'] -cnotin $categories){throw 'invalid_result'}
        $safe=[ordered]@{categoria=$r['category'];salida=$p.ExitCode}
        foreach($n in @('remoteExecutionReady','localImplementationReady','lockReleased','sqlFilesReady')){if($r.ContainsKey($n) -and $r[$n] -is [bool]){$safe[$n]=$r[$n]}}
        foreach($n in @('accountsCreated','registeredMembers','registeredProducts','registeredRequests')){
            if($r.ContainsKey($n) -and $r[$n] -is [long] -and $r[$n] -ge 0 -and $r[$n] -le 5){$safe[$n]=$r[$n]}
        }
        if($r.ContainsKey('stage') -and $r['stage'] -cin @('accounts','members_wait','fixtures','technical_wait','cases_ready','cases_running','business_wait','auth_ready','auth_cleaning','completed','blocked')){$safe['etapa']=$r['stage']}
        if($r.ContainsKey('directoryName') -and $r['directoryName'] -cmatch '^unimarket-t034-[A-Za-z0-9]+$'){$safe['temporal']=$r['directoryName']}
        if($r.ContainsKey('accountsAbsenceVerified') -and $r['accountsAbsenceVerified'] -eq 5){$safe['accountsAbsenceVerified']=5}
        if($r.ContainsKey('cases')){
            $cases=[ordered]@{};foreach($i in 1..11){$id='F{0:D2}' -f $i;if($r['cases'][$id] -cin @('not_run','running','observed','passed','failed')){$cases[$id]=$r['cases'][$id]}}
            $safe['casos']=$cases
        }
        if($safe.categoria -cin @('passed','aborted_clean') -and ($p.ExitCode -ne 0 -or $safe['lockReleased'] -ne $true -or $safe['accountsAbsenceVerified'] -ne 5)){throw 'invalid_result'}
        if($safe.categoria -ceq 'awaiting_sql_editor' -and ($p.ExitCode -ne 0 -or $safe['sqlFilesReady'] -ne $true)){throw 'invalid_result'}
        return $safe
    }finally{
        if($started -and -not $p.HasExited){$p.Kill($true);$p.WaitForExit()};$info.Environment.Clear();$Values.Clear();$stdout=$null;$stderr=$null;$p.Dispose()
    }
}
function Invoke-PhasedManual{
    $values=@{}
    try{
        $chosen=$Action;$only=$CheckOnly
        . (Join-Path $PSScriptRoot 't034-manual.ps1') # functions only; never invokes the legacy executor
        $node=Get-Command node -CommandType Application -ErrorAction Stop|Select-Object -First 1
        $check=Invoke-PhaseChild $node.Source @('check') @{}
        if($only -or $chosen -eq 'Check'){Write-Output ($check|ConvertTo-Json -Depth 4 -Compress);return [int]$check.salida}
        if($chosen -cin @('CheckTechnicalReady','ConfirmTechnical')){
            if(-not $CheckpointPath){throw 'missing_checkpoint'}
            $localVerb=if($chosen -eq 'CheckTechnicalReady'){'technical-readiness'}else{'confirm-technical'}
            $ack=Invoke-PhaseChild $node.Source @($localVerb,$CheckpointPath) @{}
            Write-Output ($ack|ConvertTo-Json -Depth 4 -Compress);return [int]$ack.salida
        }
        if($check.categoria -cne 'local_ready_remote_review_required' -or $check.remoteExecutionReady -ne $true){throw 'remote_review_required'}
        if($chosen -ne 'New' -and -not $CheckpointPath){throw 'missing_checkpoint'}
        if($chosen -eq 'New' -and $CheckpointPath){throw 'phase_action_invalid'}
        foreach($n in @('SUPABASE_URL','SUPABASE_ACCESS_TOKEN','UNIMARKET_CONFIRMED_PROJECT_REF')){$values[$n]=Read-T034Hidden $n}
        if(-not(Test-T034Destination $values $values['UNIMARKET_CONFIRMED_PROJECT_REF'])){throw 'target_mismatch'}
        if($chosen -cin @('New','Continue')){
            $values['SUPABASE_PUBLISHABLE_KEY']=Read-T034Hidden 'SUPABASE_PUBLISHABLE_KEY'
            foreach($a in @('A','B','C','D','E')){$values["T034_PASSWORD_$a"]=Read-T034Hidden "contraseña sintética de $a (la misma al continuar; nunca datos reales)"}
        }
        $verb=switch($chosen){'New'{'new'} 'Continue'{'continue'} 'Cleanup'{'cleanup'} 'AuthOnly'{'auth-only'}}
        $argsList=@($verb);if($CheckpointPath){$argsList+=$CheckpointPath}
        $result=Invoke-PhaseChild $node.Source $argsList $values;Write-Output ($result|ConvertTo-Json -Depth 4 -Compress);return [int]$result.salida
    }catch{
        $category=if($_.Exception.Message -cin @('remote_review_required','missing_checkpoint','phase_action_invalid','target_mismatch','invalid_result')){$_.Exception.Message}else{'local_preflight_failed'}
        Write-Output "categoria=$category; salida=2";return 2
    }finally{$values.Clear()}
}
if($MyInvocation.InvocationName -ne '.'){$output=@(Invoke-PhasedManual);$output|Select-Object -SkipLast 1|ForEach-Object{Write-Output $_};exit [int]$output[-1]}
