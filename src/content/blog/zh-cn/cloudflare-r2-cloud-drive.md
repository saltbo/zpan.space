---
title: "如何把 Cloudflare R2 变成一套自托管云盘"
description: "使用 ZPan 为 Cloudflare R2 增加文件管理、安全分享、WebDAV 和图床的架构说明与部署步骤。"
publishedAt: 2026-07-24
updatedAt: 2026-07-24
locale: zh-cn
tags: [教程, Cloudflare R2, 自托管]
---

Cloudflare R2 是 S3 兼容对象存储，并不是面向普通用户的云盘。要让个人或团队真正使用 R2，还需要账号、权限、文件夹、分享、元数据和签名操作。ZPan 提供这一控制面，上传与下载则在浏览器和 R2 之间直接完成。

## 推荐架构

一套 Cloudflare 原生的 ZPan 部署主要包含四部分：

1. **Workers** 运行 ZPan 应用和 API。
2. **D1** 保存账号、权限、文件元数据、团队和任务。
3. **Queues** 承担不适合阻塞浏览器请求的后台工作。
4. **R2** 保存真正的文件内容。

ZPan 不会让每个文件都经过 Worker 中转。验证用户和操作权限后，它会返回有时效的预签名 URL，浏览器再直接与 R2 传输文件。应用是控制面，R2 是数据面。

也可以把 ZPan 部署在 Docker、Lambda、Vercel 等其他平台，同时继续使用 R2。Workers 是一种选择，不是使用 R2 的前提。

## 1. 先确定正式域名

在配置认证和存储之前确定最终 HTTPS 地址，例如 `https://files.example.com`。登录回调、分享链接、图片地址、WebDAV 和 Bucket CORS 都依赖这个 Origin。

[部署前准备](/zh-cn/docs/getting-started/prerequisites/)列出了域名、Secret、数据库和对象存储需要提前做出的决定。

## 2. 部署 ZPan 到 Cloudflare

Fork ZPan 仓库，准备 GitHub Secrets，然后运行受支持的部署工作流。工作流会创建所需 Cloudflare 资源，并部署彼此兼容的应用版本。

建议始终使用维护中的 [Cloudflare Workers 部署指南](/zh-cn/docs/deployment/cloudflare/)，不要从旧文章复制资源名称或命令。

## 3. 连接 R2 Bucket

进入 ZPan 管理控制台，使用 R2 的 S3 Endpoint、Bucket、Region 和凭据添加存储后端。凭据只保存在服务端，并且只授予 ZPan 真正需要的对象操作。

当前字段和策略要求请参考[对象存储配置](/zh-cn/docs/site-management/storage/)与[最小对象存储权限](/zh-cn/docs/reference/object-storage-permissions/)。

## 4. 配置浏览器 CORS

浏览器直传意味着页面来自 ZPan 域名，而文件请求发送到 R2 域名。因此 Bucket 必须允许准确的生产 Origin，以及上传所需的 Method 和 Header。

不要长期使用宽泛的通配策略绕过问题。应配置最终域名，部署后从该域名完成真实测试。管理后台的存储测试成功，并不能证明浏览器 CORS 正确。

## 5. 验证完整文件链路

使用普通用户完成以下操作：

- 上传一个足以观察传输过程的文件；
- 预览或下载；
- 创建带访问限制的分享；
- 删除并从回收站恢复；
- 确认 R2 中存在对应 Object；
- 确认 Worker 没有成为文件流量中转。

基础链路稳定后，再按需要启用 [WebDAV](/zh-cn/webdav-cloud-drive/)、[图床](/zh-cn/image-hosting/)、团队空间或远程下载。

## 常见错误

- 把 Cloudflare 控制台地址当作 R2 S3 Endpoint。
- 为预览地址配置 CORS，而不是正式域名。
- 把 R2 API Token 交给普通用户。
- 日常部署时随意更换认证 Secret。
- 只验证“部署成功”，没有验证上传、分享和恢复。

最终得到的不只是一个 Bucket 网页界面，而是一套以 R2 为可迁移对象存储的完整云盘控制面。
