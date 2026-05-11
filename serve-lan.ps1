# LAN-accessible static-file server for Orinoco preview.
# Uses raw TcpListener so non-localhost bind does not need admin/urlacl.
# Run:  powershell -ExecutionPolicy Bypass -File serve-lan.ps1
# Phone URL is printed on startup. Stop with Ctrl+C.

param(
  [int]$Port = 5173,
  [string]$BindAddress = "0.0.0.0"
)

$root = $PSScriptRoot

$mime = @{
  ".html" = "text/html; charset=utf-8"
  ".htm"  = "text/html; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".mjs"  = "application/javascript; charset=utf-8"
  ".jsx"  = "application/javascript; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".svg"  = "image/svg+xml"
  ".png"  = "image/png"
  ".jpg"  = "image/jpeg"
  ".jpeg" = "image/jpeg"
  ".gif"  = "image/gif"
  ".ico"  = "image/x-icon"
  ".webmanifest" = "application/manifest+json"
  ".woff"  = "font/woff"
  ".woff2" = "font/woff2"
  ".txt"   = "text/plain; charset=utf-8"
}

$endpoint = New-Object System.Net.IPEndPoint([System.Net.IPAddress]::Parse($BindAddress), $Port)
$tcp = New-Object System.Net.Sockets.TcpListener $endpoint
try { $tcp.Start() } catch {
  Write-Output ("BIND_FAIL: " + $_.Exception.Message)
  exit 1
}

# Best-effort: discover the LAN IPv4 to print a friendly URL
$lanIp = (Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
  Where-Object { $_.InterfaceAlias -notmatch 'Loopback|vEthernet|WSL' -and $_.IPAddress -notmatch '^169\.254' } |
  Select-Object -First 1).IPAddress
if (-not $lanIp) { $lanIp = $BindAddress }

Write-Output "READY"
Write-Output ("URL_LAN http://{0}:{1}/" -f $lanIp, $Port)
Write-Output ("URL_LOCAL http://localhost:{0}/" -f $Port)
Write-Output ("ROOT " + $root)

function Send-Response {
  param($stream, [int]$status, [string]$reason, [string]$contentType, [byte[]]$body, [bool]$headOnly)
  $sb = New-Object System.Text.StringBuilder
  [void]$sb.AppendLine("HTTP/1.1 $status $reason")
  [void]$sb.AppendLine("Content-Type: $contentType")
  [void]$sb.AppendLine("Content-Length: $($body.Length)")
  [void]$sb.AppendLine("Cache-Control: no-store")
  [void]$sb.AppendLine("Connection: close")
  [void]$sb.AppendLine("")
  $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($sb.ToString())
  $stream.Write($headerBytes, 0, $headerBytes.Length)
  if (-not $headOnly -and $body.Length -gt 0) {
    $stream.Write($body, 0, $body.Length)
  }
  $stream.Flush()
}

$rootFull = [System.IO.Path]::GetFullPath($root)

try {
  while ($true) {
    $client = $tcp.AcceptTcpClient()
    try {
      $client.NoDelay = $true
      $client.ReceiveTimeout = 5000
      $stream = $client.GetStream()

      $buf = New-Object byte[] 8192
      $reqText = ""
      $deadline = (Get-Date).AddSeconds(3)
      while ($stream.DataAvailable -eq $false -and (Get-Date) -lt $deadline) { Start-Sleep -Milliseconds 20 }
      while ($stream.DataAvailable) {
        $n = $stream.Read($buf, 0, $buf.Length)
        if ($n -le 0) { break }
        $reqText += [System.Text.Encoding]::ASCII.GetString($buf, 0, $n)
        if ($reqText.Contains("`r`n`r`n")) { break }
      }
      if (-not $reqText) { $client.Close(); continue }

      $firstLine = ($reqText -split "`r`n")[0]
      $parts = $firstLine -split " "
      if ($parts.Length -lt 2) { $client.Close(); continue }
      $method = $parts[0]
      $target = $parts[1]
      $qIdx = $target.IndexOf("?")
      if ($qIdx -ge 0) { $target = $target.Substring(0, $qIdx) }
      $rel = [System.Uri]::UnescapeDataString($target).TrimStart("/")
      if ($rel -eq "") { $rel = "index.html" }

      $path = Join-Path $root $rel
      $full = [System.IO.Path]::GetFullPath($path)
      if (-not $full.StartsWith($rootFull)) {
        Send-Response -stream $stream -status 403 -reason "Forbidden" -contentType "text/plain; charset=utf-8" -body ([System.Text.Encoding]::UTF8.GetBytes("403")) -headOnly:($method -eq "HEAD")
        Write-Output ("403 " + $method + " /" + $rel)
        $client.Close(); continue
      }

      if (Test-Path $full -PathType Container) { $full = Join-Path $full "index.html" }

      if (Test-Path $full -PathType Leaf) {
        $ext = [System.IO.Path]::GetExtension($full).ToLowerInvariant()
        $type = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { "application/octet-stream" }
        $bytes = [System.IO.File]::ReadAllBytes($full)
        Send-Response -stream $stream -status 200 -reason "OK" -contentType $type -body $bytes -headOnly:($method -eq "HEAD")
        Write-Output ("200 " + $method + " /" + $rel)
      } else {
        $msg = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found: /$rel")
        Send-Response -stream $stream -status 404 -reason "Not Found" -contentType "text/plain; charset=utf-8" -body $msg -headOnly:($method -eq "HEAD")
        Write-Output ("404 " + $method + " /" + $rel)
      }
    } catch {
      Write-Output ("ERR " + $_.Exception.Message)
    } finally {
      try { $client.Close() } catch { }
    }
  }
} finally {
  $tcp.Stop()
}
