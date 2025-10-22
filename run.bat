@echo off
REM Run both backend and frontend for Windows

REM Start backend
cd backend
if not exist venv (
    python -m venv venv
)
call venv\Scripts\activate
pip install -r requirements.txt
start cmd /k "uvicorn main:app --reload --port 8000"
cd ..

REM Start frontend
cd frontend
call npm install
start cmd /k "npm run dev"
cd ..
