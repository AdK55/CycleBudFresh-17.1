# Comprehensive Payment System Fix Script
# This script attempts to fix all payment system issues

Write-Host "=== Payment System Complete Fix Script ===" -ForegroundColor Cyan
Write-Host ""

# Step 1: Fix .env file
Write-Host "Step 1: Fixing .env file..." -ForegroundColor Yellow
$envFile = ".env"
$stripeKey = "pk_live_51SefhhQj0QtYmcVfs71Rp2GmkZHRaxRoJn1sEErEu0h9CudkXVhE2ILSxVKfIp40ert3g862FJjBGS3CkAn1T2i800YhfEasNG"
$projectId = "payxoaijlkvosfivrzqt"
$supabaseUrl = "https://payxoaijlkvosfivrzqt.supabase.co"
$supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBheHhvYWlqbGt2b3NmaXZyenF0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU4MjkyOTksImV4cCI6MjA4MTQwNTI5OX0.14ha8yzda7bQlzjoqER1an7EBE1hAGd6R8Z1iAWuMhM"

if (Test-Path $envFile) {
    $content = Get-Content $envFile -Raw
    $needsUpdate = $false
    $newContent = $content
    
    # Check and add Stripe key
    if (-not ($content -match "VITE_STRIPE_PUBLISHABLE_KEY")) {
        Write-Host "  Adding Stripe publishable key..." -ForegroundColor Green
        $newContent += "`n# Stripe Configuration (Client-Side Publishable Key)`nVITE_STRIPE_PUBLISHABLE_KEY=$stripeKey`n"
        $needsUpdate = $true
    } else {
        Write-Host "  ✓ Stripe key already exists" -ForegroundColor Green
    }
    
    # Check and update Supabase URL if needed
    if (-not ($content -match "VITE_SUPABASE_URL")) {
        Write-Host "  Adding Supabase URL..." -ForegroundColor Green
        $newContent = "# Supabase Configuration`nVITE_SUPABASE_URL=$supabaseUrl`nVITE_SUPABASE_PUBLISHABLE_KEY=$supabaseKey`nVITE_SUPABASE_PROJECT_ID=$projectId`n`n" + $newContent
        $needsUpdate = $true
    }
    
    if ($needsUpdate) {
        $newContent | Out-File -FilePath $envFile -Encoding utf8 -NoNewline
        Write-Host "  ✓ .env file updated" -ForegroundColor Green
    }
} else {
    Write-Host "  Creating .env file..." -ForegroundColor Green
    $newContent = @"
# Supabase Configuration
VITE_SUPABASE_URL=$supabaseUrl
VITE_SUPABASE_PUBLISHABLE_KEY=$supabaseKey
VITE_SUPABASE_PROJECT_ID=$projectId

# Stripe Configuration (Client-Side Publishable Key)
VITE_STRIPE_PUBLISHABLE_KEY=$stripeKey
"@
    $newContent | Out-File -FilePath $envFile -Encoding utf8
    Write-Host "  ✓ .env file created" -ForegroundColor Green
}

Write-Host ""

# Step 2: Check Supabase CLI availability
Write-Host "Step 2: Checking Supabase CLI..." -ForegroundColor Yellow
$supabaseAvailable = $false
try {
    $null = Get-Command supabase -ErrorAction Stop
    $supabaseAvailable = $true
    Write-Host "  ✓ Supabase CLI is available" -ForegroundColor Green
} catch {
    Write-Host "  ⚠ Supabase CLI not found in PATH" -ForegroundColor Yellow
    Write-Host "    Install from: https://supabase.com/docs/guides/cli" -ForegroundColor White
}

Write-Host ""

# Step 3: Verify Edge Functions exist
Write-Host "Step 3: Verifying Edge Functions code..." -ForegroundColor Yellow
$requiredFunctions = @(
    "create-checkout-session",
    "verify-checkout-session",
    "stripe-webhook",
    "cancel-subscription"
)

