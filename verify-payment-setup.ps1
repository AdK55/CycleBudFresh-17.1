# Payment System Verification Script
# This script checks and reports on payment system configuration status

Write-Host "=== Payment System Configuration Check ===" -ForegroundColor Cyan
Write-Host ""

# Check 1: .env file and Stripe key
Write-Host "1. Checking .env file..." -ForegroundColor Yellow
if (Test-Path .env) {
    $envContent = Get-Content .env -Raw
    if ($envContent -match "VITE_STRIPE_PUBLISHABLE_KEY") {
        Write-Host "   ✓ Stripe publishable key found in .env" -ForegroundColor Green
    } else {
        Write-Host "   ✗ Stripe publishable key MISSING in .env" -ForegroundColor Red
        Write-Host "     Action: Add VITE_STRIPE_PUBLISHABLE_KEY to .env file" -ForegroundColor Yellow
    }
    
    if ($envContent -match "VITE_SUPABASE_URL") {
        Write-Host "   ✓ Supabase URL found in .env" -ForegroundColor Green
    } else {
        Write-Host "   ✗ Supabase URL MISSING in .env" -ForegroundColor Red
    }
} else {
    Write-Host "   ✗ .env file does not exist" -ForegroundColor Red
    Write-Host "     Action: Create .env file with required variables" -ForegroundColor Yellow
}

Write-Host ""

# Check 2: Edge Functions exist
Write-Host "2. Checking Edge Functions..." -ForegroundColor Yellow
$requiredFunctions = @(
    "create-checkout-session",
    "verify-checkout-session",
    "stripe-webhook",
    "cancel-subscription"
)

foreach ($func in $requiredFunctions) {
    $funcPath = "supabase\functions\$func\index.ts"
    if (Test-Path $funcPath) {
        Write-Host "   ✓ $func exists" -ForegroundColor Green
    } else {
        Write-Host "   ✗ $func MISSING" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "3. Supabase Secrets Check..." -ForegroundColor Yellow
Write-Host "   ⚠ Manual verification required:" -ForegroundColor Yellow
Write-Host "   - Go to Supabase Dashboard → Project Settings → Edge Functions → Secrets" -ForegroundColor White
Write-Host "   - Verify these secrets are set:" -ForegroundColor White
Write-Host "     • STRIPE_SECRET_KEY" -ForegroundColor White
Write-Host "     • STRIPE_WEBHOOK_SECRET" -ForegroundColor White
Write-Host "     • STRIPE_PRICE_ID_PREMIUM_10" -ForegroundColor White
Write-Host "     • STRIPE_PRICE_ID_PREMIUM_30" -ForegroundColor White
Write-Host ""
Write-Host "   Or run: supabase secrets list" -ForegroundColor Cyan

Write-Host ""
Write-Host "4. Edge Functions Deployment Check..." -ForegroundColor Yellow
Write-Host "   ⚠ Manual verification required:" -ForegroundColor Yellow
Write-Host "   - Run: supabase functions list" -ForegroundColor Cyan
Write-Host "   - Verify all 4 functions are deployed" -ForegroundColor White

Write-Host ""
Write-Host "5. Stripe Configuration Check..." -ForegroundColor Yellow
Write-Host "   ⚠ Manual verification required:" -ForegroundColor Yellow
Write-Host "   - Go to Stripe Dashboard → Products" -ForegroundColor White
Write-Host "   - Verify products exist with correct prices" -ForegroundColor White
Write-Host "   - Go to Stripe Dashboard → Webhooks" -ForegroundColor White
Write-Host "   - Verify webhook is configured" -ForegroundColor White

Write-Host ""
Write-Host "=== Summary ===" -ForegroundColor Cyan
Write-Host "For detailed fix instructions, see: FIX_PAYMENT_ISSUES.md" -ForegroundColor White

