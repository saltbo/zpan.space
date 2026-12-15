---
title: 下载器
description: 部署、授权、监控和退役 ZPan 远程下载节点。
---

下载器把长时间网络任务和临时磁盘工作移出 ZPan Web 进程。ZPan 调度任务，已授权节点获取内容、上报进度，并把完成文件导入对象存储。

![ZPan 英文版下载节点管理页面](/images/docs/admin-downloaders.png)

## 部署独立节点

官方 Docker Compose 已包含下载器，也可以在其他主机运行独立节点：

```sh
mkdir zpan-downloader && cd zpan-downloader
curl -O https://raw.githubusercontent.com/saltbo/zpan/main/deploy/docker-compose.downloader.yml
ZPAN_SERVER_URL=https://files.example.com docker compose up -d
docker compose logs -f downloader
```

`ZPAN_SERVER_URL` 必须是节点能够访问的主站 HTTPS 地址，并应保存到部署目录的 `.env`。节点 Token、任务、临时下载和保种缓存位于持久化数据卷。

`ZPAN_DOWNLOADER_SEED_CACHE_LIMIT` 控制可清理的保种数据，不是硬磁盘配额。应独立监控主机存储；需要有效 BitTorrent 连通性时开放配置的 TCP/UDP 端口。

下面的配置可以写在节点 `config.yaml` 的 `downloader:` 下，也可以用环境变量设置：在配置项前加 `ZPAN_`，把点换成下划线并全部大写，例如 `downloader.scrape.enabled` 对应 `ZPAN_DOWNLOADER_SCRAPE_ENABLED`。

### 使用 Homebrew 安装

ZPan 版本发布到 Homebrew tap 后，可以在 macOS 或 Linux（Intel 或 ARM）上安装独立的 `zpan` 命令行工具：

```sh
brew install saltbo/tap/zpan
zpan --version
```

## 媒体刮削

开启刮削后，下载器会在保存文件的机器上把每个完成的下载与 TMDB 匹配，然后把电影上传为 `Title (Year)/`、把剧集上传为 `Show (Year)/Season NN/`，并在视频旁放置 Kodi 和 Jellyfin 使用的 `.nfo`、海报和背景图。刮削过的内容会出现在[电影与电视剧](/zh-cn/docs/user-guide/movies-and-shows/)页面。刮削默认关闭，开启后作用于该节点运行的所有任务；不含视频的任务不受影响。

```yaml
downloader:
  scrape:
    enabled: true
    tmdb_token: "<TMDB API Read Access Token>"
    language: "zh-CN"
    # tmdb_api_url: "https://api.themoviedb.org/3"
    # tmdb_image_url: "https://image.tmdb.org/t/p"
```

使用 Docker 时可以设置 `ZPAN_DOWNLOADER_SCRAPE_ENABLED=true`、`ZPAN_DOWNLOADER_SCRAPE_TMDB_TOKEN` 和 `ZPAN_DOWNLOADER_SCRAPE_LANGUAGE`。

- **Token**：使用 TMDB API Read Access Token（v4），不是旧版 API Key。开启刮削但没有 Token 时，下载器会在启动时退出。ZPan 服务端不保存这个 Token。
- **语言**：TMDB 语言标签，例如 `en-US` 或 `zh-CN`，默认 `en-US`。片名、简介和 `.nfo` 文件都使用该语言。搜索时先用该语言，再用英文。
- **网络**：节点无法访问 `api.themoviedb.org` 或 `image.tmdb.org` 时，把 `tmdb_api_url` 和 `tmdb_image_url` 指向镜像，或设置标准的 `HTTPS_PROXY` 变量。
- **匹配**：优先使用下载内容中带 TMDB ID 的 `.nfo`，其次是任务上的 `tmdb:` 或 `imdb:` 标签，最后按解析出的片名和年份搜索。搜索结果必须片名接近、续集编号相同、年份相差不超过一年。不带年份的名称只会匹配明显占主导的知名电影。
- **回退**：没有匹配结果、任务包含多部电影或多部剧的剧集，或 TMDB 出错时，下载会像以前一样不刮削直接上传，任务照常完成，任务动态中会显示刮削失败。
- **本地文件**：刮削不会重命名或新增本地下载目录中的文件，不影响保种。

## 种子与流式播放

当前版本的下载器会上报每个种子的元数据，服务端据此只存一份并支持闪传，见[种子管理](/zh-cn/docs/site-management/torrents/)。外部 qBittorrent 需要 Web API 2.8.14 或更高版本。

Stremio 插件通过 [StremThru](/zh-cn/docs/user-guide/stremthru/) 添加的种子，在下载器内置的流式引擎上运行，播放器不必等下载完成就能开始播放。远程下载仍使用配置的引擎。

| 配置项 | 环境变量 | 默认值 |
| --- | --- | --- |
| `downloader.stream.enabled` | `ZPAN_DOWNLOADER_STREAM_ENABLED` | `true` |
| `downloader.stream.listen_port` | `ZPAN_DOWNLOADER_STREAM_LISTEN_PORT` | `6882` |
| `downloader.stream.download_limit` | `ZPAN_DOWNLOADER_STREAM_DOWNLOAD_LIMIT` | 不限 |
| `downloader.stream.upload_limit` | `ZPAN_DOWNLOADER_STREAM_UPLOAD_LIMIT` | 不限 |

配置引擎的限速对流式引擎不生效。官方 Compose 文件同时发布 BitTorrent 端口和流式端口，各自包括 TCP 和 UDP。流式端口用 `ZPAN_DOWNLOADER_STREAM_LISTEN_PORT`（默认 `6882`）修改，它同时决定宿主机端口和引擎的监听端口；请保持该端口可访问，让流式引擎能收到入站连接。开启保种时，StremThru 种子下载完成后会交给已配置的 qBittorrent 或 Aria2，在保种限制内继续保种。Aria2 会校验磁盘上已有的文件，不会重新下载。两者都没有配置的下载器会保留文件，但不保种。

所有引擎都会给每个种子添加 Tracker 列表。默认从 `https://cf.trackerslist.com/best.txt` 获取，每 12 小时刷新一次。设置 `ZPAN_DOWNLOADER_BT_TRACKER_LIST_URL` 可改用其他列表；设置 `ZPAN_DOWNLOADER_BT_TRACKERS`（用逗号或换行分隔）可直接替换它。

## 设备授权

首次启动时，打开节点日志显示的验证地址，以站点管理员登录，对照 Device Code 和节点信息，只批准正在安装的节点。Code 很快过期，过期后重新开始流程。

每台节点必须有独立身份和数据卷。不要把授权 Token 写进镜像，也不要复制一台节点的数据卷来创建另一台。

## 监控节点与任务

在 **管理控制台 → 下载器** 查看心跳、版本、能力、负载和最近错误。健康节点还需要足够的临时磁盘、内存、出站网络和目标空间配额。

任务长期排队时，确认有已授权、在线、支持该来源且有空闲能力的节点。重试前同时阅读任务错误和节点日志。用户管理自己的任务，管理员管理节点可用性和容量。

## 退役与撤销

撤销前先停止新任务，按策略完成或取消现有任务，并保留需要的 Seed 数据。随后在管理控制台撤销节点，再从旧主机删除数据卷和 Secret。

撤销只能阻止未来轮询，无法清理丢失的主机。下载节点应与主站版本兼容，发布说明要求时一并升级。
