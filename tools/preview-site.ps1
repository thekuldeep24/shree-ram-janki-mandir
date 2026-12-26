# ============================================
# Local Static Preview Server (Zero dependencies - Built-in .NET HttpListener)
# ============================================
param(
    [int]$Port = 8080,
    [switch]$NoOpen
)

$RootDir = Split-Path -Parent $PSScriptRoot
$Prefix = "http://localhost:$Port/"

$mimeTypes = @{
    '.html' = 'text/html; charset=utf-8'
    '.css'  = 'text/css; charset=utf-8'
    '.js'   = 'application/javascript; charset=utf-8'
    '.json'        = 'application/json; charset=utf-8'
    '.webmanifest' = 'application/manifest+json; charset=utf-8'
    '.txt'  = 'text/plain; charset=utf-8'
    '.md'   = 'text/plain; charset=utf-8'
    '.docx' = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    '.jpg'  = 'image/jpeg'
    '.jpeg' = 'image/jpeg'
    '.png'  = 'image/png'
    '.webp' = 'image/webp'
    '.svg'  = 'image/svg+xml'
    '.ico'  = 'image/x-icon'
    '.mp3'  = 'audio/mpeg'
    '.wav'  = 'audio/wav'
    '.xml'  = 'application/xml; charset=utf-8'
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add($Prefix)
$listener.Start()

Write-Host "`n=============================================" -ForegroundColor Yellow
Write-Host "  Shree Ram Janki Mandir - Local Preview" -ForegroundColor Yellow
Write-Host "  URL: $Prefix" -ForegroundColor Green
Write-Host "  Press Ctrl+C to stop the server." -ForegroundColor Gray
Write-Host "=============================================`n" -ForegroundColor Yellow

if (-not $NoOpen) {
    Start-Process $Prefix
}

try {
    while ($listener.IsListening) {
        $context = $listener.GetContext()
        $req = $context.Request
        $res = $context.Response

        $relPath = [System.Uri]::UnescapeDataString($req.Url.AbsolutePath.TrimStart('/'))
        if ([string]::IsNullOrWhiteSpace($relPath)) { $relPath = 'index.html' }

        $fullPath = [System.IO.Path]::GetFullPath((Join-Path $RootDir $relPath))
        if (-not $fullPath.StartsWith($RootDir, [System.StringComparison]::OrdinalIgnoreCase)) {
            $res.StatusCode = 403
            $res.Close()
            continue
        }

        # Support clean URLs locally (e.g. /pratahaarti -> pratahaarti.html)
        if (-not (Test-Path $fullPath -PathType Leaf) -and [string]::IsNullOrEmpty([System.IO.Path]::GetExtension($fullPath))) {
            $htmlCandidate = "$fullPath.html"
            if (Test-Path $htmlCandidate -PathType Leaf) {
                $fullPath = $htmlCandidate
            }
        }

        if (Test-Path $fullPath -PathType Leaf) {
            $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
            $res.ContentType = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { 'application/octet-stream' }
            $res.Headers.Add('Cache-Control', 'no-cache')
            $bytes = [System.IO.File]::ReadAllBytes($fullPath)
            $res.ContentLength64 = $bytes.Length
            $res.OutputStream.Write($bytes, 0, $bytes.Length)
        } else {
            $res.StatusCode = 404
            $notFoundPage = Join-Path $RootDir '404.html'
            if (Test-Path $notFoundPage -PathType Leaf) {
                $res.ContentType = 'text/html; charset=utf-8'
                $bytes = [System.IO.File]::ReadAllBytes($notFoundPage)
                $res.ContentLength64 = $bytes.Length
                $res.OutputStream.Write($bytes, 0, $bytes.Length)
            } else {
                $msg = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found: $relPath")
                $res.ContentType = 'text/plain; charset=utf-8'
                $res.ContentLength64 = $msg.Length
                $res.OutputStream.Write($msg, 0, $msg.Length)
            }
        }
        $res.Close()
    }
}
finally {
    $listener.Stop()
    $listener.Close()
}
