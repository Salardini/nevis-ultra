# Local Development Guide

## Prerequisites
- Node.js 18+
- Python 3.11+
- Google Cloud SDK (for optional emulators)
- Firebase CLI (for auth testing)

## Environment Setup
1. Copy `.env.example` variables for the frontend (Vite) into a new `.env` file if needed.
2. Inside `nevis-app/.env` set `PROJECT_ID`, `BUCKET_NAME`, and `REGION`. These values are used when starting the FastAPI service.
3. Provide `GOOGLE_APPLICATION_CREDENTIALS` pointing to a service account key with Storage + Firestore access, or rely on the local mock behavior.

## Frontend
```bash
npm install
npm run dev
```
- Runs Vite on `http://localhost:5173`.
- Mock Firebase auth is activated automatically when no Firebase API key is supplied.
- Global monitoring instrumentation lives in `src/utils/monitoring.js`.

## Backend
```bash
cd nevis-app
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn backend-production:app --reload
```
- The backend talks to real GCP services when credentials exist; otherwise it falls back to placeholders while keeping API signatures.

### OCR & Document AI Setup
1. Authenticate with the shared project (`nevis2`, project number `1008987098142`) using `gcloud auth application-default login --project nevis2 --account salardini@ameratat.com`.
2. In the repo root `.env`, set `GCLOUD_PROJECT_NUMBER`, `GCLOUD_PROJECT_ID`, `GCLOUD_USERNAME`, `PROJECT_ID=nevis2`, and `DOCUMENT_AI_LOCATION=us`. In `nevis-app/.env`, provide `PROJECT_ID`, `REGION` (e.g., `us-central1` for buckets), `BUCKET_NAME` (use `nevis2-medical-uploads`), `PROCESSOR_ID`, and `DOCUMENT_AI_LOCATION` (`us` for the default OCR processor).
3. When Cloud Storage is unavailable locally, the FastAPI server now caches uploaded documents in memory so the `/api/extract-text` endpoint can still call Document AI without size constraints.

### Transcription Services
1. The Upload tab supports secure recording/upload via the `AudioRecorder` component. Transcripts are rendered in the new Transcription Services panel, which pulls from `/api/upload/audio` + `/api/transcribe`.
2. Ensure your `.env` still includes `GOOGLE_APPLICATION_CREDENTIALS` pointing at a service account with Cloud Speech-to-Text access; otherwise the backend falls back to placeholder transcripts.
3. Download bulk transcripts directly from the panel to attach to chart reviews or reviews.

## Mock Backend Features
- File uploads store metadata locally when Cloud Storage is unavailable.
- Speech/Document AI calls return deterministic placeholder text, allowing full-stack demos without GCP dependencies.
- Audit logging prints to stdout when Firestore or Cloud Logging are missing.

## Development Workflow
1. Create a feature branch.
2. Build UI in Vite, add Zustand actions for new data flows.
3. Implement backend endpoint + validation in FastAPI.
4. Run `npm run test` for vitest coverage and manual QA.
5. Open a PR with screenshots + API output samples.

## Debugging Tips
- Use `?mockAuth=true` query param (or remove Firebase env vars) to use local auth without MFA.
- Check browser console for monitoring events – they help trace session timeouts and API calls.
- Run `uvicorn --reload --log-level debug` to see storage + Firestore operations.
