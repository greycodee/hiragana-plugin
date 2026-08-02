<p align="center">
  <img src="assets/logo.svg" width="160" alt="Yomigana logo">
</p>

<h1 align="center">Yomigana 日语注音</h1>

<p align="center">
  <img src="assets/logo-horizontal.svg" width="480" alt="Yomigana — ひらがな・カタカナ・ローマ字">
</p>

一个 Chrome 浏览器插件(Manifest V3),为日语网站上的正文自动标注读音,支持三种注音方式(三选一):

| 模式 | 效果 | 说明 |
|------|------|------|
| 平假名 | 漢字<sup>かんじ</sup> | 只给含汉字的词注音,送り仮名自动对齐(如 食<sup>た</sup>べる) |
| 片假名 | 漢字<sup>カンジ</sup> | 同上,读音以片假名显示 |
| 罗马音 | 漢字<sup>kanji</sup> | 汉字和假名词都注音,基于发音(は→wa、を→o、長音→重复元音) |

分词与读音来自 [kuromoji.js](https://github.com/takuyaa/kuromoji.js)(IPADIC 词典,约 18MB,已打包在插件内),**完全离线运行,不发送任何数据到外部服务器**。

## 支持的网站

| 网站 | 匹配范围 | 备注 |
|------|----------|------|
| [note.com](https://note.com) | 全站 | 文章正文;跳过编辑器(`contenteditable`) |
| [railtyping.com](https://railtyping.com/ja) | 仅 `/ja` 路径 | 路线指南、博客等日语正文;跳过游戏站牌 |

## 安装(开发者模式加载)

1. 打开 Chrome,访问 `chrome://extensions`
2. 打开右上角「开发者模式」开关
3. 点击「加载已解压的扩展程序」,选择本项目根目录(包含 `manifest.json` 的目录)
4. 访问任意 note.com 文章页或 [railtyping.com/ja](https://railtyping.com/ja),等待 2–4 秒(首次加载词典),正文即出现注音

## 使用

- 点击工具栏图标打开设置弹窗:
  - 右上角开关:开启 / 关闭注音(即时生效,无需刷新)
  - 三张卡片:切换 平假名 / 片假名 / 罗马音
- 设置通过 `chrome.storage.sync` 保存并跨设备同步
- 鼠标悬停在注音词上会有淡绿色高亮,方便对照
- 复制正文时不会带上注音文本(`rt` 设置了 `user-select: none`)

## 项目结构

```
├── manifest.json          # MV3 清单
├── content/
│   ├── content.js         # 主逻辑:分词、DOM 遍历、<ruby> 注入、SPA 动态内容监听
│   ├── kana.js            # 假名/罗马音转换、送り仮名读音对齐(纯函数,可单测)
│   └── content.css        # 注音样式
├── popup/                 # 设置弹窗(HTML/CSS/JS)
├── lib/kuromoji.js        # kuromoji 浏览器构建(打了一行补丁,见下)
├── dict/                  # IPADIC 词典(12 个 .dat.gz)
├── assets/                # logo(纯矢量 SVG,字形已转路径,不依赖字体)
├── icons/                 # 扩展图标(由 logo 渲染生成)
└── test/pipeline.test.js  # Node 端核心管线测试
```

## 实现要点

- **kuromoji 补丁**:官方浏览器构建用 browserify 的 `path.join` 拼接词典 URL,会把
  `chrome-extension://` 折叠成 `chrome-extension:/` 导致加载失败。`lib/kuromoji.js`
  的 `BrowserDictionaryLoader.loadArrayBuffer` 中加了一行还原双斜杠的补丁(搜 `PATCH`)。
- **动态内容**:两个站点都是 SPA,用 `MutationObserver` + `requestIdleCallback`
  分块处理新增节点,避免长文章卡顿;自身 DOM 修改期间暂停 observer 防止死循环。
- **安全跳过**:不处理 `contenteditable`(note.com 编辑器)、`code/pre`、表单控件、
  已有的 `ruby`、SVG 文本等区域。
- **站点特定跳过**:`content.js` 里的 `SITE_SKIP_SELECTORS` 按域名声明免注音区域。
  railtyping.com 的游戏站牌(`section.board`)本身就带 かな + 漢字 + ローマ字,
  再注音会读音重复并撑破站牌布局,因此整块跳过。
- **还原机制**:关闭开关或切换模式时,把所有注入的 `ruby.jfr-ruby` 还原为纯文本并
  `normalize()`,不留痕迹。

## 运行测试

```bash
npm install kuromoji --no-save --prefix /tmp/kuromoji-test
node test/pipeline.test.js /tmp/kuromoji-test/node_modules/kuromoji
```

## Logo

logo 的设计概念即产品机制本身:明朝体的墨色「読」字之上,浮着若竹绿圆体注音「よみ」,
底下一笔薄荷色荧光划呼应插件的悬停高亮。字形取自 OFL 开源字体
[Shippori Mincho](https://fonts.google.com/specimen/Shippori+Mincho)(主字)与
[Zen Maru Gothic](https://fonts.google.com/specimen/Zen+Maru+Gothic)(注音),
已全部转为矢量路径,SVG 在任何环境渲染一致。

## 已知限制(v1)

- 分词基于 IPADIC,复合词偶有误读(如「振り仮名」被切为「振り/仮名(かめい)」)
- 跨 token 的促音在罗马音模式下会丢失双写(「撮った」→ to ta 而非 totta)
- railtyping.com 只匹配 `/ja` 路径。该站语言切换走的是 SPA 前端路由(英文版在根路径),
  所以从英文页切到日文页时内容脚本不会注入,需刷新一次页面
- 要支持其他网站,在 `manifest.json` 的 `content_scripts.matches` 和
  `web_accessible_resources.matches` 中添加对应域名;若该站有自带读音的区域,
  再在 `content.js` 的 `SITE_SKIP_SELECTORS` 中补一条跳过规则

## 隐私

插件完全离线运行,不收集、不传输任何用户数据,详见
[隐私政策 / Privacy Policy](PRIVACY_POLICY.md)。

Chrome Web Store 上架所需的表单文案(单一用途说明、权限用途、数据声明、打包命令等)
见 [docs/STORE_LISTING.md](docs/STORE_LISTING.md)。
