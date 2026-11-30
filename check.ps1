$c = [System.IO.File]::ReadAllText('script.js')
$openBrace = ($c.Split('{').Count - 1)
$closeBrace = ($c.Split('}').Count - 1)
$openParen = ($c.Split('(').Count - 1)
$closeParen = ($c.Split(')').Count - 1)
Write-Host "Curly braces: open=$openBrace  close=$closeBrace  diff=$($openBrace - $closeBrace)"
Write-Host "Parens:       open=$openParen  close=$closeParen  diff=$($openParen - $closeParen)"
