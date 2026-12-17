# Registers a per-user scheduled task that runs scripts/daily-push.ps1 every night at 10 pm.
# If the laptop is off at 10 pm, it runs as soon as it's back on. No admin rights needed.
# Remove it with: Unregister-ScheduledTask -TaskName "Diet Planner daily push" -Confirm:$false

$script = Join-Path $PSScriptRoot "daily-push.ps1"
$action = New-ScheduledTaskAction -Execute "powershell.exe" `
  -Argument "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$script`""
$trigger = New-ScheduledTaskTrigger -Daily -At 10pm
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
Register-ScheduledTask -TaskName "Diet Planner daily push" -Action $action -Trigger $trigger `
  -Settings $settings -Description "Commits and pushes the day's Diet Planner changes, if any." -Force | Out-Null
Write-Output "Scheduled: Diet Planner daily push, every day at 10 pm."