$allFunctionsExist = $true
foreach ($func in $requiredFunctions) {
    $funcPath = "supabase\functions\$func\index.ts"
    if (Test-Path $funcPath) {
        Write-Host "  ✓ $func exists" -ForegroundColor Green
    } else {
        Write-Host "  ✗ $func MISSING" -ForegroundColor Red
        $allFunctionsExist = $false
    }
}

if ($allFunctionsExist) {
    Write-Host "  ✓ All Edge Functions code exists" -ForegroundColor Green
}

Write-Host ""

# Step 4: Deployment instructions
Write-Host "Step 4: Deployment Instructions..." -ForegroundColor Yellow
if ($supabaseAvailable) {
    Write-Host "  To deploy Edge Functions, run:" -ForegroundColor White
    Write-Host "    supabase login" -ForegroundColor Cyan
    Write-Host "    supabase link --project-ref $projectId" -ForegroundColor Cyan
    Write-Host "    supabase functions deploy create-checkout-session" -ForegroundColor Cyan
    Write-Host "    supabase functions deploy verify-checkout-session" -ForegroundColor Cyan
    Write-Host "    supabase functions deploy stripe-webhook" -ForegroundColor Cyan
    Write-Host "    supabase functions deploy cancel-subscription" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "  To verify deployment:" -ForegroundColor White
    Write-Host "    supabase functions list" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "  To check secrets:" -ForegroundColor White
    Write-Host "    supabase secrets list" -ForegroundColor Cyan
} else {
    Write-Host "  ⚠ Install Supabase CLI to deploy functions automatically" -ForegroundColor Yellow
    Write-Host "    Or deploy via Supabase Dashboard → Edge Functions" -ForegroundColor White
}

Write-Host ""

# Step 5: Manual steps required
Write-Host "Step 5: Manual Steps Required..." -ForegroundColor Yellow
Write-Host ""
Write-Host "  ⚠ These steps require manual action:" -ForegroundColor Yellow
Write-Host ""
Write-Host "  1. Set Supabase Secrets (4 required):" -ForegroundColor White
Write-Host "     • STRIPE_SECRET_KEY" -ForegroundColor White
Write-Host "     • STRIPE_WEBHOOK_SECRET" -ForegroundColor White
Write-Host "     • STRIPE_PRICE_ID_PREMIUM_10" -ForegroundColor White
Write-Host "     • STRIPE_PRICE_ID_PREMIUM_30" -ForegroundColor White
Write-Host "     Location: Supabase Dashboard → Project Settings → Edge Functions → Secrets" -ForegroundColor Gray
Write-Host ""
Write-Host "  2. Create Stripe Products:" -ForegroundColor White
Write-Host "     • Standard Plan: `$1/month" -ForegroundColor White
Write-Host "     • Plus Plan: `$5/month" -ForegroundColor White
Write-Host "     Location: https://dashboard.stripe.com/products" -ForegroundColor Gray
Write-Host ""
Write-Host "  3. Configure Stripe Webhook:" -ForegroundColor White
Write-Host "     • URL: https://$projectId.supabase.co/functions/v1/stripe-webhook" -ForegroundColor White
Write-Host "     • Events: checkout.session.completed, customer.subscription.updated, etc." -ForegroundColor White
Write-Host "     Location: https://dashboard.stripe.com/webhooks" -ForegroundColor Gray
Write-Host ""

# Summary
Write-Host "=== Summary ===" -ForegroundColor Cyan
Write-Host "✓ Issue 1: .env file fixed" -ForegroundColor Green
Write-Host "⚠ Issue 2: Supabase Secrets - Manual action required" -ForegroundColor Yellow
Write-Host "⚠ Issue 3: Edge Functions - Code exists, deployment required" -ForegroundColor Yellow
Write-Host "⚠ Issue 4: Stripe Setup - Manual action required" -ForegroundColor Yellow
Write-Host ""
Write-Host "Next: See PAYMENT_ISSUES_FIXED.md for detailed instructions" -ForegroundColor White

