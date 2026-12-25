@echo off
chcp 65001 >nul
if "%~1"=="" (
    echo Kisi bhi .docx Word file ko is docx-to-aarti.bat file ke upar Drag & Drop karein!
    pause
    exit /b
)
powershell -ExecutionPolicy Bypass -File "%~dp0docx-to-aarti.ps1" -DocxPath "%~1"
pause
