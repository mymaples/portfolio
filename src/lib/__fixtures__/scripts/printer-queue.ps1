<#
.SYNOPSIS
  Clears stuck print jobs and restarts the Print Spooler service.
.DESCRIPTION
  CHANGES THE SYSTEM. Needs PowerShell opened with "Run as administrator".
  Stops the Print Spooler, deletes queued job files (.SHD and .SPL) from the
  spool folder, then starts the Spooler again. Printers, drivers and your own
  documents are not touched. Run with -WhatIf first to see what would happen.
.EXAMPLE
  .\printer-queue.ps1 -WhatIf
#>
[CmdletBinding(SupportsShouldProcess)]
param()

$identity  = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal = [Security.Principal.WindowsPrincipal]$identity
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Write-Error 'Open PowerShell with "Run as administrator" and try again.'
    exit 1
}
$ErrorActionPreference = 'Stop'

# Use the spool folder Windows is set to use, which an admin may have moved.
$key   = 'HKLM:\SYSTEM\CurrentControlSet\Control\Print\Printers'
$spool = (Get-ItemProperty -LiteralPath $key -ErrorAction SilentlyContinue).DefaultSpoolDirectory
if (-not $spool) { $spool = Join-Path $env:SystemRoot 'System32\spool\PRINTERS' }
$jobs  = @(Get-ChildItem -LiteralPath $spool -File |
           Where-Object Extension -in '.SHD', '.SPL')

Write-Host ('Found {0} queued job file(s) in {1}' -f $jobs.Count, $spool)

if ($PSCmdlet.ShouldProcess('Print Spooler', 'Stop service, clear queued jobs, start service')) {
    $removed = 0
    $failure = $null
    try {
        Stop-Service -Name Spooler -Force
        foreach ($job in $jobs) {
            Remove-Item -LiteralPath $job.FullName -Force
            $removed++
        }
    } catch {
        $failure = $_.Exception.Message
    } finally {
        Start-Service -Name Spooler   # always start it again, even after an error
    }
    Write-Host ('Removed {0} of {1} job file(s).' -f $removed, $jobs.Count)
    Get-Service -Name Spooler | Select-Object Name, Status | Format-Table -AutoSize
    if ($failure) {
        Write-Host "NOT CLEARED: $failure" -ForegroundColor Red
        Write-Host 'Some stuck jobs may still be there. Restart the PC and run this again.' -ForegroundColor Red
        exit 1
    }
}
