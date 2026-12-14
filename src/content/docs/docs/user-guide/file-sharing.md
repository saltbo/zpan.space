---
title: File sharing
description: Publish files and folders with landing pages, direct links, passwords, expiration, and download limits.
---

Sharing grants controlled access to an existing file; it does not copy the object or expose bucket credentials.

![Share management in the English ZPan interface](/images/docs/shares.png)

Use a **landing share** for people. It presents file information and supports password, expiration, download limits, folder browsing, and save-to-drive. Use a **direct share** for scripts, release artifacts, and embeds where an immediate object response is required.

## Create and test a share

1. Select a file or folder and choose **Share**.
2. Prefer a landing page unless the consumer explicitly needs a direct URL.
3. Add a password for non-public material.
4. Set the shortest practical expiration and a download limit when delivery has a known audience.
5. Copy the link and test it from a private window where your ZPan session is absent.

Folder shares preserve ZPan's folder model rather than publishing raw object keys. Test nested navigation and at least one download.

## How the download limit counts

Only an actual download counts against a download limit: **Download file** on a file share, or downloading a file from a shared folder. Opening or reloading the landing page, and the preview shown on it, do not. Once a share has used up its downloads, its page shows **Download Limit Reached** and no longer previews the file.

So that a preview cannot stand in for unlimited downloads, a share with a download limit serves at most ten previews for each download it allows; a limit of 1 allows ten previews. After that, the page asks the visitor to download the file instead. A share without a download limit previews without a cap. A direct link has no page, so every request to it is a download.

## Understand revocation

Revoking a share stops future authorization but does not recall a file already downloaded or a direct response cached elsewhere. Treat direct links as easier to automate and harder to contain.

Review links under Shares, remove expired or **Limit reached** delivery links, and investigate unexpected view or download activity. Revoking a share never deletes the source file.
