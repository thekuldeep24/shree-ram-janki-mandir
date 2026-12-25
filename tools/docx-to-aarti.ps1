# ============================================
# Word (.docx) to Aarti (.txt) Converter
# Zero external dependencies - uses built-in .NET ZipFile + XML.
# Usage: Drag & drop a .docx file onto docx-to-aarti.bat
# ============================================
param(
    [Parameter(Mandatory=$true)]
    [string]$DocxPath,
    [string]$OutputTxtPath = ""
)

Add-Type -AssemblyName System.IO.Compression.FileSystem

if (-not (Test-Path $DocxPath)) {
    Write-Error "File not found: $DocxPath"
    exit 1
}

$zip = [System.IO.Compression.ZipFile]::OpenRead($DocxPath)
try {
    $entry = $zip.GetEntry("word/document.xml")
    if (-not $entry) {
        Write-Error "Invalid .docx file (word/document.xml not found)"
        exit 1
    }
    $reader = New-Object System.IO.StreamReader($entry.Open(), [System.Text.Encoding]::UTF8)
    $xmlContent = $reader.ReadToEnd()
    $reader.Close()
}
finally {
    $zip.Dispose()
}

[xml]$doc = $xmlContent
$ns = New-Object System.Xml.XmlNamespaceManager($doc.NameTable)
$ns.AddNamespace("w", "http://schemas.openxmlformats.org/wordprocessingml/2006/main")

$paragraphs = $doc.SelectNodes("//w:body/w:p", $ns)
$outputLines = New-Object System.Collections.Generic.List[string]
$baseTitle = [System.IO.Path]::GetFileNameWithoutExtension($DocxPath)
$hasHeading = $false

foreach ($p in $paragraphs) {
    $styleNode = $p.SelectSingleNode("w:pPr/w:pStyle", $ns)
    $styleVal = if ($styleNode) { $styleNode.GetAttribute("val", "http://schemas.openxmlformats.org/wordprocessingml/2006/main") } else { "" }

    $textNodes = $p.SelectNodes(".//w:t", $ns)
    $lineText = ($textNodes | ForEach-Object { $_.InnerText }) -join ""
    $lineText = $lineText.Trim()

    if ([string]::IsNullOrWhiteSpace($lineText)) {
        $outputLines.Add("")
        continue
    }

    if ($styleVal -match "^Heading" -or $lineText -match "^={2,}.+={2,}$") {
        $hasHeading = $true
        $clean = ($lineText -replace "^={2,}\s*", "" -replace "\s*={2,}$", "").Trim()
        $outputLines.Add("")
        $outputLines.Add("=== $clean ===")
        $outputLines.Add("")
    } else {
        $outputLines.Add($lineText)
    }
}

if (-not $hasHeading) {
    $outputLines.Insert(0, "=== !! $baseTitle !! ===")
    $outputLines.Insert(1, "")
}

if ([string]::IsNullOrWhiteSpace($OutputTxtPath)) {
    $aartiDir = Join-Path (Split-Path -Parent $PSScriptRoot) "content\aarti"
    $OutputTxtPath = Join-Path $aartiDir "$baseTitle.txt"
}

[System.IO.File]::WriteAllLines($OutputTxtPath, $outputLines, [System.Text.Encoding]::UTF8)
Write-Host "`n[OK] Converted successfully!" -ForegroundColor Green
Write-Host "Output: $OutputTxtPath" -ForegroundColor Cyan
Write-Host "Ab is file ka path 'content/aarti/manifest.json' me add karein ya iska text pratah.txt / sandhya.txt / sangrah.txt me copy karein.`n" -ForegroundColor Yellow
