$filePath = "C:\Users\aniket verma\.gemini\antigravity\scratch\expense-tracker-web\index.html"
$bytes = [System.IO.File]::ReadAllBytes($filePath)
$utf8 = [System.Text.Encoding]::UTF8
$content = $utf8.GetString($bytes)

Write-Host "File length: $($content.Length) chars"

$sb = [System.Text.StringBuilder]::new($content.Length)
$i = 0

while ($i -lt $content.Length) {
    $c = $content[$i]
    
    # Handle surrogate pair (emoji above U+FFFF stored as 2 chars)
    if ([char]::IsHighSurrogate($c) -and ($i + 1) -lt $content.Length -and [char]::IsLowSurrogate($content[$i + 1])) {
        $fullCp = [char]::ConvertToUtf32($c, $content[$i + 1])
        # Skip emojis in these ranges
        if (!(($fullCp -ge 0x1F000 -and $fullCp -le 0x1FFFF) -or ($fullCp -ge 0x1F300 -and $fullCp -le 0x1FAFF))) {
            [void]$sb.Append($c)
            [void]$sb.Append($content[$i + 1])
        }
        $i += 2
        continue
    }
    
    $cp = [int]$c
    # BMP emoji/symbol ranges to skip
    $skip = (
        ($cp -ge 0x2600 -and $cp -le 0x27BF) -or
        ($cp -ge 0xFE00 -and $cp -le 0xFE0F) -or
        $cp -eq 0x200D -or
        ($cp -ge 0x2300 -and $cp -le 0x23FF) -or
        ($cp -ge 0x2B50 -and $cp -le 0x2B55)
    )
    
    if (!$skip) {
        [void]$sb.Append($c)
    }
    $i++
}

$cleaned = $sb.ToString()
Write-Host "Cleaned length: $($cleaned.Length) chars"

$utf8NoBom = [System.Text.UTF8Encoding]::new($false)
[System.IO.File]::WriteAllText($filePath, $cleaned, $utf8NoBom)
Write-Host "Done - saved successfully"
