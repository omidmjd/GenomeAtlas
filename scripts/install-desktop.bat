@echo off
rem Double-click helper: builds GenomeAtlas and installs Desktop + Start Menu shortcuts.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0install-desktop.ps1" %*
echo.
pause
