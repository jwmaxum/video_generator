@echo off
setlocal EnableExtensions

pushd "%~dp0" >nul 2>&1
if errorlevel 1 goto :err_dir

set "POWERSHELL_EXE=%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe"
if not exist "%POWERSHELL_EXE%" set "POWERSHELL_EXE=powershell.exe"

where node >nul 2>&1
if errorlevel 1 goto :err_node

if exist "node_modules\next\dist\bin\next" goto :launch

echo Installing dependencies (first-time setup)...
if exist "package-lock.json" goto :run_npm_ci
call npm install
if errorlevel 1 goto :err_npm
goto :launch

:run_npm_ci
call npm ci
if errorlevel 1 goto :err_npm

:launch
echo Starting AI Video Pipeline Studio...
"%POWERSHELL_EXE%" -NoLogo -NoProfile -NonInteractive -ExecutionPolicy Bypass -WindowStyle Hidden -File "%~dp0scripts\VideoStudio.ps1" -Action Start
set "EXIT_CODE=%ERRORLEVEL%"
popd
exit /b %EXIT_CODE%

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
