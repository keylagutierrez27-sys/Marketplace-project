#Requires -Version 7.0
[CmdletBinding()]
param([string]$ManifestPath,[switch]$CheckOnly)
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
function Invoke-AuthorityReadOnly {
    $values=@{}; $info=$null; $process=$null; $stdout=$null; $stderr=$null
    try {
        $localOnly=$CheckOnly
        . (Join-Path $PSScriptRoot 't034-manual.ps1')
        if (-not $ManifestPath) {
            $locks=@(Get-ChildItem -LiteralPath ([IO.Path]::GetTempPath()) -File | Where-Object {$_.Name -cmatch '^unimarket-t034-[a-f0-9]{64}\.lock$'})
            if($locks.Count -ne 1){throw 'local_scope_invalid'}
            $lock=Get-Content -LiteralPath $locks[0].FullName -Raw | ConvertFrom-Json
            if($lock.directory -cnotmatch '^unimarket-t034-[A-Za-z0-9]+$'){throw 'local_scope_invalid'}
            $ManifestPath=Join-Path ([IO.Path]::GetTempPath()) "$($lock.directory)/manifest.json"
        }
        $node=Get-Command node -CommandType Application -ErrorAction Stop | Select-Object -First 1
        $info=[Diagnostics.ProcessStartInfo]::new();$info.FileName=$node.Source
        $info.WorkingDirectory=Split-Path -Parent $PSScriptRoot
        $info.UseShellExecute=$false;$info.CreateNoWindow=$true
        $info.RedirectStandardInput=$true;$info.RedirectStandardOutput=$true;$info.RedirectStandardError=$true
        $info.Environment.Clear()
        foreach($n in @('PATH','SystemRoot','WINDIR','ComSpec','TEMP','TMP')){
            $v=[Environment]::GetEnvironmentVariable($n,'Process');if($v){$info.Environment[$n]=$v}
        }
        if($localOnly){$values['T034_AUTHORITY_CHECK_ONLY']='1'}else{
            foreach($n in @('SUPABASE_URL','SUPABASE_ACCESS_TOKEN','UNIMARKET_CONFIRMED_PROJECT_REF')){
                $values[$n]=Read-T034Hidden $n
                if([string]::IsNullOrWhiteSpace($values[$n])){throw 'missing_or_invalid_input'}
            }
            if(-not(Test-T034Destination $values $values['UNIMARKET_CONFIRMED_PROJECT_REF'])){throw 'target_mismatch'}
        }
        foreach($n in $values.Keys){$info.Environment[$n]=$values[$n]}
        $info.Environment['UNIMARKET_TARGET']='development';$info.Environment['SUPABASE_TELEMETRY_DISABLED']='1'
        $info.ArgumentList.Add((Join-Path $PSScriptRoot 't034-authority-readonly.mjs'));$info.ArgumentList.Add($ManifestPath)
        $process=[Diagnostics.Process]::new();$process.StartInfo=$info
        if(-not $process.Start()){throw 'local_scope_invalid'}
        $process.StandardInput.Close();$outTask=$process.StandardOutput.ReadToEndAsync();$errTask=$process.StandardError.ReadToEndAsync()
        $process.WaitForExit();$stdout=$outTask.GetAwaiter().GetResult();$stderr=$errTask.GetAwaiter().GetResult()
        $r=$stdout|ConvertFrom-Json -AsHashtable
        if($r -isnot [System.Collections.IDictionary] -or -not $r.ContainsKey('category')){throw 'invalid_result'}
        $safe=[ordered]@{category='invalid_result'}
        if($r['category'] -ceq 'metadata_read' -and $process.ExitCode -eq 0){
            foreach($n in @('current_user','session_user')){if($r[$n] -cnotmatch '^[A-Za-z_][A-Za-z0-9_$]{0,62}$'){throw 'invalid_result'}}
            $tables=@('unimarket_demo_members','unimarket_products','unimarket_purchase_requests')
            $flags=@('exists','schema_usage','plpgsql_usage','select','insert','update','delete','owner_authority','unfiltered_rls')
            if($r.tables -isnot [array] -or $r.tables.Count -ne 3 -or @($r.tables.table|Sort-Object -Unique).Count -ne 3){throw 'invalid_result'}
            $rows=@(foreach($t in $r.tables){
                if($t.table -cnotin $tables){throw 'invalid_result'}
                $row=[ordered]@{table=$t.table}
                foreach($f in $flags){if($t[$f] -isnot [bool]){throw 'invalid_result'};$row[$f]=$t[$f]}
                $row
            })
            $safe=[ordered]@{category='metadata_read';current_user=$r.current_user;session_user=$r.session_user;tables=$rows}
        }elseif($r['category'] -ceq 'ready_readonly' -and $process.ExitCode -eq 0){$safe=[ordered]@{category='ready_readonly';remoteExecuted=$false}}
        elseif($r['category'] -cin @('local_scope_invalid','missing_or_invalid_input','target_mismatch','provider_rejected','unexpected_response','diagnostic_stopped')){
            $safe.category=$r['category']
            if($r.ContainsKey('stage') -and $r.stage -cin @('local_validation','target','sql_authority_readonly')){$safe['stage']=$r.stage}
            if($r.ContainsKey('httpStatus') -and $r.httpStatus -is [long] -and $r.httpStatus -ge 100 -and $r.httpStatus -le 599){$safe['httpStatus']=$r.httpStatus}
            if($r.ContainsKey('providerCode') -and $r.providerCode -cin @('42501','42P01','42601','invalid_json','unauthorized','forbidden')){$safe['providerCode']=$r.providerCode}
        }
        Write-Output ($safe|ConvertTo-Json -Depth 5 -Compress)
        if($safe.category -cin @('metadata_read','ready_readonly')){return 0};return 2
    }catch{
        $category=if($_.Exception.Message -cin @('local_scope_invalid','missing_or_invalid_input','target_mismatch','invalid_result')){$_.Exception.Message}else{'local_preflight_failed'}
        Write-Output "category=$category; salida=2";return 2
    }finally{
        if($process){if(-not $process.HasExited){$process.Kill($true);$process.WaitForExit()};$process.Dispose()}
        if($info){$info.Environment.Clear()};$values.Clear();$stdout=$null;$stderr=$null
    }
}
if($MyInvocation.InvocationName -ne '.'){
    $result=@(Invoke-AuthorityReadOnly);$result|Select-Object -SkipLast 1|ForEach-Object{Write-Output $_};exit [int]$result[-1]
}
