# TrustHire – Recruitment Offer Verification & Trust Platform (Frontend Demo)

TrustHire is a self-contained, frontend-only SaaS demonstration built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, **shadcn/ui (Radix UI)**, **Web Crypto API**, and **`localStorage`**.

It runs completely in the browser with **no Supabase dependencies, no database credentials, no backend server, and no API keys required**.

> **DEMO MODE NOTICE**: All organizations, offer letters, verification rulings, compensation records, and blacklist entries are simulated sample data stored locally in your browser. Nothing in Demo Mode represents genuine real-world verification.

## Features Implemented

1. **Demo Login & Role Switcher**
   - Instant role login for **Candidate**, **HR Professional**, **Company**, and **Admin**, plus custom local demo profile creation.
2. **Offer Letter Upload, Preview & Web Crypto SHA-256 Duplicate Detection**
   - Upload PDF, JPG, and PNG files (up to 5 MB) with binary magic-byte validation and inline PDF/image preview.
   - Computes real cryptographic **SHA-256** hashes using `window.crypto.subtle.digest` to detect exact duplicate files.
   - Clearly labelled simulated consistency screening and Company/Admin demo review workflow.
3. **Candidate Compensation & Consent-Based Sharing**
   - Private-by-default salary, bonus, equity, and CTC breakdown.
   - Candidates grant time-bounded consent to verified demo HR users and can revoke access immediately, with full access history logging.
4. **Fraud Reporting & Admin Investigation**
   - Submit reports with supporting PDF/image evidence (hashed via Web Crypto SHA-256) and unique tracking codes (`FR-2026-XXXX`).
   - Company response/dispute workflow and Admin investigation console.
5. **Evidence-Based Demo Blacklist & Appeals**
   - Blacklist additions require at least one attached evidence file and Admin confirmation.
   - Formal appeal submission and Admin uphold/overturn ruling flow.
6. **Notifications, Audit History & Global Search**
   - Role-scoped global search, live notification center, immutable-style local audit trail, dark/light mode, and one-click **Reset Demo Data**.

## Running Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. No `.env` file or API keys are needed.

## Building for Production

```bash
npm run build
npm run preview
```

## Deploying to Google Cloud Run

The included multi-stage `Dockerfile` builds the Vite SPA and serves static assets via `nginx:alpine` on `$PORT` (default `8080`).

```bash
# 1. Build and push image
gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/trusthire-demo

# 2. Deploy to Cloud Run
gcloud run deploy trusthire-demo \
  --image gcr.io/YOUR_PROJECT_ID/trusthire-demo \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --port 8080
```
