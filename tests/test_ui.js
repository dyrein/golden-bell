// NODE_PATH=<jsdom 설치 위치>/node_modules node tests/test_ui.js
const { JSDOM } = require('jsdom'), fs = require('fs'), path = require('path'), assert = require('assert');
const dir = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8')
  .replace(/<link[^>]*>/g, '')
  .replace('<script src="engine.js"></script>', () => '<script>' + fs.readFileSync(path.join(dir, 'engine.js'), 'utf8') + '</script>')
  .replace('<script src="app.js"></script>', () => '<script>' + fs.readFileSync(path.join(dir, 'app.js'), 'utf8') + '</script>');

function open(saved) {
  const dom = new JSDOM(html, {
    runScripts: 'dangerously', url: 'https://example.test/',
    beforeParse(w) {
      if (saved) w.localStorage.setItem('goldenbell.v1', saved);
      w.URL.createObjectURL = () => 'blob:x'; w.URL.revokeObjectURL = () => {};
      w.HTMLAnchorElement.prototype.click = function () { w.__dl = this.download; };
    }
  });
  return dom.window;
}
const input = (w, el, v) => { el.value = v; el.dispatchEvent(new w.Event('input', { bubbles: true })); };

(async () => {
  let w = open(), $ = id => w.document.getElementById(id);
  // 예시: 표지 1 + 문제 5개 × 2 = 11장, 빈 정답 1
  assert.strictEqual($('thumbs').querySelectorAll('button[data-i]').length, 11);
  assert.match($('stats').textContent, /문제 5 · 빈 정답 1 · 슬라이드 11/);

  // 글 고치기 → 미리보기·목록 갱신
  input(w, $('text'), '문제 하나\n정답: 가\n문제 둘');
  assert.strictEqual($('thumbs').querySelectorAll('button[data-i]').length, 5);
  assert.match($('quizList').textContent, /문제 2/);

  // 색 프리셋, 컬러 피커, 글씨 크기, 글꼴
  w.document.querySelector('[data-theme="board"]').click();
  assert.strictEqual($('c_qbg').value, '#1f3d2b');
  assert.match($('thumbs').innerHTML, /background:#1f3d2b/);
  input(w, $('c_accent'), '#ff0000');
  assert.strictEqual(w.document.querySelector('[data-theme="board"]').getAttribute('aria-pressed'), 'false');
  w.document.querySelector('[data-scale="1.2"]').click();
  assert.match($('thumbs').innerHTML, /\* 1\.2\)/);
  w.document.querySelector('[data-font="other"]').click();
  assert.strictEqual($('otherFont').hidden, false);
  input(w, $('fontName'), '맑은 고딕');
  assert.match($('thumbs').innerHTML, /맑은 고딕/);

  // 발표: 미리보기 3번째(정답) → 다음(빈 정답) → 빈칸 눌러 입력
  $('thumbs').querySelector('button[data-i="2"]').click();
  assert($('show').classList.contains('on'));
  assert.strictEqual($('pos').textContent, '3 / 5');
  $('stage').querySelector('.gb-main').click();           // 정답 글씨 → 입력 칸
  const inp = $('stage').querySelector('input.gb-answer');
  assert.strictEqual(inp.value, '가');
  inp.value = '나';
  inp.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  assert.strictEqual($('stage').querySelector('.gb-main').textContent, '나');
  $('next').click(); $('next').click();
  assert.strictEqual($('pos').textContent, '5 / 5');
  $('stage').querySelector('.gb-blank').click();
  const inp2 = $('stage').querySelector('input.gb-answer');
  inp2.value = '다';
  inp2.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  $('exit').click();
  assert.strictEqual($('text').value, '문제 하나\n정답: 나\n문제 둘\n정답: 다');

  // 키보드 넘기기
  $('start').click();
  w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'ArrowRight' }));
  assert.strictEqual($('pos').textContent, '2 / 5');
  w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape' }));
  assert(!$('show').classList.contains('on'));

  // HTML 다운로드(브라우저 내려받기)
  $('dlHtml').click();
  assert.match(w.__dl, /\.html$/);

  // 저장 → 새로 열어도 유지, 새 퀴즈·복제·두 번 눌러 지우기
  await new Promise(r => setTimeout(r, 700));
  const saved = w.localStorage.getItem('goldenbell.v1');
  w = open(saved); const $2 = id => w.document.getElementById(id);
  assert.strictEqual($2('text').value, '문제 하나\n정답: 나\n문제 둘\n정답: 다');
  $2('newQuiz').click();
  assert.strictEqual($2('quizList').querySelectorAll('.quiz').length, 2);
  assert.match($2('thumbs').textContent, /왼쪽 칸에 문제를 적으면/);
  const del = () => $2('quizList').querySelector('.quiz.on .del');
  del().click(); assert.match(del().textContent, /한 번 더/);
  del().click();
  assert.strictEqual($2('quizList').querySelectorAll('.quiz').length, 1);

  // 글은 마크업이 아님
  input(w, $2('text'), '<img src=x onerror=alert(1)>');
  assert(!$2('thumbs').querySelector('img'));

  console.log('ui ok');
})().catch(e => { console.error(e); process.exit(1); });
