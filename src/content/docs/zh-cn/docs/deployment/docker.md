---
title: Docker
description: 使用 SQLite 或 Turso 在自己的服务器、NAS 或 Homelab 中运行 ZPan。
sidebar:
  order: 2
---

如果你已经在维护一台服务器、NAS 或 Homelab，Docker 是最直接的自托管方案。ZPan 主程序只有一个镜像，默认使用 SQLite；远程下载器是一个独立的可选服务。

## 准备主机

生产环境建议使用安装了 Docker Engine 与 Compose 插件的 Linux 主机，并准备域名和 Caddy、Traefik 或 Nginx 等 HTTPS 反向代理。

创建目录并下载官方 Compose 文件：

```sh
mkdir zpan && cd zpan
curl -O https://raw.githubusercontent.com/saltbo/zpan/main/deploy/docker-compose.yml
```

创建 `.env`，写入稳定的认证密钥和最终访问地址：

```dotenv
BETTER_AUTH_SECRET=替换为-openssl-生成的内容
BETTER_AUTH_URL=https://files.example.com
```

使用 `openssl rand -base64 32` 生成密钥。不要提交 `.env`，升级时也不要随意更换该值，否则现有登录会话会全部失效。

## 启动 ZPan

```sh
docker compose up -d
docker compose ps
docker compose logs -f zpan
```

ZPan 监听 `8222` 端口。你可以先直接访问它确认服务启动，再通过 HTTPS 完成生产配置。新数据库中注册的第一个账号会自动成为站长管理员。

Compose 中的 `zpan-data` Volume 保存 `/data/zpan.db`。真正需要保护的是 Volume，而不是容器。删除它会丢失用户、目录元数据、分享和站点设置；S3 中的对象文件则可能仍然存在。Compose 默认以「项目名_卷名」命名卷，项目名取自当前目录名（部署目录通常就叫 `zpan`），因此该卷在主机上实际名为 `zpan_zpan-data`，后续备份命令中会使用这个完整名称。

## 配置 HTTPS

最小 Caddy 配置如下：

```txt
files.example.com {
  reverse_proxy 127.0.0.1:8222
}
```

HTTPS 可用后，进入 **管理控制台 → 设置 → 站点标识**，把 Public URL 设置为同一个地址。使用其他代理时，要正确传递原始 `Host` 与 `X-Forwarded-Proto`。

## 配置对象存储

进入 **管理控制台 → 存储** 添加 Bucket。ZPan 的上传流量从用户浏览器直接进入 S3，所以 Endpoint 必须能被浏览器访问，Bucket 的 CORS 也必须允许 ZPan 的最终域名。

如果你希望连对象存储也放在本机，可以使用 RustFS 示例：

```sh
curl -O https://raw.githubusercontent.com/saltbo/zpan/main/deploy/docker-compose.rustfs.yml
docker compose -f docker-compose.rustfs.yml up -d
```

示例中的 RustFS 账号密码只适合本地体验。把服务暴露到网络之前必须修改。

## SQLite 还是 Turso

单实例运行时直接使用 SQLite 即可。不要让多个 ZPan 容器通过网络文件系统同时读写同一个 SQLite 文件。

需要远程或共享数据库时，配置 Turso：

```yaml
environment:
  TURSO_DATABASE_URL: libsql://your-db.turso.io
  TURSO_AUTH_TOKEN: your-token
```

存在 `TURSO_DATABASE_URL` 时，`DATABASE_URL` 会被忽略。两种模式都会在容器启动时自动执行迁移。

## 镜像 Tag

镜像发布在 `ghcr.io/saltbo/zpan`；不带 Tag 时解析为 `latest`。仅含 CLI 的下载器变体使用对应的 `-cli` 后缀。

