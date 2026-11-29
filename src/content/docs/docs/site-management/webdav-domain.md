---
title: WebDAV domain
description: Serve WebDAV from a dedicated hostname such as dav.files.example.com and verify the proxy rewrite.
---

When WebDAV is enabled, ZPan serves it internally under `/dav`, and `https://files.example.com/dav/` always works. You can also serve it at the root of a dedicated hostname, which some clients handle better. This page covers that setup. For the user side, see [Use WebDAV](/docs/user-guide/webdav/).

## How the hostname is chosen

By default ZPan derives the dedicated hostname by prepending `dav.` to the hostname in **Admin Console → Settings → Public URL**. For example, `https://files.example.com` produces `https://dav.files.example.com/`. To use another hostname, set it in **Settings → WebDAV → Domain**; the value must be a bare hostname with no protocol, port, or path. The original `/dav/` endpoint stays available either way.

Until that exact origin has been verified, the public `configz` document and the user-facing WebDAV setup page keep advertising the `/dav/` URL. Verification status appears under **Settings → WebDAV**. Changing Public URL invalidates the previous verification automatically.

## Cloudflare Workers

Attach the primary site hostname as a Worker Custom Domain and set the same origin as Public URL. The deployment token also needs `Transform Rules: Edit` for that zone (see [Cloudflare Workers](/docs/deployment/cloudflare/)).

On each production deployment the workflow finds the primary Custom Domain on the `zpan` Worker, derives its `dav.` hostname, creates a hostname-only Transform Rule, attaches the derived hostname as another Worker Custom Domain, and verifies the WebDAV authentication challenge. ZPan then records the verified origin so it can advertise it. Rules it owns use the `zpan_webdav_` ref prefix, and unrelated rules are never replaced or deleted.

- With no primary Custom Domain on the Worker, the dedicated hostname is skipped and `/dav/` remains available.
- With several candidate primary Custom Domains, deployment fails rather than choosing one.
- For a custom hostname set in the admin settings, add that Worker Custom Domain and an equivalent rewrite from its root to `/dav` yourself. The workflow automates only the derived `dav.` hostname.
- The static-assets `run_worker_first` list is not widened. Normal application assets on the primary hostname still bypass the Worker, while requests to the DAV hostname are rewritten to `/dav` before Worker dispatch.

## Docker and other reverse proxies

Set the main origin as Public URL. If it is `https://files.example.com`, configure the proxy in front of ZPan to serve `dav.files.example.com` (or the custom WebDAV domain) and:

1. Route the dedicated hostname to ZPan.
2. Internally prefix every request path with `/dav`, without returning a redirect.
3. Preserve the original `Host`, HTTP method, query, body, and WebDAV headers such as `Destination`, `If`, `Depth`, `Overwrite`, and `Lock-Token`.

For example, an external request to `/Workspace/file.txt` must reach ZPan as `/dav/Workspace/file.txt` while the request hostname stays `dav.files.example.com`. ZPan then emits root-relative resource addresses such as `/Workspace/file.txt`.

After DNS and the proxy are in place, open **Settings → WebDAV** and select **Verify domain**. The server sends an unauthenticated `OPTIONS` request and accepts the domain only if it receives ZPan's WebDAV authentication challenge. Verification works the same for Docker, Lambda, Vercel, Netlify, Azure, Cloud Run, and every other deployment, but it does not configure your proxy for you.

Without a dedicated hostname, clients can keep using `https://your-zpan.example/dav/`.
