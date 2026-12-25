@echo off
chcp 65001 >nul
powershell -ExecutionPolicy Bypass -File "%~dp0optimize-gallery.ps1"
pause
