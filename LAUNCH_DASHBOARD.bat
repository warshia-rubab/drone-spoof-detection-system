@echo off
cls
echo ===================================================
echo    🚀 DRONE DEFENSE SYSTEM - ONE CLICK LAUNCH
echo ===================================================
echo.
echo Starting all components...
echo.

:: Get the current directory
set "PROJECT_DIR=%~dp0"
cd /d "%PROJECT_DIR%"

:: Check if Python is installed
echo [1/6] Checking Python installation...
python --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Python not found! Please install Python first.
    pause
    exit /b 1
)
echo ✅ Python detected
echo.

:: Kill any existing processes on required ports
echo [2/6] Cleaning up ports...
echo    Checking port 8080...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :8080 ^| findstr LISTENING') do (
    echo    ⚠️  Killing process on port 8080 (PID: %%a)
    taskkill /F /PID %%a >nul 2>&1
)

echo    Checking port 8765...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :8765 ^| findstr LISTENING') do (
    echo    ⚠️  Killing process on port 8765 (PID: %%a)
    taskkill /F /PID %%a >nul 2>&1
)
echo ✅ Ports cleaned
echo.

:: Using websocket_bridge.py as server file
echo [3/6] Checking for WebSocket server file...

if exist "websocket_bridge.py" (
    set "SERVER_FILE=websocket_bridge.py"
    echo ✅ Found: websocket_bridge.py
) else (
    echo ❌ Could not find websocket_bridge.py!
    echo.
    echo Please make sure websocket_bridge.py is in this folder.
    echo.
    echo Files found in current directory:
    dir *.py /b
    pause
    exit /b 1
)

echo.
echo [4/6] Starting WebSocket Server using websocket_bridge.py...
echo    This will open a separate window for server logs

start "WebSocket Bridge Server" cmd /k "cd /d "%PROJECT_DIR%" && echo [WebSocket Bridge Server] && echo. && python websocket_bridge.py"

:: Wait for server to initialize
echo    Waiting for server to start (5 seconds)...
timeout /t 5 /nobreak >nul

:: Open the LOGIN PAGE
echo [5/6] Opening Login Page...

:: Check for login page
if exist "login.html" (
    start http://localhost:8080/login.html
    echo ✅ Opening login.html
    echo    → Default password: drone@123
) else (
    start http://localhost:8080
    echo ✅ Opening root directory
    echo    → Please navigate to login.html manually
)

echo.
echo ===================================================
echo    ✅ ALL SYSTEMS GO!
echo ===================================================
echo.
echo    🔐 Login Page: http://localhost:8080/login.html
echo    🔌 WebSocket: ws://localhost:8765
echo    📁 Server File: websocket_bridge.py
echo.
echo    👤 Login Credentials:
echo    ─────────────────────
echo    Password: drone@123
echo.
echo    ⚠️  IMPORTANT:
echo    - Keep the server window open while using
echo    - Close the server window to stop
echo.
echo    🛑 To stop all servers:
echo    1. Close the WebSocket Bridge Server window
echo    2. Or press any key here to kill all processes
echo.
pause

:: Cleanup on exit
echo.
echo Shutting down all servers...
taskkill /F /IM python.exe >nul 2>&1
echo ✅ All servers stopped
timeout /t 2 /nobreak >nul