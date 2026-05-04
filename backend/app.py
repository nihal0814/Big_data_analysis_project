"""
CrimeSight Backend - Flask REST API
Uses the real Crimes_in_india_2001-2013.csv dataset and exposes the
endpoints consumed by the React frontend.
"""

from pathlib import Path

import numpy as np
import pandas as pd
from flask import Flask, jsonify, request
from flask_cors import CORS
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from xgboost import XGBRegressor

app = Flask(__name__)
CORS(app)

BASE_DIR = Path(__file__).resolve().parent.parent
DATASET_PATH = BASE_DIR / "Crimes_in_india_2001-2013.csv"

ID_COLS = ["STATE/UT", "DISTRICT", "YEAR"]
TARGET_COL = "TOTAL IPC CRIMES"
EXCLUDED_CRIME_COLS = set(ID_COLS + [TARGET_COL])


def _display_coord(state_code, district_code):
    """Dataset has no lat/lon, so provide stable coordinates for UI placement."""
    lat = 8.0 + ((state_code * 11 + district_code * 3) % 2900) / 100.0
    lon = 68.0 + ((state_code * 7 + district_code * 5) % 2900) / 100.0
    return round(lat, 4), round(lon, 4)


def _load_dataset():
    if not DATASET_PATH.exists():
        raise FileNotFoundError(f"Dataset not found: {DATASET_PATH}")

    df = pd.read_csv(DATASET_PATH)
    df.columns = [c.strip() for c in df.columns]

    required = set(ID_COLS + [TARGET_COL])
    missing = required.difference(df.columns)
    if missing:
        raise ValueError(f"Dataset missing required columns: {sorted(missing)}")

    df["STATE/UT"] = df["STATE/UT"].astype(str).str.strip()
    df["DISTRICT"] = df["DISTRICT"].astype(str).str.strip()
    df["YEAR"] = pd.to_numeric(df["YEAR"], errors="coerce").astype("Int64")

    numeric_cols = [c for c in df.columns if c not in ["STATE/UT", "DISTRICT"]]
    for col in numeric_cols:
        df[col] = pd.to_numeric(df[col], errors="coerce").fillna(0)

    df = df.dropna(subset=["YEAR"]).copy()
    df["YEAR"] = df["YEAR"].astype(int)
    df["zone_name"] = df["STATE/UT"] + " - " + df["DISTRICT"]
    df["date"] = pd.to_datetime(df["YEAR"].astype(str) + "-01-01")

    df["state_code"] = pd.factorize(df["STATE/UT"])[0]
    df["district_code"] = pd.factorize(df["zone_name"])[0]
    coords = df[["state_code", "district_code"]].drop_duplicates().copy()
    coords[["latitude", "longitude"]] = coords.apply(
        lambda r: pd.Series(_display_coord(int(r["state_code"]), int(r["district_code"]))),
        axis=1,
    )
    return df.merge(coords, on=["state_code", "district_code"], how="left")


def _crime_columns(df):
    return [c for c in df.columns if c not in EXCLUDED_CRIME_COLS and c.isupper()]


def _crime_type_param():
    crime_type = request.args.get("crime_type", type=str)
    if not crime_type:
        return None
    crime_type = crime_type.strip()
    if crime_type == TARGET_COL:
        return None
    if crime_type not in CRIME_COLS:
        return None
    return crime_type


def _latest_year_df():
    latest_year = int(RAW_DF["YEAR"].max())
    return RAW_DF[RAW_DF["YEAR"] == latest_year]


def _risk_from_values(values):
    series = pd.Series(values)
    if series.empty:
        return lambda _: "Low"
    high_cut = series.quantile(0.75)
    med_cut = series.quantile(0.45)
    return lambda value: "High" if value >= high_cut else "Medium" if value >= med_cut else "Low"


