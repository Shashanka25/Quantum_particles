# Start Quantum Particles Frontend (Standalone)
Write-Host ""
Write-Host " [QUARK] Starting Quantum Particles Visualizer..." -ForegroundColor Cyan
Write-Host ""

$antiDir = "c:\Users\91743\Desktop\anti"

# Launch Vite in a new persistent window (using node directly - npm run dev has a known issue)
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "Set-Location `"$antiDir`"; node node_modules/vite/bin/vite.js"
) -WindowStyle Normal

# Wait a moment for Vite to bind to the port
Start-Sleep -Seconds 3

# Open the browser
Start-Process "http://localhost:5173"

Write-Host " [SUCCESS] Quantum Particles is running!" -ForegroundColor Green
Write-Host " -> View at: http://localhost:5173" -ForegroundColor White
Write-Host ""
