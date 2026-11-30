$filePath = "C:\Users\aniket verma\.gemini\antigravity\scratch\expense-tracker-web\index.html"
$bytes = [System.IO.File]::ReadAllBytes($filePath)
$text = [System.Text.Encoding]::UTF8.GetString($bytes)
$origLen = $text.Length

# Remove all garbled emoji sequences (UTF-8 emoji bytes decoded as ISO-8859-1)
# Pattern 1: ð followed by Ÿ and more non-ASCII chars (like ðŸ"Š, ðŸ'¤, ðŸ'° etc.)
$text = [System.Text.RegularExpressions.Regex]::Replace($text, "ðŸ[^\x00-\x7E]{1,3}\s?", "")

# Pattern 2: â followed by non-ASCII (like âž•, âœ•, âœï¸, â€¢ etc.)  
$text = [System.Text.RegularExpressions.Regex]::Replace($text, "â[^\x00-\x7E]{1,3}\s?", "")

# Pattern 3: â‹… and similar
$text = [System.Text.RegularExpressions.Regex]::Replace($text, "â[^\x00-\x7E]\s?", "")

# Clean up multiple spaces
$text = [System.Text.RegularExpressions.Regex]::Replace($text, " {2,}", " ")

$newLen = $text.Length
Write-Host "Original: $origLen, Cleaned: $newLen, Removed: $($origLen - $newLen) chars"

$utf8NoBom = [System.Text.UTF8Encoding]::new($false)
[System.IO.File]::WriteAllText($filePath, $text, $utf8NoBom)
Write-Host "Saved successfully"
