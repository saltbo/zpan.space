---
title: AWS Lambda
description: Deploy ZPan to AWS Lambda with SAM, Turso, and a Lambda Function URL.
sidebar:
  order: 3
---

AWS Lambda is a good target when your team already operates AWS and wants ZPan to scale without a permanent server. ZPan runs as a Node.js 22 Lambda behind a Function URL. Turso stores application metadata, while user files stay in the S3-compatible bucket you select later.

## Architecture and requirements

The official template deploys one `zpan` Lambda with 512 MB of memory and a 30-second timeout. Its Function URL is public at the network layer; ZPan still performs application authentication and authorization.

Prepare:

- An AWS account and a region that supports [Lambda Function URLs](https://docs.aws.amazon.com/lambda/latest/dg/urls-configuration.html).
- A [Turso](https://docs.turso.tech/) database and token. Lambda's local filesystem is not a durable database.
- A fork of [saltbo/zpan](https://github.com/saltbo/zpan).
- An S3-compatible bucket reachable by users' browsers.

## Configure GitHub Secrets

Open **Settings → Secrets and variables → Actions** in your fork and add:

| Secret | Required | Purpose |
| --- | --- | --- |
| `AWS_ACCESS_KEY_ID` | Yes | Deploys the SAM stack |
| `AWS_SECRET_ACCESS_KEY` | Yes | Authenticates the deployment workflow |
| `AWS_REGION` | Yes | Chooses the Lambda region |
| `TURSO_DATABASE_URL` | Yes | Persistent libSQL database URL |
| `TURSO_AUTH_TOKEN` | Yes | Database authentication |
| `BETTER_AUTH_SECRET` | No | Stable session-signing secret; generated when omitted |

The repository's IAM example is intended for quick evaluation and grants broad Lambda, IAM, S3, and CloudFormation access. For production, create a dedicated deployment role and reduce it to the resources in the `zpan` stack and its artifact bucket.

Keep `BETTER_AUTH_SECRET` unchanged between releases. Rotating it signs every user out.

## Deploy with GitHub Actions

Open **Actions → Deploy to AWS Lambda → Run workflow**. Leave the version empty to deploy the latest stable ZPan release.

The workflow runs database migrations, creates an artifact bucket named for the account and region, packages the application with AWS SAM, and deploys the `zpan` CloudFormation stack. On the first run, it writes the resulting Function URL back to `APP_URL` and `BETTER_AUTH_URL`.

Open the URL shown in the workflow summary and check:

```sh
curl https://your-function-url/api/health
```

The first account registered against a new database becomes the administrator.

## Create the Turso database and deployment permissions

Create the database in the [Turso dashboard](https://app.turso.tech), or with the CLI:

```sh
turso db create zpan
turso db show zpan --url      # TURSO_DATABASE_URL
turso db tokens create zpan   # TURSO_AUTH_TOKEN
```

The AWS credentials need Lambda, IAM, S3, and CloudFormation access plus `sts:GetCallerIdentity`. This broad policy is enough for a first deployment:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    { "Effect": "Allow", "Action": ["lambda:*", "iam:*", "s3:*", "cloudformation:*"], "Resource": "*" },
    { "Effect": "Allow", "Action": "sts:GetCallerIdentity", "Resource": "*" }
  ]
}
```

On the first run the workflow creates one S3 bucket named `zpan-sam-artifacts-<account>-<region>` for SAM deployment artifacts. Scope the `Resource` entries to that bucket and the `zpan` stack for production.

S3 bucket credentials for user files are not GitHub Secrets. They are stored in the database and configured under **Admin Console → Storages** after the first deploy.

## Add a production domain

A Lambda Function URL does not directly provide a custom domain. Keep the generated URL, or place the function behind an AWS service that supports your required custom-domain and TLS setup. When the public origin changes, update `BETTER_AUTH_URL`, redeploy, and set the same origin under **Admin Console → Settings → Site identity**.

Also update OAuth callback URLs. Do not use different origins for authentication and Public URL unless you have deliberately configured both.

## Configure S3-compatible storage

The SAM artifact bucket only carries deployment packages; it is not ZPan file storage. Add Amazon S3, R2, B2, Tigris, or another S3-compatible bucket under **Admin Console → Storages**.

Uploads and downloads use presigned URLs, so data moves between the browser and the bucket rather than through Lambda. The bucket endpoint must be browser-reachable and its CORS policy must allow the final ZPan origin. Follow [Object storage](/docs/site-management/storage/) before testing a large upload.

## Schedule maintenance jobs

ZPan refreshes its license entitlement every 6 hours and syncs metered traffic every 10 minutes. A Lambda has no persistent process, so trigger both from outside. Generate a secret with `openssl rand -hex 32` and set it as `REFRESH_CRON_SECRET` in the Lambda environment (the SAM template or **Lambda → Configuration → Environment variables**). Then create two [EventBridge Scheduler](https://docs.aws.amazon.com/scheduler/latest/UserGuide/) schedules whose target is an HTTPS `POST` to the Function URL, using `rate(6 hours)` (or `0 */6 * * ? *`) and `rate(10 minutes)` (or `*/10 * * * ? *`):

| Interval | Request |
| --- | --- |
| Every 6 hours | `POST /api/internal/licensing/refresh-runs` |
| Every 10 minutes | `POST /api/internal/traffic-sync-runs` |

Send `Authorization: Bearer <REFRESH_CRON_SECRET>` with every request. If `REFRESH_CRON_SECRET` is not set on the deployment, both endpoints return `401`. Do not put the secret in a URL query string.

## Cost

Personal use fits inside the free tiers: Lambda includes 1M requests and 400,000 GB-seconds per month, a Function URL has no extra charge, the SAM artifacts are a small upload on each deploy, and Turso's free plan includes 9 GB of storage. The bucket you configure for user files is billed separately by its provider. ZPan adds no server-side bandwidth cost because file bytes go directly between browser and bucket.

## Operate and upgrade

Run the workflow again to upgrade. It applies Turso migrations before replacing the Lambda package. Before production updates, back up the database and read the release notes; rolling back code does not reverse a completed migration.

Check CloudWatch logs when `/api/health` fails. If only uploads fail, inspect bucket CORS and the browser network panel first—the file bytes do not pass through Lambda.