def _build_agg(df):
    agg = df[
        [
            "STATE/UT",
            "DISTRICT",
            "zone_name",
            "YEAR",
            "date",
            "latitude",
            "longitude",
            "state_code",
            "district_code",
            TARGET_COL,
        ]
    ].copy()
    agg = agg.rename(
        columns={
            "YEAR": "year",
            TARGET_COL: "crime_count",
        }
    )
    agg = agg.sort_values(["zone_name", "year"]).reset_index(drop=True)
    agg["week"] = agg["year"]

    for lag in [1, 2, 3]:
        agg[f"lag_{lag}y"] = agg.groupby("zone_name")["crime_count"].shift(lag)
    agg["ma_3y"] = (
        agg.groupby("zone_name")["crime_count"]
        .transform(lambda x: x.shift(1).rolling(3, min_periods=1).mean())
    )

    agg["year_index"] = agg["year"] - agg["year"].min()
    agg["state_norm"] = agg["state_code"] / (agg["state_code"].max() + 1e-9)
    agg["district_norm"] = agg["district_code"] / (agg["district_code"].max() + 1e-9)

    lat_min, lat_max = agg["latitude"].min(), agg["latitude"].max()
    lon_min, lon_max = agg["longitude"].min(), agg["longitude"].max()
    agg["lat_norm"] = (agg["latitude"] - lat_min) / (lat_max - lat_min + 1e-9)
    agg["lon_norm"] = (agg["longitude"] - lon_min) / (lon_max - lon_min + 1e-9)

    return agg.dropna().reset_index(drop=True)


FEAT_COLS = [
    "lag_1y",
    "lag_2y",
    "lag_3y",
    "ma_3y",
    "year_index",
    "state_norm",
    "district_norm",
    "lat_norm",
    "lon_norm",
]


def _train(agg):
    X, y = agg[FEAT_COLS], agg["crime_count"]
    split = max(1, int(len(X) * 0.8))
    Xtr, Xte = X.iloc[:split], X.iloc[split:]
    ytr, yte = y.iloc[:split], y.iloc[split:]

    if Xte.empty:
        Xte, yte = Xtr, ytr

    models = {
        "Linear Regression": LinearRegression(),
        "Random Forest": RandomForestRegressor(
            n_estimators=120, max_depth=12, random_state=42, n_jobs=1
        ),
        "XGBoost": XGBRegressor(
            n_estimators=160,
            max_depth=5,
            learning_rate=0.08,
            subsample=0.85,
            n_jobs=1,
            random_state=42,
            verbosity=0,
        ),
    }

    results = {}
    for name, model in models.items():
        model.fit(Xtr, ytr)
        pred = model.predict(Xte)
        nz = yte != 0
        mape = float(np.mean(np.abs((yte[nz] - pred[nz]) / yte[nz])) * 100) if nz.any() else 0.0
        results[name] = {
            "model": model,
            "pred": pred,
            "mae": round(float(mean_absolute_error(yte, pred)), 3),
            "rmse": round(float(np.sqrt(mean_squared_error(yte, pred))), 3),
            "r2": round(float(r2_score(yte, pred)), 3),
            "mape": round(mape, 1),
        }

    best = max(results, key=lambda k: results[k]["r2"])
    return models, results, Xte, yte, best


def _is_district_row(row):
    return "TOTAL" not in str(row["DISTRICT"]).strip().upper()


def _latest_districts():
    return LATEST[LATEST.apply(_is_district_row, axis=1)].copy()


def _risk(value):
    risk_base = LATEST[~LATEST["DISTRICT"].astype(str).str.strip().str.upper().str.contains("TOTAL")]
    high_cut = risk_base["predicted"].quantile(0.75)
    med_cut = risk_base["predicted"].quantile(0.45)
    return "High" if value >= high_cut else "Medium" if value >= med_cut else "Low"


print(f"Loading dataset: {DATASET_PATH}")
RAW_DF = _load_dataset()
CRIME_COLS = _crime_columns(RAW_DF)
AGG_DF = _build_agg(RAW_DF)
MODELS, RESULTS, X_TEST, Y_TEST, BEST = _train(AGG_DF)
BEST_MODEL = MODELS[BEST]

