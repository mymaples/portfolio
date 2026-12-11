<#
.SYNOPSIS
  Read-only summary of why Windows Update keeps failing.
.DESCRIPTION
  Collects recent Windows Update errors from the System event log, free space
  on C:, whether a restart is pending, and the last installed updates.
  Changes nothing. Prints the report on screen; add -OutFile to save a copy.
.EXAMPLE
  .\windows-update-report.ps1 -Days 30
#>
[CmdletBinding()]
param(
    [int]$Days = 14,
    [string]$OutFile
)

$since = (Get-Date).AddDays(-$Days)

$failures = Get-WinEvent -FilterHashtable @{
    LogName      = 'System'
    ProviderName = 'Microsoft-Windows-WindowsUpdateClient'
    Level        = 2    # 2 = Error
    StartTime    = $since
} -ErrorAction SilentlyContinue

$codes = $failures | ForEach-Object {
    if ($_.Message -match '0x[0-9A-Fa-f]{8}') { $Matches[0] }
} | Group-Object | Sort-Object Count -Descending

$freeGB  = [math]::Round((Get-PSDrive -Name C).Free / 1GB, 1)
$restart = Test-Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\WindowsUpdate\Auto Update\RebootRequired'

$lines = @(
    "Windows Update report, $(Get-Date -Format 'yyyy-MM-dd HH:mm')"
    "Failed installs, last $Days days : $(@($failures).Count)"
    "Free space on C:                : $freeGB GB"
    "Restart pending                 : $restart"
    ''
    'Most common error codes:'
)
$lines += $codes | ForEach-Object { '  {0}  x{1}' -f $_.Name, $_.Count }
$lines += ''
$lines += 'Last 5 installed updates:'
$lines += Get-HotFix | Sort-Object InstalledOn -Descending |
          Select-Object -First 5 |
          ForEach-Object { '  {0}  {1:yyyy-MM-dd}' -f $_.HotFixID, $_.InstalledOn }

$lines
if ($OutFile) { $lines | Set-Content -Path $OutFile -Encoding UTF8 }
