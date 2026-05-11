# Tiny static-file server for local Orinoco preview.
# Run from this folder:  powershell -ExecutionPolicy Bypass -File serve.ps1
# Then open: http://localhost:8080/

$port = 8080
$root = $PSScriptRoot
$prefix = "http://localhost:$port/"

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
  ".woff" = "font/woff"
  ".woff2"= "font/woff2"
  ".txt"  = "text/plain; charset=utf-8"
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add($prefix)
try {
  $listener.Start()
} catch {
  Write-Host "Could not bind to $prefix. Try a different port:  -port 8081" -ForegroundColor Red
  exit 1
}

Write-Host ""
Write-Host "  Orinoco preview server" -ForegroundColor Yellow
Write-Host "  Serving:  $root"
Write-Host "  URL:      $prefix"
Write-Host "  Stop:     Ctrl+C"
Write-Host ""

Start-Process $prefix | Out-Null

try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $req = $ctx.Request
    $res = $ctx.Response
    try {
      $rel = [System.Uri]::UnescapeDataString($req.Url.AbsolutePath).TrimStart("/")
      if ($rel -eq "" -or $rel -eq "/") { $rel = "index.html" }
      $path = Join-Path $root $rel

      # Block directory traversal
      $full = [System.IO.Path]::GetFullPath($path)
      if (-not $full.StartsWith([System.IO.Path]::GetFullPath($root))) {
        $res.StatusCode = 403
        $res.Close()
        continue
      }

      if (Test-Path $full -PathType Container) {
        $full = Join-Path $full "index.html"
      }

      if (Test-Path $full -PathType Leaf) {
        $ext = [System.IO.Path]::GetExtension($full).ToLowerInvariant()
        $type = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { "application/octet-stream" }
        $bytes = [System.IO.File]::ReadAllBytes($full)
        $res.ContentType = $type
        $res.ContentLength64 = $bytes.Length
        $res.Headers["Cache-Control"] = "no-store"
        if ($req.HttpMethod -ne "HEAD") {
          $res.OutputStream.Write($bytes, 0, $bytes.Length)
        }
        Write-Host ("  200  " + $req.HttpMethod + "  /" + $rel) -ForegroundColor DarkGray
      } else {
        $res.StatusCode = 404
        $msg = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found: /$rel")
        $res.ContentLength64 = $msg.Length
        if ($req.HttpMethod -ne "HEAD") {
          $res.OutputStream.Write($msg, 0, $msg.Length)
        }
        Write-Host ("  404  " + $req.HttpMethod + "  /" + $rel) -ForegroundColor Red
      }
    } catch {
      try {
        $res.StatusCode = 500
        $msg = [System.Text.Encoding]::UTF8.GetBytes("500: $($_.Exception.Message)")
        $res.ContentLength64 = $msg.Length
        if ($req.HttpMethod -ne "HEAD") {
          $res.OutputStream.Write($msg, 0, $msg.Length)
        }
      } catch { }
      Write-Host "  500  $_" -ForegroundColor Red
    } finally {
      try { $res.Close() } catch { }
    }
  }
} finally {
  $listener.Stop()
  $listener.Close()
  Write-Host "Server stopped." -ForegroundColor Yellow
}