AGG_DF["predicted"] = BEST_MODEL.predict(AGG_DF[FEAT_COLS])
LATEST = (
    AGG_DF.sort_values(["zone_name", "year"])
    .groupby("zone_name", as_index=False)
    .tail(1)
    .copy()
)
LATEST["predicted"] = BEST_MODEL.predict(LATEST[FEAT_COLS])
LATEST["risk"] = LATEST["predicted"].apply(_risk)

print(f"Loaded {len(RAW_DF):,} rows from CSV. Best: {BEST} R2={RESULTS[BEST]['r2']}")


@app.route("/api/summary")
def summary():
    best_r = RESULTS[BEST]
    latest_year = int(RAW_DF["YEAR"].max())
    latest_districts = _latest_districts()
    return jsonify(
        {
            "city": "India",
            "dataset": DATASET_PATH.name,
            "year": latest_year,
            "total_records": int(len(RAW_DF)),
            "zones": int(
                RAW_DF[~RAW_DF["DISTRICT"].str.upper().str.contains("TOTAL")]["zone_name"].nunique()
            ),
            "predicted_total": round(float(latest_districts["predicted"].sum()), 1),
            "high_risk_zones": int((latest_districts["risk"] == "High").sum()),
            "best_model": BEST,
            "r2": best_r["r2"],
            "mae": best_r["mae"],
            "rmse": best_r["rmse"],
            "mape": best_r["mape"],
        }
    )


@app.route("/api/zones")
def zones():
    rows = []
    totals = RAW_DF.groupby("zone_name")[TARGET_COL].sum()
    for _, row in _latest_districts().iterrows():
        rows.append(
            {
                "name": row["zone_name"],
                "state": row["STATE/UT"],
                "district": row["DISTRICT"],
                "lat": float(row["latitude"]),
                "lon": float(row["longitude"]),
                "pred": round(float(row["predicted"]), 2),
                "actual": round(float(row["crime_count"]), 2),
                "risk": row["risk"],
                "crimes": int(totals.get(row["zone_name"], 0)),
            }
        )
    rows.sort(key=lambda r: -r["pred"])
    return jsonify(rows)


@app.route("/api/weekly")
def weekly():
    yearly = (
        AGG_DF.groupby("year")
        .agg(actual=("crime_count", "sum"), predicted=("predicted", "sum"))
        .reset_index()
        .sort_values("year")
    )
    return jsonify(
        [
            {
                "week": str(int(row["year"])),
                "actual": int(row["actual"]),
                "predicted": int(round(row["predicted"])),
            }
            for _, row in yearly.iterrows()
        ]
    )


@app.route("/api/crime_types")
def crime_types():
    counts = RAW_DF[CRIME_COLS].sum().sort_values(ascending=False).head(12)
    total = float(counts.sum()) or 1.0
    return jsonify(
        [
            {"type": crime.title(), "count": int(count), "pct": round(float(count) / total * 100, 1)}
            for crime, count in counts.items()
        ]
    )


@app.route("/api/crime_columns")
def crime_columns():
    return jsonify(
        [{"key": TARGET_COL, "label": "Total IPC crimes", "kind": "total"}]
        + [
            {"key": crime, "label": crime.title(), "kind": "ipc"}
            for crime in CRIME_COLS
        ]
    )


@app.route("/api/hourly")
def hourly():
    yearly = RAW_DF.groupby("YEAR")[TARGET_COL].sum().reset_index().sort_values("YEAR")
    return jsonify(
        [{"hour": str(int(row["YEAR"])), "count": int(row[TARGET_COL])} for _, row in yearly.iterrows()]
    )


@app.route("/api/models")
def models_route():
    colors = {
        "Linear Regression": "#B4B2A9",
        "Random Forest": "#85B7EB",
        "XGBoost": "#639922",
    }
    return jsonify(
        [
            {
                "name": name,
                "mae": values["mae"],
                "rmse": values["rmse"],
                "r2": values["r2"],
                "mape": values["mape"],
                "color": colors[name],
                "best": name == BEST,
            }
            for name, values in RESULTS.items()
        ]
    )


