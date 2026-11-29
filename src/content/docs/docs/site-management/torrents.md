---
title: "Torrents administration"
description: Review every torrent stored on the instance, evict torrents nobody holds, and set how long unheld torrents stay and how much space they may take.
---

ZPan stores each torrent once for the whole instance and gives it to workspaces by instant transfer. **Admin Console → Torrents** lists every stored torrent and sets the rules that clean them up. Torrents is a Pro and Business feature; see [Torrents](/docs/user-guide/torrents/) for what users see.

## Stored torrents

Each row shows the torrent's **Name** and infoHash, **Size** and file count, **Holders**, **Status**, **Verification**, **Last access**, and **Source downloader**.

| Status | Meaning |
| --- | --- |
| Downloading | A downloader is uploading it |
| Stopped | Its download was canceled, failed or deleted, and nothing has changed for an hour. The next download of it takes it over |
| Verifying | Its pieces are being checked against the infoHash |
| Ready | Verified, and available to every workspace by instant transfer |
| Invalid | Its bytes failed verification. It is never given to another workspace |
| Evicting | Its files are being deleted |

Verification is **Full** or **Sampled** once a torrent passes.

A torrent is held while a drive file points at it, including a file in the trash, or while a workspace's Torrents list holds it. **Evict** deletes an unheld torrent's files from storage; a later request downloads it again. Evicting is refused while the torrent is held, downloading, or verifying; a stopped torrent can be evicted once nothing holds it.

## Retention and capacity

Choose **Torrent settings** to change how unheld torrents are cleaned up:

- **Retention**: days, from 1 to 3650, default 30. A torrent nobody holds is evicted this many days after its last access. Entries a Stremio addon added to a Torrents list also expire when the workspace has not played them for this long.
- **Limit total size** with a **Capacity**: off by default. Above this size, unheld torrents are evicted oldest access first, even within the retention period. When that is not enough, torrents held only by Stremio addon entries are evicted next, least recently played first. Torrents held by drive files or remote downloads are never evicted.

The cleanup runs every 10 minutes.

## Storage and downloaders

Torrent files live in object storage under the reserved prefix `bt/<infoHash>/`, counted once in storage usage however many workspaces hold them. Do not delete or rewrite objects under `bt/` outside ZPan. ZPan itself refuses to delete them except by eviction.

Only current downloaders put torrents on the instance: they report each torrent's metadata and run [StremThru](/docs/user-guide/stremthru/) adds on their streaming engine. An external qBittorrent needs Web API 2.8.14 or later. A downloader older than Torrents still completes remote downloads into the drive, but its torrents are not stored for instant transfer. See [Downloaders](/docs/site-management/download-node-deploy/#torrents-and-streaming).
