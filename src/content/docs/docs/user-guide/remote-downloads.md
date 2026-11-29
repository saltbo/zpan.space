---
title: "Remote downloads"
description: Submit remote URLs, magnets, or torrents, choose a destination, and diagnose queued or failed tasks.
---

Remote downloads fetch a supported URL, magnet link, or torrent through an administrator-operated download node, then import the completed files into your chosen ZPan space and folder.

![Remote downloads in the English ZPan interface](/images/docs/remote-downloads.png)

Create a task from **Remote Downloads**, enter the source, choose the destination, and review the expected size when it is available. Your destination quota must have enough capacity for the imported result; the node also needs temporary disk while the task runs.

The task can pass through queued, downloading, importing, completed, failed, or cancelled states. A queued task may simply be waiting for an online compatible node. If it fails, read the task message before retrying: an unreachable source, insufficient node disk, unsupported protocol, destination permission, and exhausted quota need different fixes.

Cancelling a task removes the files it had already uploaded to the drive, including from the trash; folders it created stay. The downloader also deletes its local copy. Do not submit private URLs containing reusable credentials. Anyone with task access may be able to see the source.

## Magnet links and torrent URLs

On instances licensed for [Torrents](/docs/user-guide/torrents/), a magnet link or torrent URL also adds the torrent to the workspace's **Torrents** list. When the torrent is already on the instance, the task completes at once by instant transfer, without downloading. When another workspace is downloading it, the task joins that download and completes when it finishes. The task shows which of the two happened.

## Movie and show layout

When the downloader has media scraping turned on, a finished movie is uploaded into a `Title (Year)/` folder and episodes into `Show (Year)/Season NN/`, with posters and `.nfo` files next to the videos. They then appear on the [Movies and TV Shows](/docs/user-guide/movies-and-shows/) pages. A download that cannot be matched is uploaded under its own name, and the task activity says why.

After completion, open the destination and download a sample file. Contact the administrator when every task remains queued or reports a node error.
