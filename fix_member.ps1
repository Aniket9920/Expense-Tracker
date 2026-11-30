$filePath = "C:\Users\aniket verma\.gemini\antigravity\scratch\expense-tracker-web\index.html"
$lines = [System.IO.File]::ReadAllLines($filePath, [System.Text.Encoding]::UTF8)

$result = [System.Collections.Generic.List[string]]::new()
foreach ($line in $lines) {
    # Skip lines with memberEmail or memberPhone DOM references
    if ($line -match "getElementById\('memberEmail'\)" -or $line -match "getElementById\('memberPhone'\)") {
        continue
    }
    # Fix "memberModalTitle edit" - remove leftover char
    if ($line -match "memberModalTitle.*Edit Member") {
        $line = $line -replace "'[^']*Edit Member'", "'Edit Member'"
    }
    # Fix email,phone in member object save
    if ($line -match "const member=\{.*email,phone,") {
        $line = $line -replace ",email,phone,", ","
    }
    # Fix "const email=" and "const phone=" lines
    if ($line -match "^\s+const email=document\.getElementById\('memberEmail'\)" -or
        $line -match "^\s+const phone=document\.getElementById\('memberPhone'\)") {
        continue
    }
    $result.Add($line)
}

[System.IO.File]::WriteAllLines($filePath, $result.ToArray(), [System.Text.UTF8Encoding]::new($false))
Write-Host "Done. Lines: $($result.Count)"
