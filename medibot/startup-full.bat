@echo off
echo Starting Medibot (Backend + Frontend)...
echo.

REM Start backend in a new window
echo Starting backend server...
start "Medibot Backend" cmd /k "call venv\Scripts\activate.bat && python scraper.py && python build_db.py && python app.py"

REM Wait a moment for backend to start
timeout /t 3 /nobreak

REM Start frontend in a new window
echo Starting frontend...
cd medibot-ui
start "Medibot Frontend" cmd /k "npm run dev"

echo.
echo Backend: http://localhost:5000
echo Frontend: http://localhost:5173 (or http://localhost:3000)
echo.
echo Both servers are starting in separate windows...
pause
