<#
.SYNOPSIS
  Writes a hardware and system report for this PC to a text file.
.DESCRIPTION
  READ-ONLY: changes no settings and deletes nothing.
  Lists Windows version, CPU, motherboard, memory sticks, disk health and
  battery health. Saves <PC>_01_Hardware_<date>.txt next to this script (or in
  C:\Users\<name> when pasted into a console), and
  a Windows battery report (<PC>_Battery_<date>.html) from powercfg.
  Works in a normal PowerShell. Opened with "Run as administrator", it can
  also read disk wear, disk temperature and battery capacity.
.EXAMPLE
  .\hardware-check.ps1
#>
$dateStr = Get-Date -Format "yyyyMMdd_HHmm"
# Reports go next to the script. When the code is pasted into a console, they go to the
# user's own folder (C:\Users\<name>), which OneDrive folder backup does not upload.
$base = if ($PSScriptRoot) { $PSScriptRoot }
        elseif ($env:USERPROFILE) { $env:USERPROFILE }
        else { (Get-Location -PSProvider FileSystem).ProviderPath }
$outFile = Join-Path $base "$($env:COMPUTERNAME)_01_Hardware_$dateStr.txt"
$sb = [System.Text.StringBuilder]::new()
function Add-Line($text = "") { [void]$sb.AppendLine($text) }

Add-Line "========== [01] Hardware & System Check =========="
Add-Line "Generated: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') | Computer: $env:COMPUTERNAME"
Add-Line ""

# OS Info
$os = Get-CimInstance Win32_OperatingSystem
Add-Line "[1. Operating System]"
Add-Line "OS: $($os.Caption) (Version: $($os.Version) / Build: $($os.BuildNumber))"
Add-Line "Install Date: $($os.InstallDate)"
Add-Line ""

# CPU
$cpu = Get-CimInstance Win32_Processor
Add-Line "[2. Processor (CPU)]"
foreach ($c in $cpu) {
    Add-Line "Model: $($c.Name.Trim()) | $($c.NumberOfCores) Cores / $($c.NumberOfLogicalProcessors) Threads"
}
Add-Line ""

# Motherboard
$board = Get-CimInstance Win32_BaseBoard
Add-Line "[3. Motherboard]"
Add-Line "Manufacturer: $($board.Manufacturer) | Model: $($board.Product) | Serial: $($board.SerialNumber)"
Add-Line ""

# RAM
$ddrMap = @{ 20="DDR"; 21="DDR2"; 22="DDR2 FB-DIMM"; 24="DDR3"; 26="DDR4"; 30="LPDDR4"; 34="DDR5"; 35="LPDDR5" }
$mems = Get-CimInstance Win32_PhysicalMemory
Add-Line "[4. Memory (RAM)]"
$totalGB = [math]::Round(($mems | Measure-Object Capacity -Sum).Sum / 1GB, 2)
Add-Line "Total: $totalGB GB ($($mems.Count) stick(s))"
foreach ($m in $mems) {
    $cap = [math]::Round($m.Capacity / 1GB, 2)
    $type = if ($ddrMap.ContainsKey([int]$m.SMBIOSMemoryType)) { $ddrMap[[int]$m.SMBIOSMemoryType] } else { "Unknown ($($m.SMBIOSMemoryType))" }
    $mfg = if ($m.Manufacturer) { $m.Manufacturer.Trim() } else { "N/A" }
    $part = if ($m.PartNumber) { $m.PartNumber.Trim() } else { "N/A" }
    Add-Line "  - $($m.DeviceLocator): $cap GB | $type | $($m.Speed) MHz | Brand: $mfg | Part: $part"
}
Add-Line ""

# Disk Health
Add-Line "[5. Disk Health]"
$disks = Get-PhysicalDisk -ErrorAction SilentlyContinue
foreach ($d in $disks) {
    $sizeGB = [math]::Round($d.Size / 1GB, 2)
    $rel = $d | Get-StorageReliabilityCounter -ErrorAction SilentlyContinue
    $wear = if ($rel -and $null -ne $rel.Wear) { "$($rel.Wear)%" } else { "Requires Admin or Unsupported" }
    $temp = if ($rel -and $null -ne $rel.Temperature) { "$($rel.Temperature) C" } else { "N/A" }
    Add-Line "  - $($d.FriendlyName) ($($d.MediaType), $sizeGB GB) | Health: $($d.HealthStatus) | Wear: $wear | Temp: $temp"
}
Add-Line ""

# Battery Health
Add-Line "[6. Battery Health]"
$bat = Get-CimInstance -Namespace root\wmi -ClassName BatteryStaticData -ErrorAction SilentlyContinue
$batFull = Get-CimInstance -Namespace root\wmi -ClassName BatteryFullChargedCapacity -ErrorAction SilentlyContinue
# A laptop can have two batteries: add their capacities up.
# Only when both lists cover the same batteries, or the result is wrong.
$design = 0
$full = 0
if ($bat -and $batFull -and @($bat).Count -eq @($batFull).Count) {
    $design = ($bat | Measure-Object DesignedCapacity -Sum).Sum
    $full = ($batFull | Measure-Object FullChargedCapacity -Sum).Sum
}
if ($design -gt 0 -and $full -gt 0) {
    $health = [math]::Round(($full / $design) * 100, 1)
    Add-Line "Batteries: $(@($bat).Count) | Design: $design mWh | Full Charge: $full mWh | Health: $health%"
} elseif ($bat -and $batFull) {
    Add-Line "Battery data incomplete: $(@($bat).Count) design entries, $(@($batFull).Count) full-charge entries. See the HTML battery report."
} else {
    Add-Line "Battery capacity not readable: no battery, or open PowerShell with Run as administrator"
}

# Battery Health (HTML Report)
$batHtml = Join-Path $base "$($env:COMPUTERNAME)_Battery_$dateStr.html"
powercfg /batteryreport /output "$batHtml" 2>&1 | Out-Null
if (Test-Path $batHtml) {
    Add-Line "HTML Battery Report saved: $batHtml"
} else {
    Add-Line "No battery detected (desktop PC or unsupported)"
}

$sb.ToString() | Out-File -FilePath $outFile -Encoding UTF8
Write-Host "Hardware check completed: $outFile" -ForegroundColor Green
