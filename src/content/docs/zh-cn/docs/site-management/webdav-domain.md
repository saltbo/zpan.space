---
title: WebDAV 域名
description: 用 dav.files.example.com 这样的独立主机名提供 WebDAV，并验证代理改写。
---

启用 WebDAV 后，ZPan 在内部通过 `/dav` 提供服务，`https://files.example.com/dav/` 始终可用。你也可以让 WebDAV 位于独立主机名的根路径，部分客户端在这种方式下表现更好。本页介绍该配置；用户侧用法见[使用 WebDAV](/zh-cn/docs/user-guide/webdav/)。

## 主机名如何确定

默认情况下，ZPan 会在 **管理控制台 → 设置 → 公开 URL** 的主机名前加上 `dav.` 作为独立主机名，例如 `https://files.example.com` 对应 `https://dav.files.example.com/`。如需使用其他主机名，在 **设置 → WebDAV → 域名** 中填写；值必须是不含协议、端口和路径的纯主机名。无论哪种方式，原来的 `/dav/` 端点都保持可用。

在这个确切的 Origin 通过验证之前，公开的 `configz` 文档和面向用户的 WebDAV 设置页仍会公布 `/dav/` 地址。验证状态显示在 **设置 → WebDAV** 中。修改公开 URL 会自动使之前的验证失效。

## Cloudflare Workers

把站点主主机名绑定为 Worker Custom Domain，并把同一个 Origin 设为公开 URL。部署 Token 还需要对该 Zone 具有 `Transform Rules: Edit` 权限（见 [Cloudflare Workers](/zh-cn/docs/deployment/cloudflare/)）。

每次生产部署时，工作流会找到 `zpan` Worker 上的主 Custom Domain，推导出对应的 `dav.` 主机名，创建仅按主机名匹配的 Transform Rule，把推导出的主机名绑定为另一个 Worker Custom Domain，并验证 WebDAV 认证质询。随后 ZPan 记录已验证的 Origin 以便对外公布。ZPan 自己的规则使用 `zpan_webdav_` 引用前缀，不会替换或删除无关规则。

- Worker 没有主 Custom Domain 时，会跳过独立主机名，`/dav/` 仍然可用。
- 存在多个候选主 Custom Domain 时，部署会失败，而不是随意选择一个。
- 如果在管理设置中指定了自定义主机名，需要自行添加该 Worker Custom Domain，以及从其根路径到 `/dav` 的等价改写规则。工作流只自动处理推导出的 `dav.` 主机名。
- 静态资源的 `run_worker_first` 列表不会被放宽。主主机名上的普通应用资源仍然绕过 Worker，而发往 DAV 主机名的请求会在 Worker 调度之前被改写到 `/dav`。

## Docker 与其他反向代理

把主 Origin 设为公开 URL。假设它是 `https://files.example.com`，请配置 ZPan 前面的代理来服务 `dav.files.example.com`（或自定义的 WebDAV 域名），并且：

1. 把独立主机名路由到 ZPan。
2. 在内部为每个请求路径加上 `/dav` 前缀，且不要返回重定向。
3. 保留原始 `Host`、HTTP Method、查询参数、Body，以及 `Destination`、`If`、`Depth`、`Overwrite`、`Lock-Token` 等 WebDAV Header。

例如，外部对 `/Workspace/file.txt` 的请求必须以 `/dav/Workspace/file.txt` 到达 ZPan，同时请求主机名仍为 `dav.files.example.com`。ZPan 随后会输出 `/Workspace/file.txt` 这样的根相对资源地址。

DNS 和代理就绪后，打开 **设置 → WebDAV** 并选择 **验证域名**。服务器会发送一个未认证的 `OPTIONS` 请求，只有收到 ZPan 的 WebDAV 认证质询才会接受该域名。无论 Docker、Lambda、Vercel、Netlify、Azure、Cloud Run 还是其他部署，验证方式都相同，但它不会替你配置代理。

没有独立主机名时，客户端仍可使用 `https://your-zpan.example/dav/`。
