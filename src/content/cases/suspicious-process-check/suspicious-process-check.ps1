<#
.SYNOPSIS
  Writes a report of running programs, startup entries and connections worth a second look.
.DESCRIPTION
  READ-ONLY: changes no settings, stops no programs and deletes nothing.
  Lists running programs that are unsigned or run from Temp, Downloads or
  Users\Public, with each file's SHA-256 and a VirusTotal link to check it by
  hand. Also lists the programs set to start with Windows (the Run and RunOnce
  keys, 64-bit and 32-bit) and up to 15 open connections to other computers.
  Nothing is uploaded: the links are only written into the report.
  Saves <PC>_03_Suspicious_<date>.txt next to this script (or in C:\Users\<name>
  when pasted into a console).
  Works in a normal PowerShell. Opened with "Run as administrator", it can
  also see the paths of system programs.
.EXAMPLE
  .\suspicious-process-check.ps1
#>
$dateStr = Get-Date -Format "yyyyMMdd_HHmm"
# Reports go next to the script. When the code is pasted into a console, they go to the
# user's own folder (C:\Users\<name>), which OneDrive folder backup does not upload.
$base = if ($PSScriptRoot) { $PSScriptRoot }
        elseif ($env:USERPROFILE) { $env:USERPROFILE }
        else { (Get-Location -PSProvider FileSystem).ProviderPath }
$outFile = Join-Path $base "$($env:COMPUTERNAME)_03_Suspicious_$dateStr.txt"
$sb = [System.Text.StringBuilder]::new()
function Add-Line($text = "") { [void]$sb.AppendLine($text) }

Add-Line "========== [03] Suspicious Process & Behavior Check =========="
Add-Line "Generated: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') | Computer: $env:COMPUTERNAME"
Add-Line ""

# 1. Risky Paths or Unsigned Processes + SHA256
Add-Line "[1. Risky Path or Unsigned Running Processes]"
$suspectPaths = @('\Temp\', '\AppData\Local\Temp\', '\Downloads\', '\Users\Public\')
# One entry per program file, so a program with many processes cannot fill the list.
$programs = Get-Process | Where-Object { $_.Path } | Group-Object Path
$flaggedProcs = @()

foreach ($g in $programs) {
    $path = $g.Name
    $name = $g.Group[0].Name
    $ids = ($g.Group.Id | Sort-Object) -join ', '
    $inRiskDir = $false
    foreach ($sp in $suspectPaths) {
        if ($path -like "*$sp*") { $inRiskDir = $true; break }
    }
    $sig = Get-AuthenticodeSignature -FilePath $path -ErrorAction SilentlyContinue
    $sigStatus = if ($sig) { $sig.Status } else { "Unknown" }

    if ($inRiskDir -or ($sigStatus -ne "Valid")) {
        $fh = Get-FileHash -Path $path -Algorithm SHA256 -ErrorAction SilentlyContinue
        $sha256 = if ($fh) { $fh.Hash } else { "Unreadable (Access denied or locked)" }
        $vtLine = if ($sha256 -match "^[A-Fa-f0-9]{64}$") { " | VT: https://www.virustotal.com/gui/file/$sha256" } else { "" }
        $flaggedProcs += "  - $name (PID $ids) | Sig: $sigStatus`r`n      Path: $path`r`n      SHA256: $sha256$vtLine"
    }
}
if ($flaggedProcs) {
    Add-Line "Found $($flaggedProcs.Count) item(s) (showing top 20):"
    $flaggedProcs | Select-Object -First 20 | ForEach-Object { Add-Line $_ }
} else {
    Add-Line "No risky-path or unsigned processes found"
}
Add-Line ""

# 2. Startup Run Keys
Add-Line "[2. Startup Entries (Run and RunOnce Registry)]"
$runKeys = @(
    "HKCU:\Software\Microsoft\Windows\CurrentVersion\Run",
    "HKCU:\Software\Microsoft\Windows\CurrentVersion\RunOnce",
    "HKLM:\Software\Microsoft\Windows\CurrentVersion\Run",
    "HKLM:\Software\Microsoft\Windows\CurrentVersion\RunOnce",
    "HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Run",
    "HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\RunOnce"
)
foreach ($rk in $runKeys) {
    # Read the registry values themselves, so no entry is mistaken for a PowerShell property.
    $key = Get-Item -Path $rk -ErrorAction SilentlyContinue
    if ($key) {
        foreach ($valueName in $key.GetValueNames()) {
            $label = if ($valueName) { $valueName } else { "(Default)" }
            Add-Line "  - [$rk] $label => $($key.GetValue($valueName))"
        }
    }
}
Add-Line ""

# 3. Active External Connections
Add-Line "[3. Active External Connections (Top 15 Established)]"
$conns = Get-NetTCPConnection -State Established -ErrorAction SilentlyContinue |
    Where-Object { $_.RemoteAddress -notmatch "^(127\.|::ffff:127\.|::1$|::$|0\.0\.0\.0$)" } |
    Select-Object -First 15
foreach ($c in $conns) {
    $owner = (Get-Process -Id $c.OwningProcess -ErrorAction SilentlyContinue).Name
    Add-Line "  - $owner (PID $($c.OwningProcess)) -> $($c.RemoteAddress):$($c.RemotePort)"
}

$sb.ToString() | Out-File -FilePath $outFile -Encoding UTF8
Write-Host "Suspicious check completed: $outFile" -ForegroundColor Green
