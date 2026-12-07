#Requires -Version 7.2
[CmdletBinding()]
param(
  [string]$PrivateRoot = (Join-Path $env:USERPROFILE 'Documents/MoFaCTS-functional-tests/production/private')
)
$ErrorActionPreference = 'Stop'
if (!$IsWindows) { throw 'DPAPI credential setup requires the owning Windows account' }
$PrivateRoot = [IO.Path]::GetFullPath($PrivateRoot)
if (!(Test-Path -LiteralPath $PrivateRoot -PathType Container)) { throw 'Create and restrict the production private directory before credential setup' }
$credentialPath = Join-Path $PrivateRoot 'admin.credential.xml'
$accountPath = Join-Path $PrivateRoot 'admin-account.json'
if (Test-Path -LiteralPath $credentialPath -PathType Leaf) { throw 'Administrator credential already exists; replacement requires an explicit rotation' }
if (Test-Path -LiteralPath $accountPath -PathType Leaf) { throw 'Administrator binding already exists; replacement requires an explicit rotation' }
$credential = Get-Credential -Message 'Production administrator used only for Deployment Readiness'
if ($credential -isnot [PSCredential] -or [string]::IsNullOrWhiteSpace($credential.UserName)) { throw 'A production administrator credential is required' }
$credentialWritten = $false; $accountCreated = $false
try {
  $credential | Export-Clixml -LiteralPath $credentialPath
  $credentialWritten = $true
  $binding = [ordered]@{
    origin = 'https://mofacts.optimallearning.org'
    username = $credential.UserName
    administratorOnly = $true
  } | ConvertTo-Json
  $stream = [IO.File]::Open($accountPath, 'CreateNew', 'Write', 'None')
  $accountCreated = $true
  try {
    $bytes = [Text.UTF8Encoding]::new($false).GetBytes($binding + [Environment]::NewLine)
    $stream.Write($bytes, 0, $bytes.Length)
  } finally { $stream.Dispose() }
  'Production readiness credential is DPAPI-bound and ready.'
} catch {
  if ($accountCreated -and (Test-Path -LiteralPath $accountPath -PathType Leaf)) { Remove-Item -LiteralPath $accountPath }
  if ($credentialWritten -and (Test-Path -LiteralPath $credentialPath -PathType Leaf)) { Remove-Item -LiteralPath $credentialPath }
  throw
} finally { $credential = $null }
