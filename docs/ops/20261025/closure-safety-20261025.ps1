$ErrorActionPreference = 'Stop'
$repo = 'K:\Knoux Projects\KNOuX SmartOrganizer\Base'
$worktree = 'K:\Knoux Projects\KNOuX SmartOrganizer\Studio-Closure-20261023'
$parent = 'K:\Knoux Projects\KNOuX SmartOrganizer'
$root = Join-Path $parent ('CLOSURE_SAFETY_' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
New-Item -ItemType Directory -Path $root -Force | Out-Null
$errors = @()
function RunGit {
 param([string]$directory,[string[]]$args,[string]$output)
 & git -C $directory @args | Set-Content -LiteralPath (Join-Path $root $output) -Encoding utf8
 if($LASTEXITCODE -ne 0) {throw "git $($args -join ' ') failed exit $LASTEXITCODE"}
}
RunGit $repo @('status','--porcelain=v1','-uall') 'base-status.txt'
RunGit $repo @('branch','-avv') 'branches.txt'
RunGit $repo @('worktree','list','--porcelain') 'worktrees.txt'
RunGit $repo @('stash','list') 'stash-list.txt'
RunGit $repo @('reflog','show','--all','--date=iso','-n','500') 'reflog-all.txt'
RunGit $repo @('log','--all','--graph','--oneline','--decorate','-n','250') 'graph.txt'
RunGit $worktree @('status','--porcelain=v1','-uall') 'studio-worktree-status.txt'
$diff = Join-Path $root 'base-working-tree.patch'
& git -C $repo diff --binary --full-index "--output=$diff"
if($LASTEXITCODE -ne 0) {throw 'base diff backup failed'}
$wdiff = Join-Path $root 'studio-worktree.patch'
& git -C $worktree diff --binary --full-index "--output=$wdiff"
if($LASTEXITCODE -ne 0) {throw 'worktree diff backup failed'}
$untracked = Join-Path $root 'untracked-base'
foreach($relative in (& git -C $repo ls-files --others --exclude-standard)) {
 $target = Join-Path $untracked $relative
 New-Item -ItemType Directory -Path (Split-Path $target -Parent) -Force | Out-Null
 Copy-Item -LiteralPath (Join-Path $repo $relative) -Destination $target -Force
}
foreach($relative in (& git -C $worktree ls-files --others --exclude-standard)) {
 $target = Join-Path $root ('untracked-worktree\' + $relative)
 New-Item -ItemType Directory -Path (Split-Path $target -Parent) -Force | Out-Null
 Copy-Item -LiteralPath (Join-Path $worktree $relative) -Destination $target -Force
}
$stash = Join-Path $root 'stash-0.patch'
& git -C $repo stash show '--binary' '-p' 'stash@{0}' "--output=$stash"
if($LASTEXITCODE -ne 0) {throw 'stash backup failed'}
$bundle = Join-Path $root 'all-references.bundle'
& git -C $repo bundle create $bundle --all
if($LASTEXITCODE -ne 0) {throw 'git bundle failed'}
& git -C $repo bundle verify $bundle | Out-File (Join-Path $root 'bundle-verify.txt') -Encoding utf8
if($LASTEXITCODE -ne 0) {throw 'git bundle verification failed'}
Get-ChildItem -LiteralPath $root -File -Recurse | Where-Object {$_.Name -ne 'SHA256.csv'} |
  Get-FileHash -Algorithm SHA256 |
  Select-Object Path,Hash | Export-Csv -LiteralPath (Join-Path $root 'SHA256.csv') -NoTypeInformation -Encoding utf8
Write-Output ('PRESERVATION_ROOT='+$root)
Get-Item $bundle,$diff,$wdiff,$stash | Select-Object Name,Length | Format-Table
