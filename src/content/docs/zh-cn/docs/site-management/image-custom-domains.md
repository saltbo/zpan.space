---
title: 图床自定义域名
description: 让团队空间用自己的域名提供图床图片，支持 Cloudflare for SaaS 与自管代理。
---

图床自定义域名允许工作区用自己拥有的域名（例如 `img.example.com`）提供已托管的图片。该功能需要 ZPan Pro 或 Business 授权。站点管理员选择并测试一个实例级的服务商；只有服务商显示 **Ready** 之后，工作区所有者才能绑定域名。

在 **管理控制台 → 设置 → 图床自定义域名** 中配置，并根据实例的部署方式选择服务商：

| 服务商 | 适用场景 |
| --- | --- |
| Cloudflare for SaaS，Worker 模式 | ZPan 以 Cloudflare Worker 运行 |
| Cloudflare for SaaS，外部源站模式 | ZPan 运行在 Docker、Node.js 或其他运行时，并希望由 Cloudflare 签发客户证书 |
| 自管 | DNS 和 TLS 终止于你自己的反向代理或基础设施 |

## Cloudflare for SaaS

配置 ZPan 之前，站点管理员需要：

1. 添加一个负责 SaaS 配置的 Cloudflare Zone，建议使用专用 Zone。
2. 如果该 Zone 从未启用过，先启用 Cloudflare for SaaS（Custom Hostnames）。
3. 通过 ZPan 设置抽屉里的预填链接创建限定单个 Zone 的 API Token。

这是运行时使用的服务商 Token，不同于 GitHub Actions 与 Wrangler 部署 ZPan 时使用的 `CLOUDFLARE_API_TOKEN`。部署 Token 管理 Worker、D1、KV 和 R2；服务商 Token 由 ZPan 保存，用来管理所选 Zone 的 DNS 记录、Fallback Origin 和 Custom Hostnames。请把两者分开。

### Worker 模式

ZPan 部署为 Cloudflare Worker 时选择此模式。

1. 打开设置抽屉中的预填 API Token 链接，并把 Token 限定到本实例使用的 Zone。
2. 填写 Token、Zone ID、已部署的 Worker 名称，以及该 Zone 内的 CNAME 目标。
3. 保存，然后选择 **Set up and test**。

Token 需要 Zone Read，以及 DNS、SSL and Certificates、Zone Transform Rules 和 Workers Routes 的 Edit 权限。ZPan 用它创建或复用已代理的 CNAME 目标和 Fallback Origin，安装一条受管的 URL 改写规则，并且只把 `*/ih/*` 路由到该 Worker。改写规则会在内部加上 `/ih`，因此客户看到的图片 URL 保持简洁，无关流量也不会触发 Worker。

### 外部源站模式

ZPan 不由 Worker 提供服务（例如 Docker 或 Node.js）时选择此模式。不需要 Worker 名称，也不需要 Workers Routes 权限。

1. 让 ZPan 通过 HTTPS 暴露在 SaaS Zone 内的某个主机名下，例如 `origin.saas.example.com`。
2. 在 Cloudflare DNS 中为该主机名创建开启代理的 `A`、`AAAA` 或 `CNAME` 记录。反向代理或应用必须接受原始 `Host` 为工作区自定义图片域名的请求，因此要保留传入的 `Host`。
3. 在 ZPan 中选择 **Cloudflare for SaaS** 和 **External origin**，填写服务商 Token、Zone ID、源站主机名，以及同一 Zone 内的 CNAME 目标。
4. 保存，然后选择 **Set up and test**。

该 Token 需要 Zone Read，以及 DNS 和 SSL and Certificates 的 Edit 权限。ZPan 会校验已代理的源站记录，把它设为 Cloudflare for SaaS 的 Fallback Origin，创建或校验已代理的 CNAME 目标，并在创建每个 Custom Hostname 时通过 `custom_origin_server` 指定源站。它不会创建 Worker 路由，也不会创建 URL 改写规则。

两种模式下，绑定域名时 ZPan 都会创建对应的 Cloudflare Custom Hostname、刷新 DNS 与 TLS 状态，并在解除绑定时删除它。工作区所有者仍需在该域名的权威 DNS 服务商处创建界面显示的 CNAME。随后由 Cloudflare 验证主机名并签发证书，DNS 生效后可能还需要一些时间。

## 自管

当 DNS 和 TLS 终止于 ZPan 实例本身或你管理的基础设施时使用，适合没有 Cloudflare 的 Node.js 与 Docker 部署。

1. 在 ZPan 前放置反向代理，由它获取证书并把原始客户 `Host` 转发给 ZPan。使用 Caddy 时，把 `img.example.com` 和上游地址换成你自己的，Caddy 会自动获取 Let's Encrypt 证书：

   ```caddy
   img.example.com {
     reverse_proxy 127.0.0.1:8222
   }
   ```

2. 把域名指向服务器，例如 `img.example.com.  A  <你的服务器 IP>`。
3. 在 **图床自定义域名** 中选择 **Self-managed**，填写工作区所有者需要创建的 `CNAME`、`A` 或 `AAAA` 记录，然后保存并测试。

工作区所有者随后在图床设置中填写域名。每个绑定都会得到唯一的 HTTP 挑战路径。DNS 生效后，通过自定义域名请求该路径即可证明请求到达了正确的 ZPan 实例，ZPan 随后为该域名启用图片路由。

## 变更、降级与排错

更改或停用服务商会使所有现有绑定失效。重新启用或切换服务商需要再次成功测试，这会在所选服务商下重新配置全部现有域名。

如果授权降到 Pro 以下，已有图片 URL 仍可访问，但管理员不能更改或重新测试服务商，工作区所有者也不能添加或替换域名；现有绑定仍可删除。

如果绑定一直无法通过验证，请检查 DNS 是否指向你配置的目标、代理是否转发了原始 `Host`，以及服务商测试是否仍然通过。工作区侧的用法见[图床](/zh-cn/docs/user-guide/image-hosting/)，版本差异见[授权管理](/zh-cn/docs/site-management/licensing/)。
