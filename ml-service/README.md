# EcoTrack Tier-1 ML Service (`ml-service`)

Lightweight Python **FastAPI** microservice computing:
- **Water Quality Index (WQI, 0–100)** via weighted WHO / CPCB Class C sub-indices (`POST /predict/wqi`)
- **Chemical Dumping Anomaly Detection** via `scikit-learn` **Isolation Forest** (`POST /predict/anomaly`)

## Run Locally (Development)
```powershell
cd ml-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
Then set in EcoTrack `.env.local`:
```env
ML_SERVICE_URL=http://127.0.0.1:8000
```

## Deploy Free on Render
1. Push this repo to GitHub.
2. In Render → **New → Web Service**, select your repo and set **Root Directory** to `ml-service`.
3. Select **Free** plan, build command `pip install -r requirements.txt`, start command `uvicorn main:app --host 0.0.0.0 --port $PORT`.
4. Copy the Render URL into Vercel / `.env.local` as `ML_SERVICE_URL`.
*(Tip: ping `<ML_SERVICE_URL>/health` ~1 minute before a demo to wake from the 15-minute free-tier sleep.)*
