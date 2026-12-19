@echo off
setlocal
cd /d "%~dp0"
if not "%1"=="web" goto java
pushd web
call npm ci || exit /b 1
call npm run build || exit /b 1
popd
:java
call mvn clean package
if errorlevel 1 (pause & exit /b 1)
echo Compilation et tests termines.
pause
