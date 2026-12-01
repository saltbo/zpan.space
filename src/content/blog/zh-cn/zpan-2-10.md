---
title: "ZPan 2.10：电影、剧集、Torrents 与顶栏搜索"
description: "ZPan 2.10 把下载内容变成带电影和剧集页面的媒体库，新增全站共享的 Torrents、秒传和通过 StremThru 在 Stremio 中播放，为 Pro 站点提供更丰富的白标选项，并加入顶栏搜索。"
publishedAt: 2026-12-01
locale: zh-cn
tags: [发布, v2.10]
---

ZPan 2.10 围绕"下载什么、看什么"展开。下载到媒体库文件夹里的内容会整理成电影和剧集页面；同一个 Torrent 在整个实例里只存一份，再次添加即可秒传；Stremio 还能通过 StremThru 边下边播。Pro 站点可以更细地定制外观，所有登录后的页面顶栏都有了搜索。

这也是 ZPan 新发版节奏下的第一个版本：每月 1 日发布一个小版本，修复每周以补丁版本发布。托管服务始终运行最新代码，这个日历决定的是自部署实例何时拿到更新。

## 电影与剧集

下载器会把下载内容到 TMDB 刮削，并把结果写在文件旁边，媒体库文件夹因此会出现**电影**和**剧集**页面，带海报、背景图、季和集。刮削从服务端挪到了下载器里，媒体库不再需要在 Worker 上跑后台任务。

- 编辑者可以纠正或清除匹配错的电影、剧集。
- 视频可以直接在浏览器里播放，包括 MKV，支持外挂和内嵌字幕；AC-3、E-AC-3 和 DTS 音轨在浏览器中解码；任何视频都可以交给外部播放器。
- 每个媒体库会发布一份 `library.json` 索引（JSON Feed），列出其中的视频、TMDB id 和外挂字幕，供其他播放器读取。
- 把已刮削的视频移到另一个空间，元数据会一起带过去。

## Torrents

同一个 Torrent 在整个实例里只按 info hash 存一份，任何空间添加它，都从这一份取用。

- **秒传：**添加实例里已有的 Torrent，校验分块后立即完成。
- **Torrents 页面：**每个空间可以看到自己的 Torrents 及其状态；管理员可以列出、清理 Torrents，并设置保留时长和容量。
- **通过 StremThru 在 Stremio 播放：**ZPan 提供 StremThru Store API，MediaFusion 等 Stremio 插件可以把你的实例当作存储使用。借助下载器内置的流式引擎，Torrent 还在下载时就能播放。使用 MediaFusion 时，请不要选择它的 Backend Store。
- 下载完成的 Torrent 会继续在下载器使用的 qBittorrent 或 Aria2 里做种。

## 下载器

- 下载器与服务端保持一条休眠的长连接，有任务时被唤醒，不再每隔几秒轮询，进度也通过这条连接上报。
- 重启时会先等待进行中的上传完成：收到 `SIGTERM` 后给正在上传的任务一段有限的宽限时间，不会把几个 GB 的上传中途取消。
- Tracker 列表可以配置（`downloader.bt_trackers`，或从 `downloader.bt_tracker_list_url` 拉取），流式引擎在任务详情里展示的信息也和其他引擎一样完整。
- 取消任务会删除它已经上传的文件，上传失败也不会再留下残缺文件。

## 更丰富的白标（Pro）

除了颜色，Pro 和 Business 站点现在还可以选择圆角、按钮形状、阴影层次，以及登录页的背景和站点名样式。每个选项的默认值都与原来的外观一致。登录、注册和密码相关页面统一为带站点 Logo 的卡片布局，所有未登录页面都能切换语言和主题。

## 查找与整理文件

- **顶栏搜索：**点击顶栏搜索框或按 ⌘K / Ctrl+K，可以在当前空间的任意位置查找文件和文件夹，也能搜索你的团队和设置页面；选中文件会打开它所在的文件夹并选中它。
- **复制到文件夹：**复制时可以选择目标位置，单个条目的菜单和批量选择都支持。
- 各个列表的搜索、筛选、页码和选中项都会保存在 URL 中，刷新或分享链接时视图不变。
- 从回收站恢复文件夹时，不会再把之前单独删除的子项一起恢复。

## 管理与提示信息

- 邀请码移到"管理后台 → 设置"中管理；站点邀请在"管理后台 → 用户"里有单独的标签页，与发送邀请的表单分开。
- 管理后台的表格提供上一页、下一页和每页条数；面向用户的列表在滚动时自动加载更多。
- 错误提示改为面向用户的说明，并使用请求的语言；表单被拒绝时，提示显示在对应字段下方。
- 默认主题下的主要按钮和危险操作按钮达到 WCAG AA 对比度。

## 升级须知

- **Docker 镜像不再内置 qBittorrent。**Aria2 仍是内置的 BitTorrent 引擎。如需继续使用 qBittorrent，请自行部署，并用 `ZPAN_DOWNLOADER_ENGINE=qbittorrent` 和 `ZPAN_DOWNLOADER_QBITTORRENT_URL` 让下载器连接它。
- **GeoIP 精度降为国家级。**内置数据库从城市级换成国家级，镜像因此小了很多；国家以下的地区信息不再上报。
- **Compose 文件会同时开放流式端口**（`6882`）和 BitTorrent 端口，`ZPAN_DOWNLOADER_BT_LISTEN_PORT` 现在同时设置 BitTorrent 映射的两端；未设置时仍读取 `ZPAN_BT_PORT`。如果你维护自己的 compose 文件，请把这些改动同步进去。
- **把下载器升级到 2.10** 才能使用 Torrents 和边下边播。

## 如何升级

先按[升级 ZPan](/zh-cn/docs/operations/upgrading/) 做好备份。新版本启动时会自动执行数据库迁移。

- **Docker：**把镜像改为 `ghcr.io/saltbo/zpan:2.10.0`（下载器用 `ghcr.io/saltbo/zpan:2.10.0-cli`），然后运行 `docker compose pull && docker compose up -d`。
- **Cloudflare Workers：**同步你的 fork，运行 **Actions → Deploy to Cloudflare Workers**；不选版本时会部署 2.10.0。这次部署会新增 `DOWNLOAD_HUB` Durable Object。

完整变更见 [v2.10.0 发布说明](https://github.com/saltbo/zpan/releases/tag/v2.10.0)。
