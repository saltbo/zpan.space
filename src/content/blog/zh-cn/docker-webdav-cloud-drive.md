---
title: "如何用 Docker 搭建一套自托管 WebDAV 云盘"
description: "使用 Docker 部署 ZPan、连接 S3 兼容存储、配置 HTTPS，并通过 WebDAV 客户端访问文件。"
publishedAt: 2026-07-24
updatedAt: 2026-07-24
locale: zh-cn
tags: [教程, Docker, WebDAV]
---

搭建可靠的自托管 WebDAV 云盘，需要把三件事分开处理：用 Docker 运行应用，把文件内容保存在 S3 兼容存储中，再通过一个稳定 HTTPS 域名提供网页和 WebDAV 访问。ZPan 负责连接这些部分，同时不向桌面客户端暴露对象存储凭据。

## 需要准备什么

生产部署需要：

- 可以运行 Docker Engine 与 Compose 的 Linux 主机或 NAS；
- 稳定域名；
- Caddy、Traefik 或 Nginx 等 HTTPS 反向代理；
- SQLite 或 Turso 数据库；
- R2、S3、B2、MinIO 或 RustFS 等 S3 兼容存储；
- 长期保持稳定的认证 Secret。

只想本地体验时，可以使用[快速开始](/zh-cn/docs/getting-started/quick-start/)同时运行 ZPan 与本地对象存储。生产环境应使用完整的 [Docker 部署文档](/zh-cn/docs/deployment/docker/)。

## 1. 运行应用

启动受支持的 ZPan 容器，并为应用数据配置持久化 Volume。日常重启和升级时，数据库与认证 Secret 必须保持稳定。

不要直接把未加密的容器端口作为生产登录地址。应在前面配置 HTTPS 反向代理，并确保 ZPan Public URL 与外部真实 Origin 完全一致。

## 2. 连接对象存储

在管理控制台添加存储后端，配置 Endpoint、Bucket、Region、凭据和 CORS。ZPan 在数据库中保存文件元数据，普通浏览器文件传输则通过预签名 URL 直连对象存储。

[对象存储指南](/zh-cn/docs/site-management/storage/)提供了完整验证顺序。不要只做管理员存储测试，还要用普通用户完成一次上传与下载。

## 3. 正确发布 WebDAV

标准 WebDAV 地址是：

```text
https://files.example.com/dav/
```

反向代理必须转发 WebDAV Method、请求 Body，以及 `Destination`、`Depth`、`If`、`Overwrite`、`Lock-Token` 等 Header。只支持普通 GET 请求的代理配置，可能在移动、写入或锁定文件时失败。

## 4. 创建设备独立凭据

为每个 WebDAV 客户端创建独立 App Password，不要重复使用主账号密码。笔记本或第三方应用出现风险时，只需撤销对应凭据。

当前连接方式请参考 [WebDAV 客户端指南](/zh-cn/docs/user-guide/webdav/)。

## 5. 测试真正依赖的操作

至少连接一个真实客户端并测试：

- 列出包含大量文件的目录；
- 上传与下载；
- 创建和重命名文件夹；
- 移动与删除文件；
- 覆盖已经存在的文件；
- 撤销凭据后的重新连接行为。

WebDAV 是远程文件访问协议，不等同于完整的离线同步系统。缓存、冲突和离线行为由具体客户端决定。

## 上线后的运维检查

数据库和对象存储需要作为同一个逻辑系统备份。前端、API、数据库 Schema 与下载节点应保持版本兼容。升级前确认回滚点，升级后重新测试登录、上传、WebDAV 和分享。

[安全加固](/zh-cn/docs/operations/security/)和[备份与恢复](/zh-cn/docs/operations/backup-and-restore/)覆盖了本地演示不需要、生产环境必须考虑的控制项。
