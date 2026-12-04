# WhiteSheep Game Studio 공통 개발자 사이트

공개 주소: https://whitesheep-game-studio.github.io/

모든 게임·앱을 이 사이트 한 곳에서 운영한다. 새 앱마다 별도 사이트·도메인·호스팅을 만들지 않는다.

- `/`: 분류별 바로가기와 대표 게임·앱 최대 6개를 보여 주는 스튜디오 홈페이지
- `/apps/`: 한·일·영 검색, 분류·플랫폼·상태 필터, 이름 정렬과 12개 단위 페이지를 갖춘 전체 게임·앱 목록
- `/apps/<slug>/`: 개별 소개
- `/apps/<slug>/support/`, `/privacy/`, `/sources/`: 앱별 지원·개인정보·출처
- `/support/`: 공통 문의
- `/privacy/`: 웹사이트 자체의 개인정보 안내
- `/japanese/`: SNS 전용 칸지결·문법결 다운로드 랜딩 (noindex, 홈페이지 진입 링크 없음)

## 카탈로그 편성

`apps.json`에 앱을 추가하면 전체 목록에 자동으로 포함됩니다. 홈페이지의 대표 작품은
`build.py`의 `FEATURED_APPS` 순서로 관리합니다. 검색, 필터, 정렬, 페이지 위치는 주소의
`#` 뒤에 표시돼 상세 페이지에서 돌아와도 복원되며 검색어는 웹 서버에 전달되지 않습니다.
JavaScript 없이도 전체 목록과 앱별 지원·개인정보 링크를 열 수 있습니다.

## 일본어 SNS 랜딩

`build.py`의 `JAPANESE_APPS`는 `kanjigyeol`, `jgrammar` 두 slug만 허용한다. 새 앱을
`apps.json`에 등록해도 랜딩에는 추가되지 않는다. 이름·소개·아이콘·운영 스토어 링크는
기존 레지스트리를 재사용한다. 앱 이름 위의 출시 표시는 생략하고, 문법결 Android는 링크가
없는 동안 다운로드 준비 중으로 비활성화한다. 추후 `play_store_url`에 공개 운영 주소를
넣으면 다음 빌드에서 배지가 활성화된다. 테스트·사전 체험 URL은 빌드가 거부한다.

모바일은 직접 다운로드 배지, PC는 QR 카드와 배지를 제공한다. QR은 URL의 SHA-256
앞 16자에 묶여 있어 링크 변경 후 과거 QR을 표시하지 않는다. 새 링크의 QR을 추가할 때는
별도 저작 도구 환경에 `qrcode==8.2`를 설치하고 `python scripts/generate-japanese-qr.py`를
실행한다. 일반 빌드·CI에는 Python 패키지를 추가하지 않는다. QR이 없더라도 직접 배지는 동작한다.
공유 이미지는 `assets/japanese/share.png`이며 사이트맵에는 랜딩을 포함하지 않는다.

기존 다국어 런타임으로 ko/ja/en 본문·제목·설명을 전환한다. 랜딩에서 재사용하는
칸지결 소개 1건의 ja/en 번역을 보완하여 기존 누락 목록에서 해당 항목만 제거했다.
이 변경이 기존 전체 사이트의 번역 완료를 의미하지는 않는다.

## 앱 추가

1. `apps.json`에 고유한 영문 slug와 표시 정보·상태·플랫폼을 추가한다. 출시하지 않은 앱은 출시로 표시하지 않는다.
2. `content/<slug>/`에 `index.html`, `support.html`, `privacy.html`, `sources.html` 본문을 준비한다.
3. 해당 앱의 브랜드 에셋은 `assets/<slug>/`에 둔다. 비공개 앱 소스·자격증명·미공개 제품명은 올리지 않는다.
4. 로컬에서는 `python build.py`와 `python check_site.py`로 사전 검증한다.
5. `main`에 커밋·푸시하면 GitHub Actions가 `build.py` 실행 → `check_site.py` 검증 → GitHub Pages 배포를 자동으로 수행한다. `docs/` 파일을 별도로 커밋할 필요는 없다. 사이트가 200개로 늘어도 레지스트리와 같은 템플릿을 사용한다.

