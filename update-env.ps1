# Update .env file to use project tzejojjfpfnarmkfbimt

$envFile = ".env"
$content = Get-Content $envFile -Raw

# Update project ID
$content = $content -replace 'VITE_SUPABASE_PROJECT_ID="payxoaijlkvosfivrzqt"', 'VITE_SUPABASE_PROJECT_ID="tzejojjfpfnarmkfbimt"'

# Update URL
$content = $content -replace 'VITE_SUPABASE_URL="https://payxoaijlkvosfivrzqt\.supabase\.co"', 'VITE_SUPABASE_URL="https://tzejojjfpfnarmkfbimt.supabase.co"'

# Update API key (for project tzejojjfpfnarmkfbimt)
$oldKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBheXhvYWlqbGt2b3NmaXZyenF0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU3MjY1MTMsImV4cCI6MjA4MTMwMjUxM30\.UkMHvRy_AO_YMLNHjRliEQNwk_T1etbi-j_JRrJMf3E'
$newKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR6ZWpvampmcGZuYXJta2ZiaW10Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU4MjkyOTksImV4cCI6MjA4MTQwNTI5OX0.14ha8yzda7bQlzjoqER1an7EBE1hAGd6R8Z1iAWuMhM'
$content = $content -replace $oldKey, $newKey

Set-Content $envFile -Value $content -NoNewline

Write-Host "✅ Updated .env file to use project tzejojjfpfnarmkfbimt" -ForegroundColor Green
Write-Host ""
Write-Host "Updated values:" -ForegroundColor Cyan
Get-Content $envFile | Select-String -Pattern 'VITE_SUPABASE'
