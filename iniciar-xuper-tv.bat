@echo off
title Xuper TV - Servidor Web y Smart TV Hisense VIDAA
cd /d "%~dp0"
start "" "http://localhost:8080/?screen=home"
node server.js
pause
