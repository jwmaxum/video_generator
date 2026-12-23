@echo off
setlocal EnableExtensions

pushd "%~dp0" >nul 2>&1
if errorlevel 1 goto :err_dir

set "POWERSHELL_EXE=%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe"
if not exist "%POWERSHELL_EXE%" set "POWERSHELL_EXE=powershell.exe"

echo ========================================================
echo   AI Video Pipeline Studio - Desktop Shortcut Installer
echo ========================================================
echo.

where node >nul 2>&1
if errorlevel 1 goto :err_node

if exist "node_modules\next\dist\bin\next" goto :deps_ok

echo [1/2] Installing dependencies (first-time setup)...
if exist "package-lock.json" goto :run_npm_ci
call npm install
if errorlevel 1 goto :err_npm
goto :deps_done

:run_npm_ci
call npm ci
if errorlevel 1 goto :err_npm
goto :deps_done

:deps_ok
echo [1/2] Dependencies are already installed.

:deps_done
echo.
echo [2/2] Creating Desktop shortcuts...
"%POWERSHELL_EXE%" -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\Install-DesktopShortcuts.ps1"
if errorlevel 1 goto :err_shortcut

echo.
echo [DONE] Desktop shortcuts created successfully:
echo   - AI Video Studio        (Start server and open browser)
echo   - AI Video Studio - Stop (Stop local server)
echo.
popd
pause
exit /b 0

:err_dir
echo [ERROR] Could not switch to project directory.
pause
exit /b 1

:err_node
echo [ERROR] Node.js is not installed or not in PATH.
echo Please install Node.js 18.17+ (LTS recommended) from https://nodejs.org/
echo.
popd
pause
exit /b 1

:err_npm
echo.
echo [ERROR] Dependency installation failed.
popd
pause
exit /b 1

:err_shortcut
echo.
echo [ERROR] Failed to create Desktop shortcuts.
popd
pause
exit /b 1
