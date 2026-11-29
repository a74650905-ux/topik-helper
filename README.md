# 토픽 연습장 (TOPIK Practice)

한국어능력시험(TOPIK) 대비 **비공식** 모의 퀴즈 + 주제별 어휘 카드 웹앱입니다.

- 라이브: https://a74650905-ux.github.io/topik-helper/
- 5개 언어 UI: 한국어 / English / 日本語 / 中文 / Tiếng Việt
- 모의 퀴즈 60문항(초급·중급·고급 각 20문항, 어휘·문법·읽기 빈칸·상황 대화), 즉시 해설
- 어휘 카드 100단어(일상·학교·직장·여행·건강 각 20단어), 로마자·품사·5개 언어 뜻·예문, 브라우저 내장 음성(Web Speech API)
- 오답노트 자동 저장, 일일 진행률(목표 10문항)과 연속 학습일 — 모두 브라우저 localStorage에만 저장
- 회원가입·로그인·결제·광고·외부 네트워크 요청 없음

문제와 해설, 어휘 데이터는 모두 자체 제작했고 공식 기출문제는 사용하지 않았습니다.

## 개발

```bash
npm install
npm run dev      # 로컬 개발
npm run build    # dist/ 생성
```

- Vite + React. GitHub Pages(`/topik-helper/`)에 배포하므로 `vite.config.js`의 `base: '/topik-helper/'`를 유지해야 합니다.
- `main` 브랜치에 push 하면 `.github/workflows/deploy.yml`이 빌드해 GitHub Pages로 배포합니다. (Settings → Pages → Source: GitHub Actions)
