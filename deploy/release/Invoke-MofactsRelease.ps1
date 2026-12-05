[CmdletBinding()]
param(
    [Parameter(Mandatory=$true)][ValidateSet('preflight','deploy','status','rollback','accept')][string]$Action,
    [Parameter(Mandatory=$true)][string]$Manifest,
    [Parameter(Mandatory=$true)][string]$NodeExecutable,
    [string]$Acceptance,
    [string]$PersonalExport,
    [string]$ExportExpectation
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
if ($PSVersionTable.PSVersion -lt [version]'7.4') { throw 'Use PowerShell 7.4 or newer.' }
$PSNativeCommandUseErrorActionPreference = $true
$PinnedNode = & (Join-Path $PSScriptRoot '../resolve-node-runtime.ps1') -NodeExecutable $NodeExecutable
$Arguments = @((Join-Path $PSScriptRoot 'run.mjs'), $Action, (Resolve-Path -LiteralPath $Manifest).Path)
if ($Action -eq 'accept') {
    foreach ($InputFile in @($Acceptance, $PersonalExport, $ExportExpectation)) {
        if ([string]::IsNullOrWhiteSpace($InputFile)) { throw 'Acceptance requires its observations, private personal export and private expectation.' }
        $Arguments += (Resolve-Path -LiteralPath $InputFile).Path
    }
} elseif ($Acceptance -or $PersonalExport -or $ExportExpectation) {
    throw 'Acceptance inputs belong only to the accept operation.'
}
& $PinnedNode @Arguments
if ($LASTEXITCODE -ne 0) { throw 'Release operation failed. Inspect status and retained evidence before retrying.' }
