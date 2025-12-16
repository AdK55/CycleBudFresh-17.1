# Payment System Configuration Verification Script
# Run this script to verify your payment system configuration

Write-Host "`n=== Payment System Configuration Verification ===" -ForegroundColor Cyan
Write-Host ""

# Check 1: .env file exists
Write-Host "[1/6] Checking .env file..." -ForegroundColor Yellow
if (Test-Path .env) {
    $envContent = Get-Content .env -Raw
    if ($envContent -match "VITE_STRIPE_PUBLISHABLE_KEY") {
        Write-Host "  ✓ Stripe publishable key found in .env" -ForegroundColor Green
    } else {
        Write-Host "  ✗ Stripe publishable key NOT found in .env" -ForegroundColor Red
        Write-Host "    Action: Add VITE_STRIPE_PUBLISHABLE_KEY to .env file" -ForegroundColor Yellow
    }
    
    if ($envContent -match "VITE_SUPABASE_URL") {
        $supabaseUrl = ($envContent | Select-String -Pattern "VITE_SUPABASE_URL=(.+)").Matches.Groups[1].Value
        Write-Host "  ✓ Supabase URL found: $supabaseUrl" -ForegroundColor Green
    } else {
        Write-Host "  ✗ Supabase URL NOT found in .env" -ForegroundColor Red
    }
} else {
    Write-Host "  ✗ .env file NOT found" -ForegroundColor Red
    Write-Host "    Action: Create .env file with required variables" -ForegroundColor Yellow
}

# Check 2: Supabase CLI
Write-Host "`n[2/6] Checking Supabase CLI..." -ForegroundColor Yellow
$supabaseInstalled = Get-Command supabase -ErrorAction SilentlyContinue
if ($supabaseInstalled) {
    $version = supabase --version 2>&1
    Write-Host "  ✓ Supabase CLI installed: $version" -ForegroundColor Green
    
    # Check if logged in
    Write-Host "  ℹ Checking Supabase login status..." -ForegroundColor Cyan
    Write-Host "    (Run 'supabase login' if not logged in)" -ForegroundColor Yellow
} else {
    Write-Host "  ✗ Supabase CLI NOT installed" -ForegroundColor Red
    Write-Host "    Action: Install with 'npm install -g supabase'" -ForegroundColor Yellow
}

# Check 3: Edge Functions deployment
Write-Host "`n[3/6] Checking Edge Functions..." -ForegroundColor Yellow
if ($supabaseInstalled) {
    Write-Host "  ℹ To check Edge Functions, run:" -ForegroundColor Cyan
    Write-Host "    supabase functions list" -ForegroundColor White
    Write-Host "  ℹ Expected functions:" -ForegroundColor Cyan
    Write-Host "    - create-checkout-session" -ForegroundColor White
    Write-Host "    - verify-checkout-session" -ForegroundColor White
    Write-Host "    - stripe-webhook" -ForegroundColor White
    Write-Host "    - cancel-subscription" -ForegroundColor White
} else {
    Write-Host "  ⚠ Cannot check - Supabase CLI not installed" -ForegroundColor Yellow
}

# Check 4: Node modules
Write-Host "`n[4/6] Checking dependencies..." -ForegroundColor Yellow
if (Test-Path node_modules) {
    Write-Host "  ✓ node_modules directory exists" -ForegroundColor Green
    
    # Check for Stripe package
    if (Test-Path "node_modules\@stripe\stripe-js") {
        Write-Host "  ✓ @stripe/stripe-js installed" -ForegroundColor Green
    } else {
        Write-Host "  ✗ @stripe/stripe-js NOT installed" -ForegroundColor Red
        Write-Host "    Action: Run 'npm install'" -ForegroundColor Yellow
    }
} else {
    Write-Host "  ✗ node_modules NOT found" -ForegroundColor Red
    Write-Host "    Action: Run 'npm install'" -ForegroundColor Yellow
}

# Check 5: Edge Function files
Write-Host "`n[5/6] Checking Edge Function source files..." -ForegroundColor Yellow
$functions = @(
    "supabase\functions\create-checkout-session\index.ts",
    "supabase\functions\verify-checkout-session\index.ts",
    "supabase\functions\stripe-webhook\index.ts",
    "supabase\functions\cancel-subscription\index.ts"
)

$allExist = $true
foreach ($func in $functions) {
    if (Test-Path $func) {
        Write-Host "  ✓ $($func.Split('\')[-2])" -ForegroundColor Green
    } else {
        Write-Host "  ✗ $($func.Split('\')[-2]) - NOT FOUND" -ForegroundColor Red
        $allExist = $false
    }
}

# Check 6: Frontend files
Write-Host "`n[6/6] Checking frontend payment files..." -ForegroundColor Yellow
$frontendFiles = @(
    "src\pages\PaymentPage.tsx",
    "src\hooks\usePayment.tsx",
    "src\lib\stripe-config.ts"
)

foreach ($file in $frontendFiles) {
    if (Test-Path $file) {
        Write-Host "  ✓ $($file.Split('\')[-1])" -ForegroundColor Green
    } else {
        Write-Host "  ✗ $($file.Split('\')[-1]) - NOT FOUND" -ForegroundColor Red
    }
}

# Summary
Write-Host "`n=== Verification Summary ===" -ForegroundColor Cyan
Write-Host ""
Write-Host "Manual Verification Required:" -ForegroundColor Yellow
Write-Host "  1. Supabase Secrets (Dashboard → Project Settings → Edge Functions → Secrets)" -ForegroundColor White
Write-Host "     - STRIPE_SECRET_KEY" -ForegroundColor White
Write-Host "     - STRIPE_WEBHOOK_SECRET" -ForegroundColor White
Write-Host "     - STRIPE_PRICE_ID_PREMIUM_10" -ForegroundColor White
Write-Host "     - STRIPE_PRICE_ID_PREMIUM_100" -ForegroundColor White
Write-Host ""
Write-Host "  2. Stripe Products (Dashboard → Products)" -ForegroundColor White
Write-Host "     - Standard Plan ($1/month)" -ForegroundColor White
Write-Host "     - Plus Plan ($5/month)" -ForegroundColor White
Write-Host ""
Write-Host "  3. Stripe Webhook (Dashboard → Webhooks)" -ForegroundColor White
Write-Host "     - URL: https://payxoaijlkvosfivrzqt.supabase.co/functions/v1/stripe-webhook" -ForegroundColor White
Write-Host ""
Write-Host "Next Steps:" -ForegroundColor Yellow
Write-Host "  1. Restart dev server: npm run dev" -ForegroundColor White
Write-Host "  2. Test payment flow end-to-end" -ForegroundColor White
Write-Host "  3. Check Edge Function logs for errors" -ForegroundColor White
Write-Host ""
Write-Host "For detailed instructions, see: CONFIGURATION_VERIFICATION.md" -ForegroundColor Cyan
Write-Host ""

