# Stops the GenomeAtlas backend, frontend and app-mode windows.
# Only processes that belong to the GenomeAtlas folder are stopped.
$ErrorActionPreference = "SilentlyContinue"
$stopped = 0

foreach ($port in @(8000, 3000)) {
  $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
  foreach ($c in $conns) {
    $proc = Get-CimInstance Win32_Process -Filter "ProcessId = $($c.OwningProcess)"
    if ($proc -and $proc.CommandLine -and $proc.CommandLine -match "GenomeAtlas") {
      Stop-Process -Id $proc.ProcessId -Force -ErrorAction SilentlyContinue
      Write-Output ("Stopped {0} (pid {1}) on port {2}" -f $proc.Name, $proc.ProcessId, $port)
      $stopped++
    } elseif ($proc) {
      Write-Output ("Skipped {0} (pid {1}) on port {2} - not a GenomeAtlas process" -f $proc.Name, $proc.ProcessId, $port)
    }
  }
}

# Close the dedicated app-mode browser windows (only those using GenomeAtlas's profile).
$browsers = Get-CimInstance Win32_Process | Where-Object {
  $_.CommandLine -and $_.CommandLine -match "GenomeAtlas\\app-profile" -and $_.Name -match "^(chrome|msedge)\.exe$"
}
foreach ($b in $browsers) {
  Stop-Process -Id $b.ProcessId -Force -ErrorAction SilentlyContinue
  $stopped++
}
if ($browsers) { Write-Output "Closed GenomeAtlas app window(s)" }

if ($stopped -eq 0) { Write-Output "GenomeAtlas is not running." }
