---
title: "S3 browser-direct uploads with presigned URLs: architecture and tradeoffs"
description: "Understand how an S3-native cloud drive authorizes browser-direct file transfers, what presigned URLs protect, and where CORS fits."
publishedAt: 2026-07-24
updatedAt: 2026-07-24
locale: en
tags: [Engineering, S3, Architecture]
---

In a browser-direct S3 upload, the application authorizes the operation but does not relay the file body. It creates a short-lived presigned URL for one object operation, returns it to the browser, and the browser sends the bytes directly to S3-compatible storage.

This architecture is useful for a cloud drive because application servers can focus on identity, permissions, metadata, and workflows instead of becoming a bandwidth bottleneck.

## The request sequence

A typical upload follows this path:

1. The signed-in browser asks ZPan to upload a file to a particular space and folder.
2. ZPan checks the account, role, quota, destination, file policy, and selected storage backend.
3. ZPan creates the intended metadata or upload session.
4. ZPan signs a time-limited storage request for the exact object operation.
5. The browser uploads the file directly to the storage endpoint.
6. ZPan records completion and exposes the file through its normal permission model.

Downloads use the same separation: ZPan decides whether the user may read the file and returns an authorized storage request without revealing the permanent secret key.

## What a presigned URL does and does not do

A presigned URL contains temporary authorization. Anyone who obtains a still-valid URL may be able to perform the signed operation, so do not publish it in logs, analytics events, screenshots, or chat.

It does not give the browser the storage account secret key. It also does not replace application authorization: the server must still verify the user, resource, action, quota, and object path before signing.

Keep expiration times only as long as the real transfer requires. Large or multipart uploads need enough time to finish, but excessively long expiration expands the misuse window.

## Why CORS is required

The ZPan page and the object-storage endpoint have different origins. Before the browser sends certain requests, it checks whether the bucket allows the page origin, method, and headers.

A correct policy should match the final HTTPS ZPan origin. If a preview hostname works but the production hostname fails, or an admin storage test succeeds while browser upload fails, inspect bucket CORS first.

The maintained [storage guide](/docs/site-management/storage/) includes an example policy and end-to-end verification steps.

## Why direct transfer matters

- Application instances use less bandwidth and memory.
- Serverless request-body and execution-time limits do not define the normal file-size ceiling.
- Storage remains independently scalable and replaceable.
- The control plane can run close to users without carrying every file byte.

The model also introduces responsibilities: bucket CORS must be correct, storage permissions must be minimal, metadata and object state must stay consistent, and operators must back up both the database and files.

## A safer production checklist

- Keep storage credentials only in server-side secret storage.
- Use the [minimum required object permissions](/docs/reference/object-storage-permissions/).
- Sign only the exact object key and operation already authorized.
- Treat active presigned URLs as sensitive.
- Verify uploads from the final public origin.
- Test interrupted and multipart transfers.
- Back up metadata and object storage together.

ZPan uses this control-plane/data-plane split so an [S3 file manager](/s3-file-manager/) can remain responsive while file storage stays portable.
