$filePath = "C:\Users\aniket verma\.gemini\antigravity\scratch\expense-tracker-web\index.html"
$bytes = [System.IO.File]::ReadAllBytes($filePath)
$text = [System.Text.Encoding]::UTF8.GetString($bytes)

# These garbled sequences are UTF-8 emoji bytes decoded wrongly - replace with clean text
# Pattern: replace known garbled emoji + following space with nothing (or replacement text)

$replacements = @{
    'ðŸ"Š Dashboard'     = 'Dashboard'
    'ðŸ"Š Spending Trend' = 'Spending Trend'
    'ðŸ"ˆ'               = ''
    'ðŸ"‰'               = ''
    'ðŸ'¤ Members'       = 'Members'
    'ðŸ'¤ Member'        = 'Member'
    'ðŸ'¤ Add Member'    = 'Add Member'
    'âœï¸ Edit Member'   = 'Edit Member'
    'ðŸ'¥ Groups'        = 'Groups'
    'ðŸ'¥ Groups & Splits'= 'Groups & Splits'
    'ðŸ'° Budgets'       = 'Budgets'
    'ðŸ"‹ Reports'       = 'Reports'
    'ðŸ'¹ Reports'       = 'Reports'
    'âš™ï¸ Settings'     = 'Settings'
    'ðŸ"‹ Transactions'  = 'Transactions'
    'ðŸ'³ Transactions'  = 'Transactions'
    'âž• Add Expense'    = 'Add Expense'
    'ðŸ'¾ Save Expense'  = 'Save Expense'
    'ðŸ'¾ Save'          = 'Save'
    'âœ• '              = 'x '
    'âœ•'               = 'x'
    'ðŸ'° '             = ''
    'ðŸ"• '             = ''
    'â€¢'               = ''
    'ðŸ"ˆ Category Breakdown' = 'Category Breakdown'
    'ðŸ"‰ Category Breakdown' = 'Category Breakdown'
    'ðŸ'¡ Smart Insights'    = 'Smart Insights'
    'ðŸ'¡'                   = ''
    'âœ… '                   = ''
    'ðŸ"… '                  = ''
    'ðŸ—‚ï¸ '                 = ''
    'ðŸ'¸ '                  = ''
    'ðŸ•'                    = ''
    'ðŸ'  Recent Transactions' = 'Recent Transactions'
    'ðŸ"‹ Recent Transactions' = 'Recent Transactions'
    'ðŸ"Š Budget'            = 'Budget'
    'ðŸ"Š Monthly'           = 'Monthly'
    'ðŸ"ˆ Monthly'           = 'Monthly'
    'ðŸ"‰ Monthly'           = 'Monthly'
    'ðŸ'° Monthly'           = 'Monthly'
    'ðŸ'² '                  = ''
    'ðŸ"€ '                  = ''
    'ðŸ—˜ '                  = ''
    'â‹… '                   = ''
    'ðŸ"' '                  = ''
}

foreach ($old in $replacements.Keys) {
    $new = $replacements[$old]
    $text = $text.Replace($old, $new)
}

# Generic catch-all: remove any remaining garbled sequences starting with ð or â followed by special chars
# Match pattern: ð followed by Ÿ and then 1-2 more non-ASCII
$text = [System.Text.RegularExpressions.Regex]::Replace($text, 'ð[^\x00-\x7F][^\x00-\x7F](\s)?', '')
$text = [System.Text.RegularExpressions.Regex]::Replace($text, 'â[^\x00-\x7F][^\x00-\x7F](\s)?', '')
$text = [System.Text.RegularExpressions.Regex]::Replace($text, 'â[^\x00-\x7F](\s)?', '')

$utf8NoBom = [System.Text.UTF8Encoding]::new($false)
[System.IO.File]::WriteAllText($filePath, $text, $utf8NoBom)

Write-Host "Done. File length: $($text.Length)"
