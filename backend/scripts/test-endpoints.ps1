param(
    [string]$BaseUrl = "http://localhost:5001/api",
    [string]$ApiKey = "reza-catering-api-key-dev-2026",
    [switch]$StartServer = $true
)

$ErrorActionPreference = "Stop"

$script:Passed = 0
$script:Failed = 0
$serverProcess = $null

function Invoke-Api {
    param(
        [string]$Method,
        [string]$Path,
        [object]$Body = $null,
        [string]$Token = $null,
        [int[]]$ExpectedStatus = @(200)
    )

    $uri = "$BaseUrl$Path"
    $headers = @{
        "Content-Type" = "application/json"
        "x-api-key"    = $ApiKey
    }
    if ($Token) {
        $headers["Authorization"] = "Bearer $Token"
    }

    $jsonBody = if ($null -ne $Body) { ($Body | ConvertTo-Json -Depth 10) } else { $null }

    try {
        if ($null -ne $jsonBody) {
            $resp = Invoke-WebRequest -Uri $uri -Method $Method -Headers $headers -Body $jsonBody -UseBasicParsing
        } else {
            $resp = Invoke-WebRequest -Uri $uri -Method $Method -Headers $headers -UseBasicParsing
        }
        $statusCode = [int]$resp.StatusCode
        $parsed = $resp.Content | ConvertFrom-Json
    } catch {
        $webResp = $_.Exception.Response
        if ($null -eq $webResp) {
            throw "Request failed for $Method $Path : $($_.Exception.Message)"
        }
        $statusCode = [int]$webResp.StatusCode
        $reader = New-Object System.IO.StreamReader($webResp.GetResponseStream())
        $rawContent = $reader.ReadToEnd()
        $reader.Close()
        $parsed = $rawContent | ConvertFrom-Json
    }

    if ($ExpectedStatus -contains $statusCode) {
        $script:Passed++
        Write-Host "[PASS] $Method $Path -> HTTP $statusCode" -ForegroundColor Green
    } else {
        $script:Failed++
        Write-Host "[FAIL] $Method $Path -> Expected $($ExpectedStatus -join ','), got HTTP $statusCode ($($parsed.message))" -ForegroundColor Red
    }

    return @{
        StatusCode = $statusCode
        Body       = $parsed
    }
}

