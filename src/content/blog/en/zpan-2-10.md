---
title: "ZPan 2.10: Movies, TV Shows, Torrents and header search"
description: "ZPan 2.10 turns downloads into a media library with Movies and TV Shows, adds instance-wide Torrents with instant transfer and Stremio playback through StremThru, richer white-label for Pro sites, and a header search."
publishedAt: 2026-12-01
locale: en
tags: [Releases, v2.10]
---

ZPan 2.10 is about what you download and watch. Downloads that land in a media folder become a library with Movies and TV Shows pages, torrents are kept once per instance and handed out instantly, and Stremio can play them through StremThru while they are still downloading. Pro sites get more control over how the drive looks, and every signed-in page gains a search in its header.

This is the first release on ZPan's new calendar: a minor version on the 1st of each month, with weekly patch releases for fixes. The hosted service runs the latest code continuously; the calendar decides when self-hosted installs get it.

## Movies and TV Shows

The downloader now scrapes what it downloads against TMDB and writes the result next to the files, so a media library folder shows up as **Movies** and **TV Shows** pages with posters, fanart, seasons and episodes. Scraping moved out of the server into the downloader, so a library no longer needs a background job on the Worker.

- An editor can correct a wrong movie or show match, or clear it.
- Videos play in the browser, including MKV, with sidecar and embedded subtitles; AC-3, E-AC-3 and DTS audio are decoded in the browser, and any video can be handed to an external player.
- Each library publishes a `library.json` index (JSON Feed) that lists its videos, their TMDB ids and their sidecar subtitles, for other players to read.
- Moving a scraped video to another space keeps its metadata.

## Torrents

A torrent is stored once per instance, keyed by its info hash, and every workspace that adds it gets it from that copy.

- **Instant transfer:** adding a torrent the instance already has completes at once, after its pieces are verified.
- **Torrents page:** each workspace sees its torrents and their state; administrators list and evict torrents and set retention and capacity.
- **Stremio through StremThru:** ZPan serves the StremThru Store API, so Stremio add-ons such as MediaFusion can use your instance as a store. A torrent can be streamed while it is still downloading, through the downloader's built-in streaming engine. With MediaFusion, leave its Backend Store unselected.
- Finished torrents keep seeding in qBittorrent or Aria2, whichever the downloader uses.

## Downloader

- Downloaders keep a hibernating socket open to the server and are woken when work arrives, instead of polling every few seconds, and report progress over it.
- A restart drains in-flight uploads first: `SIGTERM` gives running uploads a bounded grace period instead of cancelling a multi-GB upload halfway.
- The tracker list is configurable (`downloader.bt_trackers`, or a list fetched from `downloader.bt_tracker_list_url`), and the streaming engine reports as much in a task's detail as the other engines.
- Cancelling a task removes the files it had already uploaded, and a failed upload no longer leaves partial files behind.

## Richer white-label (Pro)

Besides colors, a Pro or Business site can choose its corner radius, button shape and depth, and the background and wordmark of its sign-in pages. Every option's default is today's look. The sign-in, sign-up and password pages now share one card layout that carries the site's logo, with language and theme controls on every signed-out page.

## Finding and organizing files

- **Header search:** the search bar in the header, or ⌘K / Ctrl+K, finds files and folders anywhere in the current space, your teams, and settings pages. Choosing a file opens its folder with it selected.
- **Copy to a folder:** Copy now asks where, from a row's menu or for a whole selection.
- Search, filters, page and the selected item stay in the URL across lists, so reload and shared links keep the view.
- Restoring a folder from the trash no longer brings back an item that was deleted on its own before it.

## Administration and messages

- Invite codes are managed under Admin → Settings, and site invitations have their own tab on Admin → Users, apart from the invite form.
- Admin tables page with previous and next and a page-size choice; user lists load more as you scroll.
- Error messages are written for people and arrive in the language of the request, and a rejected form shows its message under the field it concerns.
- Primary and destructive buttons meet WCAG AA contrast in the default theme.

## Upgrade notes

- **Docker images no longer bundle qBittorrent.** Aria2 remains the bundled BitTorrent engine. To keep using qBittorrent, run it yourself and point the downloader at it with `ZPAN_DOWNLOADER_ENGINE=qbittorrent` and `ZPAN_DOWNLOADER_QBITTORRENT_URL`.
- **GeoIP is now country-level.** The bundled database switched from city to country data, which makes the image much smaller; region details below the country are no longer reported.
- **Compose files publish the streaming port** (`6882`) next to the BitTorrent port, and `ZPAN_DOWNLOADER_BT_LISTEN_PORT` now sets both sides of the BitTorrent mapping; `ZPAN_BT_PORT` is still read when it is unset. If you keep your own compose file, copy these changes into it.
- **Upgrade your downloaders to 2.10** to use Torrents and streaming.

## How to upgrade

Back up first, as [Upgrade ZPan](/docs/operations/upgrading/) describes. Database migrations run when the new version starts.

- **Docker:** set the image to `ghcr.io/saltbo/zpan:2.10.0` (and `ghcr.io/saltbo/zpan:2.10.0-cli` for a downloader), then run `docker compose pull && docker compose up -d`.
- **Cloudflare Workers:** sync your fork and run **Actions → Deploy to Cloudflare Workers**; with no version selected it deploys 2.10.0. The deploy adds the new `DOWNLOAD_HUB` Durable Object.

The full list of changes is in the [v2.10.0 release notes](https://github.com/saltbo/zpan/releases/tag/v2.10.0).
