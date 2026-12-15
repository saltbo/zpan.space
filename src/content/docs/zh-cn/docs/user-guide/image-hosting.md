---
title: 图床
description: 配置稳定图片地址，并接入 PicGo、PicList、uPic、ShareX、Flameshot 或自定义客户端。
---

图床复用 ZPan 的 S3 存储，在其上增加路径模板、公开访问、图库管理和面向工具的 API Key。

![ZPan 英文版图床设置页面](/images/docs/image-hosting.png)

## 接入工具前

1. 确认站长的存储连接测试已经通过。
2. 选择存储后端和准备长期使用的路径模板。
3. 按需配置公开地址或自定义域名；使用自己的域名见[图床自定义域名](/zh-cn/docs/site-management/image-custom-domains/)。
4. 为每个工具或设备[创建独立的 API Key](#创建或撤销上传用的-api-key)。

在**工具集成**中可以生成 PicGo/PicList、uPic 与 ShareX 配置。Flameshot 使用一个简短脚本（见下文）。

先上传一张可删除的测试图，检查返回 URL、`Content-Type`、缓存、图库记录和删除行为。路径模板只影响新文件，大量发布链接前应先确定命名策略。

Referer 白名单只能减少普通盗链，不是身份认证。私密图片不应通过公开图床 URL 发布。

## 创建或撤销上传用的 API Key

打开账户菜单，选择**设置 → API Key**。也可以在工作空间的**图床**设置中，打开**工具集成**面板，点击**管理 API Key**进入同一页面。

- 创建时，点击**创建 Key**，将**模板**设为**图床**，再选择要上传图片的**工作空间**。此模板授予该工作空间的 `images:upload` 权限。Key 只显示一次，请立即复制并保存。
- 设备丢失或工具停用时，回到 **API Key** 页面，找到对应的 Key，点击**撤销**并确认。使用该 Key 的客户端会立即停止工作。

## 连接上传工具

**工具集成**面板会在浏览器中根据你粘贴的 API Key 生成配置，Key 不会被持久化，也不会发送到服务器。所有工具都向 `https://<你的 ZPan 域名>/api/image-hosting/images` 提交名为 `file` 的 multipart 字段，携带请求头 `Authorization: Bearer <你的 Key>`，并从 JSON 响应的 `data.url` 读取图片 URL。可选的 `path` 表单字段用于指定存储路径，例如 `2026/11/screenshot.png`；不提供时 ZPan 会根据文件名生成。

### PicGo 与 PicList

安装 `picgo-plugin-web-uploader` 插件：使用 `picgo install picgo-plugin-web-uploader`，或在图形界面的插件管理器中搜索 "web-uploader"。然后打开 **设置 → Uploader → Custom Web**，填入面板里的字段，把 Custom Web 设为默认上传器，并点击 **Test**：

| 字段 | 值 |
| --- | --- |
| URL | `https://<你的 ZPan 域名>/api/image-hosting/images` |
| paramName | `file` |
| jsonPath | `data.url` |
| customHeader | `{"Authorization":"Bearer <你的 Key>"}` |

如需控制路径，把 `{"path":"{year}/{month}/{fileName}"}` 填入 `customBody`。

### uPic（macOS）

在 **Preferences → Host** 中点击 **+** 并选择 **Custom**，然后填写字段，通过 Headers 按钮添加 Authorization 请求头。

| 字段 | 值 |
| --- | --- |
| API URL | `https://<你的 ZPan 域名>/api/image-hosting/images` |
| Method | `POST` |
| 文件字段 | `file` |
| 请求头 | `Authorization: Bearer <你的 Key>` |
| 响应中的 URL 路径 | `["data", "url"]` |

### ShareX（Windows）

从面板下载 `zpan-ihost.sxcu` 并双击导入。在 **Destinations → Custom Uploader Settings** 中确认列表里有 "ZPan Image Host"，再在 **Destinations → Image Uploader** 中选择它。文件内容如下：

```json
{
  "Version": "15.0.0",
  "Name": "ZPan Image Host",
  "DestinationType": "ImageUploader, FileUploader",
  "RequestMethod": "POST",
  "RequestURL": "https://<你的 ZPan 域名>/api/image-hosting/images",
  "Headers": { "Authorization": "Bearer <你的 Key>" },
  "Body": "MultipartFormData",
  "FileFormName": "file",
  "URL": "{json:data.url}",
  "ErrorMessage": "{json:error}"
}
```

### Flameshot（Linux）

Flameshot 没有自动生成的配置，需要一个小脚本。它依赖 `curl`、`jq`，以及 `xclip`（X11）或 `wl-clipboard`（Wayland）。把脚本保存为 `~/bin/zpan-upload.sh`，执行 `chmod +x ~/bin/zpan-upload.sh`，然后运行 `flameshot gui --raw | ~/bin/zpan-upload.sh`，也可以把该命令绑定到快捷键：

```sh
#!/usr/bin/env bash
IHOST_KEY="<你的 Key>"
curl -H "Authorization: Bearer $IHOST_KEY" \
  -F "file=@-" \
  -F "path=screenshots/$(date +%Y/%m)/$(date +%s).png" \
  https://<你的 ZPan 域名>/api/image-hosting/images \
  | jq -r '.data.url' | xclip -selection clipboard
```

在 Wayland 下，把 `xclip -selection clipboard` 换成 `wl-copy`。请妥善保管 Key，避免提交到版本库。设备丢失时，[撤销该 Key](#创建或撤销上传用的-api-key)。

## 使用自己的图片域名

使用 ZPan Pro 授权时，管理员配置好服务商后，工作区所有者可以用自己的域名提供图片。详见[图床自定义域名](/zh-cn/docs/site-management/image-custom-domains/)。
