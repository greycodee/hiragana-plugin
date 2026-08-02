/**
 * content.js — Yomigana 主内容脚本
 *
 * 流程:
 *  1. 读取设置 (chrome.storage.sync),默认开启 + 平假名模式
 *  2. 懒加载 kuromoji 分词器 (词典打包在扩展内,首次约 2-4 秒)
 *  3. TreeWalker 收集含日文的文本节点,分块 (idle) 分词并注入 <ruby>
 *  4. MutationObserver 处理 SPA 动态加载的内容
 *  5. 监听 storage 变化实时切换 模式/开关
 */
(function () {
  "use strict";

  var K = globalThis.JFRKana;

  var RUBY_CLASS = "jfr-ruby";
  var DEFAULT_SETTINGS = { enabled: true, mode: "hiragana" };

  // 不进入这些元素内部
  var SKIP_TAGS = {
    SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEMPLATE: 1, IFRAME: 1,
    TEXTAREA: 1, INPUT: 1, SELECT: 1, OPTION: 1,
    CODE: 1, PRE: 1, KBD: 1, SAMP: 1,
    RUBY: 1, RT: 1, RP: 1,
    SVG: 1, MATH: 1, CANVAS: 1, VIDEO: 1, AUDIO: 1
  };

  // 站点特定的免注音区域:这些区域本身就带假名/罗马音,再注音会重复且撑破布局
  var SITE_SKIP_SELECTORS = {
    // railtyping.com 游戏中的车站站牌:已含 かな + 漢字 + ローマ字 + 待输入串
    "railtyping.com": ["section.board"]
  };

  var siteSkipSelector = (function () {
    var host = location.hostname.replace(/^www\./, "");
    var list = SITE_SKIP_SELECTORS[host];
    return list ? list.join(",") : null;
  })();

  var settings = Object.assign({}, DEFAULT_SETTINGS);
  var tokenizer = null;
  var tokenizerLoading = false;
  var observer = null;
  var queue = [];            // 待处理文本节点
  var queued = new WeakSet(); // 已入队去重
  var processed = new WeakSet(); // 已处理(或处理后产生)的文本节点
  var scheduleHandle = null;
  var annotatedCount = 0;

  // ---------- 分词器 ----------

  var tokenizerWaiters = [];

  function ensureTokenizer(cb) {
    if (tokenizer) { cb(); return; }
    tokenizerWaiters.push(cb);
    if (tokenizerLoading) return;
    tokenizerLoading = true;
    var dicPath = chrome.runtime.getURL("dict/");
    kuromoji.builder({ dicPath: dicPath }).build(function (err, tk) {
      tokenizerLoading = false;
      if (err) {
        tokenizerWaiters = [];
        console.error("[Yomigana] 词典加载失败:", err);
        return;
      }
      tokenizer = tk;
      var waiters = tokenizerWaiters;
      tokenizerWaiters = [];
      waiters.forEach(function (f) { f(); });
    });
  }

  // ---------- 注音构建 ----------

  function makeRuby(base, reading) {
    var ruby = document.createElement("ruby");
    ruby.className = RUBY_CLASS + " " + RUBY_CLASS + "--" + settings.mode;
    ruby.appendChild(document.createTextNode(base));
    var rt = document.createElement("rt");
    rt.textContent = reading;
    ruby.appendChild(rt);
    return ruby;
  }

  /**
   * 单个 token -> 追加到 fragment。
   * 返回是否产生了注音。
   */
  function appendToken(frag, token) {
    var surface = token.surface_form;
    var mode = settings.mode;

    // 读音:罗马音优先用发音字段(处理 は->わ、长音等),其余用读音字段
    var readingKata = token.reading;
    if (!readingKata && K.hasKana(surface) && !K.hasKanji(surface)) {
      readingKata = K.hiraToKata(surface); // 未登录的纯假名词,读音即词面
    }

    var annotatable =
      readingKata &&
      readingKata !== "*" &&
      (mode === "romaji" ? K.hasJapanese(surface) : K.hasKanji(surface));

    if (!annotatable) {
      frag.appendChild(document.createTextNode(surface));
      return false;
    }

    if (mode === "romaji") {
      var kana = token.pronunciation && token.pronunciation !== "*"
        ? token.pronunciation
        : readingKata;
      frag.appendChild(makeRuby(surface, K.kanaToRomaji(kana)));
      return true;
    }

    // 平/片假名模式:按送り仮名对齐,只给汉字段注音
    var readingHira = K.kataToHira(readingKata);
    var segs = K.alignReading(surface, readingHira);
    if (!segs) segs = [{ text: surface, ruby: readingHira }];

    var made = false;
    for (var i = 0; i < segs.length; i++) {
      var seg = segs[i];
      if (seg.ruby) {
        var r = mode === "katakana" ? K.hiraToKata(seg.ruby) : seg.ruby;
        frag.appendChild(makeRuby(seg.text, r));
        made = true;
      } else {
        frag.appendChild(document.createTextNode(seg.text));
      }
    }
    return made;
  }

  function annotateTextNode(node) {
    var text = node.nodeValue;
    var tokens = tokenizer.tokenize(text);
    var frag = document.createDocumentFragment();
    var any = false;

    for (var i = 0; i < tokens.length; i++) {
      if (appendToken(frag, tokens[i])) any = true;
    }

    if (!any) return; // 无注音,不动 DOM

    // 标记 fragment 中的纯文本子节点,避免再次入队
    for (var c = frag.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === Node.TEXT_NODE) processed.add(c);
    }

    withObserverPaused(function () {
      node.parentNode.replaceChild(frag, node);
    });
    annotatedCount++;
  }

  // ---------- 文本节点收集 ----------

  function isSkippable(el) {
    for (var e = el; e && e.nodeType === Node.ELEMENT_NODE; e = e.parentNode) {
      // SVG/MathML 元素的 tagName 是小写,统一转大写比较
      if (SKIP_TAGS[e.tagName.toUpperCase()]) return true;
      if (e.isContentEditable) return true;
      if (siteSkipSelector && e.matches && e.matches(siteSkipSelector)) return true;
    }
    return false;
  }

  function relevantText(s) {
    return settings.mode === "romaji" ? K.hasJapanese(s) : K.hasKanji(s);
  }

  function collectTextNodes(rootNode) {
    if (rootNode.nodeType === Node.TEXT_NODE) {
      enqueueNode(rootNode);
      return;
    }
    if (rootNode.nodeType !== Node.ELEMENT_NODE) return;
    if (isSkippable(rootNode)) return;

    var walker = document.createTreeWalker(rootNode, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        if (processed.has(n) || queued.has(n)) return NodeFilter.FILTER_REJECT;
        if (!relevantText(n.nodeValue)) return NodeFilter.FILTER_REJECT;
        if (!n.parentNode || isSkippable(n.parentNode)) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var n;
    while ((n = walker.nextNode())) enqueueNode(n, true);
    schedule();
  }

  function enqueueNode(node, skipChecks) {
    if (!skipChecks) {
      if (processed.has(node) || queued.has(node)) return;
      if (!relevantText(node.nodeValue)) return;
      if (!node.parentNode || isSkippable(node.parentNode)) return;
    }
    queued.add(node);
    queue.push(node);
  }

  // ---------- 分块处理 ----------

  function schedule() {
    if (scheduleHandle !== null || queue.length === 0 || !settings.enabled) return;
    if (!tokenizer) {
      ensureTokenizer(schedule);
      return;
    }

    var idle = typeof requestIdleCallback === "function";
    scheduleHandle = (idle ? requestIdleCallback : setTimeout)(function (deadline) {
      scheduleHandle = null;
      var until = Date.now() + 12; // setTimeout 回退时的时间片
      while (queue.length) {
        if (idle && deadline && deadline.timeRemaining() <= 1 && !deadline.didTimeout) break;
        if (!idle && Date.now() > until) break;
        var node = queue.shift();
        queued.delete(node);
        if (!node.isConnected || processed.has(node)) continue;
        if (!node.parentNode || isSkippable(node.parentNode)) continue;
        processed.add(node);
        try {
          annotateTextNode(node);
        } catch (e) {
          console.error("[Yomigana] 注音失败:", e);
        }
      }
      if (queue.length) schedule();
    }, idle ? { timeout: 1000 } : 40);
  }

  // ---------- 还原 ----------

  function restoreAll() {
    var rubies = document.querySelectorAll("ruby." + RUBY_CLASS);
    withObserverPaused(function () {
      var parents = new Set();
      rubies.forEach(function (ruby) {
        var base = "";
        for (var c = ruby.firstChild; c; c = c.nextSibling) {
          if (c.nodeName !== "RT" && c.nodeName !== "RP") {
            base += c.textContent;
          }
        }
        if (ruby.parentNode) parents.add(ruby.parentNode);
        ruby.replaceWith(document.createTextNode(base));
      });
      parents.forEach(function (p) { p.normalize(); });
    });
    queue = [];
    queued = new WeakSet();
    processed = new WeakSet();
    annotatedCount = 0;
  }

  // ---------- MutationObserver ----------

  var observerPaused = false;

  function withObserverPaused(fn) {
    observerPaused = true;
    try { fn(); } finally {
      // 消费掉本次同步变更产生的记录再恢复
      if (observer) observer.takeRecords();
      observerPaused = false;
    }
  }

  function startObserver() {
    if (observer) return;
    observer = new MutationObserver(function (records) {
      if (observerPaused || !settings.enabled) return;
      for (var i = 0; i < records.length; i++) {
        var rec = records[i];
        if (rec.type === "characterData") {
          processed.delete(rec.target);
          enqueueNode(rec.target);
        } else {
          for (var j = 0; j < rec.addedNodes.length; j++) {
            collectTextNodes(rec.addedNodes[j]);
          }
        }
      }
      schedule();
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }

  function stopObserver() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
  }

  // ---------- 启动 / 设置联动 ----------

  function activate() {
    ensureTokenizer(function () {
      if (!settings.enabled) return;
      collectTextNodes(document.body);
      startObserver();
      schedule();
    });
  }

  function deactivate() {
    stopObserver();
    restoreAll();
  }

  chrome.storage.onChanged.addListener(function (changes, area) {
    if (area !== "sync") return;
    var prev = Object.assign({}, settings);
    if (changes.enabled) settings.enabled = changes.enabled.newValue;
    if (changes.mode) settings.mode = changes.mode.newValue;

    if (prev.enabled && !settings.enabled) {
      deactivate();
    } else if (!prev.enabled && settings.enabled) {
      activate();
    } else if (settings.enabled && prev.mode !== settings.mode) {
      restoreAll();
      activate();
    }
  });

  // popup 状态查询
  chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
    if (msg && msg.type === "jfr-status") {
      sendResponse({
        ready: !!tokenizer,
        loading: tokenizerLoading,
        annotated: annotatedCount,
        pending: queue.length
      });
    }
  });

  chrome.storage.sync.get(DEFAULT_SETTINGS, function (stored) {
    settings = stored;
    if (settings.enabled) activate();
  });
})();
