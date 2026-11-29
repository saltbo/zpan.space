---
title: "Stremio addons (StremThru)"
description: Connect MediaFusion or another StremThru-compatible Stremio addon to a ZPan workspace and stream torrents from your own storage.
---

ZPan serves the StremThru Store API, so a Stremio addon that supports StremThru can use a ZPan workspace as its Debrid store. The addon searches for torrents itself. ZPan tells it which ones are already on the instance, downloads the others, and hands out playback links to the files.

StremThru requires a Pro or Business license, like [Torrents](/docs/user-guide/torrents/).

## Find the address

Open the space selector, choose **Space settings**, then the **StremThru** tab. It shows the address, which is your site's Public URL followed by `/stremthru`:

```text
https://files.example.com/stremthru
```

## Create a StremThru key

1. Go to **Settings → API keys** and choose **Create Key**.
2. Set **Template** to **StremThru**, give the key a name such as `MediaFusion`, and pick the **Workspace** whose Torrents list the addon should use.
3. Copy what the dialog shows. It appears once: the key, and the complete **MediaFusion API Token** built from it.

A StremThru key works only for the StremThru API. It cannot read files, use WebDAV, or call other ZPan APIs. Revoke it from **Settings → API keys** when you stop using the addon.

## Set up MediaFusion

In MediaFusion's configuration, choose StremThru as the streaming provider and fill the fields as follows:

| MediaFusion field | Value |
| --- | --- |
| **API Token** | `https://files.example.com/stremthru\|torbox:<key>`, the MediaFusion API Token from the key dialog |
| **Backend Store** | Leave it unselected |
| **Service URL** | Leave it empty; MediaFusion does not use it |

Leave **Backend Store** unselected. MediaFusion uses that field to pick a shared cache across all of its users. With a store such as TorBox selected, MediaFusion marks torrents as cached because they are in that store's cache, not because they are in your workspace, and they fail to play. The `torbox:` prefix in the API Token is still needed: it makes MediaFusion send the authorization header ZPan expects.

A public MediaFusion instance remembers for about 30 minutes that someone checked a title, across all of its users. So a torrent that has just finished on ZPan can show as uncached for up to 30 minutes.

## Other addons

- **Comet** works only when you host it yourself and set its `STREMTHRU_URL` environment variable to the ZPan address.
- **AIOStreams** and **Torrentio** fix their Debrid endpoints in their own code, so they cannot use ZPan.

## How playback works

- Only torrents that are ready on the instance are reported as cached. Anything else shows as not cached.
- Adding an uncached torrent puts it in the workspace's Torrents list with the source **Stremio addon** and starts a download. No drive file is written.
- When the downloader supports streaming, a file can play while the torrent is still downloading. Otherwise the entry has no links until the torrent is ready.
- A playback link is valid for 12 hours. Download traffic is charged once when the link is issued. If the addon asks for the same file again while the link has more than an hour left, it gets the same link with no second charge.
- Removing a torrent in the addon takes it off the Torrents list. The torrent stays on the instance.

The addon shows an authorization error when the key is missing or revoked, and a payment error when the instance's license does not include Torrents or the download ran out of remote-download credits.
