$filePath = "C:\Users\aniket verma\.gemini\antigravity\scratch\expense-tracker-web\index.html"
$bytes = [System.IO.File]::ReadAllBytes($filePath)

# Decode as UTF-8 properly
$utf8 = [System.Text.Encoding]::UTF8
$content = $utf8.GetString($bytes)

Write-Host "File length: $($content.Length) chars"

# Use .NET regex with unicode support to remove emojis
$pattern = [System.Text.RegularExpressions.Regex]::new(
    "[\x{1F300}-\x{1FAFF}]|[\x{2600}-\x{27BF}]|[\x{FE00}-\x{FE0F}]|\x{200D}|\x{20E3}",
    [System.Text.RegularExpressions.RegexOptions]::Compiled
)

$cleaned = $pattern.Replace($content, "")
Write-Host "After emoji removal: $($cleaned.Length) chars"

$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($filePath, $cleaned, $utf8NoBom)
Write-Host "Done"
