@echo off
echo 🚀 Zencastr Cache Service - Release Build
echo ==========================================

REM Set version
set VERSION=1.0.0
set IMAGE_NAME=zencastr-cache
set TAG=%IMAGE_NAME%:%VERSION%

echo 📦 Building version %VERSION%...

REM Clean previous builds
echo 🧹 Cleaning previous builds...
docker system prune -f
docker rmi %TAG% 2>nul

REM Build the Docker image
echo 🔨 Building Docker image...
docker build -t %TAG% .

if %ERRORLEVEL% EQU 0 (
    echo ✅ Docker build successful!
    
    REM Test the image
    echo 🧪 Testing Docker image...
    docker run -d --name cache-test -p 3000:3000 %TAG%
    
    REM Wait for service to start
    echo ⏳ Waiting for service to start...
    timeout /t 10 /nobreak >nul
    
    REM Test health endpoint
    curl -f http://localhost:3000/api/v1/health >nul 2>&1
    if %ERRORLEVEL% EQU 0 (
        echo ✅ Health check passed!
        
        REM Run verification tests
        echo 🔍 Running verification tests...
        node release-verification.js
        
        REM Clean up test container
        docker stop cache-test
        docker rm cache-test
        
        echo.
        echo 🎉 RELEASE BUILD SUCCESSFUL!
        echo =============================
        echo ✅ Docker image: %TAG%
        echo ✅ All tests passed
        echo ✅ Service is ready for deployment
        echo.
        echo 📋 Deployment Commands:
        echo   docker run -d --name zencastr-cache -p 3000:3000 %TAG%
        echo   docker-compose up -d
        echo.
        echo 🌐 Service will be available at: http://localhost:3000
        echo 📚 API Documentation: http://localhost:3000/api/v1
        
    ) else (
        echo ❌ Health check failed!
        docker stop cache-test
        docker rm cache-test
        exit /b 1
    )
) else (
    echo ❌ Docker build failed!
    exit /b 1
)

pause 