| Tag | 构建来源 | 适用场景 |
| --- | --- | --- |
| `latest`、`2.6.1`、`2.6`、`2` | Release Tag | 生产环境；稳定且固定版本 |
| `dev` | CI 通过后每次推送的 `main` | 尝试最新代码 |
| `nightly` | `main`，每天无缓存重建 | 最新代码，加上最新的基础镜像安全补丁 |

`dev` 与 `nightly` 会不断变化且未经评审，不要把生产环境固定在它们上面。

## 认证密钥与轮换

`BETTER_AUTH_SECRET` 必填且必须保持稳定，因为 ZPan 用它加密 OAuth 签名密钥。轮换时保持 `BETTER_AUTH_SECRET` 不变，另外添加 `BETTER_AUTH_SECRETS=<版本>:<密钥>,...`，当前版本写在最前面。若想在不让任何人登出的前提下启用版本化，先设置 `1:<当前 BETTER_AUTH_SECRET 的值>`；之后的轮换写成 `2:<新密钥>,1:<旧密钥>`。旧版本要一直保留，直到不再有用它加密的数据。会话 Cookie 只用当前版本签名，因此更换当前版本会让用户登出一次。

## 远程下载器

官方 Compose 文件包含可选下载器。首次启动后查看日志：

```sh
docker compose logs -f downloader
```

使用管理员账号打开日志中的设备授权地址并批准节点。下载器 Token、运行状态、下载文件和保种缓存都保存在 `downloader-data` Volume 中。

### 下载器细节

- **指向 ZPan：** 要在另一台机器上只运行下载器，使用 `ZPAN_SERVER_URL=https://your-zpan.example.com docker compose -f docker-compose.downloader.yml up -d`。
- **保种缓存：** `ZPAN_DOWNLOADER_SEED_CACHE_LIMIT`（默认 `10GB`）限制保留的 BitTorrent 保种文件，超出时先清理最旧的。它不是 Volume 的硬配额，进行中的下载不会在任务中途被删除。
- **任务文件：** 取消任务会删除其本地文件；上传前失败的下载同样会释放文件；暂停、挂起、中断和上传失败的任务会保留文件以便恢复。如果保种记录写入失败（例如磁盘已满），已上传的本地副本会被立即清理。
- **BitTorrent 端口：** Compose 文件通过 `ZPAN_DOWNLOADER_BT_LISTEN_PORT`（`downloader.bt_listen_port`，默认 `6881`）同时发布 BitTorrent 监听端口的 TCP 和 UDP，该变量同时决定宿主机端口和引擎监听并对外通告的端口。要有效保种，请保持该端口可从互联网访问；同一主机上的多个下载器需要设置不同的值。未设置 `ZPAN_DOWNLOADER_BT_LISTEN_PORT` 时，旧的 `ZPAN_BT_PORT` 仍然有效。
- **流式引擎端口：** 内置的流式引擎（运行 StremThru 添加的任务）使用自己的 BitTorrent 端口监听。Compose 文件通过 `ZPAN_DOWNLOADER_STREAM_LISTEN_PORT`（`downloader.stream.listen_port`，默认 `6882`）同时发布其 TCP 和 UDP 端口，该变量同时决定宿主机端口和引擎的监听端口。同样请保持它可从互联网访问，让冷门种子也能收到入站连接；同一主机上的多个下载器需要设置不同的值。
- **下载引擎：** 镜像只内置 aria2，`ZPAN_DOWNLOADER_ENGINE=auto` 会启动它。要使用 qBittorrent，请自行运行并设置 `ZPAN_DOWNLOADER_ENGINE=qbittorrent` 与 `ZPAN_DOWNLOADER_QBITTORRENT_URL`，再提供 `ZPAN_DOWNLOADER_QBITTORRENT_USERNAME`/`ZPAN_DOWNLOADER_QBITTORRENT_PASSWORD` 或 `ZPAN_DOWNLOADER_QBITTORRENT_API_KEY`。未提供 URL 时会启动失败，因为镜像中没有 `qbittorrent-nox`。
- **Tracker：** 所有引擎（包括内置的流式引擎）都会给每个种子加上一份共享的 tracker 列表，没有 tracker 的磁力链接也能在 DHT 之外找到节点。列表来自 `ZPAN_DOWNLOADER_BT_TRACKER_LIST_URL`（`downloader.bt_tracker_list_url`，默认 `https://cf.trackerslist.com/best.txt`，每行一个 tracker），启动时拉取，之后每 12 小时拉取一次；拉取失败时继续使用上一次拉到的列表，或内置的小列表。如需使用固定列表，把 `ZPAN_DOWNLOADER_BT_TRACKERS`（`downloader.bt_trackers`）设为以逗号或换行分隔的 tracker，此时不再拉取 URL。
- **主机名：** 挂载 `/etc/hostname:/host/etc/hostname:ro`，首次注册时就会使用宿主机名，而不是容器自动生成的名称。
- **停止：** 收到第一个 `SIGTERM` 或 `SIGINT` 后，下载器不再接收新任务；正在下载的任务会被标记为中断，下次启动时恢复。进行中的上传有 `ZPAN_DOWNLOADER_SHUTDOWN_TIMEOUT`（默认 `5m`）时间完成，超时后下次启动会从本地文件重新上传。第二次信号会立即停止。容器运行时必须等待比它更长的时间：Compose 文件设置了 `stop_grace_period: 6m`，`docker run` 使用 `--stop-timeout 360`，systemd 使用 `TimeoutStopSec=6min`。

