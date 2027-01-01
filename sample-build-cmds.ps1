$root = "D:\0 AMAAN MAIN\Codes and Tools\Android and React Native\Web to AndroidTWA"
$n = "city-gold-marketing"
function Stop-Build($m) { Write-Host $m -ForegroundColor Red; exit 1 }
function Invoke-Step($label, [scriptblock]$cmd) {
  Write-Host "`n== $label ==" -ForegroundColor Cyan
  & $cmd
  if ($LASTEXITCODE -ne 0) { Stop-Build "$label failed. See the error lines before this one." }
}
if (-not (Test-Path -LiteralPath $root)) { Stop-Build "Toolkit folder not found: $root" }
Set-Location -LiteralPath $root
$backup = "$root\my-project-keys-backup\$n"
if (-not (Test-Path -LiteralPath $backup)) { Stop-Build "Backup folder not found: $backup" }
$info = Get-ChildItem -LiteralPath $backup -File -Recurse | Where-Object { Select-String -LiteralPath $_.FullName -Pattern '^\s*Key password\s*:' -Quiet } | Select-Object -First 1
if (-not $info) { Stop-Build "No file with a 'Key password:' line found in $backup" }
$text = Get-Content -LiteralPath $info.FullName -Raw
function Get-Field($label) { [regex]::Match($text, "(?im)^\s*$label\s*:[ \t]*(.*?)[ \t]*\r?$").Groups[1].Value }
$pass = Get-Field "Key password"
if (-not $pass -or $pass -eq "xxx") { Stop-Build "Put the real password on the 'Key password:' line in $($info.FullName)" }
$alias = Get-Field "Key alias"
New-Item -ItemType Directory -Force keystores | Out-Null
$target = "$root\keystores\$n.jks"
$source = Get-ChildItem -LiteralPath $backup -File -Recurse | Where-Object { $_.Extension -in ".keystore", ".jks" } | Select-Object -First 1
if ($source) {
  if ((Test-Path -LiteralPath $target) -and (Get-FileHash -LiteralPath $target).Hash -ne (Get-FileHash -LiteralPath $source.FullName).Hash) {
    Move-Item -LiteralPath $target -Destination "$root\keystores\$n-old-$(Get-Date -Format yyyyMMdd-HHmmss).jks"
  }
  Copy-Item -LiteralPath $source.FullName -Destination $target -Force
}
$profilePath = "$root\profiles\$n.json"
$json = Get-Content -LiteralPath $profilePath -Raw
if ($alias) {
  $json = [regex]::Replace($json, '("alias"\s*:\s*")[^"]*(")', { param($m) $m.Groups[1].Value + $alias + $m.Groups[2].Value })
  Set-Content -LiteralPath $profilePath -Value $json -NoNewline -Encoding utf8
}
$env:WEBTWA_KEYSTORE_PASSWORD = $pass
$env:WEBTWA_KEY_PASSWORD = $pass
try {
  if (-not (Test-Path -LiteralPath $target)) { Invoke-Step "Create keystore" { npm run sign -- --profile $n --generate-key } }
  keytool -list -keystore $target '-storepass:env' WEBTWA_KEYSTORE_PASSWORD | Out-Null
  if ($LASTEXITCODE -ne 0) { Stop-Build "The password in $($info.Name) does not open $target" }
  Remove-Item -LiteralPath "$root\output\$n" -Recurse -Force -ErrorAction SilentlyContinue
  Invoke-Step "Build" { npm run build -- --profile $n }
  Invoke-Step "Sign" { npm run sign -- --profile $n }
  Invoke-Step "Asset links" { node scripts/gen-assetlinks.js --profile $n --write }
  Invoke-Step "Verify" { npm run verify -- --profile $n }
  $release = "$root\output\$n\app\build\outputs"
  Write-Host "`nAAB: $release\bundle\release\app-release.aab" -ForegroundColor Green
  Write-Host "APK: $release\apk\release\app-release.apk" -ForegroundColor Green
  Invoke-Item -LiteralPath $release
}
finally {
  Remove-Item Env:WEBTWA_KEYSTORE_PASSWORD, Env:WEBTWA_KEY_PASSWORD -ErrorAction SilentlyContinue
}