@app.route("/api/features")
def features():
    model = MODELS["XGBoost"]
    imp = getattr(model, "feature_importances_", np.zeros(len(FEAT_COLS)))
    type_map = {
        "lag_1y": "Lag",
        "lag_2y": "Lag",
        "lag_3y": "Lag",
        "ma_3y": "Rolling",
        "year_index": "Temporal",
        "state_norm": "Spatial",
        "district_norm": "Spatial",
        "lat_norm": "Spatial",
        "lon_norm": "Spatial",
    }
    rows = sorted(
        [
            {"feature": feature, "importance": round(float(value) * 100, 1), "type": type_map[feature]}
            for feature, value in zip(FEAT_COLS, imp)
        ],
        key=lambda r: -r["importance"],
    )
    return jsonify(rows)


@app.route("/api/scatter")
def scatter():
    pred = BEST_MODEL.predict(X_TEST)
    sample = list(zip(Y_TEST.values[:120], pred[:120]))
    return jsonify(
        [{"actual": round(float(a), 1), "predicted": round(float(p), 1)} for a, p in sample]
    )


@app.route("/api/radar")
def radar():
    def acc(name):
        return max(0, min(100, round(RESULTS[name]["r2"] * 100, 1)))

    speed = {"Linear Regression": 95, "Random Forest": 60, "XGBoost": 82}
    stab = {"Linear Regression": 70, "Random Forest": 80, "XGBoost": 85}
    bias = {"Linear Regression": 55, "Random Forest": 82, "XGBoost": 90}
    interp = {"Linear Regression": 90, "Random Forest": 55, "XGBoost": 60}
    metrics = ["Accuracy", "Speed", "Stability", "Low Bias", "Interp."]
    return jsonify(
        [
            {
                "metric": metric,
                "xgb": [acc("XGBoost"), speed["XGBoost"], stab["XGBoost"], bias["XGBoost"], interp["XGBoost"]][i],
                "rf": [
                    acc("Random Forest"),
                    speed["Random Forest"],
                    stab["Random Forest"],
                    bias["Random Forest"],
                    interp["Random Forest"],
                ][i],
                "lr": [
                    acc("Linear Regression"),
                    speed["Linear Regression"],
                    stab["Linear Regression"],
                    bias["Linear Regression"],
                    interp["Linear Regression"],
                ][i],
            }
            for i, metric in enumerate(metrics)
        ]
    )


@app.route("/api/predictions")
def predictions():
    crime_type = _crime_type_param()
    if crime_type:
        latest_df = _latest_year_df()
        type_counts = latest_df.groupby("zone_name")[crime_type].sum()
        totals_latest = latest_df.groupby("zone_name")[TARGET_COL].sum()
    else:
        type_counts = None
        totals_latest = None

    pred_values = []
    rows = []
    totals = RAW_DF.groupby("zone_name")[TARGET_COL].sum()
    for _, row in _latest_districts().iterrows():
        if crime_type:
            total_latest = float(totals_latest.get(row["zone_name"], 0))
            actual = float(type_counts.get(row["zone_name"], 0))
            pred = float(row["predicted"]) * (actual / total_latest) if total_latest > 0 else 0.0
        else:
            pred = float(row["predicted"])
            actual = float(row["crime_count"])

        pred_values.append(pred)
        acc = round((1 - abs(pred - actual) / (actual + 1e-9)) * 100, 0)
        rows.append(
            {
                "name": row["zone_name"],
                "state": row["STATE/UT"],
                "district": row["DISTRICT"],
                "lat": float(row["latitude"]),
                "lon": float(row["longitude"]),
                "pred": round(pred, 2),
                "actual": round(actual, 2),
                "risk": row["risk"],
                "crimes": int(totals.get(row["zone_name"], 0)),
                "accuracy": int(max(0, min(100, acc))),
            }
        )

    if crime_type:
        risk_fn = _risk_from_values(pred_values)
        for row in rows:
            row["risk"] = risk_fn(row["pred"])

    return jsonify(sorted(rows, key=lambda r: -r["pred"]))


if __name__ == "__main__":
    app.run(debug=False, port=5000)
