#Requires -Version 7.2
[CmdletBinding()]
param(
  [Parameter(Mandatory)][ValidateSet('preflight','run','features')][string]$Mode,
  [Parameter(Mandatory)][string]$OperationPath,
  [string]$PrivateRoot = (Join-Path $env:USERPROFILE 'Documents/MoFaCTS-functional-tests/production/private')
)
$ErrorActionPreference = 'Stop'
if (!$IsWindows) { throw 'Use the Windows operator who owns this DPAPI credential' }
$repoRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../..')).Path
$PrivateRoot = (Resolve-Path -LiteralPath $PrivateRoot).Path
$OperationPath = (Resolve-Path -LiteralPath $OperationPath).Path
$pin = (Get-Content -LiteralPath (Join-Path $repoRoot 'mofacts/package.json') -Raw | ConvertFrom-Json).engines.node
$node = Join-Path $env:LOCALAPPDATA "MoFaCTS/tools/node-v$pin-win-x64/node.exe"
if (!(Test-Path -LiteralPath $node -PathType Leaf)) { throw 'Repository-pinned Node is not installed at the operator tool path' }
$lock = $null; $child = $null; $payload = $null; $credential = $null
try {
  # Concurrent sign-ins revoke each other. The OS releases this exclusive handle
  # on process exit; no persistent lock service or stale-lock bypass is needed.
  $lock = [IO.File]::Open((Join-Path $PrivateRoot 'browser-run.lock'), 'OpenOrCreate', 'ReadWrite', 'None')
  $account = Get-Content -LiteralPath (Join-Path $PrivateRoot 'student-account.json') -Raw | ConvertFrom-Json
  $credential = Import-Clixml -LiteralPath (Join-Path $PrivateRoot 'student.credential.xml')
  if ($credential -isnot [PSCredential] -or $credential.UserName -cne $account.username -or
      $account.origin -cne 'https://mofacts.optimallearning.org' -or !$account.syntheticOnly -or !$account.historyDownloadAuthorized) { throw 'Production student binding mismatch' }
  $payload = @{ username=$credential.UserName; password=$credential.GetNetworkCredential().Password; operationPath=$OperationPath } | ConvertTo-Json -Compress
  $start = [Diagnostics.ProcessStartInfo]::new($node)
  $start.UseShellExecute=$false; $start.CreateNoWindow=$true; $start.WorkingDirectory=$repoRoot
  $start.RedirectStandardInput=$true; $start.RedirectStandardOutput=$true; $start.RedirectStandardError=$true
  $start.ArgumentList.Add((Join-Path $PSScriptRoot 'production-student.mjs'))
  $start.ArgumentList.Add($Mode); $start.ArgumentList.Add($PrivateRoot)
  $child=[Diagnostics.Process]::Start($start)
  $stdout=$child.StandardOutput.ReadToEndAsync(); $stderr=$child.StandardError.ReadToEndAsync()
  $child.StandardInput.WriteLine($payload); $child.StandardInput.Close()
  $payload=$null; $credential=$null
  if (!$child.WaitForExit(300000)) { $child.Kill($true); $child.WaitForExit(); throw 'Production browser check exceeded five minutes; owned process tree stopped' }
  $stdout.GetAwaiter().GetResult() | Write-Output
  $errors=$stderr.GetAwaiter().GetResult()
  if($errors){[Console]::Error.Write($errors)}
  if($child.ExitCode -ne 0){throw 'Production browser check failed; inspect its private failure record before retrying'}
} finally {
  $payload=$null; $credential=$null
  if($child -and !$child.HasExited){$child.Kill($true);$child.WaitForExit()}
  if($child){$child.Dispose()}; if($lock){$lock.Dispose()}
}
