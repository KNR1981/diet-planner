# Nightly commit-and-push for Diet Planner.
# Commits only real changes made that day; does nothing when nothing changed.
# Run by the "Diet Planner daily push" scheduled task (see scripts/install-daily-push.ps1).

$ErrorActionPreference = "Stop"
$repo = Split-Path -Parent $PSScriptRoot
Set-Location $repo
$log = Join-Path $repo ".git\daily-push.log"

function Write-Log($msg) { Add-Content -Path $log -Value "$(Get-Date -Format 'yyyy-MM-dd HH:mm') $msg" }

try {
  git add -A
  $files = @(git diff --cached --name-only)
  if ($files.Count -eq 0) {
    # Nothing new today, but push any commits made earlier that weren't pushed yet.
    git push -q origin main 2>$null
    Write-Log "no changes"
    exit 0
  }

  # Name the areas that changed, e.g. "app, lib, mobile".
  $areas = $files | ForEach-Object { ($_ -split "/")[0] } | Sort-Object -Unique
  $subject = "Daily update $(Get-Date -Format 'd MMM yyyy'): $($areas -join ', ')"
  $body = ($files | Select-Object -First 30 | ForEach-Object { "- $_" }) -join "`n"
  if ($files.Count -gt 30) { $body += "`n- ...and $($files.Count - 30) more" }

  $msgFile = Join-Path $env:TEMP "diet-planner-commit.txt"
  # UTF-8 without a byte-order mark, so the commit subject has no hidden character.
  [IO.File]::WriteAllText($msgFile, "$subject`n`n$body", (New-Object Text.UTF8Encoding $false))
  git commit -q -F $msgFile
  Remove-Item $msgFile
  git push -q origin main
  Write-Log "committed and pushed $($files.Count) files"
} catch {
  Write-Log "failed: $_"
  exit 1
}
