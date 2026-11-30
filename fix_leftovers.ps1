$filePath = "C:\Users\aniket verma\.gemini\antigravity\scratch\expense-tracker-web\index.html"
$bytes = [System.IO.File]::ReadAllBytes($filePath)
$text = [System.Text.Encoding]::UTF8.GetString($bytes)

Write-Host "Before: $($text.Length) chars"

# Remove leftover broken emoji bytes (U+008F, U+00A2, U+00B7, U+00B8, U+00C2)
# These are remnants of multi-byte emoji sequences
$sb = [System.Text.StringBuilder]::new($text.Length)
foreach ($c in $text.ToCharArray()) {
    $cp = [int]$c
    # Keep only: printable ASCII (0x20-0x7E), tab(0x09), newline(0x0A), CR(0x0D)
    # and genuine non-ASCII like ₹(U+20B9), £(U+00A3), €(U+20AC)
    $keep = (
        ($cp -ge 0x20 -and $cp -le 0x7E) -or   # printable ASCII
        $cp -eq 0x09 -or                         # tab
        $cp -eq 0x0A -or                         # newline
        $cp -eq 0x0D -or                         # carriage return
        $cp -eq 0x20B9 -or                       # ₹ Rupee
        $cp -eq 0x00A3 -or                       # £ Pound
        $cp -eq 0x20AC                           # € Euro
    )
    if ($keep) {
        [void]$sb.Append($c)
    }
}

$cleaned = $sb.ToString()
Write-Host "After: $($cleaned.Length) chars, removed: $($text.Length - $cleaned.Length)"

$utf8NoBom = [System.Text.UTF8Encoding]::new($false)
[System.IO.File]::WriteAllText($filePath, $cleaned, $utf8NoBom)
Write-Host "Saved!"
