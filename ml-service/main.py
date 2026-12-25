"""
EcoTrack Tier-1 Predictive ML Microservice (Stage 6).
Provides:
  - GET  /health           -> service liveness & model info
  - POST /predict/wqi      -> numeric Water Quality Index (0-100)
  - POST /predict/anomaly  -> Isolation Forest chemical dumping anomaly detection
"""

from __future__ import annotations

from typing import List, Literal, Optional
import numpy as np
from fastapi import FastAPI
from pydantic import BaseModel, Field
from sklearn.ensemble import IsolationForest

app = FastAPI(title="EcoTrack Tier-1 ML Service", version="1.0.0")


class ReadingPoint(BaseModel):
    tds_ppm: float = Field(..., ge=0, le=5000)
    turbidity_ntu: float = Field(..., ge=0, le=3000)
    temp_c: float = Field(..., ge=-5, le=60)


class WqiResponse(BaseModel):
    wqi: int
    category: Literal["Good", "Moderate", "Poor", "Critical"]
    status: Literal["good", "warning", "critical"]
    sub_indices: dict[str, float]


class AnomalyRequest(BaseModel):
    current: ReadingPoint
    history: List[ReadingPoint] = Field(default_factory=list)
    contamination: float = Field(default=0.05, gt=0.001, le=0.25)


class AnomalyResponse(BaseModel):
    model: str
    is_anomaly: bool
    score: float
    label: str
    delta: str
    sample_count: int


def _clamp(value: float, low: float = 0.0, high: float = 100.0) -> float:
    return max(low, min(high, value))


def _compute_wqi(reading: ReadingPoint) -> WqiResponse:
    """
    Weighted sub-index Water Quality Index (0-100, higher is cleaner) calibrated
    against WHO / CPCB Class C surface-water reference guidelines:
      - TDS:         weight 0.45 (ideal <= 250 ppm, guideline 500 ppm, poor >= 1000 ppm)
      - Turbidity:   weight 0.40 (ideal <= 1.0 NTU, guideline 5.0 NTU, poor >= 15.0 NTU)
      - Temperature: weight 0.15 (ideal 20-27 C, stresses ecosystem beyond 35 C)
    """
    if reading.tds_ppm <= 250:
        q_tds = 100.0
    elif reading.tds_ppm <= 500:
        q_tds = 100.0 - ((reading.tds_ppm - 250.0) / 250.0) * 30.0
    else:
        q_tds = _clamp(70.0 - ((reading.tds_ppm - 500.0) / 500.0) * 70.0)

    if reading.turbidity_ntu <= 1.0:
        q_turb = 100.0
    elif reading.turbidity_ntu <= 5.0:
        q_turb = 100.0 - ((reading.turbidity_ntu - 1.0) / 4.0) * 30.0
    else:
        q_turb = _clamp(70.0 - ((reading.turbidity_ntu - 5.0) / 10.0) * 70.0)

    temp_dev = abs(reading.temp_c - 24.0)
    if temp_dev <= 3.0:
        q_temp = 100.0
    else:
        q_temp = _clamp(100.0 - (temp_dev - 3.0) * 8.0)

    wqi_float = 0.45 * q_tds + 0.40 * q_turb + 0.15 * q_temp
    wqi = int(round(_clamp(wqi_float)))

    if wqi >= 80:
        category, status = "Good", "good"
    elif wqi >= 60:
        category, status = "Moderate", "warning"
    elif wqi >= 40:
        category, status = "Poor", "warning"
    else:
        category, status = "Critical", "critical"

    return WqiResponse(
        wqi=wqi,
        category=category,
        status=status,
        sub_indices={
            "tds": round(q_tds, 1),
            "turbidity": round(q_turb, 1),
            "temperature": round(q_temp, 1),
        },
    )


def _format_delta(current: ReadingPoint, baseline_med: np.ndarray) -> str:
    d_tds = current.tds_ppm - float(baseline_med[0])
    d_turb = current.turbidity_ntu - float(baseline_med[1])
    parts: List[str] = []
    if abs(d_tds) >= 20:
        sign = "+" if d_tds >= 0 else ""
        parts.append(f"TDS {sign}{int(round(d_tds))} ppm")
    if abs(d_turb) >= 0.8:
        sign = "+" if d_turb >= 0 else ""
        parts.append(f"Turb {sign}{d_turb:.1f} NTU")
    if not parts:
        return "Within historical baseline"
    return " · ".join(parts)


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "ecotrack-ml",
        "models": ["WQI-Weighted", "IsolationForest"],
    }


@app.post("/predict/wqi", response_model=WqiResponse)
def predict_wqi(reading: ReadingPoint):
    return _compute_wqi(reading)


@app.post("/predict/anomaly", response_model=AnomalyResponse)
def predict_anomaly(req: AnomalyRequest):
    cur = req.current
    cur_vec = np.array([[cur.tds_ppm, cur.turbidity_ntu, cur.temp_c]], dtype=float)

    # Minimum baseline samples before fitting IsolationForest
    if len(req.history) < 8:
        is_spike = cur.tds_ppm > 600 or cur.turbidity_ntu > 10.0
        score = 0.88 if is_spike else 0.12
        return AnomalyResponse(
            model="Isolation Forest (Cold-Start Guard)",
            is_anomaly=is_spike,
            score=score,
            label="Chemical Dumping Anomaly" if is_spike else "Normal",
            delta=f"TDS {cur.tds_ppm:.0f} ppm · Turb {cur.turbidity_ntu:.1f} NTU",
            sample_count=len(req.history),
        )

    hist_arr = np.array(
        [[p.tds_ppm, p.turbidity_ntu, p.temp_c] for p in req.history],
        dtype=float,
    )
    medians = np.median(hist_arr, axis=0)
    stds = np.std(hist_arr, axis=0)
    stds = np.where(stds < 1e-3, 1.0, stds)

    # Standardize features so TDS (~300) doesn't dominate Turbidity (~4)
    x_hist = (hist_arr - medians) / stds
    x_cur = (cur_vec - medians) / stds

    clf = IsolationForest(
        n_estimators=100,
        contamination=req.contamination,
        random_state=42,
    )
    clf.fit(x_hist)

    pred = int(clf.predict(x_cur)[0])  # -1 = anomaly, 1 = normal
    raw_decision = float(clf.decision_function(x_cur)[0])

    # Normalize decision_function (~ -0.25 anomaly to +0.20 normal) into [0.0, 1.0]
    norm_score = round(_clamp((0.18 - raw_decision) / 0.36 * 100.0, 0.0, 100.0) / 100.0, 2)

    tds_jump = cur.tds_ppm - float(medians[0])
    turb_jump = cur.turbidity_ntu - float(medians[1])
    severe_spike = tds_jump > 150 or turb_jump > 4.0

    is_anomaly = pred == -1 or (norm_score >= 0.72 and severe_spike)
    if is_anomaly:
        label = (
            "Chemical Dumping Anomaly"
            if tds_jump > 120
            else "Sudden Turbidity Anomaly"
            if turb_jump > 2.5
            else "Multivariate Anomaly"
        )
    else:
        label = "Normal"

    return AnomalyResponse(
        model="Isolation Forest",
        is_anomaly=is_anomaly,
        score=max(norm_score, 0.85) if severe_spike and is_anomaly else norm_score,
        label=label,
        delta=_format_delta(cur, medians),
        sample_count=len(req.history),
    )
