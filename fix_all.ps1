# Read file
$filePath = "C:\Users\aniket verma\.gemini\antigravity\scratch\expense-tracker-web\index.html"
$content = [System.IO.File]::ReadAllText($filePath, [System.Text.Encoding]::UTF8)

# 1. Fix member modal HTML - remove email and phone fields
$oldModal = '<div class="fm-group"><label>Full Name *</label><input type="text" id="memberName" placeholder="e.g. Rohit Sharma"></div>'
$newModal = '<div class="fm-group"><label>Name *</label><input type="text" id="memberName" placeholder="Enter member name" autofocus></div>'
$content = $content.Replace($oldModal, $newModal)

# 2. Remove all emojis from the content (handle multi-byte surrogate pairs)
# Use StringBuilder for efficiency
$sb = New-Object System.Text.StringBuilder($content.Length)
$i = 0
while ($i -lt $content.Length) {
    $c = $content[$i]
    $cp = [int][char]$c
    
    # Check for surrogate pair (emoji above U+FFFF)
    if ([char]::IsHighSurrogate($c) -and ($i + 1 -lt $content.Length) -and [char]::IsLowSurrogate($content[$i+1])) {
        $fullCp = [char]::ConvertToUtf32($c, $content[$i+1])
        # Skip emoji ranges
        $isEmoji = (
            ($fullCp -ge 0x1F300 -and $fullCp -le 0x1FAFF) -or
            ($fullCp -ge 0x1F000 -and $fullCp -le 0x1F02F)
        )
        if (-not $isEmoji) {
            [void]$sb.Append($c)
            [void]$sb.Append($content[$i+1])
        }
        $i += 2
        continue
    }
    
    # BMP emoji ranges
    $isEmoji = (
        ($cp -ge 0x2600 -and $cp -le 0x26FF) -or   # misc symbols
        ($cp -ge 0x2700 -and $cp -le 0x27BF) -or   # dingbats
        ($cp -ge 0xFE00 -and $cp -le 0xFE0F) -or   # variation selectors
        $cp -eq 0x200D -or                          # ZWJ
        ($cp -ge 0x2300 -and $cp -le 0x23FF) -or   # misc technical
        ($cp -ge 0x25A0 -and $cp -le 0x25FF) -or   # geometric shapes
        ($cp -ge 0x2B00 -and $cp -le 0x2BFF)       # misc symbols arrows
    )
    
    if (-not $isEmoji) {
        [void]$sb.Append($c)
    }
    $i++
}

$cleaned = $sb.ToString()

# 3. Clean up garbled emoji text that couldn't be decoded (like ðŸ'¤ etc)
# These are UTF-8 bytes read as Latin-1, replace common patterns
$cleaned = $cleaned -replace 'ð[^\s<>"]+', ''
$cleaned = $cleaned -replace 'â[^\s<>"]+', ''
$cleaned = $cleaned -replace '\s+', ' '
# But preserve content inside tags by being more careful - restore newlines
# Actually let's not collapse all whitespace, just clean the specific broken chars
$content2 = [System.IO.File]::ReadAllText($filePath, [System.Text.Encoding]::UTF8)

# Just do targeted replacements for the garbled emojis we see
$content2 = $content2 -replace 'ðŸ'¤\s*', ''
$content2 = $content2 -replace 'âž•\s*', ''  
$content2 = $content2 -replace 'ðŸ'¾\s*', ''
$content2 = $content2 -replace 'âœ•', 'x'
$content2 = $content2 -replace 'âœï¸\s*', ''
$content2 = $content2 -replace 'ðŸ'°\s*', ''
$content2 = $content2 -replace 'ðŸ"Š\s*', ''
$content2 = $content2 -replace 'ðŸ"ˆ\s*', ''
$content2 = $content2 -replace 'ðŸ'\s*', ''
$content2 = $content2 -replace 'â€¢', ''
$content2 = $content2 -replace 'ðŸ[^\s<>"\'`]+', ''
$content2 = $content2 -replace 'â[^\s<>"\'`]{1,4}', ''
$content2 = $content2 -replace '  +', ' '

# Fix member modal HTML
$content2 = $content2.Replace(
    '<div class="fm-group"><label>Full Name *</label><input type="text" id="memberName" placeholder="e.g. Rohit Sharma"></div>',
    '<div class="fm-group"><label>Name *</label><input type="text" id="memberName" placeholder="Enter member name" autofocus></div>'
)

[System.IO.File]::WriteAllText($filePath, $content2, [System.Text.Encoding]::UTF8)
Write-Host "Done - emojis removed and member modal fixed"
