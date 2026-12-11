<#
.SYNOPSIS
  Gives Windows Update a fresh download folder when updates keep failing.
.DESCRIPTION
  CHANGES THE SYSTEM. Needs PowerShell opened with "Run as administrator".
  Stops the Windows Update, BITS and Cryptographic services, renames the
  SoftwareDistribution folder to a dated .old folder, then starts the services
  again. Windows creates a new, empty folder and downloads updates again.
  Nothing is deleted: to undo, rename the .old folder back.
  Add -IncludeCatroot2 to also rename System32\catroot2 (for signature errors).
  Run with -WhatIf first to see what would happen.
.EXAMPLE
  .\windows-update-reset.ps1 -WhatIf
#>
[CmdletBinding(SupportsShouldProcess)]
param(
    [switch]$IncludeCatroot2
)

$identity  = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal = [Security.Principal.WindowsPrincipal]$identity
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Write-Error 'Open PowerShell with "Run as administrator" and try again.'
    exit 1
}
$ErrorActionPreference = 'Stop'

# Don't reset while Windows waits for a restart or is installing an update.
$cbs = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Component Based Servicing\RebootPending'
$wu  = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\WindowsUpdate\Auto Update\RebootRequired'
if ((Test-Path $cbs) -or (Test-Path $wu)) {
    Write-Host 'A restart is pending. Restart the PC first: that alone often fixes updates.' -ForegroundColor Yellow
    exit 1
}
if ((Get-Service -Name TrustedInstaller).Status -eq 'Running') {
    Write-Host 'Windows Modules Installer is running, so an update may be installing.' -ForegroundColor Yellow
    Write-Host 'Wait until it stops, or restart the PC, then run this again.' -ForegroundColor Yellow
    exit 1
}

# Updates download again after the reset, so they need free space.
$freeGB = [math]::Round((Get-PSDrive -Name $env:SystemDrive.TrimEnd(':')).Free / 1GB, 1)
Write-Host ('Free space on {0} {1} GB' -f $env:SystemDrive, $freeGB)
if ($freeGB -lt 10) {
    Write-Host 'Under 10 GB free: updates may fail again. Free up space as well.' -ForegroundColor Yellow
}

$services = 'wuauserv', 'bits', 'cryptsvc'
$folders  = @(Join-Path $env:SystemRoot 'SoftwareDistribution')
if ($IncludeCatroot2) { $folders += Join-Path $env:SystemRoot 'System32\catroot2' }
$stamp    = Get-Date -Format 'yyyyMMdd-HHmmss'

# Remember what was running, including services that depend on these, to start it again.
$all     = @(Get-Service -Name $services) + @((Get-Service -Name $services).DependentServices)
$running = @($all | Where-Object Status -eq 'Running' | Select-Object -ExpandProperty Name -Unique)

if ($PSCmdlet.ShouldProcess(($folders -join ', '), "Stop update services, rename to .old-$stamp, start services")) {
    $renamed = @()
    $failure = $null
    try {
        foreach ($folder in $folders) {
            if (-not (Test-Path -LiteralPath $folder)) { Write-Host "Not found, skipped: $folder"; continue }
            $newName = '{0}.old-{1}' -f (Split-Path $folder -Leaf), $stamp
            # Windows can start the update service again by itself, so stop and retry.
            for ($try = 1; ; $try++) {
                Stop-Service -Name $services -Force
                try { Rename-Item -LiteralPath $folder -NewName $newName; break }
                catch { if ($try -ge 5) { throw }; Start-Sleep -Seconds 3 }
            }
            $renamed += Join-Path (Split-Path $folder) $newName
        }
    } catch {
        $failure = $_.Exception.Message
    } finally {
        foreach ($name in $running) { Start-Service -Name $name -ErrorAction Continue }
    }

    Get-Service -Name $services | Select-Object Name, Status | Format-Table -AutoSize
    foreach ($path in $renamed) { Write-Host "Renamed, kept as: $path" -ForegroundColor Green }
    if ($failure) {
        Write-Host "NOT DONE: $failure" -ForegroundColor Red
        Write-Host 'Restart the PC and run this again.' -ForegroundColor Red
        exit 1
    }
    Write-Host ''
    Write-Host 'Next: open Settings > Windows Update and select "Check for updates".'
    Write-Host 'The first check is slower and the update history may look empty. That is expected.'
    Write-Host 'Once updates install fine, you can delete the .old folder to free space.'
    Write-Host 'To undo: stop the same services, delete the new folder, rename the .old one back.'
}
