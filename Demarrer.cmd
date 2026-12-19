@echo off
setlocal
cd /d "%~dp0"
where java >nul 2>nul || (echo Installez le JDK 21 avec Installer.cmd & pause & exit /b 1)
if not exist target\SmartParking.jar (echo Lancez Construire.cmd pour compiler le projet. & pause & exit /b 1)
echo Gardez cette fenetre ouverte. Arret avec Ctrl+C.
echo http://127.0.0.1:8080
start "" /b powershell -NoProfile -Command "for ($i=0; $i -lt 60; $i++) {try { $r=Invoke-WebRequest -UseBasicParsing 'http://127.0.0.1:8080/' -TimeoutSec 2; if ($r.StatusCode -eq 200) { Start-Process 'http://127.0.0.1:8080/'; break }} catch {}; Start-Sleep 1 }"
java -jar target\SmartParking.jar demo
pause
