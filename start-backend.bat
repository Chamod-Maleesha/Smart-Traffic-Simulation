@echo off
echo ============================================================
echo  Starting All 5 Spring Boot Microservices
echo  1. discovery-service    (Port 8761)
echo  2. intersection-service (Port 8081)
echo  3. telemetry-service    (Port 8082)
echo  4. analytics-service    (Port 8083)
echo  5. api-gateway          (Port 8080)
echo ============================================================

cd /d "%~dp0"

start "1-Discovery-Service-8761" cmd /k "cd /d %~dp0discovery-service && mvn spring-boot:run"
echo Waiting 12 seconds for Eureka Discovery Service to start...
timeout /t 12 /nobreak >nul

start "2-Intersection-Service-8081" cmd /k "cd /d %~dp0intersection-service && mvn spring-boot:run"
start "3-Telemetry-Service-8082" cmd /k "cd /d %~dp0telemetry-service && mvn spring-boot:run"
start "4-Analytics-Service-8083" cmd /k "cd /d %~dp0analytics-service && mvn spring-boot:run"
echo Waiting 10 seconds for domain services to register...
timeout /t 10 /nobreak >nul

start "5-API-Gateway-8080" cmd /k "cd /d %~dp0api-gateway && mvn spring-boot:run"

echo.
echo All services launched!
echo  - Eureka Dashboard : http://localhost:8761
echo  - API Gateway      : http://localhost:8080
echo  - Swagger UIs      : http://localhost:8081/swagger-ui.html (and 8082, 8083)
pause
