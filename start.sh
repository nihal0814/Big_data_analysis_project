#!/bin/bash
# ─────────────────────────────────────────────────────────────────────────────
# CrimeSight — start both backend and frontend with one command
# Usage:  bash start.sh
# ─────────────────────────────────────────────────────────────────────────────

set -e

echo ""
echo "╔══════════════════════════════════════════╗"
echo "║       CrimeSight — Full Stack Setup      ║"
echo "╚══════════════════════════════════════════╝"
echo ""

# ── Backend ──────────────────────────────────────────────────────────────────
echo "▸ Installing Python dependencies…"
cd backend
pip install -r requirements.txt -q

echo "▸ Starting Flask backend on http://localhost:5000 …"
python app.py &
BACKEND_PID=$!
echo "  Backend PID: $BACKEND_PID"

# ── Frontend ─────────────────────────────────────────────────────────────────
cd ../frontend
echo ""
echo "▸ Installing Node dependencies…"
npm install --legacy-peer-deps

echo ""
echo "▸ Starting React frontend on http://localhost:3000 …"
npm start &
FRONTEND_PID=$!

echo ""
echo "╔══════════════════════════════════════════╗"
echo "║  Backend  →  http://localhost:5000       ║"
echo "║  Frontend →  http://localhost:3000       ║"
echo "║                                          ║"
echo "║  Press Ctrl+C to stop both servers       ║"
echo "╚══════════════════════════════════════════╝"
echo ""

# Wait and clean up on Ctrl+C
trap "echo ''; echo 'Stopping…'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" INT
wait
