@echo off
title Our Government Our Responsibility - HackPulse Core (VIIT)
echo Launching Our Government Our Responsibility in Chrome/Edge...
set "APP_FILE=%~dp0index.html"
if exist "C:\Program Files\Google\Chrome\Application\chrome.exe" (
  start "" "C:\Program Files\Google\Chrome\Application\chrome.exe" "%APP_FILE%"
) else (
  start "" "%APP_FILE%"
)
