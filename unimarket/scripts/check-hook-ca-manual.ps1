#requires -Version 7.0
param([switch]$InputFromStdin)
$ErrorActionPreference='Stop'
Import-Module (Join-Path $PSScriptRoot 'hook-ca-validation.psm1') -Force
function Read-CaHidden([string]$Prompt){
    $secure=Read-Host $Prompt -AsSecureString;$buffer=[IntPtr]::Zero
    try{$buffer=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure);return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($buffer)}
    finally{if($buffer -ne [IntPtr]::Zero){[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($buffer)};$secure.Dispose()}
}
try{
    if($args.Count -ne 0){throw 'ca_input_invalid'}
    if($InputFromStdin){
        $text=[Console]::In.ReadToEnd();if($text.Length -gt 16000){throw 'ca_input_invalid'}
        $inputData=$text|ConvertFrom-Json -AsHashtable
        if($inputData -isnot [hashtable] -or $inputData.Count -ne 2 -or -not $inputData.ContainsKey('caPath') -or -not $inputData.ContainsKey('caSha256') -or
           $inputData.caPath -isnot [string] -or $inputData.caSha256 -isnot [string]){throw 'ca_input_invalid'}
        $caPath=$inputData.caPath;$caHash=$inputData.caSha256
    }else{
        $caPath=Read-CaHidden 'Ruta absoluta de la CA publica aprobada, sin comillas ni espacios externos'
        $caHash=Read-CaHidden 'SHA-256 aprobado de ese archivo'
    }
    $answer=Test-HookPublicCa -CaPath $caPath -CaSha256 $caHash
}catch{$answer=@{category='ca_input_invalid';stage='local_ca_validation';exitCode=1;remoteAttempted=$false}}
finally{$caPath=$null;$caHash=$null;$text=$null;if($inputData -is [hashtable]){$inputData.Clear()}}
$answer|ConvertTo-Json -Compress
exit $answer.exitCode
