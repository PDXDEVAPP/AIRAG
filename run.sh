#!/bin/bash
# Run both frontend and backend dev servers concurrently

cd "$(dirname "$0")"
if [ ! -d backend/venv ]; then
  python3 -m venv backend/venv
fi
source backend/venv/bin/activate
pip install -r backend/requirements.txt
# Run from project root for relative imports to work
uvicorn backend.main:app --reload --port 8000 &
BACKEND_PID=$!
deactivate


# Start frontend
cd frontend || exit 1
npm install
npm run dev &
FRONTEND_PID=$!

# Wait for both processes
wait $BACKEND_PID
wait $FRONTEND_PID
