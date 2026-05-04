# CrimeSight - Full-Stack Crime Hotspot Prediction

React frontend + Flask backend, fully connected.
The backend trains ML models on `Crimes_in_india_2001-2013.csv`
and serves REST endpoints consumed live by the dashboard.

---

## Architecture

```
crimesight/
├── backend/
│   ├── app.py             <- Flask REST API + ML pipeline
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx        <- React dashboard
│   │   └── index.js
│   ├── public/
│   │   └── index.html
│   └── package.json
├── Crimes_in_india_2001-2013.csv
└── start.sh
```

---

## Quick Start

### Option A - one command

```bash
chmod +x start.sh
bash start.sh
```

### Option B - two terminals

Backend:

```bash
cd backend
pip install -r requirements.txt
python app.py
# Flask starts on http://localhost:5000
# Loads the CSV and trains ML models on startup
```

Frontend:

```bash
cd frontend
npm install
npm start
# React starts on http://localhost:3000
```

Open `http://localhost:3000` in your browser.

---

## Dataset

The backend reads `Crimes_in_india_2001-2013.csv` from the project root. It uses real district/year totals and real IPC crime-category columns from the CSV.

The CSV does not include incident-level timestamps or latitude/longitude, so the dashboard shows yearly trends and stable display coordinates for district placement.

---

## API Endpoints

| Endpoint | Returns |
|----------|---------|
| `GET /api/summary` | Key metrics: R2, MAE, high-risk districts |
| `GET /api/zones` | All districts with predicted + actual crime counts |
| `GET /api/weekly` | Yearly time series: actual vs predicted |
| `GET /api/crime_types` | Crime count per IPC category |
| `GET /api/hourly` | Yearly crime totals for chart compatibility |
| `GET /api/models` | Model comparison metrics |
| `GET /api/features` | Feature importance from XGBoost |
| `GET /api/scatter` | Actual vs predicted points for scatter chart |
| `GET /api/radar` | Multi-criteria model comparison for radar chart |
| `GET /api/predictions` | Per-district next-year predictions with risk levels |

---

## Dashboard Tabs

| Tab | Data source | What you see |
|-----|-------------|-------------|
| Overview | `/summary`, `/zones`, `/weekly`, `/crime_types`, `/hourly` | Live metrics, forecast chart, risk bars, crime breakdown |
| Heatmap | `/zones` | Clickable district grid and inspector panel |
| Trends | `/weekly`, `/crime_types`, `/hourly` | Yearly filters and temporal charts |
| Model | `/models`, `/scatter`, `/radar`, `/features` | Model comparison, scatter, radar, feature importance |
| Predictions | `/predictions` | Sortable full table with accuracy bars |

---

## Requirements

Backend: Python 3.9+, Flask, XGBoost, scikit-learn, pandas, numpy, flask-cors

Frontend: Node 18+, React 18, Recharts