정책은 공통 담당자·문의 기준을 공유하되 앱별 실제 처리에 맞는 페이지를 유지한다. 하나의 정책을 모든 앱에 무조건 적용하지 않는다. 칸지결 방침 v1.0은 2026-11-02 기준 앱·문의·SDK·호스팅의 현재 처리와 권리 요청을 설명한다. 운영 광고 미활성화와 SDK 포함을 구분하며, 이후 운영 광고 전환의 계약·국외 처리·동의 검토를 대신하지 않는다. 정책 본문은 한국어·일본어·영어로 제공하고 사이트 전체의 기존 메타데이터 번역 누락과 구분한다.

`app-ads.txt`는 저장소 루트에서 관리하며, `build.py`가 배포 산출물 `docs/app-ads.txt`로 그대로 복사한다. AdMob 설정 화면에서 확인한 게시자 ID는 `pub-3431837292149955`다. `check_site.py`는 파일 누락, 형식·게시자 ID 오류, 원본과 배포 파일의 불일치를 검사한다. 계정 변경 시 원본 파일과 검사의 게시자 정보를 함께 갱신한다. 임의 번호·테스트 게시자 번호를 게시하지 않는다.

배포 후 `https://whitesheep-game-studio.github.io/app-ads.txt`가 HTTP 200과 일반 텍스트로 응답하는지 확인하고 AdMob에서 **업데이트 확인**을 요청한다. App Store Connect의 **마케팅 URL**에는 `https://whitesheep-game-studio.github.io/`를 등록하고, 공개 App Store 페이지의 **개발자 웹사이트** 링크가 같은 호스트인지 확인한다. 크롤링·인증 반영에는 최대 24시간이 걸릴 수 있다. [Google 공식 설정 안내](https://support.google.com/admob/answer/9363762?hl=ko)를 참고한다.

외부 JS/CSS/CDN·웹폰트·트래커·자체 폼이 없는 정적 페이지다. 새 UI는 공통 `style.css`와 `directory.js`에서 관리한다. 페이지를 재생성하므로 `docs/` 파일만 직접 편집하지 않는다.

## 번역 현황과 검사 범위

**전체 페이지의 다국어 번역은 아직 미완료다.** 사전/UI 키를 ko/ja/en으로 검사하며,
제목·메타데이터·법률/지원 본문에 남은 한국어 fallback 문구도 별도로 확인한다.
그 원문과 발생 위치는 [.ci/i18n-known-gaps.json](.ci/i18n-known-gaps.json)에 명시한다.
이 목록은 번역 승인이나 완료 표시가 아니다. 실제 한국어 원문과 법률 안내를 유지하며,
새 누락 또는 사전 삭제가 생기면 CI가 실패한다. 새 문구는 세 언어를 함께 추가한다.

`scripts/export-i18n.mjs`는 acorn AST로 실제 `i18n.js`의 정적 사전을 읽어 중복·동적 값·locale/key
불일치를 거부한다. 브라우저 코드를 실행하거나 미번역 한국어를 각 언어의 번역으로 복제하지 않는다.
기존 원문 매칭 키는 CI JSON에서 `text.<source SHA-256 prefix>`로 매핑한다. 런타임 키를
의미 기반으로 이관한 것은 아니며 변경된 원문은 새 키로 취급한다. UI 키는 `ui.*`로 유지한다.
생성된 `.ci/locales/`는 커밋하지 않으며 공통 검사기가 키·빈 값·이름 있는 placeholder를 확인한다.
별도 전체 HTML 검사가 기존 fallback 목록과 실제 본문/속성/제목/메타데이터를 대조한다.

```sh
npm ci
python build.py
node scripts/export-i18n.mjs
```

번역을 실제로 보완한 경우에만 `--write-baseline`으로 검토용 목록을 갱신하고 원문·번역·위치 변경을
PR에서 함께 확인한다. CI는 이 옵션을 사용하지 않는다. 법률 문구는 충실한 번역의 수동 검토가 필요하다.

## 의존성 검증

Node 26.13.1 LTS를 사용하고 `.nvmrc`와 `package-lock.json`/`npm ci`로 실행·설치 버전을 고정한다.
lockfile을 갱신한 뒤 clean install과 기존 검사 전체를 실행한다.
ESLint의 실제 import인 `@eslint/js`와 AST 파서 acorn을 명시적 개발 의존성으로 둔다.
Vitest 5 및 ESLint 10을 검증하며, LHCI 0.15.1의 오래된 하위 도구는 패치된 Lighthouse 13.6,
chrome-launcher 1.2.2, tmp 0.2.7, uuid 11.1.1, basic-ftp 6.2.4, glob 14.0.6,
minimatch 11.0.10으로 고정한다. override는 전체 lint·단위·브라우저·실제 Lighthouse 검사로 확인하며,
상위 LHCI가 해당 의존성을 갱신하면 별도 검증 PR에서 정리한다. 알려진 취약점이나 감사 서비스 오류는
CI 실패로 처리하며 무시 목록으로 우회하지 않는다. 이들은 빌드/검증 도구이며 웹사이트에 번들하지 않는다.
2026-12-01: GHSA-ghv9-86vm-4v8m(cross-spawn, lockfile 7.0.6→7.1.2)과 GHSA-qxr8-q827-836c(glob 14.0.3→14.0.6)에 대응했다.
glob 14.0.6이 minimatch ^11.0.5를 요구하므로, 확인한 minimatch 저장소 권고의 범위 밖인 11.0.10으로 함께 올렸다.

## CI/CD 자동 배포

- 워크플로: `.github/workflows/deploy.yml`
- 트리거: `main` push 또는 Actions 탭에서 `workflow_dispatch` 수동 실행
- 빌드 결과: `docs/` 폴더를 Actions artifact로 업로드하여 Pages에 배포 (소스 브랜치에 생성물 커밋 불필요)
- **최초 설정 필수:** 저장소 Settings → Pages → Build and deployment → Source를 **GitHub Actions**로 변경한다. 기존 `Deploy from a branch`를 그대로 두면 새 워크플로와 배포 방식이 충돌하거나 예상대로 게시되지 않을 수 있다.
- 검증 실패 시 배포 단계는 실행되지 않는다. Actions 탭에서 실패 로그를 확인한다.
- 배포 확인: https://whitesheep-game-studio.github.io/

공개 `whitesheep-game-studio-public`의 검증된 전체 SHA를 workflow/helper에 함께 고정한다.
`.ci/project.yml`이 기존 build·링크/SRI·lint/format·HTML·Vitest·Playwright/axe·Lighthouse에
번역 현황·공통 자원·OSV 감사를 연결한다. 기존 required check `verify`는 전체 공통 검증의 성공만 허용한다.
모두 통과한 `verified-static-site` artifact를 main의 기존 Pages deploy가 내려받아 그대로 배포한다.
검증 후 소스를 다시 빌드하지 않으며 PR에서는 배포하지 않는다. 개발/진단 artifact 보관은 3일이다.
실제 Pages 배포 결과는 이 PR 검증과 별도이며 main 병합 후 확인해야 한다.

## 수동 정적 배포 (Actions 사용량 소진 시)

2026-11-13 OWNER 요청에 따라 Pages 게시 소스를 `gh-pages` 브랜치의 루트(`/`)로 전환했다.
기존 `.github/workflows/deploy.yml`과 검증 게이트는 유지하며, 이 수동 게시를 위해 Actions를 다시 실행하지 않는다.

- 로컬에서 저장소에 고정된 Node 버전과 `npm ci`를 사용하고 `.ci/project.yml`의 검사, 다국어 검사 및 의존성 감사를 실행한다.
- `python build.py`로 만든 `docs/`를 검증한 뒤, 같은 파일을 다시 빌드하지 않고 `gh-pages` 루트에 게시한다. `.nojekyll`을 반드시 포함한다.
- `main`에는 원본 소스만 커밋하며, 생성물은 `gh-pages`에만 커밋한다. 수동 배포 관련 `main` 커밋에는 `[skip ci]`를 사용해 불필요한 Actions 실행을 피한다.
- Pages 설정은 `Deploy from a branch` → `gh-pages` → `/ (root)`다. 도메인·HTTPS·방문자 공개 범위는 변경하지 않는다.
- 배포 완료 후 공개 URL의 배지 링크와 아이콘 바이트를 검증한다. 실패하면 게시 브랜치의 이전 커밋으로 되돌린다.
- Actions 자동 배포를 재개할 때는 Pages 소스를 `GitHub Actions`로 되돌린 뒤 기존 전체 검증·배포 워크플로를 사용한다.

GitHub 공식 근거: [.nojekyll을 이용한 직접 게시](https://github.blog/changelog/2024-07-08-pages-legacy-worker-sunset/).
