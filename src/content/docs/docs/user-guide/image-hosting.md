---
title: Image hosting
description: Configure durable image URLs and connect PicGo, PicList, uPic, ShareX, Flameshot, or custom clients.
---

Image hosting uses the same S3 backend as ZPan while adding path templates, public delivery settings, gallery management, and tool-specific API keys.

![Image hosting settings in the English ZPan interface](/images/docs/image-hosting.png)

## Before connecting a client

1. Confirm the administrator's storage connection test passes.
2. Choose the storage backend and a stable path template.
3. Configure a public or custom delivery domain when required; see [Image custom domains](/docs/site-management/image-custom-domains/) for your own domain.
4. [Create a separate API key](#create-or-revoke-an-uploader-key) for each tool or device.

Open the **Tool Integration** panel to generate configuration for PicGo/PicList, uPic, or ShareX. Flameshot uses a short script (see below).

Upload one disposable image and verify the returned URL, `Content-Type`, caching, gallery entry, and deletion. Path-template changes affect new uploads only, so settle the naming strategy before publishing many links.

Referer allowlists reduce casual hotlinking but are not authentication. Do not publish private images through a public image-hosting URL.

## Create or revoke an uploader key

Open your account menu and choose **Settings → API Keys**. You can reach the same page from your workspace's **Image Hosting** settings by choosing **Manage API Keys** in the **Tool Integration** panel.

- To create a key, click **Create Key**, choose **Image Hosting** as the **Template**, and select the **Workspace** you want to upload to. This template grants `images:upload` for that workspace. Copy and save the key as soon as it appears. ZPan shows it only once.
- To revoke a key when a device is lost or an integration is retired, return to **API Keys**, find the key, and choose **Revoke**, then confirm. Clients using that key stop working immediately.

## Connect an uploader

The **Tool Integration** panel builds each configuration in your browser from the API key you paste, so the key is never persisted or sent to the server. Every tool posts a multipart `file` field to `https://<your-zpan-host>/api/image-hosting/images` with the header `Authorization: Bearer <your-key>`, and reads the image URL from `data.url` in the JSON response. An optional `path` form field sets the storage path, for example `2026/11/screenshot.png`; otherwise ZPan derives one from the file name.

### PicGo and PicList

Install the `picgo-plugin-web-uploader` plugin, either with `picgo install picgo-plugin-web-uploader` or by searching for "web-uploader" in the GUI Plugin Manager. Then open **Settings → Uploader → Custom Web**, enter the fields from the panel, make Custom Web the default uploader, and click **Test**:

| Field | Value |
| --- | --- |
| URL | `https://<your-zpan-host>/api/image-hosting/images` |
| paramName | `file` |
| jsonPath | `data.url` |
| customHeader | `{"Authorization":"Bearer <your-key>"}` |

To control the path, add `{"path":"{year}/{month}/{fileName}"}` as `customBody`.

### uPic (macOS)

In **Preferences → Host**, click **+** and choose **Custom**, then enter the fields. Add the Authorization header with the Headers button.

| Field | Value |
| --- | --- |
| API URL | `https://<your-zpan-host>/api/image-hosting/images` |
| Method | `POST` |
| File field | `file` |
| Header | `Authorization: Bearer <your-key>` |
| URL path in response | `["data", "url"]` |

### ShareX (Windows)

Download `zpan-ihost.sxcu` from the panel and double-click it to import. Under **Destinations → Custom Uploader Settings**, confirm that "ZPan Image Host" is listed, then pick it under **Destinations → Image Uploader**. The file contains:

```json
{
  "Version": "15.0.0",
  "Name": "ZPan Image Host",
  "DestinationType": "ImageUploader, FileUploader",
  "RequestMethod": "POST",
  "RequestURL": "https://<your-zpan-host>/api/image-hosting/images",
  "Headers": { "Authorization": "Bearer <your-key>" },
  "Body": "MultipartFormData",
  "FileFormName": "file",
  "URL": "{json:data.url}",
  "ErrorMessage": "{json:error}"
}
```

### Flameshot (Linux)

Flameshot has no generated configuration, so use a small script. It needs `curl`, `jq`, and `xclip` (X11) or `wl-clipboard` (Wayland). Save it as `~/bin/zpan-upload.sh`, run `chmod +x ~/bin/zpan-upload.sh`, and run `flameshot gui --raw | ~/bin/zpan-upload.sh`, or bind that command to a keyboard shortcut:

```sh
#!/usr/bin/env bash
IHOST_KEY="<your-key>"
curl -H "Authorization: Bearer $IHOST_KEY" \
  -F "file=@-" \
  -F "path=screenshots/$(date +%Y/%m)/$(date +%s).png" \
  https://<your-zpan-host>/api/image-hosting/images \
  | jq -r '.data.url' | xclip -selection clipboard
```

On Wayland, replace `xclip -selection clipboard` with `wl-copy`. Keep the key out of version control and [revoke it](#create-or-revoke-an-uploader-key) if you lose the device.

## Use your own image domain

With a ZPan Pro license, workspace owners can serve images from their own domain after the administrator configures a provider. See [Image custom domains](/docs/site-management/image-custom-domains/).
