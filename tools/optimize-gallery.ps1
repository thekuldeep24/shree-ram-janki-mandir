# ============================================
# Shree Ram Janki Mandir - Gallery Image Optimizer
# Compresses large JPG/JPEG images in gallery/ while preserving EXIF orientation.
# Zero external dependencies - uses built-in Windows .NET System.Drawing.
# ============================================

param(
    [string]$GalleryDir = (Join-Path (Split-Path -Parent $PSScriptRoot) "gallery"),
    [int]$MaxDimension = 1400,
    [int]$WallpaperMaxDimension = 1920,
    [long]$JpegQuality = 80,
    [int]$MinSizeKB = 220
)

Add-Type -AssemblyName System.Drawing

function Apply-ExifOrientation {
    param([System.Drawing.Image]$Image)
    $orientationId = 0x0112 # 274
    if ($Image.PropertyIdList -contains $orientationId) {
        $prop = $Image.GetPropertyItem($orientationId)
        $orientation = [BitConverter]::ToUInt16($prop.Value, 0)
        switch ($orientation) {
            2 { $Image.RotateFlip([System.Drawing.RotateFlipType]::RotateNoneFlipX) }
            3 { $Image.RotateFlip([System.Drawing.RotateFlipType]::Rotate180FlipNone) }
            4 { $Image.RotateFlip([System.Drawing.RotateFlipType]::Rotate180FlipX) }
            5 { $Image.RotateFlip([System.Drawing.RotateFlipType]::Rotate90FlipX) }
            6 { $Image.RotateFlip([System.Drawing.RotateFlipType]::Rotate90FlipNone) }
            7 { $Image.RotateFlip([System.Drawing.RotateFlipType]::Rotate270FlipX) }
            8 { $Image.RotateFlip([System.Drawing.RotateFlipType]::Rotate270FlipNone) }
        }
        $Image.RemovePropertyItem($orientationId)
    }
}

$jpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$encoderParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
$encoderParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, $JpegQuality)

if (-not (Test-Path $GalleryDir)) {
    Write-Error "Gallery folder not found: $GalleryDir"
    exit 1
}

$files = Get-ChildItem -Path $GalleryDir -File | Where-Object { $_.Extension -match '^\.(jpg|jpeg)$' }
$totalBefore = 0L
$totalAfter = 0L
$optimizedCount = 0

Write-Host "`n==========================================" -ForegroundColor Yellow
Write-Host "  Gallery Image Optimizer - Mandir Site" -ForegroundColor Yellow
Write-Host "==========================================" -ForegroundColor Yellow

foreach ($file in $files) {
    $origSize = $file.Length
    $totalBefore += $origSize
    $sizeKB = [math]::Round($origSize / 1KB, 1)

    $limit = if ($file.Name -like "wallpaper*") { $WallpaperMaxDimension } else { $MaxDimension }

    $bytes = [System.IO.File]::ReadAllBytes($file.FullName)
    $ms = New-Object System.IO.MemoryStream(,$bytes)
    $img = [System.Drawing.Image]::FromStream($ms)

    try {
        Apply-ExifOrientation -Image $img
        $origW = $img.Width
        $origH = $img.Height
        $needsResize = ($origW -gt $limit) -or ($origH -gt $limit)

        if (-not $needsResize -and $sizeKB -le $MinSizeKB) {
            $totalAfter += $origSize
            Write-Host ("[SKIP] {0,-18} {1,7} KB ({2}x{3}) - already optimized" -f $file.Name, $sizeKB, $origW, $origH) -ForegroundColor DarkGray
            continue
        }

        if ($needsResize) {
            $ratio = [Math]::Min($limit / [double]$origW, $limit / [double]$origH)
            $newW = [int][Math]::Round($origW * $ratio)
            $newH = [int][Math]::Round($origH * $ratio)
        } else {
            $newW = $origW
            $newH = $origH
        }

        $bmp = New-Object System.Drawing.Bitmap($newW, $newH)
        $bmp.SetResolution(72, 72)
        $g = [System.Drawing.Graphics]::FromImage($bmp)
        $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
        $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
        $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
        $g.DrawImage($img, 0, 0, $newW, $newH)

        $tempPath = "$($file.FullName).tmp"
        $bmp.Save($tempPath, $jpegCodec, $encoderParams)
        $g.Dispose()
        $bmp.Dispose()

        $newSize = (Get-Item $tempPath).Length
        if ($newSize -lt $origSize) {
            Move-Item -Path $tempPath -Destination $file.FullName -Force
            $totalAfter += $newSize
            $optimizedCount++
            $newKB = [math]::Round($newSize / 1KB, 1)
            $savedPct = [math]::Round((1 - ($newSize / [double]$origSize)) * 100, 1)
            Write-Host ("[OK]   {0,-18} {1,7} KB -> {2,6} KB (-{3}%) [{4}x{5}]" -f $file.Name, $sizeKB, $newKB, $savedPct, $newW, $newH) -ForegroundColor Green
        } else {
            Remove-Item $tempPath -Force
            $totalAfter += $origSize
            Write-Host ("[KEEP] {0,-18} {1,7} KB - original was smaller" -f $file.Name, $sizeKB) -ForegroundColor Cyan
        }
    }
    finally {
        $img.Dispose()
        $ms.Dispose()
    }
}

$beforeMB = [math]::Round($totalBefore / 1MB, 2)
$afterMB = [math]::Round($totalAfter / 1MB, 2)
$savedMB = [math]::Round(($totalBefore - $totalAfter) / 1MB, 2)

Write-Host "------------------------------------------" -ForegroundColor Yellow
Write-Host ("Optimized {0} image(s): {1} MB -> {2} MB (Saved {3} MB)" -f $optimizedCount, $beforeMB, $afterMB, $savedMB) -ForegroundColor Yellow
Write-Host "==========================================`n" -ForegroundColor Yellow
