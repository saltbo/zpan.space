---
title: "Torrents"
description: Hold torrents in a workspace's Torrents list, get torrents already on the instance by instant transfer, play their files, and save them to the drive.
---

ZPan stores each torrent once for the whole instance. Every workspace has a **Torrents** list in the left menu, next to **My Files**, that shows the torrents it holds. When a torrent is already on the instance, a workspace gets it at once by **instant transfer**: no second download and no copied bytes.

Torrents is a Pro and Business feature for self-hosted instances. Without a license that includes it, the workspace's StremThru tab and **Admin Console → Torrents** show an upgrade prompt instead.

## How a torrent gets into the list

A torrent enters a workspace's list in one of two ways:

| Requested through | Torrents list | Drive |
| --- | --- | --- |
| **Remote Download** (a magnet link or torrent URL) | Yes, source **Remote download** | Yes, in the task's folder |
| A Stremio addon through [StremThru](/docs/user-guide/stremthru/) | Yes, source **Stremio addon** | Only when someone chooses **Save to drive** |

What happens next depends on the torrent:

- **Already on the instance and ready:** the request completes at once by instant transfer.
- **Being downloaded for another workspace:** the request joins that download instead of starting a second one, and completes when the torrent is ready.
- **Not on the instance:** a downloader downloads it. The torrent becomes available to other workspaces only after its pieces are verified against its infoHash.

If the first download was scraped into a movie or show layout, a later remote download of the same torrent gets the same folders, posters, `.nfo` files, and media metadata at once.

## The Torrents page

Each entry shows its **Name**, **Size**, **Status**, **Source**, and when it was **Added**. Search by name or infoHash.

| Status | Meaning |
| --- | --- |
| Resolving | ZPan is waiting for the torrent's metadata |
| Downloading | A downloader is fetching it |
| Verifying | Its pieces are being checked |
| Paused | Its download is paused, either by hand or because it ran out of remote-download credits. Resume the task in **Remote Download** |
| Ready | Its files can be played, downloaded, and saved |
| Failed | Its download stopped, or the torrent turned out to be invalid. The entry says why |

Open an entry to see the torrent's own file tree. Each file has **Play** and **Download**. Two actions work on the whole torrent:

- **Save to drive** writes the torrent into a folder you choose, with the same layout as its first download. The saved files count against the workspace quota like any other file.
- **Remove** takes the entry off the list. Files saved to the drive stay, and links already issued keep playing.

## Quota, expiry, and deletion

A Torrents list entry costs no quota. Only drive files do: those from a remote download and those written by **Save to drive**.

Entries added by a Stremio addon expire when nobody in the workspace has played them within the retention period the administrator sets, 30 days by default. The addon adds the torrent again on the next play. Entries from a remote download do not expire; remove them yourself.

Drive files that point at a torrent behave like any other file. You can rename, move, copy, share, and delete them. Deleting one removes only your file, never the torrent's stored bytes. Overwriting one through the web or WebDAV gives it storage of its own. The administrator manages the stored torrents themselves; see [Torrents administration](/docs/site-management/torrents/).
