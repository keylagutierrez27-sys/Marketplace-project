#Requires -Version 7.0
[CmdletBinding()]
param([switch]$CheckOnly)
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
function Invoke-InventoryMetadata {
    $values=@{};$info=$null;$child=$null;$stdout=$null;$stderr=$null
    try {
        $localOnly=$CheckOnly
        . (Join-Path $PSScriptRoot 't034-manual.ps1')
        $node=Get-Command node -CommandType Application -ErrorAction Stop|Select-Object -First 1
        $info=[Diagnostics.ProcessStartInfo]::new();$info.FileName=$node.Source
        $info.WorkingDirectory=Split-Path -Parent $PSScriptRoot
        $info.UseShellExecute=$false;$info.CreateNoWindow=$true
        $info.RedirectStandardInput=$true;$info.RedirectStandardOutput=$true;$info.RedirectStandardError=$true
        $info.Environment.Clear()
        foreach($n in @('PATH','SystemRoot','WINDIR','ComSpec','TEMP','TMP')){
            $v=[Environment]::GetEnvironmentVariable($n,'Process');if($v){$info.Environment[$n]=$v}
        }
        $info.ArgumentList.Add((Join-Path $PSScriptRoot 't034-inventory-metadata.mjs'))
        if($localOnly){$info.ArgumentList.Add('--check-only')}else{
            foreach($n in @('SUPABASE_URL','UNIMARKET_CONFIRMED_PROJECT_REF','SUPABASE_ACCESS_TOKEN')){
                $values[$n]=Read-T034Hidden $n
                if([string]::IsNullOrWhiteSpace($values[$n])){throw 'invalid_input'}
            }
            if(-not(Test-T034Destination $values $values['UNIMARKET_CONFIRMED_PROJECT_REF'])){throw 'target_mismatch'}
            # Canonical origin matches the exact private destination comparison in Node.
            $values['SUPABASE_URL']=([Uri]$values['SUPABASE_URL']).GetLeftPart([UriPartial]::Authority)
        }
        foreach($n in $values.Keys){$info.Environment[$n]=$values[$n]}
        $info.Environment['UNIMARKET_TARGET']='development';$info.Environment['SUPABASE_TELEMETRY_DISABLED']='1'
        $child=[Diagnostics.Process]::new();$child.StartInfo=$info
        if(-not $child.Start()){throw 'local_failed'}
        $child.StandardInput.Close();$outTask=$child.StandardOutput.ReadToEndAsync();$errTask=$child.StandardError.ReadToEndAsync()
        $child.WaitForExit();$stdout=$outTask.GetAwaiter().GetResult();$stderr=$errTask.GetAwaiter().GetResult()
        $r=$stdout|ConvertFrom-Json -AsHashtable
        if($r -isnot [System.Collections.IDictionary]){throw 'invalid_response'}
        if($r.category -ceq 'metadata_read' -and $child.ExitCode -eq 0){
            foreach($n in @('current_user','session_user')){if($r[$n] -cnotmatch '^[A-Za-z_][A-Za-z0-9_$]{0,62}$'){throw 'invalid_response'}}
            if($r.rolbypassrls -isnot [bool]){throw 'invalid_response'}
            $tables=@('unimarket_demo_members','unimarket_products','unimarket_purchase_requests')
            if($r.tables -isnot [array] -or $r.tables.Count -ne 3 -or @($r.tables.table|Sort-Object -Unique).Count -ne 3){throw 'invalid_response'}
            $safeTables=@(foreach($t in $r.tables){
                if($t.table -cnotin $tables){throw 'invalid_response'}
                $row=[ordered]@{table=$t.table}
                foreach($f in @('relrowsecurity','relforcerowsecurity','row_security_active','select')){
                    if($t[$f] -isnot [bool]){throw 'invalid_response'};$row[$f]=$t[$f]
                };$row
            })
            # Only the requested roles/booleans and fixed table labels leave this launcher.
            [ordered]@{current_user=$r.current_user;session_user=$r.session_user;rolbypassrls=$r.rolbypassrls;tables=$safeTables}|ConvertTo-Json -Depth 5 -Compress
            return 0
        }
        if($r.category -ceq 'ready_readonly' -and $child.ExitCode -eq 0){
            Write-Output '{"category":"ready_readonly","remoteExecuted":false}';return 0
        }
        $allowed=@('invalid_input','target_mismatch','connection_failed','provider_rejected','invalid_response','metadata_unconfirmed','diagnostic_stopped')
        if($r.category -cnotin $allowed){throw 'invalid_response'}
        $safe=[ordered]@{category=$r.category}
        if($r.stage -cin @('local_validation','target','metadata')){$safe['stage']=$r.stage}
        Write-Output ($safe|ConvertTo-Json -Compress);return 2
    }catch{
        $category=if($_.Exception.Message -cin @('invalid_input','target_mismatch','invalid_response')){$_.Exception.Message}else{'local_failed'}
        Write-Output ( @{category=$category}|ConvertTo-Json -Compress );return 2
    }finally{
        if($child){if(-not $child.HasExited){$child.Kill($true);$child.WaitForExit()};$child.Dispose()}
        if($info){$info.Environment.Clear()};$values.Clear();$stdout=$null;$stderr=$null
    }
}
if($MyInvocation.InvocationName -ne '.'){
    $output=@(Invoke-InventoryMetadata);$output|Select-Object -SkipLast 1|ForEach-Object{Write-Output $_};exit [int]$output[-1]
}
