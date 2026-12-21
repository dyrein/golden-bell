# 골든벨 슬라이드

[웹으로 열기](https://dyrein.github.io/golden-bell/) · [클로드 아티팩트](https://claude.ai/artifact/SyUtZxAHs7J73fu5kDfPzk)

글을 붙여 넣으면 한 줄마다 골든벨 퀴즈 슬라이드가 되는 교실용 웹앱입니다. 설치나 로그인 없이 브라우저에서 바로 씁니다.

- 열기: https://dyrein.github.io/golden-bell/

![만들기 화면](docs/screenshot-1221.png)

## 입력 규칙

| 입력 | 결과 |
| --- | --- |
| 내용이 있는 한 줄 | 문제 슬라이드 1장 |
| 바로 다음 줄이 `정답:` `정답 ` `답 ` `답)` 등으로 시작 | 그 문제의 정답 슬라이드 |
| 정답 줄이 없음 | 빈 정답 슬라이드(발표 중 눌러서 채울 수 있음) |
| `①` `1)` `(1)` 보기 (같은 줄 또는 다음 줄) | 객관식 보기. 정답이 `③`·`3`·`3번`이면 "③ 목성"처럼 보여 줌 |

`답답할 때…`처럼 '답' 뒤에 기호나 띄어쓰기가 없으면 문제로 봅니다. 퀴즈 제목을 적으면 표지가 1장 붙습니다.

```
태양계에서 가장 큰 행성은? ① 지구 ② 화성 ③ 목성 ④ 금성
정답 ③
세종대왕이 만든 글자의 이름은?
1) 한자
2) 훈민정음
정답: 2
1년은 몇 개월일까요?
```

## 기능

- 슬라이드 1920×1080(16:9) 기준. 발표 화면은 창 크기에 맞춰 같은 배치로 커집니다.
- 발표: 클릭·→·Space 다음, ← 이전, Esc 나가기. 정답 글씨나 빈칸을 누르면 그 자리에서 정답을 고칩니다(문제 글에도 반영).
- 모양: 글씨 크기 3단계, 글꼴(산세리프 Noto Sans KR, 세리프 나눔명조, 설치된 글꼴), 색 프리셋(기본·검정·칠판)과 컬러 피커.
- 다운로드: 발표용 HTML 한 파일, PPTX(구글 슬라이드에서도 열림).
- 퀴즈 목록: 이 브라우저에 자동 저장. 다른 컴퓨터로는 '목록 내보내기'(JSON)와 '불러오기'로 옮깁니다.

![발표 화면](docs/present-1221.png)

## 파일

- `index.html` 화면, `app.js` 동작, `engine.js` 글 → 슬라이드 변환
- `vendor/pptxgen.bundle.js` [PptxGenJS](https://github.com/gitbrent/PptxGenJS) 3.12.0 (MIT, `vendor/pptxgenjs-LICENSE.txt`)

## 확인

```
node tests/test_engine.js
NODE_PATH=<jsdom 설치 위치>/node_modules node tests/test_ui.js
```