try {
    if ($StartServer) {
        $backendDir = Split-Path -Parent $PSScriptRoot
        $serverProcess = Start-Process -FilePath "node" -ArgumentList "src/server.js" -WorkingDirectory $backendDir -PassThru -WindowStyle Hidden
        $ready = $false
        for ($i = 0; $i -lt 20; $i++) {
            Start-Sleep -Milliseconds 500
            try {
                $h = Invoke-WebRequest -Uri "$BaseUrl/health" -Method GET -UseBasicParsing -TimeoutSec 2
                if ([int]$h.StatusCode -eq 200) {
                    $ready = $true
                    break
                }
            } catch {
                # wait for server boot
            }
        }
        if (-not $ready) {
            throw "Backend server failed to become healthy at $BaseUrl/health"
        }
        Write-Host "Server started (PID: $($serverProcess.Id))`n" -ForegroundColor Cyan
    }

    # 1. Health
    Invoke-Api -Method "GET" -Path "/health" | Out-Null

    # 2. Auth: Register, Login Customer, Login Admin, Me
    $uniqueEmail = "ps_tester_$([DateTimeOffset]::UtcNow.ToUnixTimeSeconds())@example.com"
    $reg = Invoke-Api -Method "POST" -Path "/auth/register" -Body @{
        name     = "PowerShell Tester"
        email    = $uniqueEmail
        password = "Password123!"
        phone    = "08123450000"
    } -ExpectedStatus @(201)
    $custToken = $reg.Body.data.token

    $custLogin = Invoke-Api -Method "POST" -Path "/auth/login" -Body @{
        email    = $uniqueEmail
        password = "Password123!"
    }
    $custToken = $custLogin.Body.data.access_token
    $custRefreshToken = $custLogin.Body.data.refresh_token

    # Refresh Token Rotation
    $refreshed = Invoke-Api -Method "POST" -Path "/auth/refresh" -Body @{
        refresh_token = $custRefreshToken
    }
    $custToken = $refreshed.Body.data.access_token
    $custRefreshToken = $refreshed.Body.data.refresh_token

    $adminLogin = Invoke-Api -Method "POST" -Path "/auth/login" -Body @{
        email    = "admin@rezacatering.com"
        password = "AdminReza123!"
    }
    $adminToken = $adminLogin.Body.data.access_token

    Invoke-Api -Method "GET" -Path "/auth/me" -Token $custToken | Out-Null

    # 3. Public Catalog (with pagination)
    $eventTypes = Invoke-Api -Method "GET" -Path "/catalog/event-types?page=1&limit=10"
    $services = Invoke-Api -Method "GET" -Path "/catalog/services?page=1&limit=10"
    $menus = Invoke-Api -Method "GET" -Path "/catalog/menus?page=1&limit=10"
    $bundles = Invoke-Api -Method "GET" -Path "/catalog/bundles?page=1&limit=10"

    $prasmananMenu = $menus.Body.data | Where-Object { $_.service.service_type -eq "buffet" } | Select-Object -First 1
    $jogloMenu = $menus.Body.data | Where-Object { $_.service.service_type -eq "joglo" } | Select-Object -First 1
    $bundle200 = $bundles.Body.data | Where-Object { $_.capacity_invitations -eq 200 } | Select-Object -First 1

    # 4. Pricing & Recommendation
    Invoke-Api -Method "POST" -Path "/pricing/calculate" -Body @{
        event_type          = "wedding"
        invitation_quantity = 99
        items               = @(@{ menu_id = [int]$prasmananMenu.id })
    } -ExpectedStatus @(400) | Out-Null

    Invoke-Api -Method "POST" -Path "/pricing/calculate" -Body @{
        event_type          = "wedding"
        invitation_quantity = 100
        items               = @(
            @{ menu_id = [int]$prasmananMenu.id; slot_index = 1 },
            @{ menu_id = [int]$jogloMenu.id; slot_index = 2 }
        )
    } | Out-Null

    Invoke-Api -Method "POST" -Path "/pricing/calculate" -Body @{
        event_type          = "wedding"
        invitation_quantity = 200
        mode                = "bundle"
        bundle_id           = [int]$bundle200.id
    } | Out-Null

    Invoke-Api -Method "POST" -Path "/recommendations" -Body @{
        event_type          = "wedding"
        invitation_quantity = 100
        budget              = 7000000
        service_preferences = @("buffet", "joglo", "bundle")
    } | Out-Null

    # 5. Bookings & Payments
    $eventDate = (Get-Date).AddDays(60).ToString("yyyy-MM-dd")
    Invoke-Api -Method "GET" -Path "/bookings/availability?date=$eventDate" | Out-Null

    $booking = Invoke-Api -Method "POST" -Path "/bookings" -Token $custToken -Body @{
        event_type          = "wedding"
        event_date          = $eventDate
        event_time          = "11:00 WIB"
        location            = "Gedung Graha Saba"
        invitation_quantity = 100
        budget              = 10000000
        configuration_type  = "custom"
        items               = @(@{ menu_id = [int]$prasmananMenu.id })
    } -ExpectedStatus @(201)
    $bookingId = $booking.Body.data.id

    Invoke-Api -Method "GET" -Path "/my-bookings?page=1&limit=10" -Token $custToken | Out-Null
    Invoke-Api -Method "GET" -Path "/bookings/$bookingId" -Token $custToken | Out-Null

    $payment = Invoke-Api -Method "POST" -Path "/bookings/$bookingId/payments" -Token $custToken -Body @{
        amount       = 1500000
        payment_type = "dp"
        proof_url    = "https://example.com/dp-proof.jpg"
    } -ExpectedStatus @(201)
    $paymentId = $payment.Body.data.id

    # 6. Admin Endpoints & CRUD
    Invoke-Api -Method "GET" -Path "/admin/dashboard" -Token $adminToken | Out-Null
    Invoke-Api -Method "GET" -Path "/admin/bookings?page=1&limit=10" -Token $adminToken | Out-Null
    Invoke-Api -Method "PATCH" -Path "/admin/bookings/$bookingId/status" -Token $adminToken -Body @{
        status = "confirmed"
    } | Out-Null

    Invoke-Api -Method "GET" -Path "/admin/payments?page=1&limit=10" -Token $adminToken | Out-Null
    Invoke-Api -Method "PATCH" -Path "/admin/payments/$paymentId/verify" -Token $adminToken -Body @{
        verification_status = "verified"
    } | Out-Null

    # Admin Services CRUD
    $svcCode = "svc_ps_$([DateTimeOffset]::UtcNow.ToUnixTimeSeconds())"
    $newSvc = Invoke-Api -Method "POST" -Path "/admin/services" -Token $adminToken -Body @{
        code         = $svcCode
        name         = "Layanan Test PS"
        service_type = "joglo"
    } -ExpectedStatus @(201)
    $newSvcId = $newSvc.Body.data.id
    Invoke-Api -Method "GET" -Path "/admin/services?page=1&limit=10" -Token $adminToken | Out-Null
    Invoke-Api -Method "PATCH" -Path "/admin/services/$newSvcId" -Token $adminToken -Body @{ name = "Layanan Test PS Updated" } | Out-Null
    Invoke-Api -Method "DELETE" -Path "/admin/services/$newSvcId" -Token $adminToken | Out-Null

    # Admin Menus CRUD
    $newMenu = Invoke-Api -Method "POST" -Path "/admin/menus" -Token $adminToken -Body @{
        service_id        = [int]$jogloMenu.service_id
        category_id       = [int]$jogloMenu.category_id
        name              = "Menu Test PS"
        price_per_portion = 11000
    } -ExpectedStatus @(201)
    $newMenuId = $newMenu.Body.data.id
    Invoke-Api -Method "GET" -Path "/admin/menus?page=1&limit=10" -Token $adminToken | Out-Null
    Invoke-Api -Method "PATCH" -Path "/admin/menus/$newMenuId" -Token $adminToken -Body @{ price_per_portion = 12000 } | Out-Null
    Invoke-Api -Method "DELETE" -Path "/admin/menus/$newMenuId" -Token $adminToken | Out-Null

    # Admin Bundles CRUD
    $bndCode = "bnd_ps_$([DateTimeOffset]::UtcNow.ToUnixTimeSeconds())"
    $newBundle = Invoke-Api -Method "POST" -Path "/admin/bundles" -Token $adminToken -Body @{
        code                 = $bndCode
        name                 = "Bundling Test PS"
        price                = 25000000
        capacity_invitations = 350
    } -ExpectedStatus @(201)
    $newBundleId = $newBundle.Body.data.id
    Invoke-Api -Method "GET" -Path "/admin/bundles?page=1&limit=10" -Token $adminToken | Out-Null
    Invoke-Api -Method "PATCH" -Path "/admin/bundles/$newBundleId" -Token $adminToken -Body @{ price = 26000000 } | Out-Null
    Invoke-Api -Method "DELETE" -Path "/admin/bundles/$newBundleId" -Token $adminToken | Out-Null

    # Admin Recommendation Rules CRUD
    $ruleCode = "rule_ps_$([DateTimeOffset]::UtcNow.ToUnixTimeSeconds())"
    $newRule = Invoke-Api -Method "POST" -Path "/admin/recommendation-rules" -Token $adminToken -Body @{
        code            = $ruleCode
        name            = "Rule Test PS"
        components_json = @(@{ service_code = "joglo"; service_type = "joglo"; slots = 2 })
        priority        = 10
    } -ExpectedStatus @(201)
    $newRuleId = $newRule.Body.data.id
    Invoke-Api -Method "GET" -Path "/admin/recommendation-rules?page=1&limit=10" -Token $adminToken | Out-Null
    Invoke-Api -Method "PATCH" -Path "/admin/recommendation-rules/$newRuleId" -Token $adminToken -Body @{ name = "Rule Test PS Updated" } | Out-Null
    Invoke-Api -Method "DELETE" -Path "/admin/recommendation-rules/$newRuleId" -Token $adminToken | Out-Null

    # Cancel test booking so dev DB stays clean
    Invoke-Api -Method "PATCH" -Path "/admin/bookings/$bookingId/status" -Token $adminToken -Body @{
        status = "cancelled"
    } | Out-Null

    # Logout customer refresh token
    Invoke-Api -Method "POST" -Path "/auth/logout" -Body @{
        refresh_token = $custRefreshToken
    } | Out-Null

    Write-Host "`n===============================" -ForegroundColor Cyan
    Write-Host "Passed: $script:Passed | Failed: $script:Failed" -ForegroundColor Cyan
    Write-Host "===============================" -ForegroundColor Cyan

    if ($script:Failed -gt 0) {
        exit 1
    }
} finally {
    if ($null -ne $serverProcess -and -not $serverProcess.HasExited) {
        Stop-Process -Id $serverProcess.Id -Force -ErrorAction SilentlyContinue
        Write-Host "Stopped temporary server (PID: $($serverProcess.Id))." -ForegroundColor DarkGray
    }
}
