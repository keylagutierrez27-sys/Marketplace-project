#requires -Version 7.0
param([Parameter(Mandatory)][string]$OutputDirectory,
      [ValidateSet('tls-lab.invalid','localhost')][string]$DnsName='tls-lab.invalid')
$ErrorActionPreference = 'Stop'
# Synthetic keys only. No certificate store, environment or real credentials.
[void][IO.Directory]::CreateDirectory($OutputDirectory)
$keys = [Collections.Generic.List[IDisposable]]::new()
$certificates = [Collections.Generic.List[IDisposable]]::new()
try {
    $now = [DateTimeOffset]::UtcNow
    function New-LabCa([string]$Name) {
        $key = [Security.Cryptography.RSA]::Create(2048)
        $keys.Add($key)
        $request = [Security.Cryptography.X509Certificates.CertificateRequest]::new(
            "CN=$Name", $key, [Security.Cryptography.HashAlgorithmName]::SHA256,
            [Security.Cryptography.RSASignaturePadding]::Pkcs1)
        $request.CertificateExtensions.Add([Security.Cryptography.X509Certificates.X509BasicConstraintsExtension]::new($true, $false, 0, $true))
        $request.CertificateExtensions.Add([Security.Cryptography.X509Certificates.X509KeyUsageExtension]::new(
            [Security.Cryptography.X509Certificates.X509KeyUsageFlags]::KeyCertSign, $true))
        $certificate = $request.CreateSelfSigned($now.AddYears(-2), $now.AddYears(2))
        $certificates.Add($certificate)
        return $certificate
    }
    $ca = New-LabCa 'UniMarket synthetic TLS CA'
    $otherCa = New-LabCa 'UniMarket unrelated synthetic CA'
    [IO.File]::WriteAllText((Join-Path $OutputDirectory 'ca.pem'), $ca.ExportCertificatePem())
    [IO.File]::WriteAllText((Join-Path $OutputDirectory 'other-ca.pem'), $otherCa.ExportCertificatePem())
    foreach ($variant in @('valid', 'expired')) {
        $key = [Security.Cryptography.RSA]::Create(2048)
        $keys.Add($key)
        $request = [Security.Cryptography.X509Certificates.CertificateRequest]::new(
            "CN=$DnsName", $key, [Security.Cryptography.HashAlgorithmName]::SHA256,
            [Security.Cryptography.RSASignaturePadding]::Pkcs1)
        $san = [Security.Cryptography.X509Certificates.SubjectAlternativeNameBuilder]::new()
        $san.AddDnsName($DnsName)
        $request.CertificateExtensions.Add($san.Build())
        $request.CertificateExtensions.Add([Security.Cryptography.X509Certificates.X509BasicConstraintsExtension]::new($false, $false, 0, $true))
        $oids = [Security.Cryptography.OidCollection]::new()
        [void]$oids.Add([Security.Cryptography.Oid]::new('1.3.6.1.5.5.7.3.1'))
        $request.CertificateExtensions.Add([Security.Cryptography.X509Certificates.X509EnhancedKeyUsageExtension]::new($oids, $true))
        $start = $now.AddDays(-1)
        $end = $now.AddDays(10)
        if ($variant -eq 'expired') { $start = $now.AddDays(-20); $end = $now.AddDays(-10) }
        $serial = [Security.Cryptography.RandomNumberGenerator]::GetBytes(16)
        $certificate = $request.Create($ca, $start, $end, $serial)
        $certificates.Add($certificate)
        [IO.File]::WriteAllText((Join-Path $OutputDirectory "$variant.pem"), $certificate.ExportCertificatePem())
        [IO.File]::WriteAllText((Join-Path $OutputDirectory "$variant-key.pem"), $key.ExportPkcs8PrivateKeyPem())
    }
}
finally {
    foreach ($certificate in $certificates) { $certificate.Dispose() }
    foreach ($key in $keys) { $key.Dispose() }
}
