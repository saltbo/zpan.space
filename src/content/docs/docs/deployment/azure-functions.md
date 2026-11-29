---
title: Azure Functions
description: Deploy ZPan to Azure Functions with Bicep, Turso, and external S3-compatible storage.
sidebar:
  order: 6
---

Azure Functions fits organizations that already manage applications, identity, and monitoring in Azure. ZPan runs on the Node.js 22 Functions v4 model in a Consumption plan. Turso stores application metadata and an external S3-compatible service stores user files.

## Understand the resources

The official Bicep template creates a resource group deployment containing a Consumption plan, Function App, and Azure Storage Account. That Storage Account is required by the Functions runtime; it is not the bucket used for ZPan files.

Azure Blob Storage does not expose the S3-compatible API ZPan expects. Configure Amazon S3, R2, B2, Tigris, RustFS, or another compatible service after deployment.

Prepare a Turso database and fork [saltbo/zpan](https://github.com/saltbo/zpan).

## Create deployment credentials

Create a service principal for GitHub Actions. The fastest command is:

```sh
az ad sp create-for-rbac \
  --name zpan-github-actions \
  --role Contributor \
  --scopes /subscriptions/YOUR_SUBSCRIPTION_ID \
  --sdk-auth
```

Save the complete JSON output as `AZURE_CREDENTIALS`. Subscription-wide Contributor is convenient for evaluation but broader than most production deployments need. Prefer a dedicated resource group and scope the principal to that group once it exists.

Requirements: an Azure subscription and Azure CLI 2.50 or later. The workflow installs Azure Functions Core Tools v4 itself.

`az ad sp create-for-rbac --sdk-auth` prints a JSON object with `clientId`, `clientSecret`, `subscriptionId`, `tenantId`, and the Azure endpoint URLs. Copy the entire object, not only the client secret.

## Configure GitHub Secrets

Add:

| Secret | Required | Purpose |
| --- | --- | --- |
| `AZURE_CREDENTIALS` | Yes | Service-principal JSON for Azure login |
| `TURSO_DATABASE_URL` | Yes | Persistent libSQL database URL |
| `TURSO_AUTH_TOKEN` | Yes | Database authentication |
| `BETTER_AUTH_SECRET` | No | Stable session-signing secret |

Keep `BETTER_AUTH_SECRET` unchanged. The workflow generates and persists it when omitted.

## Deploy

Open **Actions → Deploy to Azure Functions → Run workflow**. Choose the resource-group name and Azure region; leave version empty for the latest stable release.

The workflow creates the resource group, applies `deploy/azure-functions/main.bicep`, stores the application settings, runs Turso migrations, builds ZPan, and publishes the Function App. It then sets `APP_URL` and `BETTER_AUTH_URL` from the generated Azure hostname.

Verify the URL shown in the workflow summary:

```sh
curl https://your-function-app.azurewebsites.net/api/health
```

The first account registered in the new database becomes the administrator.

Manual dispatch accepts three inputs: `resource_group` (default `zpan-rg`, created when absent), `location` (default `eastus`), and `version` (a release tag such as `v2.5.0`; empty means the latest). The workflow does nothing in the upstream `saltbo/zpan` repository and runs only in your fork. In order, it checks secrets, resolves the release, provisions the resource group, Storage Account, Consumption plan and Function App with Bicep, builds with `pnpm build:azure`, runs `pnpm db:migrate:node` against Turso, publishes with `func azure functionapp publish`, generates `BETTER_AUTH_SECRET` only when it is not already set, and finally writes the real hostname to `APP_URL`. Re-running is safe because Bicep is create-or-update.

## Add a custom domain

Attach the hostname in the Function App's **Custom domains** settings. After TLS is active, update the Function App settings:

```dotenv
BETTER_AUTH_URL=https://files.example.com
TRUSTED_ORIGINS=https://files.example.com
REFRESH_CRON_SECRET=replace-with-a-random-secret
```

Restart or redeploy the app, set the same origin under **Admin Console → Settings → Site identity**, and update OAuth callbacks.

## Configure file storage

Add an S3-compatible bucket under **Admin Console → Storages**. ZPan issues presigned URLs, so uploads travel directly from users' browsers to that endpoint. Allow the final Azure or custom-domain origin in the bucket's CORS policy. See [Object storage](/docs/site-management/storage/).

Do not put user files in the Functions runtime Storage Account unless you are separately exposing it through a supported S3-compatible gateway.

## Schedule maintenance jobs

ZPan refreshes its license entitlement every 6 hours and syncs metered traffic every 10 minutes. Generate a secret with `openssl rand -hex 32` and set it as an application setting (portal: **Function App → Configuration → Application settings**; CLI:):

```sh
az functionapp config appsettings set \
  --name <your-function-app> \
  --resource-group <your-rg> \
  --settings REFRESH_CRON_SECRET=<your-secret>
```

Then use an [Azure Logic App](https://learn.microsoft.com/en-us/azure/logic-apps/), a [Timer Trigger](https://learn.microsoft.com/azure/azure-functions/functions-bindings-timer) function, or another private scheduler with recurrences `0 */6 * * *` and `*/10 * * * *` to call the Function App:

| Interval | Request |
| --- | --- |
| Every 6 hours | `POST /api/internal/licensing/refresh-runs` |
| Every 10 minutes | `POST /api/internal/traffic-sync-runs` |

Send `Authorization: Bearer <REFRESH_CRON_SECRET>` with every request. If `REFRESH_CRON_SECRET` is not set on the deployment, both endpoints return `401`. Do not put the secret in a URL query string.

## Run locally

Against a Turso database:

```sh
TURSO_DATABASE_URL=libsql://your-db.turso.io \
TURSO_AUTH_TOKEN=your-token \
BETTER_AUTH_SECRET=$(openssl rand -base64 32) \
pnpm dev:node
```

To emulate Azure Functions, run `pnpm build:azure`, then `func start` inside `azure-functions/`. This needs Azure Functions Core Tools v4 and the same three variables in the environment or a local `.env`.

## Upgrade and troubleshoot

Rerun the workflow for upgrades. Back up Turso before migrations and retain the previous function package for rollback.

- A failed infrastructure step usually appears in the resource group's deployment history.
- A healthy UI with failing API calls usually means a missing app setting or Turso connectivity issue.
- Upload CORS errors are between the browser and S3, not Azure Storage or the Function App.
