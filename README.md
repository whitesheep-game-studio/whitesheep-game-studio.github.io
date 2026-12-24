# whitesheep-game-studio.github.io

WhiteSheep Game Studio의 공식 공개 웹사이트 원본이다. 스튜디오의 모든 게임과 앱을 한 사이트에서 소개하고, 앱별 지원·개인정보·출처 페이지를 제공한다. 앱마다 따로 사이트, 도메인, 호스팅을 만들지 않는다.

공개 주소: https://whitesheep-game-studio.github.io/

## 기술 스택

| 구분 | 기술 | 쓰는 곳 |
|---|---|---|
| 엔진·언어 | HTML, CSS, JavaScript, Python | 정적 페이지와 런타임(`style.css`, `directory.js`, `i18n.js`), 빌드와 검사(`build.py`, `check_site.py`) |
| 서버·외부 서비스 | GitHub Pages | 사이트 제공 |
| 도구 | Node.js, Vitest, Playwright, ESLint, Prettier, html-validate, Lighthouse CI, GitHub Actions | 단위·브라우저·접근성 테스트, 린트, HTML 검사, 성능 점검, 검증과 배포 |

Node 버전은 `.nvmrc`에, 패키지 버전은 `package-lock.json`에 있다. 사이트는 외부 JS/CSS/CDN, 웹폰트, 트래커, 자체 폼이 없는 정적 페이지다.

## 구성

| 경로 | 내용 |
|---|---|
| `apps.json` | 게임·앱 등록 원본. 여기에 추가하면 전체 목록에 들어간다 |
| `content/<slug>/` | 앱별 소개, 지원, 개인정보, 출처 본문 |
| `assets/` | 공통 이미지와 앱별 브랜드 에셋 |
| `build.py` | `docs/`를 만드는 빌드. 홈의 대표 작품(`FEATURED_APPS`)과 일본어 랜딩 대상(`JAPANESE_APPS`)도 여기서 정한다 |
| `check_site.py` | 산출물 검사. 파일 누락, 링크, `app-ads.txt` 형식과 일치 여부 |
| `style.css`, `directory.js`, `i18n.js` | 공통 스타일, 목록 검색·필터·정렬, 한국어·일본어·영어 전환 |
| `app-ads.txt` | 광고 게시자 정보 원본. 빌드가 산출물로 복사한다 |
| `docs/` | 빌드 산출물. 다시 생성되므로 직접 고치지 않는다 |
| `scripts/` | 번역 사전 내보내기, 일본어 랜딩 QR 생성 |
| `tests/` | Python, 단위, 브라우저 테스트 |
| `.ci/` | 공통 CI 계약(`.ci/project.yml`)과 알려진 번역 누락 목록 |
| `notes/` | 운영 절차와 기록 |

## 쓰는 법

앱을 추가하는 순서다.

1. `apps.json`에 고유한 영문 slug와 표시 정보, 상태, 플랫폼을 추가한다. 출시하지 않은 앱을 출시로 표시하지 않는다.
2. `content/<slug>/`에 `index.html`, `support.html`, `privacy.html`, `sources.html` 본문을 둔다.
3. 브랜드 에셋은 `assets/<slug>/`에 둔다. 비공개 앱 소스, 자격증명, 미공개 제품명은 올리지 않는다.
4. 빌드하고 검사한다.

```sh
python build.py        # docs/ 생성
python check_site.py   # 산출물 검사
```

새 문구는 한국어·일본어·영어를 함께 추가한다. 카탈로그 편성, 일본어 랜딩, `app-ads.txt` 확인 절차는 [사이트 운영](notes/site-operations.md)에, 배포 방식은 [배포](notes/deployment.md)에 있다.

## 검사

검사 명령은 [package.json](package.json)의 `scripts`에 정의한다. 번역을 수정했다면 `npm run i18n:check`, 화면 동작을 바꿨다면 `npm run test:e2e`로 해당 범위를 확인한다. 브라우저 검사 설정은 [Playwright 설정](playwright.config.js)에 있다.

```sh
npm ci
python build.py
python check_site.py
python -m unittest discover -s tests -p 'test_*.py' -v   # 빌드 무결성
npm run lint
npm run format:check
npm run html:check
npm test                        # 단위 테스트
npm run test:e2e                # 브라우저·접근성 테스트
npm run lighthouse
node scripts/export-i18n.mjs    # 번역 사전과 알려진 누락 목록 대조
```

같은 검사를 CI가 `.ci/project.yml`에서 읽어 실행한다.

## 문서

- [사이트 운영](notes/site-operations.md): 사이트 경로, 카탈로그 편성, 일본어 SNS 랜딩, 앱 추가와 정책 페이지, `app-ads.txt`
- [번역 현황과 검사 범위](notes/i18n-status.md)
- [출시 전 앱 페이지 뼈대](notes/draft-app-pages.md): `drafts.json`, slug와 공개 주소 규칙, 공개 절차
- [의존성 검증](notes/dependency-verification.md)
- [배포](notes/deployment.md): 자동 배포와 수동 정적 배포
- [개인정보 방침 검증 기록](notes/privacy-v1-verification.md) · [맥북 인수인계](notes/macbook-handoff-2026-12-05.md)
- [작업 규칙](AGENTS.md)
