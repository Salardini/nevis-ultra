# Technical Deployment Guide

## System Overview
- **Frontend**: React + Vite app deployed to Firebase Hosting or Cloud Run static container.
- **Backend**: FastAPI on Cloud Run with autoscaling.
- **Data Plane**: Cloud Storage for uploads, Firestore for structured data, Secret Manager for credentials.
- **AI**: Vertex AI text generation, Document AI or Vision for OCR, Speech-to-Text for audio.

## Infrastructure Steps
1. **Provision GCP Project** with BAA coverage, enable APIs: Run, Storage, Firestore, Vertex AI, Speech, Vision, Document AI, Secret Manager.
2. **Create Storage Bucket** `gs://$BUCKET_NAME` in HIPAA-region with versioning + CMEK.
3. **Firestore**: Native mode, regional, define indexes if needed.
4. **Secrets**: Store Firebase config, service account keys, PINs.
5. **Service Accounts**: `hipaa-runtime` for Cloud Run, minimal permissions (Storage Object Admin, Firestore User, Vertex AI User).

## Backend Deployment
```bash
gcloud builds submit --tag gcr.io/$PROJECT_ID/nevis-backend

gcloud run deploy nevis-backend \
  --image gcr.io/$PROJECT_ID/nevis-backend \
  --region=$REGION \
  --service-account=hipaa-runtime@$PROJECT_ID.iam.gserviceaccount.com \
  --set-env-vars=PROJECT_ID=$PROJECT_ID,REGION=$REGION,BUCKET_NAME=$BUCKET_NAME \
  --ingress=internal-and-cloud-load-balancing --vpc-connector=nevis-vpc
```

## Frontend Deployment (Firebase Hosting)
```bash
npm run build
firebase deploy --only hosting
```
Set environment variables using Vite prefixes (`VITE_API_URL`, `VITE_FIREBASE_*`).

## Security Configuration
- Configure Cloud Armor policy with geo/IP filtering and rate limits.
- Enable Identity-Aware Proxy if exposing admin endpoints.
- Use Secret Manager + Workload Identity Federation instead of long-lived keys.

## Monitoring & Alerting
- Enable Cloud Monitoring dashboards for Cloud Run latency, Firestore operations, Vertex AI quota.
- Alerts: 5xx rate > 2%, auth failures spike, storage errors, Document AI queue backlog.

## Maintenance & Scaling
- Test new backend builds via staging Cloud Run service before promotion.
- Run load tests quarterly, verifying autoscaling min/max instances.
- Use Terraform or Cloud Deploy for repeatability; store configs in infra repo.

## Disaster Recovery
- Firestore export + Storage snapshot nightly to multi-region bucket.
- Document failover procedure referencing HIPAA_COMPLIANCE.md.
- Validate restorations quarterly.

## Deployment Checklist
- [ ] Secrets updated (Firebase, API URL, bucket names)
- [ ] Container built and vulnerability scans passed
- [ ] Cloud Run deployed with correct service account
- [ ] Frontend built with production API URL
- [ ] Post-deploy smoke tests executed (login, upload, generate note)
- [ ] Monitoring dashboards reviewed for regressions
