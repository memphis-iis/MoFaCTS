#Requires -Version 7.2
[CmdletBinding()]
param(
    [Parameter(Mandatory)][ValidatePattern('^[a-f0-9]{64}$')][string]$PublicKeySha256,
    [string]$PrivateRoot = (Join-Path $env:USERPROFILE 'Documents/MoFaCTS-functional-tests/regular-staging/private')
)
# Approved operator-to-Chrome credential handoff. This performs no sign-in and
# writes no plaintext credential. The browser process alone holds the private key.
$ErrorActionPreference = 'Stop'
if (!$IsWindows) { throw 'The saved student credential requires the owning Windows account' }
$repoRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../..')).Path
$publicKeyPath = Join-Path $repoRoot 'tmp/functional-credential-bridge-public.pem'
$envelopePath = Join-Path $repoRoot 'tmp/functional-credential-envelope.json'

# Use the same bytes for fingerprint verification and key import.
$keyBytes = [IO.File]::ReadAllBytes($publicKeyPath)
$keyFingerprint = [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($keyBytes)).ToLowerInvariant()
if ($keyFingerprint -cne $PublicKeySha256) { throw 'Browser public key fingerprint mismatch' }
$publicPem = [Text.Encoding]::ASCII.GetString($keyBytes).Trim()
if ($publicPem -cnotmatch '\A-----BEGIN PUBLIC KEY-----\r?\n[A-Za-z0-9+/=\r\n]+\r?\n-----END PUBLIC KEY-----\z') {
    throw 'Expected one SPKI public key from the browser'
}

$rsa = [Security.Cryptography.RSA]::Create()
$plaintext = $null
$payload = $null
$credential = $null
try {
    $rsa.ImportFromPem($publicPem)
    if ($rsa.KeySize -ne 3072) { throw 'Unexpected browser encryption key size' }

    $account = Get-Content -LiteralPath (Join-Path $PrivateRoot 'student-account.json') -Raw | ConvertFrom-Json
    $credential = Import-Clixml -LiteralPath (Join-Path $PrivateRoot 'student.credential.xml')
    if ($credential -isnot [PSCredential] -or $credential.UserName -cne $account.username -or
        $account.userId -isnot [string] -or [string]::IsNullOrWhiteSpace($account.userId)) {
        throw 'Dedicated student identity mismatch'
    }
    $payload = @{
        origin = 'https://staging.optimallearning.org'
        username = $credential.UserName
        password = $credential.GetNetworkCredential().Password
        userId = $account.userId
        expiresAt = [DateTimeOffset]::UtcNow.AddMinutes(3).ToUnixTimeMilliseconds()
    } | ConvertTo-Json -Compress
    $plaintext = [Text.Encoding]::UTF8.GetBytes($payload)
    $encrypted = $rsa.Encrypt($plaintext, [Security.Cryptography.RSAEncryptionPadding]::OaepSHA256)
    $envelope = @{
        schema = 'MoFaCTSStudentCredentialEnvelopeV1'
        publicKeySha256 = $PublicKeySha256
        ciphertext = [Convert]::ToBase64String($encrypted)
    } | ConvertTo-Json -Compress
    $envelopeBytes = [Text.Encoding]::UTF8.GetBytes($envelope)
    $output = [IO.File]::Open($envelopePath, [IO.FileMode]::CreateNew, [IO.FileAccess]::Write)
    try { $output.Write($envelopeBytes, 0, $envelopeBytes.Length) }
    finally { $output.Dispose() }
    'Encrypted student credential envelope prepared; expires in three minutes.'
} finally {
    if ($plaintext) { [Array]::Clear($plaintext, 0, $plaintext.Length) }
    $payload = $null
    $credential = $null
    $rsa.Dispose()
}
