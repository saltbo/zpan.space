---
title: Google Cloud Run
description: Deploy ZPan as a Cloud Run container with Turso, Secret Manager, and S3-compatible storage.
sidebar:
  order: 7
---

Google Cloud Run is a strong choice when your organization already operates containers on Google Cloud. ZPan runs from its official Dockerfile in an autoscaling Cloud Run service. Turso stores metadata, Secret Manager protects credentials, and user files stay in an external S3-compatible bucket.

## Architecture and prerequisites

The supplied service manifest runs ZPan on port `8222` with 1 CPU, 512 MiB memory, concurrency `80`, and a 300-second request timeout. It may scale to zero and up to ten instances. Because instances are ephemeral and can run concurrently, use Turso instead of local SQLite.

Prepare:

- A Google Cloud project with billing and Cloud Run enabled.
- A Turso database and token.
- A fork of [saltbo/zpan](https://github.com/saltbo/zpan).
- An S3-compatible bucket. Google Cloud Storage is not currently a ZPan storage adapter.

## Create the deployment service account

The workflow builds an image, writes secrets, deploys Cloud Run, and allows public invocation. Its documented quick-start roles include Cloud Run Admin, Cloud Build Editor, Secret Manager Admin, Service Account User, and Storage Admin.

These roles are intentionally broad. For production, separate build and runtime identities, grant Secret Manager access only to the ZPan secrets, and scope deployment permissions to the project resources used by this service. Google recommends using [Secret Manager for Cloud Run secrets](https://cloud.google.com/run/docs/configuring/services/secrets).

Enable the APIs once before the first run; the workflow does not enable them:

```sh
gcloud services enable run.googleapis.com cloudbuild.googleapis.com \
  secretmanager.googleapis.com containerregistry.googleapis.com
```

Create the account, grant the five roles, and download a key:

```sh
gcloud iam service-accounts create zpan-deployer --display-name="ZPan Deployer"

for role in roles/run.admin roles/cloudbuild.builds.editor \
            roles/secretmanager.admin roles/iam.serviceAccountUser \
            roles/storage.admin; do
  gcloud projects add-iam-policy-binding YOUR_PROJECT_ID \
    --member="serviceAccount:zpan-deployer@YOUR_PROJECT_ID.iam.gserviceaccount.com" \
    --role="$role"
done

gcloud iam service-accounts keys create gcp-key.json \
  --iam-account="zpan-deployer@YOUR_PROJECT_ID.iam.gserviceaccount.com"
```

Paste the contents of `gcp-key.json` into the `GCP_SERVICE_ACCOUNT_KEY` secret and delete the local file. The workflow authenticates with this key.

## Configure GitHub Secrets

Add:

| Secret | Required | Purpose |
| --- | --- | --- |
| `GCP_SERVICE_ACCOUNT_KEY` | Yes | Deployment service-account JSON |
| `GCP_PROJECT_ID` | Yes | Selects the Google Cloud project |
| `TURSO_DATABASE_URL` | Yes | Persistent libSQL database URL |
| `TURSO_AUTH_TOKEN` | Remote Turso | Database authentication; required for remote URLs, optional for `file:` databases |
| `BETTER_AUTH_SECRET` | No | Stable session-signing secret |
| `BETTER_AUTH_URL` | No | Final public HTTPS origin |

The workflow generates `BETTER_AUTH_SECRET` and keeps it in Secret Manager when omitted. Back it up from the Google Cloud console before rotating it.

`BETTER_AUTH_URL` is not known until Cloud Run assigns the service URL, so the first deploy omits it. After deploying, the workflow stores the real URL as the `better-auth-url` secret and attaches it to the running service with `gcloud run services update --update-secrets`. No manual step is needed. After you add a custom domain, set `BETTER_AUTH_URL` as a GitHub secret and run the workflow again; it takes priority over the generated URL.

## Deploy

Open **Actions → Deploy to Google Cloud Run → Run workflow**. Choose a region close to the Turso database and primary users (the default is `us-central1`, for example `europe-west1`). Leave version empty to deploy the latest stable release.

The workflow applies Turso migrations, stores secrets, builds the container, deploys `deploy/cloud-run/service.yaml`, grants public invoker access, and records the generated service URL.

Verify:

```sh
curl https://your-service.run.app/api/health
```

Register the first administrator only after confirming the service points to the intended Turso database.

## Add a custom domain

Expose Cloud Run through a supported Google Cloud custom-domain option, then set `BETTER_AUTH_URL` to its exact HTTPS origin and deploy a new revision. Set the same origin under **Admin Console → Settings → Site identity** and update OAuth callback URLs.

Keep the generated `run.app` URL out of user-facing links after the custom domain is live.

## Configure S3-compatible storage

Add your bucket under **Admin Console → Storages**. The Cloud Run container authorizes operations, but file bytes move directly between browser and S3 through presigned URLs. Configure the bucket endpoint and CORS for the final origin; see [Object storage](/docs/site-management/storage/).

Cloud Run's container filesystem and Google Cloud Storage are not implicit ZPan file storage.

## Schedule maintenance jobs

ZPan refreshes its license entitlement every 6 hours and syncs metered traffic every 10 minutes. Generate a secret with `openssl rand -hex 32` and set it on the service:

```sh
gcloud run services update zpan \
  --region <your-region> \
  --update-env-vars REFRESH_CRON_SECRET=<your-secret>
```

Then create two [Cloud Scheduler](https://cloud.google.com/scheduler) jobs:

```sh
gcloud scheduler jobs create http zpan-license-refresh \
  --schedule="0 */6 * * *" \
  --uri="https://<your-cloud-run-url>/api/internal/licensing/refresh-runs" \
  --http-method=POST \
  --headers="Authorization=Bearer <your-secret>" \
  --location=<your-region>

gcloud scheduler jobs create http zpan-traffic-sync \
  --schedule="*/10 * * * *" \
  --uri="https://<your-cloud-run-url>/api/internal/traffic-sync-runs" \
  --http-method=POST \
  --headers="Authorization=Bearer <your-secret>" \
  --location=<your-region>
```

The requests are:

| Interval | Request |
| --- | --- |
| Every 6 hours | `POST /api/internal/licensing/refresh-runs` |
| Every 10 minutes | `POST /api/internal/traffic-sync-runs` |

Send `Authorization: Bearer <REFRESH_CRON_SECRET>` with every request. If `REFRESH_CRON_SECRET` is not set on the deployment, both endpoints return `401`. Do not put the secret in a URL query string.

## Cold starts, manifest, and cost

`min-instances` is `0` so an idle service costs nothing, which means the first request after idle waits roughly one to three seconds for a cold start. To remove cold starts at the price of always-on billing, set `autoscaling.knative.dev/minScale` to `"1"` in `deploy/cloud-run/service.yaml` before deploying.

The workflow substitutes the project ID and image tag into `deploy/cloud-run/service.yaml` and runs `gcloud run services replace`. `TURSO_AUTH_TOKEN` and `BETTER_AUTH_URL` are not in the base manifest; the workflow attaches them after deploy. To validate manifest edits:

```sh
sed "s/PROJECT_ID/YOUR_PROJECT_ID/g" deploy/cloud-run/service.yaml | \
  gcloud run services replace - --region us-central1 --dry-run
```

A lightly used instance fits Google's free tiers (2 million Cloud Run requests, 120 Cloud Build minutes per day, 6 active Secret Manager versions) plus Turso's and R2's free plans. Each deployment triggers one Cloud Build run.

## Upgrade and troubleshoot

Run the workflow again to create a new Cloud Run revision. Back up Turso before migrations. Cloud Run can shift traffic between revisions, but an earlier container revision cannot reverse a database migration.

- If a revision never becomes ready, inspect its startup logs and Secret Manager permissions.
- If API latency is high, place Cloud Run and Turso closer together before adding more compute.
- If only file transfers fail, inspect the browser-to-S3 request and bucket CORS.
