---
title: "Stremio 插件（StremThru）"
description: 把 MediaFusion 或其他兼容 StremThru 的 Stremio 插件连接到 ZPan 工作空间，从自己的存储中流式播放种子。
---

ZPan 提供 StremThru Store API，因此支持 StremThru 的 Stremio 插件可以把 ZPan 工作空间当作 Debrid 存储使用。插件自己搜索种子；ZPan 告诉它哪些种子已在实例上，下载其余种子，并签发文件的播放链接。

StremThru 与[种子](/zh-cn/docs/user-guide/torrents/)一样，需要专业版或商业版授权。

## 找到地址

打开空间切换菜单，选择 **空间设置**，再打开 **StremThru** 标签页。页面会显示地址，即站点 Public URL 加上 `/stremthru`：

```text
https://files.example.com/stremthru
```

## 创建 StremThru Key

1. 进入 **设置 → API Key**，选择 **创建 Key**。
2. **模板** 选择 **StremThru**，填写名称（例如 `MediaFusion`），并选择插件要使用其种子列表的 **工作空间**。
3. 复制对话框中显示的内容。它只显示一次：Key 本身，以及据此生成的完整 **MediaFusion API Token**。

StremThru Key 只能用于 StremThru API，不能读取文件、使用 WebDAV 或调用 ZPan 的其他 API。不再使用插件时，在 **设置 → API Key** 中撤销它。

## 配置 MediaFusion

在 MediaFusion 的配置中选择 StremThru 作为流媒体服务，按下表填写：

| MediaFusion 字段 | 填写内容 |
| --- | --- |
| **API Token** | `https://files.example.com/stremthru\|torbox:<key>`，即 Key 对话框中的 MediaFusion API Token |
| **Backend Store** | 保持不选 |
| **Service URL** | 留空，MediaFusion 不使用该字段 |

**Backend Store** 必须保持不选。MediaFusion 用这个字段选择一份所有用户共享的缓存。选了 TorBox 等存储后，MediaFusion 会因为种子在该存储的缓存中而把它标为已缓存，而不是因为它在你的工作空间中，结果无法播放。API Token 中的 `torbox:` 前缀仍然需要：有了它，MediaFusion 才会发送 ZPan 要求的授权请求头。

公共 MediaFusion 实例会在所有用户之间记住某个影片在约 30 分钟内已被检查过。因此，刚在 ZPan 上下载完成的种子，最多可能在 30 分钟内仍显示为未缓存。

## 其他插件

- **Comet** 只有在自行部署、并把 `STREMTHRU_URL` 环境变量设为 ZPan 地址时才能使用。
- **AIOStreams** 和 **Torrentio** 在自身代码中固定了 Debrid 接口，无法使用 ZPan。

## 播放如何进行

- 只有实例上已就绪的种子会报告为已缓存，其他种子都显示为未缓存。
- 添加未缓存的种子时，它会以来源 **Stremio 插件** 进入工作空间的种子列表并开始下载，不会写入网盘文件。
- 下载器支持流式播放时，种子还在下载时就可以播放其中的文件；否则在种子就绪前条目没有播放链接。
- 播放链接有效期为 12 小时。签发链接时按文件计一次下载流量。链接剩余有效期超过一小时时，插件再次请求同一文件会拿到同一个链接，不会重复计费。
- 在插件中移除种子，会把它从种子列表中移除，种子仍保留在实例上。

Key 缺失或已撤销时，插件会显示授权错误；实例授权不包含种子功能，或下载的远程下载额度不足时，插件会显示付费错误。
