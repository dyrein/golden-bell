// node tests/test_engine.js
const assert = require('assert');
const GB = require('../engine.js');

// 기본 규칙: 한 줄 = 문제, 다음 줄 '정답'·'답' = 정답, 없으면 빈 정답, '답답할'은 문제
let r = GB.build('우리나라의 수도는?\n정답: 서울\n물이 어는 온도는?\n답 0도\n태양계에서 가장 큰 행성은?\n답답할 때 하는 말은?', '');
assert.deepStrictEqual(r.slides.map(s => s.kind), ['q', 'a', 'q', 'a', 'q', 'blank', 'q', 'blank']);
assert.strictEqual(r.slides[1].text, '서울');
assert.strictEqual(r.slides[3].text, '0도');
assert.strictEqual(r.slides[6].text, '답답할 때 하는 말은?');
assert.strictEqual(r.blanks, 2);

// 표지, 빈 줄, 정답 여러 줄, 문제보다 먼저 온 정답 줄
r = GB.build('\n정답: 먼저\n문제\n정답 가\n답 나\n', '제목');
assert.strictEqual(r.slides[0].kind, 'cover');
assert.strictEqual(r.slides[1].warn, true);
assert.strictEqual(r.slides[4].text, '가\n나');

// 객관식: 같은 줄, 다음 줄, 번호 정답
r = GB.build('가장 큰 행성은? ① 지구 ② 화성 ③ 목성\n정답 ③\n세종?\n1) 한자\n2) 훈민정음\n정답: 2번\n수도는?(1) 서울 (2) 부산\n정답 (1)\n문제 1) 뜻은?\n③번이 답인 문제\n① 가 ② 나\n답 나', '');
const q = r.slides.filter(s => s.kind === 'q'), a = r.slides.filter(s => s.kind === 'a');
assert.deepStrictEqual(q.map(s => s.choices.length), [3, 2, 2, 0, 2]);
assert.strictEqual(q[0].text, '가장 큰 행성은?');
assert.strictEqual(q[2].text, '수도는?');
assert.deepStrictEqual(a.map(s => s.text), ['③ 목성', '2) 훈민정음', '(1) 서울', '② 나']);
assert.strictEqual(r.slides.find(s => s.kind === 'blank').sub, 'Q 4. 문제 1) 뜻은?');

// 정답 고치기
const t = '문제1\n정답: 가\n답 나\n문제2\n① 하나\n② 둘\n문제3';
const s = GB.build(t, '').slides;
assert.strictEqual(GB.setAnswer(t, s[1], '다'), '문제1\n정답: 다\n문제2\n① 하나\n② 둘\n문제3');
assert.strictEqual(GB.setAnswer(t, s[1], ''), '문제1\n문제2\n① 하나\n② 둘\n문제3');
assert.strictEqual(GB.setAnswer(t, s[3], '②'), '문제1\n정답: 가\n답 나\n문제2\n① 하나\n② 둘\n정답: ②\n문제3');
assert.strictEqual(GB.setAnswer(t, s[5], '끝'), t + '\n정답: 끝');

// 슬라이드 HTML은 글을 이스케이프
const look = { colors: GB.THEMES.apple, scale: 1, font: 'other', fontName: 'X"; }' };
const h = GB.slideHTML({ kind: 'q', label: 'Q 1', text: '<b>&' , choices: [] }, look, '<제목>', '1 / 2');
assert(h.includes('&lt;b&gt;&amp;') && h.includes('&lt;제목&gt;') && !h.includes('<b>&'));
assert(h.includes("&#39;X &#39;") || h.includes('&#39;X&#39;'));
assert.strictEqual(GB.ink('#ffe98a'), '#1d1d1f');
assert.strictEqual(GB.ink('#0066cc'), '#ffffff');

console.log('engine ok');
