@echo off
echo Starting Medibot...
echo.

REM Activate virtual environment
call venv\Scripts\activate.bat

REM Run scraper.py
echo [1/3] Running scraper.py...
python scraper.py
if errorlevel 1 (
    echo Error running scraper.py
    pause
    exit /b 1
)
echo.

REM Run build_db.py
echo [2/3] Running build_db.py...
python build_db.py
if errorlevel 1 (
    echo Error running build_db.py
    pause
    exit /b 1
)
echo.

REM Run app.py
echo [3/3] Running app.py...
echo Flask API is starting on http://localhost:5000
python app.py
pause
