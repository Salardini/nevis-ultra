# Nevis Medical Documentation – HIPAA Compliance Guide

## 1. Business Associate Agreement (BAA)
- Execute a GCP BAA that covers Cloud Storage, Firestore, Cloud Run, Secret Manager, Vertex AI for Healthcare, Cloud Logging, and Cloud Build.
- Maintain a signed copy with renewal reminders and map each covered service to an internal owner.

## 2. HIPAA-Eligible Services
| Function | Service |
| --- | --- |
| Storage of PHI | Cloud Storage (regional, CMEK enabled) |
| Database & audit | Firestore, Cloud Logging |
| AI & ML | Vertex AI (within supported regions), Document AI, Speech-to-Text medical models |
| Secrets | Secret Manager |
| Deployment | Cloud Run / GKE with shielded nodes |

## 3. Security Controls
1. **Encryption** – enforce TLS 1.2+, enable CMEK-backed buckets and databases, rotate keys annually.
2. **IAM** – least-privilege roles, workload identity for services, short-lived credentials.
3. **Network** – use VPC Service Controls, private service connect, Cloud Armor for public endpoints.
4. **Monitoring** – export logs to Cloud Logging and Chronicle, configure alerting for auth failures.
5. **Audit** – retain access logs for seven years, enable Data Access audit logs for Firestore and Storage.

## 4. Audit Logging & Monitoring
- Enable Cloud Audit Logs, route to BigQuery for retention.
- Forward Security Command Center findings to PagerDuty.
- Use `gcloud beta logging sinks describe hipaa-sink` monthly to verify health.

## 5. Backup & DR
- Schedule Firestore and bucket snapshots via Cloud Scheduler + Cloud Functions.
- Store encrypted backups in multi-region coldline storage.
- Run quarterly restore drills documented in an incident playbook.

## 6. Authentication & Authorization
- Enforce Firebase multi-factor authentication, SAML SSO for workforce identities.
- Use custom claims for RBAC (`admin`, `clinician`, `viewer`).
- Rotate API keys in Secret Manager; never embed PHI in logs.

## 7. Data Retention & Disposal
- Default retention: 7 years for patient notes, 30 days for raw uploads unless flagged for review.
- Automate lifecycle using bucket policies (`gsutil lifecycle set`).
- Provide export + deletion tooling for patient requests.

## 8. Incident Response
- Maintain a 4-hour response SLA for suspected breaches.
- Integrate Chronicle or SIEM to detect anomalous downloads.
- Document containment, eradication, recovery, and notification steps.

## 9. Compliance Checklist
- [ ] Signed GCP BAA stored with Legal
- [ ] All PHI workloads deployed to HIPAA-eligible regions
- [ ] CMEK enforced for Storage + Firestore
- [ ] VPC Service Controls enabled
- [ ] Audit logs flowing to BigQuery/SIEM
- [ ] MFA enforced for Firebase + admin IAM
- [ ] Quarterly DR tests completed
- [ ] Workforce HIPAA training verified

## 10. Useful Commands
```bash
gcloud run deploy nevis-backend --image gcr.io/$PROJECT_ID/nevis --region=$REGION --service-account=hipaa-runtime@${PROJECT_ID}.iam.gserviceaccount.com

# Configure bucket encryption
gsutil kms authorize -p $PROJECT_ID

# Apply lifecycle policy for uploads
cat lifecycle.json | gsutil lifecycle set - gs://$BUCKET_NAME
```
