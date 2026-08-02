# Privacy Policy / 隐私政策 / プライバシーポリシー

**Yomigana 日语注音** (Chrome Extension)

Last updated / 最后更新 / 最終更新日: 2026-08-02

---

## English

### Summary

**Yomigana does not collect, transmit, sell, or share any user data. All processing happens entirely on your device.**

### What the extension does

The extension adds pronunciation annotations (hiragana / katakana / romaji ruby text) to Japanese text on supported sites (`note.com`, and the Japanese section of `railtyping.com`). Text segmentation and readings are produced by the bundled [kuromoji.js](https://github.com/takuyaa/kuromoji.js) morphological analyzer with its IPADIC dictionary, both of which are packaged inside the extension. The extension works fully offline and makes **no network requests** of its own.

### Data we collect

**None.** Specifically, the extension does **not**:

- Collect or transmit page content, browsing history, or URLs
- Collect personal information (name, email, address, identifiers, etc.)
- Use analytics, telemetry, crash reporting, or advertising services
- Load remote code or fetch resources from any server
- Read or modify pages on any site other than the supported sites listed above

### Data stored locally

The extension stores only your preferences:

| Item | Values | Where |
|------|--------|-------|
| Annotation on/off | `true` / `false` | `chrome.storage.sync` |
| Annotation mode | `hiragana` / `katakana` / `romaji` | `chrome.storage.sync` |

These settings are stored via Chrome's built-in `chrome.storage.sync` API. If you are signed in to Chrome with sync enabled, Google may sync these settings across your devices as part of your Chrome profile; this is handled entirely by Chrome and is never visible to the developer. Uninstalling the extension removes these settings.

### Permissions explained

| Permission | Why it is needed |
|------------|------------------|
| `storage` | Save the on/off state and the selected annotation mode |
| `activeTab` | Let the popup detect whether the current tab is a supported page, so it can show the correct status |
| Host access to `note.com` and `railtyping.com/ja` | Inject the content script that adds ruby annotations to Japanese text |

### Changes to this policy

If the extension's behavior ever changes in a way that affects privacy, this document will be updated and the "Last updated" date revised before the new version is published.

### Contact

For questions about this policy, please open an issue at
<https://github.com/greycodee/yomigana/issues> or email **teimeiki999@gmail.com**.

---

## 中文

### 概要

**Yomigana 日语注音 不收集、不传输、不出售、不共享任何用户数据。所有处理均在你的设备本地完成。**

### 插件做什么

本插件为受支持网站（`note.com`，以及 `railtyping.com` 的日语版 `/ja` 路径下页面）上的日语文本添加注音（平假名 / 片假名 / 罗马音 ruby 标注）。分词与读音由打包在插件内的 [kuromoji.js](https://github.com/takuyaa/kuromoji.js) 形态素分析器及其 IPADIC 词典生成，**完全离线运行，插件本身不发起任何网络请求**。

### 我们收集哪些数据

**不收集任何数据。** 具体来说，插件**不会**：

- 收集或上传页面内容、浏览历史或 URL
- 收集个人信息（姓名、邮箱、地址、标识符等）
- 使用统计分析、遥测、崩溃上报或广告服务
- 加载远程代码或从任何服务器拉取资源
- 读取或修改上述受支持网站以外任何网站的页面

### 本地存储的数据

插件只保存你的偏好设置：

| 项目 | 取值 | 存储位置 |
|------|------|----------|
| 注音开关 | `true` / `false` | `chrome.storage.sync` |
| 注音模式 | `hiragana` / `katakana` / `romaji` | `chrome.storage.sync` |

设置通过 Chrome 内置的 `chrome.storage.sync` API 保存。如果你登录了 Chrome 并开启同步，Google 可能会将这些设置作为 Chrome 配置的一部分在你的设备间同步；该过程完全由 Chrome 处理，开发者无法访问。卸载插件后这些设置随之删除。

### 权限说明

| 权限 | 用途 |
|------|------|
| `storage` | 保存注音开关状态和所选注音模式 |
| `activeTab` | 让弹窗判断当前标签页是否为受支持的页面，以显示正确状态 |
| `note.com`、`railtyping.com/ja` 主机访问 | 注入内容脚本，为日语文本添加 ruby 注音 |

### 政策变更

如果插件行为发生影响隐私的变化，本文档将在新版本发布前更新，并修改「最后更新」日期。

### 联系方式

如对本政策有疑问，请在 <https://github.com/greycodee/yomigana/issues> 提 issue，或发邮件至 **teimeiki999@gmail.com**。

---

## 日本語

### 概要

**Yomigana 日语注音 は、ユーザーデータを一切収集・送信・販売・共有しません。すべての処理はお使いのデバイス内で完結します。**

- ページ内容・閲覧履歴・URL を収集しません
- 個人情報を収集しません
- 解析・広告・テレメトリーを使用しません
- リモートコードの読み込みや外部サーバーへの通信を行いません
- 対応サイト（`note.com`、および `railtyping.com` の日本語版 `/ja` 配下）以外にはアクセスしません

保存されるのは設定（注音のオン/オフ、表示モード）のみで、Chrome の `chrome.storage.sync` に保存されます。拡張機能をアンインストールすると削除されます。

お問い合わせ: <https://github.com/greycodee/yomigana/issues> または **teimeiki999@gmail.com**
