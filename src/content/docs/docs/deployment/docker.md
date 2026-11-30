---
title: Docker
description: Run ZPan with SQLite or Turso behind your own HTTPS reverse proxy.
sidebar:
  order: 2
---

Docker is the most direct self-hosted option when you already operate a server, NAS, or homelab. ZPan ships as one application image and uses SQLite by default. The downloader is a separate optional service.

## Prepare the host

Use a Linux host with Docker Engine and the Compose plugin. Production also needs a domain name and an HTTPS reverse proxy such as Caddy, Traefik, or Nginx.

Create a working directory and download the official Compose file:

```sh
mkdir zpan && cd zpan
curl -O https://raw.githubusercontent.com/saltbo/zpan/main/deploy/docker-compose.yml
```

Create a `.env` file containing a stable secret and the final public URL:

```dotenv
BETTER_AUTH_SECRET=replace-with-output-from-openssl
BETTER_AUTH_URL=https://files.example.com
```

Generate the secret with `openssl rand -base64 32`. Do not commit `.env`, and keep the value during upgrades.

## Start ZPan

```sh
docker compose up -d
docker compose ps
docker compose logs -f zpan
```

The application listens on port `8222`. Open it directly for the first local check, then complete production setup through HTTPS. The first registered account becomes the administrator.

The Compose volume `zpan-data` contains `/data/zpan.db`. The volume—not the container—is the durable database. Removing it removes users, metadata, shares, and settings, although objects may still remain in S3.

## Add HTTPS

A minimal Caddy configuration is:

```txt
files.example.com {
  reverse_proxy 127.0.0.1:8222
}
```

After HTTPS works, set the same origin under **Admin Console → Settings → Site identity**. Preserve the original `Host`, `X-Forwarded-Proto`, and WebSocket-related headers when using another proxy.

## Configure storage

Add your bucket under **Admin Console → Storages**. Because uploads go directly from the user's browser to S3, the endpoint must be reachable from that browser and the bucket must allow the final ZPan origin through CORS.

For an entirely local stack, use the provided RustFS example:

```sh
curl -O https://raw.githubusercontent.com/saltbo/zpan/main/deploy/docker-compose.rustfs.yml
docker compose -f docker-compose.rustfs.yml up -d
```

The bundled credentials are development defaults. Change them before exposing RustFS to a network.

## SQLite or Turso

Keep SQLite for one ZPan container. Do not run multiple replicas against the same SQLite volume over a network filesystem.

Use Turso when the database must be remote or shared:

```yaml
environment:
  TURSO_DATABASE_URL: libsql://your-db.turso.io
  TURSO_AUTH_TOKEN: your-token
```

When `TURSO_DATABASE_URL` is present, `DATABASE_URL` is ignored. Migrations run automatically at container startup in both modes.

## Image tags

Images are published to `ghcr.io/saltbo/zpan`; omitting the tag resolves to `latest`. A CLI-only downloader variant uses the matching `-cli` suffix.

| Tag | Built from | Use for |
| --- | --- | --- |
| `latest`, `2.6.1`, `2.6`, `2` | Release tags | Production; stable and version-pinned |
| `dev` | `main` after CI passes, on every push | Trying the newest code |
| `nightly` | `main`, rebuilt daily without cache | Newest code plus fresh base-image security patches |

`dev` and `nightly` move and are unreviewed. Do not pin production to them.

## Auth secret and rotation

`BETTER_AUTH_SECRET` is required and must stay stable because ZPan encrypts its OAuth signing keys with it. To rotate it, keep `BETTER_AUTH_SECRET` unchanged and add `BETTER_AUTH_SECRETS=<version>:<secret>,...`, current version first. To adopt versioning without signing anyone out, first set `1:<current BETTER_AUTH_SECRET value>`; a later rotation becomes `2:<new>,1:<old>`. Keep an old version listed until nothing encrypted with it remains. Session cookies are signed with the current version only, so changing it signs users out once.

## Downloader

The official Compose file includes the optional downloader. On first start, inspect its logs:

```sh
docker compose logs -f downloader
```

Open the displayed device-authorization URL as an administrator and approve the node. Its token, active downloads, and retained seed files live in the `downloader-data` volume.

### Downloader details

