# publish.ps1 — deploy U.P.S.: cache-bust bump + versietag + commit main + sync gh-pages
# Gebruik:  .\publish.ps1 "v0.7.5 - korte omschrijving"
param([Parameter(Mandatory=$true)][string]$msg)
$ErrorActionPreference = 'Continue' # git schrijft normale output naar stderr; 'Stop' zou het script afbreken
$git  = "C:\Users\carlo\AppData\Local\GitHubDesktop\app-4.0.1\resources\app\git\cmd\git.exe"
$root = "C:\Users\carlo\OneDrive\Documenten\GitHub\starfall-swarm-protocol"
Set-Location $root

$idx = Join-Path $root 'dist\index.html'

# 1) Cache-bust: game.js?v=N omhoog zodat browsers nooit oude code serveren
$html = Get-Content $idx -Raw
if ($html -match 'game\.js\?v=(\d+)') {
  $v = [int]$Matches[1] + 1
  $html = $html -replace 'game\.js\?v=\d+', "game.js?v=$v"
  Write-Host "cache-bust -> v$v"
}
# 2) Footertag updaten als het bericht een versienummer bevat (bijv. v0.7.5)
if ($msg -match 'v\d+(\.\d+)+') {
  $tag = 'V' + ($Matches[0] -replace '^v','')
  $html = $html -replace 'U\.P\.S\. · V[0-9.]+', "U.P.S. · $tag"
  Write-Host "footer tag -> $tag"
}
Set-Content $idx $html -NoNewline -Encoding utf8

$fullMsg = "$msg`n`nGenerated with [Devin](https://devin.ai)`n`nCo-Authored-By: Devin <158243242+devin-ai-integration[bot]@users.noreply.github.com>"

# 3) Commit + push main
& $git add -A
& $git diff --cached --quiet; $dirty = ($LASTEXITCODE -ne 0)
if ($dirty) { & $git commit -m $fullMsg; & $git push origin main }
else { Write-Host "main: niets te committen" }

# 4) Sync gh-pages (platte kopie van dist/ naar root)
& $git checkout gh-pages
& $git checkout main -- dist/
Copy-Item dist\* . -Force
& $git add -A
& $git diff --cached --quiet; $dirty2 = ($LASTEXITCODE -ne 0)
if ($dirty2) { & $git commit -m $fullMsg; & $git push origin gh-pages }
else { Write-Host "gh-pages: geen wijzigingen" }
& $git checkout main

& $git status --short
Write-Host "Deploy klaar: https://collectumnl.github.io/starfall-swarm-protocol/"
