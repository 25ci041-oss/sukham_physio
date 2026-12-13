# Daily automated MySQL backup script for Windows Task Scheduler (Asia/Kolkata)
param(
    [string]$BackupDir = "$PSScriptRoot\backups",
    [int]$RetentionDays = 30
)

$ErrorActionPreference = "Stop"

$dbHost = if ($env:DB_HOST) { $env:DB_HOST } else { "localhost" }
$dbPort = if ($env:DB_PORT) { $env:DB_PORT } else { "3306" }
$dbName = if ($env:DB_NAME) { $env:DB_NAME } else { "sukham_physio" }
$dbUser = $env:DB_USER
$dbPass = $env:DB_PASSWORD

if (-not $dbUser -or -not $dbPass) {
    throw "Set DB_USER and DB_PASSWORD environment variables before running backup."
}

New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
$istZone = [System.TimeZoneInfo]::FindSystemTimeZoneById("India Standard Time")
$istNow = [System.TimeZoneInfo]::ConvertTimeFromUtc([DateTime]::UtcNow, $istZone)
$stamp = $istNow.ToString("yyyy-MM-dd_HH-mm-ss")
$outFile = Join-Path $BackupDir "${dbName}_${stamp}.sql"

$env:MYSQL_PWD = $dbPass
try {
    & mysqldump --host=$dbHost --port=$dbPort --user=$dbUser --single-transaction --routines --triggers --default-character-set=utf8mb4 $dbName | Out-File -FilePath $outFile -Encoding utf8
} finally {
    Remove-Item Env:MYSQL_PWD -ErrorAction SilentlyContinue
}

Compress-Archive -Path $outFile -DestinationPath "${outFile}.zip" -Force
Remove-Item $outFile -Force

$cutoff = (Get-Date).AddDays(-$RetentionDays)
Get-ChildItem -Path $BackupDir -Filter "${dbName}_*.zip" | Where-Object { $_.LastWriteTime -lt $cutoff } | Remove-Item -Force
Write-Host "Backup created: ${outFile}.zip"
