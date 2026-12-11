<#
.SYNOPSIS
  Read-only network check for a Windows PC that can't reach internal sites.
.DESCRIPTION
  Shows adapter status, IP settings, whether the gateway answers, and whether
  one internal and one public name resolve. Changes no settings. Output stays
  on screen. Without -InternalHost, only the public name is looked up.
.EXAMPLE
  .\network-check.ps1 -InternalHost intranet.example.com
#>
[CmdletBinding()]
param(
    [string]$InternalHost,
    [string]$PublicHost = 'example.com'
)

Write-Host '== Adapters that are up ==' -ForegroundColor Cyan
$up = @(Get-NetAdapter | Where-Object Status -eq 'Up')
if ($up) { $up | Select-Object Name, InterfaceDescription, LinkSpeed | Format-Table -AutoSize }
else     { Write-Host 'NONE: no network adapter is connected.' -ForegroundColor Yellow }

Write-Host '== IP settings ==' -ForegroundColor Cyan
$config = @(Get-NetIPConfiguration | Where-Object { $_.NetAdapter.Status -eq 'Up' })
foreach ($c in $config) {
    $ipv4 = @($c.IPv4Address.IPAddress | Where-Object { $_ })
    $gw   = @($c.IPv4DefaultGateway.NextHop | Where-Object { $_ })
    [pscustomobject]@{
        Adapter = $c.InterfaceAlias
        IPv4    = $(if ($ipv4) { $ipv4 -join ', ' } else { 'none' })
        Gateway = $(if ($gw) { $gw -join ', ' } else { 'NONE: no default gateway' })
        DNS     = $c.DNSServer.ServerAddresses -join ', '
    } | Format-List
    if ($ipv4 -like '169.254.*') {
        Write-Host ('{0}: 169.254.x.x means it got no address from DHCP.' -f $c.InterfaceAlias) -ForegroundColor Yellow
    }
}

Write-Host '== Does the gateway answer? ==' -ForegroundColor Cyan
$gateways = @($config.IPv4DefaultGateway.NextHop | Where-Object { $_ })
if (-not $gateways) { Write-Host 'NONE: no adapter has a default gateway.' -ForegroundColor Yellow }
foreach ($g in $gateways) {
    $ok = Test-Connection -ComputerName $g -Count 2 -Quiet
    '{0,-16} {1}' -f $g, $(if ($ok) { 'OK' } else { 'NO REPLY' })
}

Write-Host '== Name lookups ==' -ForegroundColor Cyan
if (-not $InternalHost) {
    Write-Host 'Internal name skipped: add -InternalHost with a name only your office uses.' -ForegroundColor Yellow
}
$resolved = @{}
foreach ($name in @($InternalHost, $PublicHost) | Where-Object { $_ }) {
    try {
        $r = Resolve-DnsName -Name $name -ErrorAction Stop |
             Where-Object Type -eq 'A' | Select-Object -First 1
        $resolved[$name] = [bool]$r
        if ($r) { '{0,-28} {1}' -f $name, $r.IPAddress }
        else    { '{0,-28} FAILED: no IPv4 address found' -f $name }
    } catch {
        $resolved[$name] = $false
        '{0,-28} FAILED: {1}' -f $name, $_.Exception.Message
    }
}

Write-Host ''
if (-not $gateways) {
    Write-Host 'Fix the missing gateway first. Either DHCP gave this PC no address' -ForegroundColor Yellow
    Write-Host '(169.254.x.x above), or its IP settings were typed in by hand wrongly.' -ForegroundColor Yellow
} elseif ($InternalHost -and $resolved[$PublicHost] -and -not $resolved[$InternalHost]) {
    Write-Host 'The public name works but the internal one fails, so this PC is' -ForegroundColor Yellow
    Write-Host 'probably using the wrong DNS server. Compare the DNS line above' -ForegroundColor Yellow
    Write-Host 'with the DNS servers your office uses.' -ForegroundColor Yellow
}
