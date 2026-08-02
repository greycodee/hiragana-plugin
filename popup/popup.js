/**
 * popup.js — 设置界面
 * 设置写入 chrome.storage.sync,内容脚本监听 storage 变化自动生效。
 */
(function () {
  "use strict";

  var DEFAULT_SETTINGS = { enabled: true, mode: "hiragana" };

  // 与 manifest.json 的 content_scripts.matches 保持一致
  var SUPPORTED_URL = [
    /^https:\/\/([^/]+\.)?note\.com\//,
    /^https:\/\/railtyping\.com\/ja(\/|$|\?|#)/
  ];

  function isSupported(url) {
    return SUPPORTED_URL.some(function (re) { return re.test(url); });
  }

  var enabledEl = document.getElementById("enabled");
  var statusEl = document.getElementById("status");
  var modeInputs = document.querySelectorAll('input[name="mode"]');

  function render(settings) {
    enabledEl.checked = settings.enabled;
    document.body.classList.toggle("disabled", !settings.enabled);
    modeInputs.forEach(function (input) {
      input.checked = input.value === settings.mode;
    });
  }

  chrome.storage.sync.get(DEFAULT_SETTINGS, function (settings) {
    render(settings);
    refreshStatus();
  });

  enabledEl.addEventListener("change", function () {
    document.body.classList.toggle("disabled", !enabledEl.checked);
    chrome.storage.sync.set({ enabled: enabledEl.checked });
    setTimeout(refreshStatus, 400);
  });

  modeInputs.forEach(function (input) {
    input.addEventListener("change", function () {
      if (input.checked) {
        chrome.storage.sync.set({ mode: input.value });
        setTimeout(refreshStatus, 400);
      }
    });
  });

  // 查询当前标签页注音状态
  function refreshStatus() {
    chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      var tab = tabs[0];
      if (!tab || !tab.url || !isSupported(tab.url)) {
        statusEl.textContent = "当前页面不在支持的网站";
        statusEl.classList.add("off");
        return;
      }
      chrome.tabs.sendMessage(tab.id, { type: "jfr-status" }, function (res) {
        if (chrome.runtime.lastError || !res) {
          statusEl.textContent = "页面尚未就绪,请刷新页面";
          statusEl.classList.add("off");
          return;
        }
        statusEl.classList.remove("off");
        if (!enabledEl.checked) {
          statusEl.textContent = "注音已关闭";
          statusEl.classList.add("off");
        } else if (res.loading) {
          statusEl.textContent = "正在加载词典…";
          setTimeout(refreshStatus, 800);
        } else if (res.pending > 0) {
          statusEl.textContent = "正在注音…(已完成 " + res.annotated + " 处)";
          setTimeout(refreshStatus, 800);
        } else {
          statusEl.textContent = "已注音 " + res.annotated + " 处";
        }
      });
    });
  }
})();
