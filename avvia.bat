@echo off
REM Avvia InvestIA in locale: serve i file e apre il browser.
cd /d "%~dp0"
start "" http://localhost:8123/
python -m http.server 8123
