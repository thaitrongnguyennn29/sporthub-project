# Script chạy bộ 35 ca kiểm thử API SPORTHUB bằng Newman
$ErrorActionPreference = "Stop"

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$postmanDir = Split-Path -Parent $scriptDir
$collection = Join-Path $postmanDir "api-flows.postman_collection.json"
$envFile = Join-Path $postmanDir "local.env.local.json"
$reportDir = Join-Path $postmanDir "reports"

if (-not (Test-Path $envFile)) {
    Write-Host "Chưa có file cấu hình cục bộ: $envFile" -ForegroundColor Yellow
    Write-Host "Hãy sao chép local.env.example.json thành local.env.local.json và điền thông tin tài khoản local." -ForegroundColor Yellow
    exit 1
}

New-Item -ItemType Directory -Force -Path $reportDir | Out-Null
$jsonReport = Join-Path $reportDir "newman-result.json"

npx --yes newman run $collection `
    -e $envFile `
    --reporters cli,json `
    --reporter-json-export $jsonReport