---
title: Image custom domains
description: Let workspaces serve hosted images from their own domains with Cloudflare for SaaS or a self-managed proxy.
---

Image custom domains let a workspace serve its hosted images from a domain it owns, such as `img.example.com`. The feature requires a ZPan Pro or Business license. A site administrator selects and tests one instance-wide provider; workspace owners can bind domains only after the provider reports **Ready**.

Configure it under **Admin Console → Settings → Image custom domains**. Choose the provider that matches how your instance is served:

| Provider | Use when |
| --- | --- |
| Cloudflare for SaaS, Worker mode | ZPan runs as a Cloudflare Worker |
| Cloudflare for SaaS, External origin | ZPan runs on Docker, Node.js, or another runtime and you want Cloudflare to issue customer certificates |
| Self-managed | DNS and TLS end at your own reverse proxy or infrastructure |

## Cloudflare for SaaS

Before configuring ZPan, as the site administrator:

1. Add a Cloudflare zone that will own the SaaS configuration. A dedicated zone is recommended.
2. Enable Cloudflare for SaaS (Custom Hostnames) for that zone if it was never enabled.
3. Create the zone-scoped API token from the preconfigured link in the ZPan settings drawer.

This is a runtime provider token, not the `CLOUDFLARE_API_TOKEN` that GitHub Actions and Wrangler use to deploy ZPan. The deployment token manages the Worker, D1, KV, and R2. The provider token is stored by ZPan and manages the chosen zone's DNS records, fallback origin, and Custom Hostnames. Keep them separate.

### Worker mode

Choose this when ZPan is deployed as a Cloudflare Worker.

1. Open the preconfigured API-token link in the settings drawer and restrict the token to the zone used by this instance.
2. Enter the token, zone ID, deployed Worker name, and a CNAME target inside that zone.
3. Save, then select **Set up and test**.

The token needs Zone Read plus DNS, SSL and Certificates, Zone Transform Rules, and Workers Routes Edit. ZPan uses it to create or reuse the proxied CNAME target and fallback origin, install one managed URL rewrite rule, and route only `*/ih/*` to the Worker. The rewrite adds `/ih` internally, so customer image URLs stay clean and unrelated traffic never invokes the Worker.

### External origin mode

Choose this when ZPan is not served by a Worker, for example Docker or Node.js. No Worker name or Workers Routes permission is needed.

1. Expose ZPan over HTTPS at a hostname inside the SaaS zone, for example `origin.saas.example.com`.
2. In Cloudflare DNS, create a proxied `A`, `AAAA`, or `CNAME` record for that hostname. The reverse proxy or application must accept requests whose original `Host` is a workspace's custom image domain, so preserve the incoming `Host`.
3. In ZPan, select **Cloudflare for SaaS** and **External origin**, then enter the provider token, zone ID, origin hostname, and a CNAME target inside the same zone.
4. Save, then select **Set up and test**.

This token needs Zone Read plus DNS and SSL and Certificates Edit. ZPan validates the proxied origin record, sets it as the Cloudflare for SaaS fallback origin, creates or validates a proxied CNAME target, and assigns the origin through `custom_origin_server` on each Custom Hostname. It creates no Worker route and no URL rewrite rule.

In both modes, binding a domain makes ZPan create its Cloudflare Custom Hostname, refresh DNS and TLS status, and delete it when the binding is removed. The workspace owner still has to create the displayed CNAME at the domain's authoritative DNS provider. Cloudflare then validates the hostname and issues the certificate, which can take a while after DNS propagates.

## Self-managed

Use this when DNS and TLS terminate at the ZPan instance or at infrastructure you manage. It suits Node.js and Docker deployments without Cloudflare.

1. Put a reverse proxy in front of ZPan that obtains certificates and forwards the original customer `Host` to ZPan. With Caddy, replace `img.example.com` and the upstream address with yours, and Caddy obtains a Let's Encrypt certificate automatically:

   ```caddy
   img.example.com {
     reverse_proxy 127.0.0.1:8222
   }
   ```

2. Point the domain at the server, for example `img.example.com.  A  <your-server-ip>`.
3. In **Image custom domains**, select **Self-managed**, enter the `CNAME`, `A`, or `AAAA` records workspace owners must create, then save and test the provider.

A workspace owner then enters the domain in the image-hosting settings. Each binding receives a unique HTTP challenge path. After DNS takes effect, requesting that path through the custom domain proves the request reaches the right ZPan instance, and ZPan activates image routing for the domain.

## Changes, downgrades, and troubleshooting

Changing or disabling the provider invalidates every existing binding. Re-enabling or switching providers needs another successful provider test, which reprovisions all existing domains under the selected provider.

If the license drops below Pro, existing image URLs keep resolving, but administrators cannot change or retest the provider and workspace owners cannot add or replace a domain. Existing bindings can still be removed.

If a binding never verifies, check that DNS points at the target you configured, that the proxy forwards the original `Host`, and that the provider test still passes. See [Image hosting](/docs/user-guide/image-hosting/) for the workspace side and [Licensing and version](/docs/site-management/licensing/) for editions.
