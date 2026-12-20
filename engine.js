// 골든벨 슬라이드: 글 → 슬라이드 변환, 정답 고치기, 슬라이드 HTML
(function (root) {
  'use strict';

  var ANS = /^(정답|답)(\s*[:：).\-]\s*|\s+)/;
  var MARK = /(?:[①-⑩]|\(\d{1,2}\)|\d{1,2}\))/g;

  var THEMES = {
    apple: { name: '기본', qbg: '#ffffff', abg: '#f5f5f7', fg: '#1d1d1f', accent: '#0066cc' },
    black: { name: '검정', qbg: '#000000', abg: '#1d1d1f', fg: '#f5f5f7', accent: '#ffe98a' },
    board: { name: '칠판', qbg: '#1f3d2b', abg: '#264a34', fg: '#f4f1e8', accent: '#f6e7a1' }
  };
  var FONTS = {
    sans: { name: '산세리프', css: "'Noto Sans KR', sans-serif", face: 'Noto Sans KR' },
    serif: { name: '세리프', css: "'Nanum Myeongjo', serif", face: 'Nanum Myeongjo' },
    other: { name: '기타', css: "'Noto Sans KR', sans-serif", face: 'Noto Sans KR' }
  };

  // 보기 표시 찾기: 줄 처음·공백·? . ! : 뒤, 바로 뒤가 '번'이 아닌 것
  function cutChoices(str) {
    var hits = [], m;
    MARK.lastIndex = 0;
    while ((m = MARK.exec(str))) {
      var before = m.index === 0 || /[\s?？.!:]/.test(str[m.index - 1]);
      if (before && str[m.index + m[0].length] !== '번') hits.push(m);
    }
    return hits.map(function (h, i) {
      var end = i + 1 < hits.length ? hits[i + 1].index : str.length;
      return { mark: h[0], at: h.index, text: str.slice(h.index + h[0].length, end).trim() };
    });
  }

  // 글 → 문항 목록. al: 정답 줄 번호들, end: 문제·보기의 마지막 줄 번호
  function parseItems(text) {
    var items = [];
    String(text || '').split(/\r?\n/).forEach(function (raw, li) {
      var l = raw.trim();
      if (!l) return;
      var m = l.match(ANS), last = items[items.length - 1];
      if (m && last) { last.a.push(l.slice(m[0].length).trim()); last.al.push(li); return; }
      var parts = m ? [] : cutChoices(l);
      if (parts.length && parts[0].at === 0 && last && !last.a.length) {
        last.c = last.c.concat(parts); last.end = li; return;
      }
      if (parts.length >= 2 && parts[0].at > 0) {
        items.push({ q: l.slice(0, parts[0].at).trim(), c: cutChoices(l.slice(parts[0].at)), a: [], al: [], end: li, warn: false });
        return;
      }
      items.push({ q: l, c: [], a: [], al: [], end: li, warn: !!m });
    });
    return items;
  }

  // 정답이 번호뿐이면 보기를 찾아 "③ 목성"으로
  function answerText(it) {
    var a = it.a.join('\n').trim();
    if (!it.c.length || !a) return a;
    var k = -1, cp = a.charCodeAt(0);
    if (cp >= 0x2460 && cp <= 0x2469 && /^.\s*번?$/.test(a)) k = cp - 0x2460;
    else {
      var d = a.match(/^\(?(\d{1,2})\)?\s*(번)?$/);
      if (d) k = +d[1] - 1;
    }
    if (k < 0) it.c.forEach(function (c, i) { if (c.mark === a || c.text === a) k = i; });
    return k >= 0 && it.c[k] ? it.c[k].mark + ' ' + it.c[k].text : a;
  }

  function build(text, title) {
    var items = parseItems(text), slides = [];
    title = String(title || '').trim();
    if (title) slides.push({ kind: 'cover', label: '골든벨', text: title });
    items.forEach(function (it, i) {
      var n = i + 1;
      slides.push({ kind: 'q', n: n, label: 'Q ' + n, text: it.q, choices: it.c, warn: it.warn });
      slides.push({ kind: it.a.length ? 'a' : 'blank', n: n, label: '정답', text: answerText(it), raw: it.a.join(' '), sub: 'Q ' + n + '. ' + it.q, al: it.al, end: it.end });
    });
    return { slides: slides, count: items.length, blanks: slides.filter(function (s) { return s.kind === 'blank'; }).length };
  }

  // 정답 고치기: 첫 정답 줄을 '정답: v'로, 나머지 정답 줄은 지움. 없으면 문제 뒤에 넣음. v가 비면 정답 줄 삭제
  function setAnswer(text, slide, v) {
    var lines = String(text).split(/\r?\n/);
    v = String(v || '').replace(/\s*\n\s*/g, ' ').trim();
    if (slide.al.length) {
      var first = slide.al[0];
      lines = lines.filter(function (x, i) { return slide.al.indexOf(i) < 0 || i === first; });
      if (v) lines[first] = '정답: ' + v; else lines.splice(first, 1);
    } else if (v) {
      lines.splice(slide.end + 1, 0, '정답: ' + v);
    }
    return lines.join('\n');
  }

  function ink(hex) {
    var n = parseInt(String(hex).slice(1), 16);
    var l = 0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255);
    return l > 150 ? '#1d1d1f' : '#ffffff';
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function fontCss(look) {
    var k = look.font || 'sans', name = String(look.fontName || '').replace(/["';{}<>\\]/g, '').trim();
    return k === 'other' && name ? "'" + name + "', 'Noto Sans KR', sans-serif" : FONTS[k].css;
  }

  // 질문 글씨 크기(1920×1080 기준 비율, cqw)
  function qSize(s) {
    if (s.kind === 'cover') return 6.25;
    if (s.choices && s.choices.length) return 3.9;
    var len = s.text.length;
    return len > 60 ? 3.1 : len > 30 ? 4.1 : 5.3;
  }

  // 슬라이드 한 장의 HTML. 부모 .gb-slide가 container-type: inline-size
  function slideHTML(s, look, foot, pos, still) {
    var tag = still ? 'div' : 'button type="button"', end = still ? 'div' : 'button';
    var C = look.colors, sc = look.scale || 1, isA = s.kind === 'a' || s.kind === 'blank';
    var bg = isA ? C.abg : C.qbg, main = isA ? C.accent : C.fg;
    var h = '<div class="gb-slide" style="background:' + esc(bg) + ';color:' + esc(C.fg) + ';font-family:' + esc(fontCss(look)) + '">';
    h += '<span class="gb-pill" style="background:' + esc(C.accent) + ';color:' + ink(C.accent) + '">' + esc(s.label) + '</span>';
    h += '<div class="gb-in"><div class="gb-body">';
    if (isA) h += '<p class="gb-sub">' + esc(s.sub) + '</p>';
    if (s.kind === 'blank') {
      h += '<' + tag + ' class="gb-blank gb-edit" style="border-color:' + esc(C.fg) + ';color:' + esc(C.fg) + '"' + (still ? '' : ' aria-label="빈 정답 채우기"') + '><span>' + (still ? '' : '눌러서 정답 입력') + '</span></' + end + '>';
    } else if (s.kind === 'a') {
      h += '<' + tag + ' class="gb-main gb-edit" style="color:' + esc(main) + ';font-size:calc(8.75cqw * ' + sc + ')">' + esc(s.text) + '</' + end + '>';
    } else {
      h += '<p class="gb-main" style="color:' + esc(main) + ';font-size:calc(' + qSize(s) + 'cqw * ' + sc + ')">' + esc(s.text) + '</p>';
    }
    if (s.choices && s.choices.length) {
      var two = s.choices.length > 2 && s.choices.every(function (c) { return c.text.length <= 8; });
      h += '<div class="gb-choices' + (two ? ' two' : '') + '" style="font-size:calc(4.45cqw * ' + sc + ')">';
      s.choices.forEach(function (c) {
        h += '<p><b style="color:' + esc(C.accent) + '">' + esc(c.mark) + '</b><span>' + esc(c.text) + '</span></p>';
      });
      h += '</div>';
    }
    h += '</div></div>';
    h += '<div class="gb-foot"><span>' + BELL + esc(foot) + '</span><span>' + esc(pos) + '</span></div>';
    return h + '</div>';
  }

  var BELL = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>';

  // 슬라이드 공통 CSS (앱과 내려받은 HTML이 같이 씀)
  var SLIDE_CSS = [
    '.gb-slide{position:relative;container-type:inline-size;width:100%;aspect-ratio:16/9;overflow:hidden;text-align:center;line-height:1.3}',
    '.gb-in{position:absolute;inset:0;padding:9cqw 5cqw 6.5cqw;display:flex;flex-direction:column;justify-content:center;align-items:center}',
    '.gb-slide *{box-sizing:border-box}',
    '.gb-pill{position:absolute;top:3.75cqw;left:5cqw;padding:.78cqw 2.19cqw;border-radius:999px;font-size:2.34cqw;font-weight:800;line-height:1.2}',
    '.gb-body{display:flex;flex-direction:column;align-items:center;gap:2.19cqw;max-width:100%}',
    '.gb-sub{margin:0;font-size:2.19cqw;font-weight:600;opacity:.75}',
    '.gb-main{margin:0;max-width:80cqw;font-weight:800;word-break:keep-all;white-space:pre-line;overflow-wrap:anywhere}',
    'button.gb-main{border:0;background:none;font-family:inherit;padding:.5cqw 1.5cqw;border-radius:1.2cqw;cursor:text}',
    '.gb-blank{display:flex;align-items:center;justify-content:center;width:48.4cqw;height:13.3cqw;border:3px dashed;border-radius:1.9cqw;background:none;font:inherit;font-size:1.8cqw;cursor:text}',
    '.gb-blank span{opacity:.45}',
    '.gb-choices{display:grid;grid-template-columns:minmax(0,1fr);gap:1.1cqw 6.25cqw;text-align:left}',
    '.gb-choices.two{grid-template-columns:repeat(2,minmax(0,1fr))}',
    '.gb-choices p{margin:0;display:flex;gap:1.65cqw;font-weight:600;line-height:1.25}',
    '.gb-choices b{font-weight:800}',
    '.gb-foot{position:absolute;left:5cqw;right:5cqw;bottom:3.44cqw;display:flex;justify-content:space-between;align-items:center;font-size:1.72cqw;font-weight:600;opacity:.8}',
    '.gb-foot span{display:flex;align-items:center;gap:.78cqw}',
    '.gb-foot svg{width:2.66cqw;height:2.66cqw}'
  ].join('\n');

  var api = { THEMES: THEMES, FONTS: FONTS, parseItems: parseItems, build: build, setAnswer: setAnswer, slideHTML: slideHTML, SLIDE_CSS: SLIDE_CSS, fontCss: fontCss, qSize: qSize, ink: ink, esc: esc };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GB = api;
})(this);
