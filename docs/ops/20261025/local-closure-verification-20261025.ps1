$ErrorActionPreference='Continue'
$repo='K:\Knoux Projects\KNOuX SmartOrganizer\Base'
$out='K:\Knoux Projects\KNOuX SmartOrganizer\CLOSURE_SAFETY_20261025-004045'
$log=Join-Path $out 'local-quality-verification.log'
$summary=Join-Path $out 'local-quality-verification-status.txt'
Set-Location -LiteralPath $repo
$records=@()
foreach($task in @('check','lint','test')) {
 "=== $task START $(Get-Date -Format o) ===" | Add-Content -LiteralPath $log
 & npm.cmd run $task *>> $log
 $ec=$LASTEXITCODE
 $records += "$task=$ec"
 $records | Set-Content -LiteralPath $summary
 "=== $task EXIT=$ec $(Get-Date -Format o) ===" | Add-Content -LiteralPath $log
}
"FINISHED $(Get-Date -Format o)" | Add-Content -LiteralPath $log
