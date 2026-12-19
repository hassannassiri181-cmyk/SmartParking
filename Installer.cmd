@echo off
where winget >nul 2>nul || (echo Installez un JDK 21 puis ouvrez Demarrer.cmd & pause & exit /b 1)
winget install --id EclipseAdoptium.Temurin.21.JDK --exact
echo Fermez cette fenetre et lancez Demarrer.cmd si Java est installe.
pause
