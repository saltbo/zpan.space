---
title: Netlify
description: 使用 Netlify Functions、Turso 与浏览器直传 S3 部署 ZPan。
sidebar:
  order: 5
---

如果团队已经使用 Netlify 的 CDN、部署预览与 Functions，ZPan 可以直接进入现有工作流。静态界面由 CDN 提供，API 运行在 Netlify Function 中；Turso 持久化业务元数据，独立的 S3 兼容 Bucket 保存文件。

## 准备 Netlify 与 Turso

Fork [saltbo/zpan](https://github.com/saltbo/zpan)，创建 Netlify Site 与 Turso 数据库。在 **Site configuration → General** 复制 Site ID，并为部署工作流创建 Personal Access Token。

官方 `netlify.toml` 已经把 API 请求转发到 ZPan Function，并把迁移文件包含在 Function Bundle 中。请直接使用仓库配置，不要在 Dashboard 中重复创建路由。

Netlify 站点只需创建一次，可在控制台（**Add new site → Deploy manually**）或使用 CLI：

```sh
pnpm add --global netlify-cli
netlify login
netlify sites:create --name my-zpan
```

Personal Access Token 在 [User settings → Applications](https://app.netlify.com/user/applications) 创建。Turso 数据库可在其[控制台](https://app.turso.tech)创建，也可使用 `turso db create zpan`、`turso db show zpan --url` 和 `turso db tokens create zpan`。

## 配置 GitHub Secrets

添加以下 Repository Secrets：

| Secret | 必填 | 用途 |
| --- | --- | --- |
| `NETLIFY_AUTH_TOKEN` | 是 | 授权部署 |
| `NETLIFY_SITE_ID` | 是 | 选择 Netlify Site |
| `TURSO_DATABASE_URL` | 是 | 持久化 libSQL 数据库地址 |
| `TURSO_AUTH_TOKEN` | 是 | 数据库认证 |
| `BETTER_AUTH_SECRET` | 否 | 稳定的会话签名密钥 |

未填写 `BETTER_AUTH_SECRET` 时，工作流会自动生成并保存；升级时保持不变。

运行时变量必须包含 **Functions** Scope。Netlify 明确说明，写在 `netlify.toml` 中的值不会自动提供给 Function，所以 Secret 应通过 Dashboard 或 CLI 保存。参考 [Netlify 环境变量文档](https://docs.netlify.com/build/functions/environment-variables/)。

## 部署

打开 **Actions → Deploy to Netlify → Run workflow**。工作流会选择正式 Release，把必要环境变量写入 Netlify，执行 Turso 迁移、构建并发布站点。

验证部署地址：

```sh
curl https://your-site.netlify.app/api/health
```

新数据库中注册的第一个账号会成为管理员。

## 配置正式 Origin

在 **Domain management** 中添加自定义域名，然后为 Functions Scope 添加或更新：

```dotenv
BETTER_AUTH_URL=https://files.example.com
TRUSTED_ORIGINS=https://files.example.com
REFRESH_CRON_SECRET=替换为随机密钥
```

修改后触发一次新部署。在 **管理控制台 → 设置 → 站点标识** 中设置同一个地址，并同步更新 OAuth Callback。

## 配置 S3 兼容存储

Netlify 的部署存储不是 ZPan 对象存储。进入 **管理控制台 → 存储** 添加 Bucket；Endpoint 必须能被浏览器访问，CORS 必须允许最终生产 Origin。

文件通过预签名 URL 在浏览器与 S3 之间直传，不经过 Netlify Function。参考[对象存储配置](/zh-cn/docs/site-management/storage/)，并在域名变化后重新运行连接测试。

## 配置定时任务

ZPan 每 6 小时刷新一次授权证书，每 10 分钟同步一次计量流量。先用 `openssl rand -hex 32` 生成密钥，再以 Functions 作用域设置：

```sh
netlify env:set REFRESH_CRON_SECRET <your-secret> --context production
```

重新部署后，通过 [Netlify Scheduled Function](https://docs.netlify.com/functions/scheduled-functions/) 或 cron-job.org 等外部 Cron 服务调用下面的 Endpoint：

| 周期 | 请求 |
| --- | --- |
| 每 6 小时 | `POST /api/internal/licensing/refresh-runs` |
| 每 10 分钟 | `POST /api/internal/traffic-sync-runs` |

每个请求都要携带 `Authorization: Bearer <REFRESH_CRON_SECRET>`。如果部署中没有设置 `REFRESH_CRON_SECRET`，两个 Endpoint 都会返回 `401`。不要把密钥放进 URL 查询参数。

## 手动执行迁移

工作流会自动迁移。如需自行对 Turso 执行：

```sh
TURSO_DATABASE_URL=libsql://your-db.turso.io \
TURSO_AUTH_TOKEN=your-token \
pnpm db:migrate:node
```

## 免费额度

Netlify 免费版每月含 125,000 次函数调用和 100 GB 带宽；Turso 免费版含 9 GB 存储、每月 10 亿行读取和 2,500 万行写入。个人使用超出后可升级到 Netlify Pro 或 Turso Scaler。

## 升级与排错

重新运行工作流即可升级。迁移前备份 Turso，部署后验证登录、上传、分享与两个定时调用。

- 页面正常但 API 失败：检查环境变量是否包含 Functions Scope。
- 认证跳回 Netlify 子域名：统一 `BETTER_AUTH_URL`、Public URL 与 OAuth Callback。
- 只有上传失败：检查 S3 Endpoint 和 CORS。
