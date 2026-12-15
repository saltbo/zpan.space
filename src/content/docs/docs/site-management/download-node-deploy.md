---
title: Downloaders
description: Deploy, authorize, monitor, and retire ZPan remote-download nodes.
---

Downloaders move long-running network and temporary-disk work out of the ZPan web process. ZPan schedules tasks; an authorized node fetches content, reports progress, and imports completed files into object storage.

![Download node management in the admin console](/images/docs/admin-downloaders.png)

## Deploy a standalone node

The official Docker Compose includes a downloader. A node can also run on another host:

```sh
mkdir zpan-downloader && cd zpan-downloader
curl -O https://raw.githubusercontent.com/saltbo/zpan/main/deploy/docker-compose.downloader.yml
ZPAN_SERVER_URL=https://files.example.com docker compose up -d
docker compose logs -f downloader
```

`ZPAN_SERVER_URL` must be the HTTPS main-site address reachable from the node. Save it in the deployment's `.env`. The node token, tasks, temporary downloads, and retained seed cache live in its persistent data volume.

`ZPAN_DOWNLOADER_SEED_CACHE_LIMIT` controls cleanable retained seed data rather than imposing a hard disk quota. Monitor host storage independently and expose the configured TCP/UDP ports when effective BitTorrent connectivity matters.

The settings below can go in the node's `config.yaml` under `downloader:`, or in environment variables named after the key with a `ZPAN_` prefix, dots as underscores, and capitals: `downloader.scrape.enabled` becomes `ZPAN_DOWNLOADER_SCRAPE_ENABLED`.

### Install with Homebrew

Once a ZPan release is published to the Homebrew tap, install the standalone `zpan` CLI on macOS or Linux (Intel or ARM):

```sh
brew install saltbo/tap/zpan
zpan --version
```

## Media scraping

With scraping on, a downloader matches each finished download to TMDB on the machine that holds the files, then uploads a movie as `Title (Year)/` and episodes as `Show (Year)/Season NN/`, with Kodi and Jellyfin `.nfo`, poster, and fanart files next to the videos. Scraped titles appear on the [Movies and TV Shows](/docs/user-guide/movies-and-shows/) pages. Scraping is off by default and applies to every task the node runs; a task without a video is left alone.

```yaml
downloader:
  scrape:
    enabled: true
    tmdb_token: "<TMDB API Read Access Token>"
    language: "en-US"
    # tmdb_api_url: "https://api.themoviedb.org/3"
    # tmdb_image_url: "https://image.tmdb.org/t/p"
```

Or, with Docker: `ZPAN_DOWNLOADER_SCRAPE_ENABLED=true`, `ZPAN_DOWNLOADER_SCRAPE_TMDB_TOKEN`, and `ZPAN_DOWNLOADER_SCRAPE_LANGUAGE`.

- **Token:** use a TMDB API Read Access Token (v4), not the older API key. Turning scraping on without a token stops the downloader at startup. The ZPan server never stores the token.
- **Language:** a TMDB language tag such as `en-US` or `zh-CN`, `en-US` by default. Titles, overviews, and `.nfo` files are written in it. Searches try this language and then English.
- **Network:** when the node cannot reach `api.themoviedb.org` or `image.tmdb.org`, point `tmdb_api_url` and `tmdb_image_url` at a mirror, or set the standard `HTTPS_PROXY` variable.
- **Matching:** a `.nfo` in the download with a TMDB id wins, then a `tmdb:` or `imdb:` tag on the task, then a title search with the parsed year. A search result must have a close title, the same sequel number, and a year within one. A name without a year matches only a clearly dominant, well-known film.
- **Fallback:** when nothing matches, the task holds more than one movie or episodes of more than one show, or TMDB fails, the download is uploaded unscraped as before and the task still completes. Its activity shows the scraping failure.
- **Local files:** scraping never renames or adds files in the local download directory, so seeding is unaffected.

## Torrents and streaming

Current downloaders report each torrent's metadata so the server can store it once for instant transfer; see [Torrents administration](/docs/site-management/torrents/). An external qBittorrent needs Web API 2.8.14 or later for this.

Torrents added by a Stremio addon through [StremThru](/docs/user-guide/stremthru/) run on the downloader's built-in streaming engine, so players can start before the download finishes. Remote downloads keep using the configured engine.

| Setting | Environment variable | Default |
| --- | --- | --- |
| `downloader.stream.enabled` | `ZPAN_DOWNLOADER_STREAM_ENABLED` | `true` |
| `downloader.stream.listen_port` | `ZPAN_DOWNLOADER_STREAM_LISTEN_PORT` | `6882` |
| `downloader.stream.download_limit` | `ZPAN_DOWNLOADER_STREAM_DOWNLOAD_LIMIT` | Unlimited |
| `downloader.stream.upload_limit` | `ZPAN_DOWNLOADER_STREAM_UPLOAD_LIMIT` | Unlimited |

The configured engine's speed limits do not apply to the streaming engine. The official Compose files publish both the BitTorrent port and the streaming port, each for TCP and UDP. Change the streaming one with `ZPAN_DOWNLOADER_STREAM_LISTEN_PORT` (default `6882`), which sets both the host port and the port the engine listens on, and keep it reachable so the streaming engine gets incoming peers. With seeding on, a finished StremThru torrent is handed to the configured qBittorrent or Aria2 to seed within the seed limits. Aria2 checks the files already on disk instead of downloading them again. A downloader with neither keeps the files but does not seed the torrent.

Every engine adds a tracker list to each torrent. By default it is fetched from `https://cf.trackerslist.com/best.txt` and refreshed every 12 hours. Set `ZPAN_DOWNLOADER_BT_TRACKER_LIST_URL` to use another list, or `ZPAN_DOWNLOADER_BT_TRACKERS`, with trackers separated by commas or new lines, to replace it.

## Device authorization

On first start, open the verification URL displayed in the node log, sign in as a site administrator, compare the device code and node details, then approve only the node being installed. The code expires quickly; start a new flow rather than reusing an old page.

Each node must have its own identity and data volume. Never bake an authorized token into an image or clone one node's volume to create another.

## Monitor nodes and tasks

Under **Admin Console → Downloaders**, review heartbeat, version, capabilities, load, and the most recent error. A healthy node also needs sufficient temporary disk, memory, outbound network access, and destination quota.

If tasks remain queued, confirm that an authorized node is online, supports the source type, and has capacity. Read both the task error and node log before retrying. Users manage their own tasks; administrators manage node availability and limits.

## Retire or revoke a node

Stop new assignments, finish or cancel active work according to policy, and preserve any required seed data before revocation. Then revoke the node in the admin console and remove its old volume and secrets from the host.

Revocation prevents future polling but does not clean a lost host. Keep downloader versions compatible with the main ZPan release and upgrade them when release notes require it.
