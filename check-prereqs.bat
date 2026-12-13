@echo off
echo ============================================================
echo  Checking Required Tools for Smart Traffic Microservices
echo ============================================================
echo.
echo [1/4] Checking Java (JDK 17+ required)...
java -version 2>nul || echo   [MISSING] Install JDK 17+ from https://adoptium.net/
echo.
echo [2/4] Checking Maven (3.9+ required)...
mvn -version 2>nul || echo   [MISSING] Install Maven from https://maven.apache.org/
echo.
echo [3/4] Checking Node.js (18+ required)...
if exist "D:\Softwares\NodeJS\node.exe" (
    "D:\Softwares\NodeJS\node.exe" -v
) else (
    node -v 2>nul || echo   [MISSING] Install Node.js LTS from https://nodejs.org/
)
echo.
echo [4/4] Checking Docker (optional alternative to local JDK/Maven)...
docker --version 2>nul || echo   [OPTIONAL] Docker not found
echo.
pause
