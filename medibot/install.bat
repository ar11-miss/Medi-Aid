@echo off
echo ========================================
echo        Medi-Aid Setup Script
echo ========================================
echo.

echo [1/5] Creating virtual environment...
python -m venv venv
call venv\Scripts\activate

echo.
echo [2/5] Installing Python dependencies...
pip install --only-binary=:all: scikit-learn
pip install -r requirements.txt

echo.
echo [3/5] Scraping medical device data...
python scraper.py

echo.
echo [4/5] Building vector database...
python build_db.py

echo.
echo [5/5] Installing React frontend...
cd medibot-ui
npm install
cd ..

echo.
echo ========================================
echo   Setup Complete! 
echo ========================================
echo.
echo To start the app:
echo   Terminal 1: venv\Scripts\activate ^&^& python app.py
echo   Terminal 2: cd medibot-ui ^&^& npm run dev
echo.
echo Then open: http://localhost:5173
pause