## 独立主机名的 WebDAV

要让 WebDAV 位于独立主机名的根路径，先在管理设置中启用 WebDAV 并设置站点公开 URL，再把 `dav.<公开主机名>` 路由到 ZPan，并在内部为每个路径加上 `/dav` 前缀。完整的代理约定见 [WebDAV 域名](/zh-cn/docs/site-management/webdav-domain/)。

## 授权与流量同步

Docker 容器是常驻的 Node.js 进程，每 6 小时一次的授权刷新和每 10 分钟一次的流量同步由内置定时器执行，无需外部 Cron。如果想自行触发（例如套餐变更后立即刷新），设置 `REFRESH_CRON_SECRET`，再携带 `Authorization: Bearer <REFRESH_CRON_SECRET>` 调用 `POST /api/internal/licensing/refresh-runs` 与 `POST /api/internal/traffic-sync-runs`。未设置该变量时两者都返回 `401`。

## 手动执行 Turso 迁移

迁移通常在启动时自动执行。如需自行运行：

```sh
TURSO_DATABASE_URL=libsql://your-db.turso.io \
TURSO_AUTH_TOKEN=your-token \
pnpm db:migrate:node
```

远程 URL 必须提供 `TURSO_AUTH_TOKEN`，只有本地 `file:` libSQL URL 可以省略。使用 `turso db tokens create your-db-name` 或在 [Turso 控制台](https://app.turso.tech) 创建 Token。

## 备份与升级

升级前先备份数据库：

```sh
docker compose stop zpan
docker run --rm -v zpan_zpan-data:/data -v "$PWD":/backup alpine \
  cp /data/zpan.db /backup/zpan.db.backup
docker compose start zpan
```

然后拉取并重新创建容器：

```sh
docker compose pull
docker compose up -d
docker compose logs --tail=100 zpan
```

生产环境建议固定到具体 Release Tag，而不是长期使用 `latest`。

## 常见问题

- **容器启动后立即退出**：检查 `BETTER_AUTH_SECRET` 是否已经设置。
- **后台正常，但上传失败**：查看浏览器控制台并检查 Bucket CORS，问题通常发生在浏览器与 S3 之间。
- **OAuth 回调到了错误地址**：确认 `BETTER_AUTH_URL`、Public URL、代理域名与 OAuth Callback 完全一致。
- **重建容器后数据消失**：确认原有 Volume 仍然存在，并挂载到了 `/data`。
