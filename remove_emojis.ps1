$filePath = "C:\Users\aniket verma\.gemini\antigravity\scratch\expense-tracker-web\index.html"
$content = [System.IO.File]::ReadAllText($filePath, [System.Text.Encoding]::UTF8)

# Remove emojis using character category approach
$sb = New-Object System.Text.StringBuilder
foreach ($char in $content.ToCharArray()) {
    $cp = [int][char]$char
    # Keep normal ASCII and common chars, remove emoji ranges
    $isEmoji = (
        ($cp -ge 0x1F600 -and $cp -le 0x1F64F) -or
        ($cp -ge 0x1F300 -and $cp -le 0x1F5FF) -or
        ($cp -ge 0x1F680 -and $cp -le 0x1F6FF) -or
        ($cp -ge 0x1F900 -and $cp -le 0x1F9FF) -or
        ($cp -ge 0x2600 -and $cp -le 0x26FF) -or
        ($cp -ge 0x2700 -and $cp -le 0x27BF) -or
        ($cp -ge 0xFE00 -and $cp -le 0xFE0F)
    )
    if (-not $isEmoji) {
        [void]$sb.Append($char)
    }
}

$cleaned = $sb.ToString()
[System.IO.File]::WriteAllText($filePath, $cleaned, [System.Text.Encoding]::UTF8)
Write-Host "Done - emojis removed"