- **Pointing at ZPan:** to run only a downloader on another machine, use `ZPAN_SERVER_URL=https://your-zpan.example.com docker compose -f docker-compose.downloader.yml up -d`.
- **Seed cache:** `ZPAN_DOWNLOADER_SEED_CACHE_LIMIT` (default `10GB`) caps retained BitTorrent seeds; the oldest are cleaned first. It is not a hard volume quota, and active downloads are never deleted mid-task.
- **Task files:** canceling a task removes its local files. Downloads that fail before uploading also release them. Paused, suspended, interrupted, and failed-upload tasks keep files so they can resume. If saving the seed record fails, for example on a full disk, the uploaded local copy is cleaned immediately.
- **BitTorrent port:** the compose files publish the BitTorrent listen port for TCP and UDP from `ZPAN_DOWNLOADER_BT_LISTEN_PORT` (`downloader.bt_listen_port`, default `6881`), which sets both the host port and the port the engine listens on and advertises. Keep it reachable from the internet for effective seeding, and give each downloader on one host a different value. The older `ZPAN_BT_PORT` still works when `ZPAN_DOWNLOADER_BT_LISTEN_PORT` is unset.
- **Streaming engine port:** the built-in streaming engine, which runs StremThru adds, listens on its own BitTorrent port. The compose files publish it for TCP and UDP from `ZPAN_DOWNLOADER_STREAM_LISTEN_PORT` (`downloader.stream.listen_port`, default `6882`), which sets both the host port and the port the engine listens on. Keep it reachable from the internet too, so rare torrents get incoming peers, and give each downloader on one host a different value.
- **Engine:** the image bundles aria2 only, and `ZPAN_DOWNLOADER_ENGINE=auto` starts it. To use qBittorrent, run it yourself and set `ZPAN_DOWNLOADER_ENGINE=qbittorrent` with `ZPAN_DOWNLOADER_QBITTORRENT_URL` plus either `ZPAN_DOWNLOADER_QBITTORRENT_USERNAME`/`ZPAN_DOWNLOADER_QBITTORRENT_PASSWORD` or `ZPAN_DOWNLOADER_QBITTORRENT_API_KEY`. Without a URL it fails to start because the image has no `qbittorrent-nox`.
- **Trackers:** every engine, the built-in streaming engine included, adds a shared tracker list to each torrent, so magnets without trackers still find peers beyond DHT. The list comes from `ZPAN_DOWNLOADER_BT_TRACKER_LIST_URL` (`downloader.bt_tracker_list_url`, default `https://cf.trackerslist.com/best.txt`, one tracker per line). It is fetched at startup and every 12 hours; when a fetch fails, the last fetched list, or a small bundled one, stays in use. To use a fixed list instead, set `ZPAN_DOWNLOADER_BT_TRACKERS` (`downloader.bt_trackers`) to trackers separated by commas or new lines; the URL is then not fetched.
- **Host name:** mount `/etc/hostname:/host/etc/hostname:ro` so first-time registration uses the host machine name instead of the container's generated one.
- **Shutdown:** on the first `SIGTERM` or `SIGINT` the downloader stops taking tasks; running downloads are reported interrupted and resume on the next start. Uploads in flight get `ZPAN_DOWNLOADER_SHUTDOWN_TIMEOUT` (default `5m`) to finish, then are re-uploaded from the local file on the next start. A second signal stops at once. The container runtime must wait longer than that: the compose files set `stop_grace_period: 6m`, use `--stop-timeout 360` with `docker run`, or `TimeoutStopSec=6min` under systemd.

## WebDAV on a dedicated hostname

To serve WebDAV at the root of a dedicated hostname, enable WebDAV in the admin settings, set the site's Public URL, and route `dav.<public-hostname>` to ZPan while internally prefixing each path with `/dav`. See [WebDAV domain](/docs/site-management/webdav-domain/) for the exact proxy contract.

## Licensing and traffic sync

The Docker container is a persistent Node.js process, so the 6-hour license refresh and 10-minute traffic sync run on built-in timers and need no external cron. If you want to trigger them yourself, for example right after a plan change, set `REFRESH_CRON_SECRET` and call `POST /api/internal/licensing/refresh-runs` and `POST /api/internal/traffic-sync-runs` with `Authorization: Bearer <REFRESH_CRON_SECRET>`. Without the variable both return `401`.

## Run Turso migrations manually

Migrations normally run at startup. To run them yourself:

```sh
TURSO_DATABASE_URL=libsql://your-db.turso.io \
TURSO_AUTH_TOKEN=your-token \
pnpm db:migrate:node
```

`TURSO_AUTH_TOKEN` is required for remote URLs and may be omitted only for local `file:` libSQL URLs. Create a token with `turso db tokens create your-db-name` or in the [Turso dashboard](https://app.turso.tech).

## Upgrade and back up

Back up the database before upgrading:

```sh
docker compose stop zpan
docker run --rm -v zpan_zpan-data:/data -v "$PWD":/backup alpine \
  cp /data/zpan.db /backup/zpan.db.backup
docker compose start zpan
```

Then update:

```sh
docker compose pull
docker compose up -d
docker compose logs --tail=100 zpan
```

For predictable production changes, pin a release tag instead of `latest`.

## Troubleshooting

- **The container exits immediately:** confirm `BETTER_AUTH_SECRET` is set.
- **Uploads fail but admin pages work:** check the browser console and bucket CORS; the failure is usually between the browser and S3.
- **OAuth returns to the wrong address:** make `BETTER_AUTH_URL`, Public URL, the proxy hostname, and provider callback agree.
- **Data disappeared after recreation:** verify the named volume still exists and is mounted at `/data`.
