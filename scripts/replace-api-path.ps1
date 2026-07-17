$dir = Join-Path $PSScriptRoot "..\produtos"
Get-ChildItem -Path $dir -Filter "*.html" | ForEach-Object {
    $path = $_.FullName
    $content = [System.IO.File]::ReadAllText($path)
    if ($content -match '0661/api') {
        $content = $content -replace '/0661/api', '/api'
        [System.IO.File]::WriteAllText($path, $content)
        Write-Host "Updated: $($_.Name)"
    }
}
