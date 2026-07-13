/**
 * kana.js — 假名/罗马音转换与读音对齐工具
 *
 * 在浏览器内容脚本中挂载到 globalThis.JFRKana;
 * 在 Node (测试) 中通过 module.exports 导出。
 */
(function (root) {
  "use strict";

  // ---------- 字符判定 ----------

  var KANJI_RE = /[㐀-䶿一-鿿豈-﫿々〇]/; // 含 々 〇
  var KANA_RE = /[ぁ-ゖァ-ヺー]/; // 平/片假名 + 长音符
  var JA_RE = new RegExp(KANJI_RE.source + "|" + KANA_RE.source);

  function hasKanji(s) {
    return KANJI_RE.test(s);
  }
  function hasKana(s) {
    return KANA_RE.test(s);
  }
  function hasJapanese(s) {
    return JA_RE.test(s);
  }

  // ---------- 片假名 <-> 平假名 ----------

  function kataToHira(s) {
    return s.replace(/[ァ-ヶ]/g, function (ch) {
      return String.fromCharCode(ch.charCodeAt(0) - 0x60);
    });
  }

  function hiraToKata(s) {
    return s.replace(/[ぁ-ゖ]/g, function (ch) {
      return String.fromCharCode(ch.charCodeAt(0) + 0x60);
    });
  }

  // ---------- 片假名 -> 罗马音 (Hepburn 风格) ----------

  var DIGRAPHS = {
    "キャ": "kya", "キュ": "kyu", "キョ": "kyo", "キェ": "kye",
    "シャ": "sha", "シュ": "shu", "ショ": "sho", "シェ": "she",
    "チャ": "cha", "チュ": "chu", "チョ": "cho", "チェ": "che",
    "ニャ": "nya", "ニュ": "nyu", "ニョ": "nyo", "ニェ": "nye",
    "ヒャ": "hya", "ヒュ": "hyu", "ヒョ": "hyo", "ヒェ": "hye",
    "ミャ": "mya", "ミュ": "myu", "ミョ": "myo",
    "リャ": "rya", "リュ": "ryu", "リョ": "ryo",
    "ギャ": "gya", "ギュ": "gyu", "ギョ": "gyo",
    "ジャ": "ja", "ジュ": "ju", "ジョ": "jo", "ジェ": "je",
    "ヂャ": "ja", "ヂュ": "ju", "ヂョ": "jo",
    "ビャ": "bya", "ビュ": "byu", "ビョ": "byo",
    "ピャ": "pya", "ピュ": "pyu", "ピョ": "pyo",
    "ファ": "fa", "フィ": "fi", "フェ": "fe", "フォ": "fo", "フュ": "fyu",
    "ウィ": "wi", "ウェ": "we", "ウォ": "wo",
    "ヴァ": "va", "ヴィ": "vi", "ヴェ": "ve", "ヴォ": "vo",
    "ティ": "ti", "トゥ": "tu", "テュ": "tyu",
    "ディ": "di", "ドゥ": "du", "デュ": "dyu",
    "ツァ": "tsa", "ツィ": "tsi", "ツェ": "tse", "ツォ": "tso",
    "イェ": "ye"
  };

  var MONOGRAPHS = {
    "ア": "a", "イ": "i", "ウ": "u", "エ": "e", "オ": "o",
    "カ": "ka", "キ": "ki", "ク": "ku", "ケ": "ke", "コ": "ko",
    "サ": "sa", "シ": "shi", "ス": "su", "セ": "se", "ソ": "so",
    "タ": "ta", "チ": "chi", "ツ": "tsu", "テ": "te", "ト": "to",
    "ナ": "na", "ニ": "ni", "ヌ": "nu", "ネ": "ne", "ノ": "no",
    "ハ": "ha", "ヒ": "hi", "フ": "fu", "ヘ": "he", "ホ": "ho",
    "マ": "ma", "ミ": "mi", "ム": "mu", "メ": "me", "モ": "mo",
    "ヤ": "ya", "ユ": "yu", "ヨ": "yo",
    "ラ": "ra", "リ": "ri", "ル": "ru", "レ": "re", "ロ": "ro",
    "ワ": "wa", "ヰ": "i", "ヱ": "e", "ヲ": "o", "ン": "n",
    "ガ": "ga", "ギ": "gi", "グ": "gu", "ゲ": "ge", "ゴ": "go",
    "ザ": "za", "ジ": "ji", "ズ": "zu", "ゼ": "ze", "ゾ": "zo",
    "ダ": "da", "ヂ": "ji", "ヅ": "zu", "デ": "de", "ド": "do",
    "バ": "ba", "ビ": "bi", "ブ": "bu", "ベ": "be", "ボ": "bo",
    "パ": "pa", "ピ": "pi", "プ": "pu", "ペ": "pe", "ポ": "po",
    "ヴ": "vu",
    "ァ": "a", "ィ": "i", "ゥ": "u", "ェ": "e", "ォ": "o",
    "ャ": "ya", "ュ": "yu", "ョ": "yo", "ヮ": "wa"
  };

  var VOWELS = { a: 1, i: 1, u: 1, e: 1, o: 1 };

  /**
   * 片假名(或平假名)读音 -> 罗马音。
   * 处理: 拗音、促音(ッ -> 双写辅音, ッチ -> tchi)、
   * 长音符(ー -> 重复前一元音)、ン 在元音/y 前加隔音号。
   */
  function kanaToRomaji(kana) {
    var s = hiraToKata(kana);
    var out = "";
    var i = 0;
    var sokuon = false;

    while (i < s.length) {
      var ch = s[i];

      if (ch === "ッ") {
        sokuon = true;
        i++;
        continue;
      }

      if (ch === "ー") {
        var last = out.charAt(out.length - 1);
        if (VOWELS[last]) out += last;
        i++;
        continue;
      }

      var syl = null;
      if (i + 1 < s.length) {
        syl = DIGRAPHS[s.substr(i, 2)];
        if (syl) i += 2;
      }
      if (!syl) {
        syl = MONOGRAPHS[ch];
        if (syl) i += 1;
      }
      if (!syl) {
        // 非假名字符原样输出
        out += ch;
        i++;
        sokuon = false;
        continue;
      }

      if (sokuon) {
        out += syl.charAt(0) === "c" ? "t" : syl.charAt(0);
        sokuon = false;
      }

      // ン(唯一以 n 结尾的音节)后接元音或 y 时加隔音号: げんいん -> gen'in
      if (out.charAt(out.length - 1) === "n" && /^[aiueoy]/.test(syl)) {
        out += "'";
      }

      out += syl;
    }

    return out;
  }

  // ---------- 读音对齐 (送り仮名处理) ----------

  var RE_ESCAPE = /[.*+?^${}()|[\]\\]/g;

  /**
   * 把词面(surface)按 汉字段/假名段 切分,并用假名段作锚点
   * 从整词读音中反推每个汉字段的读音。
   *
   * 例: surface="食べる", reading="タベル"
   *  -> [{text:"食", ruby:"た"}, {text:"べる", ruby:null}]
   *
   * 对不上时返回 null(调用方回退为整词注音)。
   * @param {string} surface 词面
   * @param {string} readingHira 整词读音(平假名)
   */
  function alignReading(surface, readingHira) {
    // 切分为 汉字段 / 非汉字段
    var segs = [];
    var cur = "";
    var curIsKanji = null;
    for (var i = 0; i < surface.length; i++) {
      var ch = surface[i];
      var isK = KANJI_RE.test(ch);
      if (curIsKanji === null || isK === curIsKanji) {
        cur += ch;
      } else {
        segs.push({ text: cur, kanji: curIsKanji });
        cur = ch;
      }
      curIsKanji = isK;
    }
    if (cur) segs.push({ text: cur, kanji: curIsKanji });

    if (segs.length === 1) {
      return segs[0].kanji
        ? [{ text: surface, ruby: readingHira }]
        : [{ text: surface, ruby: null }];
    }

    // 用非汉字段(转平假名)作为正则锚点
    var pattern = "^";
    for (var j = 0; j < segs.length; j++) {
      if (segs[j].kanji) {
        pattern += "(.+?)";
      } else {
        pattern += kataToHira(segs[j].text).replace(RE_ESCAPE, "\\$&");
      }
    }
    pattern += "$";

    var m = new RegExp(pattern).exec(readingHira);
    if (!m) return null;

    var result = [];
    var g = 1;
    for (var k = 0; k < segs.length; k++) {
      if (segs[k].kanji) {
        result.push({ text: segs[k].text, ruby: m[g++] });
      } else {
        result.push({ text: segs[k].text, ruby: null });
      }
    }
    return result;
  }

  var api = {
    hasKanji: hasKanji,
    hasKana: hasKana,
    hasJapanese: hasJapanese,
    kataToHira: kataToHira,
    hiraToKata: hiraToKata,
    kanaToRomaji: kanaToRomaji,
    alignReading: alignReading
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  root.JFRKana = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
