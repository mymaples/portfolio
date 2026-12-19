<#
.SYNOPSIS
  Writes a report of the last 30 days of system errors and the installed apps.
.DESCRIPTION
  READ-ONLY: changes no settings and deletes nothing.
  Lists blue-screen crash files (.dmp) from the last 30 days, crash and
  unexpected shutdown events (IDs 41, 1001, 6008), the 15 most frequent system
  errors, and every installed app with its version and publisher.
  Saves <PC>_02_ErrorApps_<date>.txt next to this script (or in C:\Users\<name>
  when pasted into a console).
  Works in a normal PowerShell. Opened with "Run as administrator", it can
  also list the crash files in C:\Windows\Minidump.
.EXAMPLE
  .\error-and-apps-report.ps1
#>
$dateStr = Get-Date -Format "yyyyMMdd_HHmm"
# Reports go next to the script. When the code is pasted into a console, they go to the
# user's own folder (C:\Users\<name>), which OneDrive folder backup does not upload.
$base = if ($PSScriptRoot) { $PSScriptRoot }
        elseif ($env:USERPROFILE) { $env:USERPROFILE }
        else { (Get-Location -PSProvider FileSystem).ProviderPath }
$outFile = Join-Path $base "$($env:COMPUTERNAME)_02_ErrorApps_$dateStr.txt"
$sb = [System.Text.StringBuilder]::new()
function Add-Line($text = "") { [void]$sb.AppendLine($text) }

Add-Line "========== [02] 30-Day Errors & Installed Apps =========="
Add-Line "Generated: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') | Computer: $env:COMPUTERNAME"
Add-Line ""

$startDate = (Get-Date).AddDays(-30)

# BSOD Minidumps
Add-Line "[1. BSOD Minidump Files (.dmp)]"
$dumpDir = 'C:\Windows\Minidump'
$dumps = @()
$dumpError = $null
if (Test-Path -LiteralPath $dumpDir) {
    # Without admin rights the folder is often unreadable: say so, rather than "none found".
    try {
        $dumps = @([IO.DirectoryInfo]::new($dumpDir).GetFiles('*.dmp') | Where-Object { $_.LastWriteTime -ge $startDate })
    } catch [UnauthorizedAccessException] {
        $dumpError = "Open PowerShell with Run as administrator to list crash files."
    } catch {
        $dumpError = $_.Exception.Message
    }
}
if ($dumpError) {
    Add-Line "Could not read $dumpDir. $dumpError"
} elseif ($dumps) {
    Add-Line "Found $($dumps.Count) .dmp file(s):"
    foreach ($dmp in $dumps | Sort-Object LastWriteTime -Descending) {
        Add-Line "  - $($dmp.LastWriteTime.ToString('yyyy-MM-dd HH:mm')) | $($dmp.Name)"
    }
} else {
    Add-Line "No .dmp files found in the last 30 days"
}
Add-Line ""

# System Event Logs
Add-Line "[2. Last 30 Days System Critical/Error Logs]"
$events = Get-WinEvent -FilterHashtable @{ LogName='System'; Level=1,2; StartTime=$startDate } -ErrorAction SilentlyContinue
if ($events) {
    $crit = $events | Where-Object { $_.Id -in 41, 1001, 6008 } | Select-Object -First 20
    if ($crit) {
        Add-Line "Key Crash/Shutdown Events (ID 41/1001/6008):"
        foreach ($ev in $crit) {
            $msg = ($ev.Message -replace "\r|\n", " ").Trim()
            if ($msg.Length -gt 120) { $msg = $msg.Substring(0, 120) + "..." }
            Add-Line "  - [$($ev.TimeCreated.ToString('yyyy-MM-dd HH:mm'))] ID $($ev.Id) ($($ev.ProviderName)): $msg"
        }
    }
    Add-Line "Top 15 Frequent Errors (Total $($events.Count) events):"
    $grouped = $events | Group-Object ProviderName, Id | Sort-Object Count -Descending | Select-Object -First 15
    foreach ($g in $grouped) {
        $sample = $g.Group | Select-Object -First 1
        $sMsg = ($sample.Message -replace "\r|\n", " ").Trim()
        if ($sMsg.Length -gt 100) { $sMsg = $sMsg.Substring(0, 100) + "..." }
        Add-Line "  - Count: $($g.Count) | $($sample.ProviderName) (ID $($sample.Id)) | $sMsg"
    }
} else {
    Add-Line "No Critical/Error events in the last 30 days"
}
Add-Line ""

# Installed Apps
Add-Line "[3. Installed Applications]"
$regPaths = @(
    "HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*",
    "HKLM:\Software\Wow6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*",
    "HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*"
)
$apps = Get-ItemProperty $regPaths -ErrorAction SilentlyContinue |
    Where-Object { -not [string]::IsNullOrWhiteSpace($_.DisplayName) -and $_.SystemComponent -ne 1 } |
    Select-Object DisplayName, DisplayVersion, Publisher, InstallDate |
    Sort-Object DisplayName -Unique

Add-Line "Total apps detected: $($apps.Count)"
foreach ($app in $apps) {
    $ver = if ($app.DisplayVersion) { $app.DisplayVersion } else { "N/A" }
    $pub = if ($app.Publisher) { $app.Publisher } else { "Unknown" }
    $inst = if ($app.InstallDate) { $app.InstallDate } else { "N/A" }
    Add-Line "  - $($app.DisplayName) | Version: $ver | Publisher: $pub | InstallDate: $inst"
}

$sb.ToString() | Out-File -FilePath $outFile -Encoding UTF8
Write-Host "Error & apps check completed: $outFile" -ForegroundColor Green
