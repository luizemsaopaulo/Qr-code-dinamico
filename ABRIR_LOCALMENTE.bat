@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Abrir QR Dinamico

if not exist "logs" mkdir "logs"

where py >nul 2>&1
if %errorlevel%==0 (
    start "Servidor QR Dinamico" cmd /k "cd /d ""%~dp0"" && py -3 servidor_local.py"
    goto abrir
)

where python >nul 2>&1
if %errorlevel%==0 (
    start "Servidor QR Dinamico" cmd /k "cd /d ""%~dp0"" && python servidor_local.py"
    goto abrir
)

echo Python nao foi encontrado no computador.
echo Instale o Python 3 e marque a opcao Add Python to PATH.
echo.
pause
exit /b 1

:abrir
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:8765/"
echo Painel aberto no navegador.
echo O log sera salvo em logs\servidor_local.log
timeout /t 2 /nobreak >nul
exit /b 0
