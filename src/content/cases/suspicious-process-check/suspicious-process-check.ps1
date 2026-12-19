<#
.SYNOPSIS
  Writes a report of running programs, startup entries and connections worth a second look.
.DESCRIPTION
  READ-ONLY: changes no settings, stops no programs and deletes nothing.
  Lists running programs that are unsigned or run from Temp, Downloads or
  Users\Public, with each file's SHA-256 and a VirusTotal link to check it by
  hand. Also lists the programs set to start with Windows (Run keys) and up to
  15 open connections to other computers.
  Nothing is uploaded: the links are only written into the report.
  Saves <PC>_03_Suspicious_<date>.txt next to this script.
  Works in a normal PowerShell. Opened with "Run as administrator", it can
  also see the paths of system programs.
.EXAMPLE
  .\suspicious-process-check.ps1
#>
$dateStr = Get-Date -Format "yyyyMMdd_HHmm"
$outFile = Join-Path $PSScriptRoot "$($env:COMPUTERNAME)_03_Suspicious_$dateStr.txt"
$sb = [System.Text.StringBuilder]::new()
function Add-Line($text = "") { [void]$sb.AppendLine($text) }

Add-Line "========== [03] Suspicious Process & Behavior Check =========="
Add-Line "Generated: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') | Computer: $env:COMPUTERNAME"
Add-Line ""

# 1. Risky Paths or Unsigned Processes + SHA256
Add-Line "[1. Risky Path or Unsigned Running Processes]"
$suspectPaths = @('\Temp\', '\AppData\Local\Temp\', '\Downloads\', '\Users\Public\')
$runningProcs = Get-Process | Where-Object { $_.Path } | Select-Object -Unique Name, Id, Path
$flaggedProcs = @()
$hashCache = @{}

foreach ($p in $runningProcs) {
    $inRiskDir = $false
    foreach ($sp in $suspectPaths) {
        if ($p.Path -like "*$sp*") { $inRiskDir = $true; break }
    }
    $sig = Get-AuthenticodeSignature -FilePath $p.Path -ErrorAction SilentlyContinue
    $sigStatus = if ($sig) { $sig.Status } else { "Unknown" }

    if ($inRiskDir -or ($sigStatus -ne "Valid")) {
        if (-not $hashCache.ContainsKey($p.Path)) {
            $fh = Get-FileHash -Path $p.Path -Algorithm SHA256 -ErrorAction SilentlyContinue
            $hashCache[$p.Path] = if ($fh) { $fh.Hash } else { "Unreadable (Access denied or locked)" }
        }
        $sha256 = $hashCache[$p.Path]
        $vtLine = if ($sha256 -match "^[A-Fa-f0-9]{64}$") { " | VT: https://www.virustotal.com/gui/file/$sha256" } else { "" }
        $flaggedProcs += "  - [$($p.Id)] $($p.Name) | Sig: $sigStatus`r`n      Path: $($p.Path)`r`n      SHA256: $sha256$vtLine"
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
Add-Line "[2. Startup Entries (Run Registry)]"
$runKeys = @(
    "HKCU:\Software\Microsoft\Windows\CurrentVersion\Run",
    "HKLM:\Software\Microsoft\Windows\CurrentVersion\Run"
)
foreach ($rk in $runKeys) {
    if (Test-Path $rk) {
        $props = (Get-ItemProperty -Path $rk).PSObject.Properties | Where-Object { $_.Name -notmatch "^PS" }
        foreach ($prop in $props) {
            Add-Line "  - [$rk] $($prop.Name) => $($prop.Value)"
        }
    }
}
Add-Line ""

# 3. Active External Connections
Add-Line "[3. Active External Connections (Top 15 Established)]"
$conns = Get-NetTCPConnection -State Established -ErrorAction SilentlyContinue |
    Where-Object { $_.RemoteAddress -notmatch "^(127\.|::1|0\.0\.0\.0|::)" } |
    Select-Object -First 15
foreach ($c in $conns) {
    $owner = (Get-Process -Id $c.OwningProcess -ErrorAction SilentlyContinue).Name
    Add-Line "  - $owner (PID $($c.OwningProcess)) -> $($c.RemoteAddress):$($c.RemotePort)"
}

$sb.ToString() | Out-File -FilePath $outFile -Encoding UTF8
Write-Host "Suspicious check completed: $outFile" -ForegroundColor Green
