# Test Edge Function Deployment
# This script tests if the create-checkout-session Edge Function is deployed and accessible

Write-Host "=== Edge Function Diagnostic Tool ===" -ForegroundColor Cyan
Write-Host ""

# Load environment variables from .env file
$envFile = ".env"
if (Test-Path $envFile) {
    Write-Host "Loading environment variables from .env..." -ForegroundColor Yellow
    Get-Content $envFile | ForEach-Object {
        if ($_ -match '^\s*([^#][^=]+)=(.*)$') {
            $name = $matches[1].Trim()
            $value = $matches[2].Trim()
            # Remove surrounding quotes if present
            $value = $value -replace '^["''](.*)["'']$', '$1'
            [Environment]::SetEnvironmentVariable($name, $value, "Process")
        }
    }
} else {
    Write-Host "Warning: .env file not found. Make sure VITE_SUPABASE_URL is set." -ForegroundColor Yellow
}

$supabaseUrl = $env:VITE_SUPABASE_URL
$supabaseKey = $env:VITE_SUPABASE_PUBLISHABLE_KEY

if (-not $supabaseUrl) {
    Write-Host "ERROR: VITE_SUPABASE_URL is not set!" -ForegroundColor Red
    Write-Host "Please set it in your .env file or environment variables." -ForegroundColor Yellow
    exit 1
}

if (-not $supabaseKey) {
    Write-Host "ERROR: VITE_SUPABASE_PUBLISHABLE_KEY is not set!" -ForegroundColor Red
    Write-Host "Please set it in your .env file or environment variables." -ForegroundColor Yellow
    exit 1
}

Write-Host "Supabase URL: $supabaseUrl" -ForegroundColor Green
Write-Host "Supabase Key: $($supabaseKey.Substring(0, 20))..." -ForegroundColor Green
Write-Host ""

# Construct Edge Function URL
# NOTE: Currently testing smart-responder (actual slug) not create-checkout-session
$functionUrl = "$supabaseUrl/functions/v1/smart-responder"
Write-Host "Testing Edge Function URL: $functionUrl" -ForegroundColor Cyan
Write-Host "NOTE: Testing 'smart-responder' (actual function slug)" -ForegroundColor Yellow
Write-Host ""

# Test 1: Check if function endpoint exists (without auth - should return 401, not 404)
Write-Host "Test 1: Checking if Edge Function exists..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri $functionUrl -Method POST -Headers @{
        "Content-Type" = "application/json"
    } -Body '{}' -ErrorAction Stop -UseBasicParsing
    
    Write-Host "Unexpected response: Status $($response.StatusCode)" -ForegroundColor Yellow
} catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    
    if ($statusCode -eq 401) {
        Write-Host "SUCCESS: Edge Function EXISTS (returned 401 - authentication required)" -ForegroundColor Green
        Write-Host "   This means the function is deployed!" -ForegroundColor Green
    } elseif ($statusCode -eq 404) {
        Write-Host "ERROR: Edge Function NOT FOUND (404)" -ForegroundColor Red
        Write-Host "   The function is not deployed. Please deploy it via:" -ForegroundColor Yellow
        Write-Host "   1. Supabase Dashboard > Edge Functions > Create new function" -ForegroundColor Yellow
        Write-Host "   2. Name: smart-responder (or create-checkout-session for proper slug)" -ForegroundColor Yellow
        Write-Host "   3. Copy code from: supabase/functions/create-checkout-session/index.ts" -ForegroundColor Yellow
        Write-Host "   4. Deploy" -ForegroundColor Yellow
        Write-Host "" -ForegroundColor Yellow
        Write-Host "   IMPORTANT: Function slug must match what your app calls!" -ForegroundColor Red
    } elseif ($statusCode -eq 405) {
        Write-Host "Warning: Method not allowed (405) - Function might exist but URL is wrong" -ForegroundColor Yellow
    } else {
        Write-Host "Warning: Unexpected status code: $statusCode" -ForegroundColor Yellow
        Write-Host "   Response: $($_.Exception.Message)" -ForegroundColor Yellow
    }
}

Write-Host ""
Write-Host "Test 2: Checking Supabase project configuration..." -ForegroundColor Yellow

# Extract project ID from URL
$urlPattern = 'https://([^.]+)\.supabase\.co'
if ($supabaseUrl -match $urlPattern) {
    $projectId = $matches[1]
    Write-Host "Project ID: $projectId" -ForegroundColor Green
    Write-Host ""
    Write-Host "Next Steps:" -ForegroundColor Cyan
    Write-Host "1. Go to: https://supabase.com/dashboard/project/$projectId/functions" -ForegroundColor White
    Write-Host "2. Check if 'smart-responder' function exists (current slug)" -ForegroundColor White
    Write-Host "   OR create 'create-checkout-session' with correct slug" -ForegroundColor White
    Write-Host "3. Verify function slug matches what your app calls" -ForegroundColor White
    Write-Host "4. Verify secrets are set at: https://supabase.com/dashboard/project/$projectId/settings/functions" -ForegroundColor White
} else {
    Write-Host "Warning: Could not extract project ID from URL" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "=== Diagnostic Complete ===" -ForegroundColor Cyan
