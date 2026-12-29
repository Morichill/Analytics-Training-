@echo off
setlocal
set "ELECTRON_RUN_AS_NODE=1"
"%~dp0Analytics-Studio.exe" "%~dp0resources\app\lab\project-cli.cjs" %*
exit /b %errorlevel%
