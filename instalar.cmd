@echo off
rem Instalador de NexusKM: doble clic en Windows.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\install.ps1" %*
pause
