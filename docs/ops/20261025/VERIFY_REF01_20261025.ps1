$ErrorActionPreference='Stop'
$repo='K:\Knoux Projects\KNOuX SmartOrganizer\Base'
$logs='K:\Knoux Projects\KNOuX SmartOrganizer\REF01_VERIFICATION_20261025'
New-Item -ItemType Directory -Force -Path $logs | Out-Null
$summary=Join-Path $logs 'SUMMARY.txt'
$steps=@(
  @{ Name='check'; Cmd='npm run check' },
  @{ Name='lint'; Cmd='npm run lint' },
  @{ Name='studio-tests'; Cmd='npx vitest run tests/studio-workspace.test.tsx' },
  @{ Name='build'; Cmd='npm run build' }
)
Set-Content -LiteralPath $summary -Value ('STARTED '+(Get-Date -Format o)) -Encoding UTF8
Push-Location $repo
try {
 foreach($s in $steps){
   $name=$s.Name
   $log=Join-Path $logs ($name+'.log')
   Add-Content -LiteralPath $summary -Value ('RUNNING '+$name)
   $watch=[Diagnostics.Stopwatch]::StartNew()
   & cmd.exe /d /c $s.Cmd *> $log
   $exitCode=$LASTEXITCODE
   $watch.Stop()
   Add-Content -LiteralPath $summary -Value ($name+' EXIT='+$exitCode+' SECONDS='+[math]::Round($watch.Elapsed.TotalSeconds,1))
   if($exitCode -ne 0){Add-Content $summary 'VERDICT=FAIL';exit $exitCode}
 }
 Add-Content -LiteralPath $summary -Value ('VERDICT=PASS '+(Get-Date -Format o))
} catch {
 Add-Content -LiteralPath $summary -Value ('ERROR '+$_)
 Add-Content -LiteralPath $summary -Value 'VERDICT=ERROR'
 exit 1
} finally {
 Pop-Location
}
