# Deploy Kotoba to Cloud Run

Run Kotoba as a serverless Cloud Run service using the same Dockerfile that builds the local image. `kotoba.md` and `progress.json` are baked into the image — the container needs **no disk and no volume mounts**.

> ⚠️ **Progress is ephemeral on Cloud Run.** Writes to `progress.json` at runtime are lost on every cold start (≈ 15 min of inactivity or any redeploy). The baked-in `progress.json` is the only state that survives. Mastering a word and finishing a session work within a warm container but reset whenever Cloud Run replaces the instance. If you want durable progress later, back it with a Cloud Storage bucket.

**Cost: $0** within Cloud Run's always-free tier (2M requests/month, 360k GB-seconds, 180k vCPU-seconds). A billing account is required. Set a **$1 budget alert** in Cloud Console as a safety net.

---

## Prerequisites

- A GCP project with billing enabled.
- `gcloud` CLI installed and authenticated locally (`gcloud init`).
- A Gemini API key.

---

## 1. One-time GCP setup

```bash
PROJECT_ID=$(gcloud config get-value project)
REGION=asia-northeast1   # Tokyo
REPO=kotoba

gcloud services enable run.googleapis.com artifactregistry.googleapis.com
gcloud artifacts repositories create $REPO \
  --repository-format=docker --location=$REGION
gcloud auth configure-docker $REGION-docker.pkg.dev
```

---

## 2. Build and push the image

```bash
IMAGE=$REGION-docker.pkg.dev/$PROJECT_ID/$REPO/kotoba:latest

# Easiest — Cloud Build, no local Docker needed:
gcloud builds submit --tag $IMAGE

# Or build locally and push (Apple Silicon needs --platform linux/amd64,
# otherwise Cloud Run rejects the ARM64 image with an exec format error):
# docker buildx build --platform linux/amd64 -t $IMAGE --push .
```

Whatever `progress.json` exists on the host at build time gets baked in. To lock in your current learn counts, make sure your local `progress.json` reflects the state you want.

---

## 3. Deploy to Cloud Run

```bash
gcloud run deploy kotoba \
  --image $IMAGE \
  --region $REGION \
  --platform managed \
  --allow-unauthenticated \
  --port 3000 \
  --memory 512Mi \
  --set-env-vars GEMINI_API_KEY=$GEMINI_API_KEY
```

The output prints the URL — `https://kotoba-<hash>-uc.a.run.app`. Open it on your phone.

For a custom domain, map it in Cloud Console → Cloud Run → kotoba → **Custom domains**.

---

## 4. Updates later

```bash
gcloud builds submit --tag $IMAGE
gcloud run deploy kotoba --image $IMAGE --region $REGION
```

---

## 5. Continuous deployment from GitHub (push-to-deploy)

Once the initial deploy is live, wire up automatic redeploys on every push:

1. Push this repo to GitHub if you haven't already.

2. In the Cloud Console open **Cloud Run → kotoba**, click **Edit & deploy new revision**, then under **Source** toggle **Continuously deploy new revisions from a source repository** on and click **Set up with Cloud Build**.

3. On first use, you'll be prompted to install the **Google Cloud Build** GitHub app on your repo (needs admin on the repo).

4. Select the repo, set branch pattern `^main$` (or your branch), build type **Dockerfile**, file location `/Dockerfile`, then **Save**.

5. A build kicks off immediately. Every subsequent `git push` to that branch will:
   - run Cloud Build (on AMD64 — no exec-format errors from local-build mismatches),
   - push to Artifact Registry,
   - deploy a new Cloud Run revision with zero downtime.

Env vars and Secret Manager bindings already set on the service are preserved across automatic deploys — set them once.

**Cost:** Cloud Build's free tier is 120 build-minutes/day; a Kotoba build is ~2–3 min, well within free.

---

## Upgrading the API key handling (recommended)

`--set-env-vars` puts the key into the service config. For better hygiene, store it in **Secret Manager**:

```bash
echo -n "$GEMINI_API_KEY" | gcloud secrets create gemini-api-key --data-file=-
gcloud run services add-iam-policy-binding kotoba \
  --member="serviceAccount:$(gcloud projects describe $PROJECT_ID --format='value(projectNumber)')-compute@developer.gserviceaccount.com" \
  --role=roles/secretmanager.secretAccessor

gcloud run deploy kotoba \
  --image $IMAGE --region $REGION \
  --update-secrets GEMINI_API_KEY=gemini-api-key:latest
```

---

## Caveats

- **Public by default** (`--allow-unauthenticated`) — anyone with the URL can hit Kotoba and burn your Gemini quota. To keep it private, drop the flag and use IAM identities (`--no-allow-unauthenticated`) — but signing into Cloud Run from a phone is awkward.
- **Cold start**: 2–5 s on the first request after idle. Fine for personal use.
- **Logs**: `gcloud run services logs read kotoba --region $REGION`, or in Cloud Console.
