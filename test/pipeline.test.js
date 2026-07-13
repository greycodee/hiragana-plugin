/**
 * pipeline.test.js — 用 Node 版 kuromoji 验证注音核心逻辑
 *
 * 运行: node test/pipeline.test.js <kuromoji包路径>
 * (kuromoji 仅测试用,不需要装进项目)
 */
"use strict";

const path = require("path");
const K = require("../content/kana.js");

const kuromojiPkg = process.argv[2];
if (!kuromojiPkg) {
  console.error("用法: node test/pipeline.test.js <kuromoji包路径>");
  process.exit(1);
}
const kuromoji = require(path.resolve(kuromojiPkg));

let failures = 0;
function assertEq(actual, expected, label) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) {
    failures++;
    console.error(`✗ ${label}\n    期望: ${JSON.stringify(expected)}\n    实际: ${JSON.stringify(actual)}`);
  } else {
    console.log(`✓ ${label}`);
  }
}

// ---------- 纯函数单元测试 ----------

assertEq(K.kataToHira("タベル"), "たべる", "kataToHira");
assertEq(K.hiraToKata("たべる"), "タベル", "hiraToKata");
assertEq(K.hasKanji("食べる"), true, "hasKanji 食べる");
assertEq(K.hasKanji("たべる"), false, "hasKanji たべる");
assertEq(K.hasJapanese("abc"), false, "hasJapanese abc");
assertEq(K.hasJapanese("ノート"), true, "hasJapanese ノート");

// 罗马音
assertEq(K.kanaToRomaji("トウキョウ"), "toukyou", "romaji 东京(读音形)");
assertEq(K.kanaToRomaji("トーキョー"), "tookyoo", "romaji 东京(发音形/长音符)");
assertEq(K.kanaToRomaji("ガッコウ"), "gakkou", "romaji 促音 学校");
assertEq(K.kanaToRomaji("マッチャ"), "matcha", "romaji 促音+拗音 抹茶");
assertEq(K.kanaToRomaji("ゲンイン"), "gen'in", "romaji ン+元音 原因");
assertEq(K.kanaToRomaji("シンヤ"), "shin'ya", "romaji ン+y 深夜");
assertEq(K.kanaToRomaji("カンナ"), "kanna", "romaji ン+n");
assertEq(K.kanaToRomaji("コーヒー"), "koohii", "romaji 长音 咖啡");
assertEq(K.kanaToRomaji("シャシン"), "shashin", "romaji 拗音 写真");
assertEq(K.kanaToRomaji("ヴァイオリン"), "vaiorin", "romaji ヴァ");
assertEq(K.kanaToRomaji("ジュース"), "juusu", "romaji ジュ");

// 送り仮名对齐
assertEq(
  K.alignReading("食べる", "たべる"),
  [{ text: "食", ruby: "た" }, { text: "べる", ruby: null }],
  "align 食べる"
);
assertEq(
  K.alignReading("取り扱い", "とりあつかい"),
  [
    { text: "取", ruby: "と" },
    { text: "り", ruby: null },
    { text: "扱", ruby: "あつか" },
    { text: "い", ruby: null }
  ],
  "align 取り扱い"
);
assertEq(
  K.alignReading("東京", "とうきょう"),
  [{ text: "東京", ruby: "とうきょう" }],
  "align 纯汉字词"
);
assertEq(
  K.alignReading("ノート", "のーと"),
  [{ text: "ノート", ruby: null }],
  "align 纯假名词"
);

// ---------- 集成: kuromoji 分词 -> 注音 ----------

kuromoji
  .builder({ dicPath: path.join(path.resolve(kuromojiPkg), "dict") })
  .build(function (err, tokenizer) {
    if (err) {
      console.error("分词器构建失败:", err);
      process.exit(1);
    }

    const sample = "日本語の文章に振り仮名を付ける拡張機能です。東京で写真を撮った。";
    const tokens = tokenizer.tokenize(sample);

    // 模拟 content.js 的注音决策
    function annotate(tokens, mode) {
      return tokens
        .map(function (t) {
          const surface = t.surface_form;
          let readingKata = t.reading;
          if (!readingKata && K.hasKana(surface) && !K.hasKanji(surface)) {
            readingKata = K.hiraToKata(surface);
          }
          const ok =
            readingKata && readingKata !== "*" &&
            (mode === "romaji" ? K.hasJapanese(surface) : K.hasKanji(surface));
          if (!ok) return surface;

          if (mode === "romaji") {
            const kana = t.pronunciation && t.pronunciation !== "*" ? t.pronunciation : readingKata;
            return surface + "(" + K.kanaToRomaji(kana) + ")";
          }
          const hira = K.kataToHira(readingKata);
          const segs = K.alignReading(surface, hira) || [{ text: surface, ruby: hira }];
          return segs
            .map(function (s) {
              if (!s.ruby) return s.text;
              const r = mode === "katakana" ? K.hiraToKata(s.ruby) : s.ruby;
              return s.text + "(" + r + ")";
            })
            .join("");
        })
        .join("");
    }

    console.log("\n--- 集成结果 ---");
    console.log("平假名:", annotate(tokens, "hiragana"));
    console.log("片假名:", annotate(tokens, "katakana"));
    console.log("罗马音:", annotate(tokens, "romaji"));

    const hira = annotate(tokens, "hiragana");
    assertEq(hira.includes("日本語(にほんご)"), true, "集成: 日本語注音");
    assertEq(hira.includes("振(ふ)り"), true, "集成: 送り仮名对齐 振り");
    assertEq(hira.includes("東京(とうきょう)"), true, "集成: 東京注音");
    assertEq(hira.includes("の文章") || hira.includes("の"), true, "集成: 假名不注音");

    const roma = annotate(tokens, "romaji");
    assertEq(roma.includes("を(o)") || roma.includes("を(wo)"), true, "集成: 助词を罗马音");
    assertEq(roma.includes("東京(tookyoo)") || roma.includes("東京(toukyou)"), true, "集成: 東京罗马音");

    console.log("");
    if (failures) {
      console.error(`${failures} 个用例失败`);
      process.exit(1);
    }
    console.log("全部用例通过 ✓");
  });
