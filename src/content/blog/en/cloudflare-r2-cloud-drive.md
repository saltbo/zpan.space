---
title: "How to turn Cloudflare R2 into a self-hosted cloud drive"
description: "A practical architecture and deployment guide for adding file management, sharing, WebDAV, and image hosting to Cloudflare R2 with ZPan."
publishedAt: 2026-07-24
updatedAt: 2026-07-24
locale: en
tags: [Guides, Cloudflare R2, Self-hosting]
---

Cloudflare R2 is S3-compatible object storage, not an end-user cloud drive. To make it useful for individuals or teams, you need a control plane for accounts, permissions, folders, shares, metadata, and signed file operations. ZPan supplies that layer while uploads and downloads move directly between the browser and R2.

## The recommended architecture

A Cloudflare-native ZPan deployment has four main parts:

1. **Workers** runs the ZPan application and API.
2. **D1** stores accounts, permissions, file metadata, teams, and tasks.
3. **Queues** handles work that should not block a browser request.
4. **R2** stores the actual file bytes.

ZPan does not relay every file through the Worker. After checking the user and requested operation, it returns a time-limited presigned URL. The browser then transfers the file directly to or from R2. This separation is important: the application remains the control plane, while R2 remains the data plane.

You can also run ZPan on Docker, Lambda, Vercel, or another supported platform and still use R2 as the storage backend. Workers are an option, not a requirement.

## 1. Prepare the public origin

Choose the production HTTPS hostname before configuring authentication and storage, for example `https://files.example.com`. Login callbacks, share links, image URLs, WebDAV discovery, and bucket CORS all depend on this origin.

The [deployment prerequisites](/docs/getting-started/prerequisites/) explain the required domain, secrets, database, and storage decisions.

## 2. Deploy ZPan to Cloudflare

Fork the ZPan repository, create the required GitHub secrets, and run the supported deployment workflow. It provisions the Cloudflare resources and deploys a compatible application release.

Follow the maintained [Cloudflare Workers deployment guide](/docs/deployment/cloudflare/) rather than copying resource names or commands from an old article. Deployment automation can change as the runtime evolves.

## 3. Connect the R2 bucket

In the ZPan admin console, add a storage backend with the R2 S3 endpoint, bucket, region, and credentials. Keep the credentials server-side and grant only the object operations ZPan needs.

Use the [object-storage configuration guide](/docs/site-management/storage/) and [minimum permission reference](/docs/reference/object-storage-permissions/) for the current fields and policy requirements.

## 4. Configure browser CORS

Direct upload means the browser sends requests to the R2 hostname while the page is loaded from the ZPan hostname. The bucket must allow the exact production origin and the required methods and headers.

Do not use a broad wildcard policy as a permanent workaround. Configure the final origin, deploy it, and test from that domain. A successful admin storage test does not prove browser CORS is correct.

## 5. Verify the real file path

Sign in as a normal user and complete this sequence:

- upload a file large enough to observe the transfer;
- preview or download it;
- create a protected share;
- delete and restore it;
- confirm the object exists in R2;
- check that the Worker did not become the file-data relay.

After the basic path works, enable [WebDAV](/webdav-cloud-drive/), [image hosting](/image-hosting/), teams, or remote downloads according to the workflows you actually need.

## Common mistakes

- Using the Cloudflare dashboard URL instead of the R2 S3 endpoint.
- Configuring CORS for a preview URL instead of the final domain.
- Giving end users R2 API tokens.
- Rotating the application authentication secret during a routine deployment.
- Treating a successful deployment as proof that uploads, shares, and recovery work.

The result is not merely a web UI for a bucket. It is a cloud-drive control plane with R2 as portable object storage.
