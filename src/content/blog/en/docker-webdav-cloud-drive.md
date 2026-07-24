---
title: "How to build a self-hosted WebDAV cloud drive with Docker"
description: "Deploy ZPan with Docker, connect S3-compatible storage, publish it behind HTTPS, and access files through WebDAV clients."
publishedAt: 2026-07-24
updatedAt: 2026-07-24
locale: en
tags: [Guides, Docker, WebDAV]
---

The shortest reliable path to a self-hosted WebDAV cloud drive is to separate three concerns: run the application with Docker, keep file bytes in S3-compatible storage, and publish one stable HTTPS origin for browser and WebDAV access. ZPan combines these parts without exposing storage credentials to desktop clients.

## What you need

Prepare:

- a Linux host or NAS that can run Docker Engine and Compose;
- a stable domain name;
- an HTTPS reverse proxy such as Caddy, Traefik, or Nginx;
- SQLite or Turso for application data;
- S3-compatible storage such as R2, S3, B2, MinIO, or RustFS;
- stable authentication secrets.

For a local evaluation, the [quick start](/docs/getting-started/quick-start/) runs ZPan and a compatible local object store together. Production should follow the complete [Docker deployment guide](/docs/deployment/docker/).

## 1. Run the application

Start the supported ZPan container with a persistent application data volume. Keep the database and authentication secret stable across routine restarts and upgrades.

Do not expose an unencrypted production login page directly on a container port. Put the service behind HTTPS and configure the public ZPan URL to match the exact external origin.

## 2. Connect object storage

Add the storage backend from the admin console and configure its endpoint, bucket, region, credentials, and CORS. ZPan stores file metadata in its database, but normal browser file transfers use presigned URLs to reach object storage directly.

The [storage guide](/docs/site-management/storage/) includes a verification sequence. Test with a normal user, not only the administrator storage check.

## 3. Publish WebDAV correctly

The standard WebDAV address is:

```text
https://files.example.com/dav/
```

Your reverse proxy must forward WebDAV methods, request bodies, and headers such as `Destination`, `Depth`, `If`, `Overwrite`, and `Lock-Token`. A proxy configuration that works for ordinary GET requests can still break file moves, writes, or locking.

## 4. Create a device-specific credential

Use an app password for each WebDAV client instead of the main account password. If a laptop or third-party application is compromised, revoke only that credential.

Follow the [WebDAV client guide](/docs/user-guide/webdav/) for the current connection details and supported workflow.

## 5. Test the operations you depend on

Connect one real client and test:

- listing a large directory;
- uploading and downloading;
- creating and renaming folders;
- moving and deleting files;
- overwriting an existing file;
- reconnecting after the credential is revoked.

WebDAV is remote file access, not automatically a full offline synchronization system. Caching, conflict handling, and offline behavior depend on the client.

## Operational checklist

Back up the application database and object storage as one logical system. Keep the frontend, API, database schema, and download nodes on compatible versions. Before an upgrade, confirm the rollback point and test sign-in, upload, WebDAV, and sharing afterward.

The [security guide](/docs/operations/security/) and [backup and restore guide](/docs/operations/backup-and-restore/) cover the production controls that a local demo does not need.
