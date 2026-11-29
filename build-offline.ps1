$html = Get-Content -Raw -Encoding UTF8 "index.html"
$css = Get-Content -Raw -Encoding UTF8 "styles.css"

# Inline CSS literally (no regex replacement-pattern escaping issues)
$html = $html.Replace('<link rel="stylesheet" href="styles.css">', "<style>`n$css`n</style>")

# Remove external manifest/sw/icon links not needed in single-file offline HTML
$html = $html -replace '(?m)^\s*<link rel="manifest".*\r?\n', ''
$html = $html -replace '(?m)^\s*<link rel="icon".*\r?\n', ''
$html = $html -replace '(?m)^\s*<link rel="apple-touch-icon".*\r?\n', ''
$html = $html -replace '(?s)\s*<script>\s*if \(''serviceWorker''.*?</script>', ''

# Inline all <script src="js/..."></script> in order
$html = [regex]::Replace($html, '<script src="(js/[^"]+)"></script>', {
  param($m)
  $path = $m.Groups[1].Value
  $js = Get-Content -Raw -Encoding UTF8 $path
  return "<script>`n$js`n</script>"
})

[System.IO.File]::WriteAllText((Join-Path (Get-Location).Path "smartphone-business-offline.html"), $html, [System.Text.UTF8Encoding]::new($false))
Write-Host "Built smartphone-business-offline.html ($((Get-Item 'smartphone-business-offline.html').Length) bytes)"
