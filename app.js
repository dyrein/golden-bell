// 골든벨 슬라이드 화면
(function () {
  'use strict';
  var KEY = 'goldenbell.v1';
  var $ = function (id) { return document.getElementById(id); };
  var GB = window.GB;
  document.getElementById('slide-css').textContent = GB.SLIDE_CSS;

  var SAMPLE = '우리나라의 수도는 어디일까요?\n정답: 서울\n물이 어는 온도는 몇 도일까요?\n답 0도\n태양계에서 가장 큰 행성은? ① 지구 ② 화성 ③ 목성 ④ 금성\n정답 ③\n세종대왕이 만든 글자의 이름은?\n1) 한자\n2) 훈민정음\n3) 이두\n정답: 2\n1년은 몇 개월일까요?';

  function today() { var d = new Date(); return (d.getMonth() + 1) + '. ' + d.getDate() + '.'; }
  function uid() { return 'q' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function newLook() { return { theme: 'apple', colors: Object.assign({}, GB.THEMES.apple), scale: 1, font: 'sans', fontName: '' }; }
  function newQuiz(title, text) { return { id: uid(), title: title || '', text: text || '', date: today(), look: newLook() }; }

  var S = load();
  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY));
      if (d && Array.isArray(d.quizzes) && d.quizzes.length) return d;
    } catch (e) { /* 저장소 없음 */ }
    var q = newQuiz('골든벨 퀴즈 예시', SAMPLE);
    return { quizzes: [q], cur: q.id };
  }
  var timer;
  function store() {
    clearTimeout(timer);
    timer = setTimeout(function () { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('이 브라우저에는 저장할 수 없습니다.'); } }, 600);
  }
  function cur() { return S.quizzes.filter(function (q) { return q.id === S.cur; })[0] || S.quizzes[0]; }
  function touch(patch) { Object.assign(cur(), patch, { date: today() }); store(); }

  var built = { slides: [] };
  function rebuild() { var q = cur(); built = GB.build(q.text, q.title); }
  function pos(i) { return (i + 1) + ' / ' + built.slides.length; }

  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('on'); }, 3500);
  }

  // ---------- 그리기 ----------
  function renderList() {
    var box = $('quizList'); box.textContent = '';
    S.quizzes.forEach(function (q) {
      var on = q.id === cur().id, first = (q.text.split('\n')[0] || '').trim();
      var div = document.createElement('div'); div.className = 'quiz' + (on ? ' on' : '');
      var open = document.createElement('button');
      var b = document.createElement('b'); b.textContent = q.title.trim() || first || '빈 퀴즈';
      var sm = document.createElement('small'); sm.textContent = '문제 ' + GB.parseItems(q.text).length + ' · ' + q.date;
      open.append(b, sm);
      open.onclick = function () { S.cur = q.id; confirmDel = null; store(); renderAll(); };
      div.append(open);
      if (on) {
        var acts = document.createElement('div'); acts.className = 'acts';
        var dup = document.createElement('button'); dup.textContent = '복제';
        dup.onclick = function () {
          var n = JSON.parse(JSON.stringify(q)); n.id = uid(); n.title = (q.title || first) + ' 사본'; n.date = today();
          S.quizzes.unshift(n); S.cur = n.id; store(); renderAll();
        };
        var del = document.createElement('button'); del.className = 'del';
        del.textContent = confirmDel === q.id ? '한 번 더 누르면 지움' : '지우기';
        del.onclick = function () {
          if (confirmDel !== q.id) { confirmDel = q.id; renderList(); return; }
          confirmDel = null;
          S.quizzes = S.quizzes.filter(function (x) { return x.id !== q.id; });
          if (!S.quizzes.length) S.quizzes = [newQuiz()];
          S.cur = S.quizzes[0].id; store(); renderAll();
        };
        acts.append(dup, del); div.append(acts);
      }
      box.append(div);
    });
  }
  var confirmDel = null;

  function renderOpts() {
    var L = cur().look;
    document.querySelectorAll('[data-scale]').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.scale === L.scale)); });
    document.querySelectorAll('[data-font]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.font === L.font)); });
    document.querySelectorAll('[data-theme]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.theme === L.theme)); });
    ['qbg', 'abg', 'fg', 'accent'].forEach(function (k) { $('c_' + k).value = L.colors[k]; });
    $('otherFont').hidden = L.font !== 'other';
    if (document.activeElement !== $('fontName')) $('fontName').value = L.fontName || '';
  }

  function renderThumbs() {
    rebuild();
    var q = cur(), box = $('thumbs');
    $('stats').textContent = '문제 ' + built.count + ' · 빈 정답 ' + built.blanks + ' · 슬라이드 ' + built.slides.length;
    if (!built.slides.length) { box.innerHTML = '<p id="empty">왼쪽 칸에 문제를 적으면 여기에 슬라이드가 생깁니다.</p>'; return; }
    box.innerHTML = built.slides.map(function (s, i) {
      var tag = s.warn ? '<span class="tag warn">정답 줄이 먼저 와서 문제로 처리</span>' : s.kind === 'blank' ? '<span class="tag">빈 정답</span>' : '';
      return '<button data-i="' + i + '" class="' + (s.kind === 'cover' ? 'cover' : '') + '" aria-label="' + (i + 1) + '번째 슬라이드부터 발표">' +
        GB.slideHTML(s, q.look, q.title, pos(i), true) + tag + '</button>';
    }).join('');
  }

  function renderAll() {
    var q = cur();
    $('title').value = q.title;
    if (document.activeElement !== $('text')) $('text').value = q.text;
    renderList(); renderOpts(); renderThumbs();
  }

  // ---------- 입력 ----------
  $('title').addEventListener('input', function (e) { touch({ title: e.target.value }); renderList(); renderThumbs(); });
  $('text').addEventListener('input', function (e) { touch({ text: e.target.value }); renderList(); renderThumbs(); });
  $('newQuiz').onclick = function () { var n = newQuiz(); S.quizzes.unshift(n); S.cur = n.id; store(); renderAll(); $('text').focus(); };
  document.querySelectorAll('[data-scale]').forEach(function (b) { b.onclick = function () { cur().look.scale = +b.dataset.scale; touch({}); renderOpts(); renderThumbs(); }; });
  document.querySelectorAll('[data-font]').forEach(function (b) { b.onclick = function () { cur().look.font = b.dataset.font; touch({}); renderOpts(); renderThumbs(); }; });
  document.querySelectorAll('[data-theme]').forEach(function (b) {
    b.onclick = function () { var L = cur().look; L.theme = b.dataset.theme; L.colors = Object.assign({}, GB.THEMES[L.theme]); touch({}); renderOpts(); renderThumbs(); };
  });
  ['qbg', 'abg', 'fg', 'accent'].forEach(function (k) {
    $('c_' + k).addEventListener('input', function (e) { var L = cur().look; L.colors[k] = e.target.value; L.theme = ''; touch({}); renderOpts(); renderThumbs(); });
  });
  $('fontName').addEventListener('input', function (e) { cur().look.fontName = e.target.value; touch({}); renderThumbs(); });
  $('loadFonts').onclick = function () {
    if (!window.queryLocalFonts) { $('fontMsg').textContent = '이 브라우저는 글꼴 목록을 줄 수 없습니다(크롬·엣지 PC만 가능). 이름을 직접 적어 주세요.'; return; }
    window.queryLocalFonts().then(function (list) {
      var names = Array.from(new Set(list.map(function (f) { return f.family; }))).sort();
      var dl = $('localFonts'); dl.textContent = '';
      names.forEach(function (n) { var o = document.createElement('option'); o.value = n; dl.append(o); });
      $('fontMsg').textContent = '글꼴 ' + names.length + '개를 불러왔습니다. 이름 칸을 누르면 목록이 나옵니다.';
    }).catch(function () { $('fontMsg').textContent = '글꼴 목록을 받지 못했습니다. 이름을 직접 적어 주세요.'; });
  };
  $('thumbs').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-i]'); if (b) present(+b.dataset.i);
  });

  // ---------- 발표 ----------
  var idx = 0, editing = false;
  function present(i) {
    if (!built.slides.length) { toast('먼저 문제를 적어 주세요.'); return; }
    idx = Math.max(0, Math.min(i || 0, built.slides.length - 1));
    $('show').classList.add('on'); drawStage();
    var el = document.documentElement;
    if (el.requestFullscreen && !document.fullscreenElement) el.requestFullscreen().catch(function () {});
  }
  function drawStage() {
    var q = cur(); editing = false;
    $('stage').innerHTML = GB.slideHTML(built.slides[idx], q.look, q.title, pos(idx));
    $('pos').textContent = pos(idx);
  }
  function go(d) { if (editing) return; var n = idx + d; if (n < 0 || n >= built.slides.length) return; idx = n; drawStage(); }
  function exit() {
    $('show').classList.remove('on'); editing = false;
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {});
    renderAll();
  }
  $('start').onclick = function () { present(0); };
  $('prev').onclick = function () { go(-1); };
  $('next').onclick = function () { go(1); };
  $('exit').onclick = exit;
  $('stage').addEventListener('click', function (e) {
    if (e.target.closest('input')) return;
    var ed = e.target.closest('.gb-edit');
    if (ed) { startEdit(ed); return; }
    if (!editing) go(1);
  });
  document.addEventListener('keydown', function (e) {
    if (!$('show').classList.contains('on') || editing) return;
    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown' || e.key === 'Enter') { e.preventDefault(); go(1); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(-1); }
    else if (e.key === 'Escape') exit();
  });

  // 발표 중 정답 고치기
  function startEdit(el) {
    var s = built.slides[idx], C = cur().look.colors;
    editing = true;
    var inp = document.createElement('input');
    inp.className = 'gb-answer'; inp.setAttribute('aria-label', '정답');
    inp.value = s.raw || '';
    inp.style.background = C.abg; inp.style.color = C.accent; inp.style.borderColor = C.accent;
    var help = document.createElement('p');
    help.className = 'gb-sub'; help.style.fontSize = '1.5cqw'; help.textContent = 'Enter 저장 · Esc 취소 · 비우면 빈 정답';
    el.replaceWith(inp); inp.after(help);
    inp.focus(); inp.select();
    var done = false;
    function finish(save) {
      if (done) return; done = true;
      if (save) {
        var q = cur(), text = GB.setAnswer(q.text, s, inp.value);
        if (text !== q.text) { touch({ text: text }); rebuild(); }
      }
      drawStage();
    }
    inp.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.key === 'Enter') { e.preventDefault(); finish(true); }
      if (e.key === 'Escape') { e.preventDefault(); finish(false); }
    });
    inp.addEventListener('blur', function () { finish(true); });
  }

  // ---------- 다운로드 ----------
  function fileName(ext) {
    var q = cur(), name = (q.title || (q.text.split('\n')[0] || '') || '골든벨').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
    return (name || '골든벨') + '.' + ext;
  }
  var dlCap = null;
  if (window.claude && window.claude.use) window.claude.use('downloads').then(function (d) { dlCap = d; }).catch(function () {});
  function saveFile(name, data) {
    if (!dlCap && window.claude && window.claude.use) {
      return Promise.race([window.claude.use('downloads'), new Promise(function (r) { setTimeout(r, 5000); })]).then(function (d) {
        if (d) { dlCap = d; return saveFile(name, data); }
        toast('이 화면에서는 파일을 저장할 수 없습니다. claude.ai에서 앱을 열어 주세요.');
      });
    }
    if (dlCap) {
      return dlCap.save({ filename: name, data: data }).then(function () { toast(name + ' 저장'); }, function (e) {
        if (e && e.code === 'declined') return;
        toast('파일을 저장하지 못했습니다' + (e && e.code ? ' (' + e.code + ')' : '') + '.');
      });
    }
    var url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: 'text/html' }));
    var a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
    return Promise.resolve();
  }

  // 발표용 HTML 한 파일
  function exportHTML() {
    rebuild();
    if (!built.slides.length) { toast('먼저 문제를 적어 주세요.'); return; }
    var q = cur();
    var slides = built.slides.map(function (s, i) { return '<section>' + GB.slideHTML(s, q.look, q.title, pos(i), true) + '</section>'; }).join('\n');
    var html = '<!DOCTYPE html>\n<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
      '<title>' + GB.esc(q.title || '골든벨') + '</title>' +
      '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nanum+Myeongjo:wght@400;700;800&family=Noto+Sans+KR:wght@400;600;800&display=swap">' +
      '<style>html,body{margin:0;height:100%;background:#0a0a0c}body{display:flex;align-items:center;justify-content:center;cursor:pointer}' +
      'section{display:none;width:min(100vw,calc(100vh*16/9))}section.on{display:block}\n' + GB.SLIDE_CSS + '</style></head><body>\n' + slides +
      '\n<script>var s=document.querySelectorAll("section"),i=0;function g(n){if(n<0||n>=s.length)return;s[i].classList.remove("on");i=n;s[i].classList.add("on")}s[0].classList.add("on");' +
      'document.body.onclick=function(){g(i+1)};document.onkeydown=function(e){if(/ArrowRight|PageDown| |Enter/.test(e.key)){e.preventDefault();g(i+1)}else if(/ArrowLeft|PageUp/.test(e.key))g(i-1);else if(e.key==="f"&&document.documentElement.requestFullscreen)document.documentElement.requestFullscreen()};<\/script>\n</body></html>\n';
    saveFile(fileName('html'), html);
  }

  // PPTX: pptxgenjs를 누를 때 불러옴
  function loadPptx() {
    if (window.PptxGenJS) return Promise.resolve();
    return new Promise(function (ok, no) {
      var sc = document.createElement('script'); sc.src = 'vendor/pptxgen.bundle.js'; sc.onload = ok; sc.onerror = no; document.head.append(sc);
    });
  }
  function hex(c) { return String(c).replace('#', '').toUpperCase(); }
  function exportPPTX() {
    rebuild();
    if (!built.slides.length) { toast('먼저 문제를 적어 주세요.'); return; }
    toast('PPTX를 만드는 중입니다…');
    loadPptx().then(function () {
      var q = cur(), L = q.look, C = L.colors, sc = L.scale || 1;
      var face = L.font === 'other' && L.fontName.trim() ? L.fontName.trim() : GB.FONTS[L.font].face;
      var pt = function (cqw) { return Math.round(cqw * 9.6 * sc * 10) / 10; };
      var p = new window.PptxGenJS(); p.layout = 'LAYOUT_WIDE'; p.title = q.title || '골든벨';
      built.slides.forEach(function (s, i) {
        var isA = s.kind === 'a' || s.kind === 'blank', sl = p.addSlide();
        sl.background = { color: hex(isA ? C.abg : C.qbg) };
        var base = { fontFace: face, color: hex(C.fg), align: 'center', valign: 'middle', margin: 0 };
        sl.addText(s.label, Object.assign({}, base, { x: 0.667, y: 0.5, w: 0.45 + s.label.length * 0.28, h: 0.58, fontSize: 22.5, bold: true, color: hex(GB.ink(C.accent)), shape: p.ShapeType.roundRect, rectRadius: 0.29, fill: { color: hex(C.accent) } }));
        sl.addText(q.title || '', Object.assign({}, base, { x: 0.667, y: 6.75, w: 8, h: 0.4, fontSize: 16.5, align: 'left' }));
        sl.addText(pos(i), Object.assign({}, base, { x: 9.667, y: 6.75, w: 3, h: 0.4, fontSize: 16.5, align: 'right' }));
        if (isA) {
          sl.addText(s.sub, Object.assign({}, base, { x: 0.667, y: 1.7, w: 12, h: 0.6, fontSize: 21 }));
          if (s.kind === 'blank') sl.addShape(p.ShapeType.roundRect, { x: 3.44, y: 2.7, w: 6.45, h: 1.77, rectRadius: 0.25, line: { color: hex(C.fg), width: 2.25, dashType: 'dash' }, fill: { type: 'none' } });
          else sl.addText(s.text, Object.assign({}, base, { x: 0.667, y: 2.4, w: 12, h: 3.4, fontSize: pt(8.75), bold: true, color: hex(C.accent), fit: 'shrink' }));
          return;
        }
        if (s.choices && s.choices.length) {
          sl.addText(s.text, Object.assign({}, base, { x: 0.667, y: 1.25, w: 12, h: 1.2, fontSize: pt(3.9), bold: true }));
          var two = s.choices.length > 2 && s.choices.every(function (c) { return c.text.length <= 8; });
          var runs = function (list) {
            var r = [];
            list.forEach(function (c, k) {
              r.push({ text: c.mark + '  ', options: { color: hex(C.accent), bold: true } });
              r.push({ text: c.text, options: { breakLine: k < list.length - 1 } });
            });
            return r;
          };
          var opt = Object.assign({}, base, { y: 2.6, h: 3.8, fontSize: pt(4.45), align: 'left', valign: 'top', paraSpaceAfter: 6, fit: 'shrink' });
          if (two) {
            var left = [], right = [];
            s.choices.forEach(function (c, k) { (k % 2 ? right : left).push(c); });
            sl.addText(runs(left), Object.assign({}, opt, { x: 2.2, w: 4.6 }));
            sl.addText(runs(right), Object.assign({}, opt, { x: 7.2, w: 4.6 }));
          } else {
            sl.addText(runs(s.choices), Object.assign({}, opt, { x: 1.667, w: 10 }));
          }
          return;
        }
        sl.addText(s.text, Object.assign({}, base, { x: 0.667, y: 1.2, w: 12, h: 5.2, fontSize: pt(GB.qSize(s)), bold: true, fit: 'shrink' }));
      });
      return p.write({ outputType: 'blob' }).then(function (blob) { return saveFile(fileName('pptx'), blob); });
    }).catch(function () { toast('PPTX를 만들지 못했습니다.'); });
  }
  $('dlHtml').onclick = exportHTML;
  $('dlPptx').onclick = exportPPTX;

  // ---------- 목록 내보내기·불러오기 ----------
  $('exportList').onclick = function () {
    var data = JSON.stringify({ app: 'goldenbell', v: 1, quizzes: S.quizzes }, null, 1);
    saveFile('골든벨 퀴즈 목록.json', dlCap || window.claude ? data : new Blob([data], { type: 'application/json' }));
  };
  $('importList').onclick = function () { $('importFile').click(); };
  $('importFile').onchange = function (e) {
    var f = e.target.files[0]; if (!f) return;
    f.text().then(function (t) {
      var d = JSON.parse(t), list = (d && d.quizzes) || [];
      var ok = list.filter(function (q) { return q && typeof q.text === 'string'; }).map(function (q) {
        var L = Object.assign(newLook(), q.look || {});
        L.colors = Object.assign({}, GB.THEMES.apple, (q.look && q.look.colors) || {});
        return { id: uid(), title: String(q.title || ''), text: q.text, date: String(q.date || today()), look: L };
      });
      if (!ok.length) throw new Error('empty');
      S.quizzes = ok.concat(S.quizzes); S.cur = ok[0].id; store(); renderAll();
      toast('퀴즈 ' + ok.length + '개를 불러왔습니다.');
    }).catch(function () { toast('골든벨 퀴즈 목록 파일이 아닙니다.'); });
    e.target.value = '';
  };

  renderAll();
})();
