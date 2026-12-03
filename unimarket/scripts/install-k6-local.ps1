#requires -Version 7.0
# Explicitly invoked installation only. No account, PATH change or load test.
param()
$ErrorActionPreference='Stop'
$staging=$null
$stage='local_preflight'
try{
    if($args.Count -ne 0 -or [Runtime.InteropServices.RuntimeInformation]::OSArchitecture.ToString() -cne 'X64'){throw 'local_platform_invalid'}
    $root=Split-Path -Parent $PSScriptRoot
    $pin=Get-Content -LiteralPath (Join-Path $root 'tools/k6/version.json') -Raw|ConvertFrom-Json
    if($pin.version -cne '2.4.0' -or $pin.platform -cne 'windows-amd64'){throw 'tool_pin_invalid'}
    $archiveName='k6-v2.4.0-windows-amd64.zip'
    if($pin.archiveUrl -cne ('https://github.com/grafana/k6/releases/download/v2.4.0/'+$archiveName) -or
       $pin.checksumsUrl -cne 'https://github.com/grafana/k6/releases/download/v2.4.0/k6-v2.4.0-checksums.txt'){throw 'official_source_required'}
    $base=Join-Path $root '.tools/k6'
    [void][IO.Directory]::CreateDirectory($base)
    foreach($folder in @((Join-Path $root '.tools'),$base)){
        if((Get-Item -LiteralPath $folder).Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'local_scope_invalid'}
    }
    $staging=Join-Path $base ('_install-'+[Guid]::NewGuid().ToString('N'))
    [void][IO.Directory]::CreateDirectory($staging)
    $archive=Join-Path $staging $archiveName;$checksums=Join-Path $staging 'checksums.txt'
    $stage='checksums_download';Invoke-WebRequest -Uri $pin.checksumsUrl -OutFile $checksums
    if((Get-FileHash -LiteralPath $checksums -Algorithm SHA256).Hash.ToLowerInvariant() -cne $pin.checksumsSha256){throw 'checksums_integrity_failed'}
    $entries=@([IO.File]::ReadAllLines($checksums)|Where-Object{$_ -match ('\s+\*?'+[regex]::Escape($archiveName)+'$')})
    if($entries.Count -ne 1 -or ($entries[0] -split '\s+')[0] -cne $pin.archiveSha256){throw 'archive_pin_mismatch'}
    $stage='archive_download';Invoke-WebRequest -Uri $pin.archiveUrl -OutFile $archive
    if((Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash.ToLowerInvariant() -cne $pin.archiveSha256){throw 'archive_integrity_failed'}
    $stage='archive_inspection';$zip=[IO.Compression.ZipFile]::OpenRead($archive)
    try{foreach($entry in $zip.Entries){$name=$entry.FullName.Replace('\','/');if($name.StartsWith('/') -or $name -match '^[A-Za-z]:' -or $name.Split('/') -contains '..'){throw 'archive_scope_invalid'}}}
    finally{$zip.Dispose()}
    $stage='archive_extraction';Expand-Archive -LiteralPath $archive -DestinationPath (Join-Path $staging 'extracted')
    $files=@(Get-ChildItem -LiteralPath (Join-Path $staging 'extracted') -Filter k6.exe -File -Recurse)
    if($files.Count -ne 1){throw 'archive_layout_invalid'}
    $binaryHash=(Get-FileHash -LiteralPath $files[0].FullName -Algorithm SHA256).Hash.ToLowerInvariant()
    if($pin.executableSha256 -and $pin.executableSha256 -cne $binaryHash){throw 'binary_pin_mismatch'}
    $stage='local_copy';$destination=Join-Path $base '2.4.0';[void][IO.Directory]::CreateDirectory($destination)
    if((Get-Item -LiteralPath $destination).Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'local_scope_invalid'}
    $exe=Join-Path $destination 'k6.exe'
    if(Test-Path -LiteralPath $exe){if((Get-FileHash -LiteralPath $exe -Algorithm SHA256).Hash.ToLowerInvariant() -cne $binaryHash){throw 'existing_binary_mismatch'}}
    else{Copy-Item -LiteralPath $files[0].FullName -Destination $exe}
    @{status='installed_project_local';version=$pin.version;archiveVerified=$true;officialChecksumsVerified=$true;executableSha256=$binaryHash;globalPathChanged=$false;loadExecuted=$false}|ConvertTo-Json -Compress
}catch{
    $allowed=@('local_platform_invalid','tool_pin_invalid','official_source_required','local_scope_invalid','checksums_integrity_failed','archive_pin_mismatch','archive_integrity_failed','archive_scope_invalid','archive_layout_invalid','binary_pin_mismatch','existing_binary_mismatch')
    $httpCode=if($_.Exception.Response.StatusCode){[int]$_.Exception.Response.StatusCode}else{$null}
    @{status='blocked';stage=$stage;httpStatus=$httpCode;exceptionType=$_.Exception.GetType().Name;category=if($_.Exception.Message -cin $allowed){$_.Exception.Message}else{'official_download_or_install_failed'};loadExecuted=$false}|ConvertTo-Json -Compress
    exit 1
}finally{
    if($staging -and (Test-Path -LiteralPath $staging)){
        $resolved=[IO.Path]::GetFullPath($staging)
        if((Split-Path -Parent $resolved) -ine [IO.Path]::GetFullPath($base) -or (Split-Path -Leaf $resolved) -notmatch '^_install-[a-f0-9]{32}$'){throw 'cleanup_scope_invalid'}
        Remove-Item -LiteralPath $resolved -Recurse -Force
    }
}
