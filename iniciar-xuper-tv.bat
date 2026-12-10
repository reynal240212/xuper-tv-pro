@echo off
title Xuper TV - Servidor Web y Smart TV Hisense VIDAA
cd /d "%~dp0"
set PORT=8090
start "" "http://localhost:8090/?screen=home"
node server.js
pause
