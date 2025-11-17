# Production Backend Notes

## Current State
- FastAPI service (`backend-production.py`) wired to Google Cloud Storage, Firestore, Vision, Document AI, Speech-to-Text, and Vertex AI.
- Firebase Admin verifies ID tokens and enforces RBAC with custom claims.
- Audit logging flows to Firestore + Cloud Logging when credentials exist.

## Real AI Features
- Gemini/Vertex prompts orchestrate multi-agent note generation.
- Document AI + Vision power OCR for PDFs and images.
- Speech medical models transcribe audio uploads with medical vocabulary support.

## Mock vs Production Behavior
| Area | Mock | Production |
| --- | --- | --- |
| Auth | Local in-memory user | Firebase ID token verification |
| Storage | Logs filenames only | Uploads to GCS bucket |
| AI | Deterministic placeholder | Vertex AI responses |
| Logging | Console output | Firestore + Cloud Logging |

## Hardening Checklist
1. Enable VPC Service Controls around Storage + Firestore.
2. Restrict Cloud Run ingress to HTTPS with Cloud Armor rules.
3. Configure CMEK for each bucket/database, rotate yearly.
4. Force Firebase MFA via Authentication > Settings.
5. Enable Data Loss Prevention scans on buckets with PHI.
6. Attach alerting policies for API error spikes and auth failures.

## Cost Estimates (Monthly Rough Order)
- Cloud Run (2 instances): ~$120
- Vertex AI (Gemini 1.5 Flash pay-as-you-go): ~$200
- Speech + Vision usage: ~$60
- Firestore (10 GB storage, 50K reads/day): ~$45
- Cloud Logging & SCC: ~$30

## Debugging Production
- Use `gcloud run logs read nevis-backend --region $REGION` for live traces.
- For failed AI calls, inspect Vertex AI `Prediction` logs in Cloud Logging with `resource.type=aiplatform.googleapis.com/Predict`. 
- When OCR fails, check Document AI operation metadata via `gcloud documentai operations describe`.
