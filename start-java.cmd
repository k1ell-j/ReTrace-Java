@echo off
cd /d "%~dp0"
where javac >nul 2>&1 || (echo Install JDK 21 and add it to PATH. & exit /b 1)
if not exist backend\out mkdir backend\out
javac -encoding UTF-8 -cp "backend\lib\*" -d backend\out backend\src\com\retrace\*.java
if errorlevel 1 exit /b 1
java -cp "backend\out;backend\lib\*" com.retrace.ReTraceApplication
