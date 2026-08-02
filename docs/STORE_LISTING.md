# Chrome Web Store 发布资料

发布到 [Chrome Web Store 开发者后台](https://chrome.google.com/webstore/devconsole) 时，各表单字段可直接使用本文档内容。

## 隐私协议 URL

后台「隐私权做法 (Privacy practices)」页需要填写公开可访问的隐私政策链接：

```
https://github.com/greycodee/yomigana/blob/main/PRIVACY_POLICY.md
```

## 单一用途说明 (Single purpose)

> 为 note.com、railtyping.com 等日语网站上的日语文本自动添加注音（平假名 / 片假名 / 罗马音 ruby 标注），帮助日语学习者阅读。分词与读音由打包在扩展内的 kuromoji.js + IPADIC 词典在本地生成，完全离线，不与任何服务器通信。

英文版（后台可用英文填写，审核更顺畅）：

> Adds pronunciation annotations (hiragana / katakana / romaji ruby text) to Japanese text on supported sites (note.com and railtyping.com) to help language learners read. Segmentation and readings are generated locally by the bundled kuromoji.js + IPADIC dictionary. Fully offline; no server communication.

## 权限用途说明 (Permission justifications)

| 后台字段 | 填写内容 |
|----------|----------|
| `storage` | Saves the user's two preferences: annotation on/off and annotation mode (hiragana / katakana / romaji). No other data is stored. |
| `activeTab` | Used by the popup to check whether the current tab is a supported page, so it can show "active" or "not applicable" status. No page content is read. |
| Host permission (`https://note.com/*`, `https://*.note.com/*`) | Required to inject the content script that adds ruby annotations to Japanese article text on note.com. |
| Host permission (`https://railtyping.com/ja`, `https://railtyping.com/ja/*`) | Required to inject the content script on the Japanese section of railtyping.com. Scoped to the `/ja` path only; the extension does not run on the site's other locales. |
| Remote code (远程代码) | 选 **No, I am not using remote code**。所有 JS（含 kuromoji.js）和词典均打包在扩展内。 |

## 数据使用声明 (Data usage)

「隐私权做法」页的数据收集清单（Personally identifiable information、Health、Financial、Authentication、Personal communications、Location、Web history、User activity、Website content 等）**全部勾选「不收集」**。

三项认证声明全部勾选：

- [x] 不会将用户数据出售给第三方（超出核准用途之外）
- [x] 不会为与单一用途无关的目的使用或转移用户数据
- [x] 不会为确定信用度或放贷目的使用或转移用户数据

## 商店描述

### 简短描述 (Short description, ≤132 字符)

中文：

```
为 note.com、railtyping.com 日语内容自动标注平假名 / 片假名 / 罗马音，完全离线，不收集数据。
```

English:

```
Adds hiragana / katakana / romaji annotations to Japanese text on note.com and railtyping.com. Fully offline, zero data collection.
```

### 详细描述 (Detailed description)

```
Yomigana 为 note.com、railtyping.com 上的日语内容自动添加注音，帮助日语学习者流畅阅读。

功能特点：
• 三种注音模式（三选一）：
  - 平假名：只给含汉字的词注音，送り仮名自动对齐（如 食べる → 食(た)べる）
  - 片假名：同上，读音以片假名显示
  - 罗马音：汉字和假名词都注音，基于实际发音（は→wa、を→o、长音重复元音）
• 点击工具栏图标即可开关注音、切换模式，即时生效无需刷新
• 支持 SPA 动态加载内容（note.com 文章流、railtyping.com 路由切换）
• 鼠标悬停高亮当前注音词，方便对照
• 复制正文时不会带上注音文本

隐私与性能：
• 分词与读音由打包在扩展内的 kuromoji.js（IPADIC 词典）在本地生成
• 完全离线运行，不发起任何网络请求
• 不收集任何用户数据，无统计、无广告
• 仅在 note.com 与 railtyping.com 的日语页面（/ja）下运行

开源项目：https://github.com/greycodee/yomigana
```

## 其他后台字段建议

| 字段 | 建议 |
|------|------|
| 类别 (Category) | Education（教育）或 Productivity → Tools |
| 语言 (Language) | 中文（简体）；如面向更广用户可另建英文/日文商店文案 |
| 图标 | `icons/icon128.png`（128×128，必填） |
| 截图 | 至少 1 张 1280×800 或 640×400；建议截 note.com 文章注音效果 + railtyping.com 路线指南注音效果 + 设置弹窗 |
| 联系邮箱 | teimeiki999@gmail.com（需在后台完成邮箱验证） |

## 打包上传

上传的 zip 只需包含运行所需文件，不要带 git、测试和文档：

```bash
cd /path/to/yomigana
zip -r yomigana-v$(jq -r .version manifest.json).zip \
  manifest.json content popup lib dict icons \
  -x "*.DS_Store"
```

注意事项：

- `assets/`、`test/`、`README.md`、`PRIVACY_POLICY.md`、`docs/` 不需要打进包里
- 每次上传新版本前记得递增 `manifest.json` 里的 `version`
- 首次提交审核通常需要几个工作日；因词典约 18MB，包体较大属正常，审核说明里可注明词典为本地离线词典
