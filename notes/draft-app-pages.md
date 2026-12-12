# 출시 전 앱 페이지 뼈대

2026-12-12에 출시 기준 미달 앱 166개(app-044~app-212 중 이미 심사 단계인 app-044, app-106, app-205 제외, app-206 포함)의 페이지 뼈대를 만들었다.

## 구조

- `drafts.json`: 뼈대만 있는 앱 목록. slug, 내부 앱 번호, 한국어 이름, 패키지 ID, 출시 경로(lane)를 담는다. `build.py`가 이 파일을 읽어 페이지를 만든다.
- `content/<slug>/`: `index`, `support`, `privacy`, `sources`, `terms` 다섯 쪽. 확인되지 않은 내용은 `data-skeleton` 표시가 붙은 `[작성 필요]` 문단으로 남겼다.
- slug 규칙: `pocket-` + 앱 저장소 이름에서 `app-NNN-`을 뺀 부분. 예: `app-150-shipbuilding` → `pocket-shipbuilding`.

각 페이지는 아래 주소에 그대로 만들어지지만 첫 화면, 앱 목록(`/apps/`), 일본어 페이지, 사이트맵에는 나오지 않는다. 검색 노출을 막으려고 `noindex` 메타를 붙이고 App Store 배지는 넣지 않는다. 주소를 아는 사람은 열 수 있고, 이 저장소는 공개 저장소라 GitHub에서도 파일이 보인다.

일본어·영어 문구는 `i18n.js`에 앱 이름, 페이지 제목, `[작성 필요]` 안내문 번역으로 들어 있다. 앱 이름 번역은 임시이며 일본 출시 앱 9개만 등록된 현지 이름을 쓴다.

## 공개 주소

주소는 등록 전후로 같다. 앱 저장소의 개인정보·출처 링크를 바꿀 때 이 주소를 쓴다.

- 소개 `https://whitesheep-game-studio.github.io/apps/<slug>/`
- 지원 `.../apps/<slug>/support/`
- 개인정보처리방침 `.../apps/<slug>/privacy/`
- 출처·이용 조건 `.../apps/<slug>/sources/`
- 이용약관 `.../apps/<slug>/terms/`

## 앱을 공개할 때

1. 실제 빌드 기준으로 `[작성 필요]` 문단을 모두 채우고 `data-skeleton` 표시를 지운다. 출처 페이지에는 시행기관 공식 링크와 비제휴·면책 고지가 필요하다(Google Play 정부 정보 정책, 포켓 관세사 반려 사유).
2. 한국어·일본어·영어 문구를 함께 준비하고 `node scripts/export-i18n.mjs`로 번역 누락이 없는지 확인한다.
3. `apps.json`에 등록하고 `drafts.json`에서 지운다. 출시 전에는 `출시 예정`으로 둔다. 등록하면 `noindex`가 빠지고 목록과 사이트맵에 나온다.
4. `python build.py`와 `python check_site.py`를 실행한다. 등록된 앱 페이지에 `data-skeleton`이 남아 있으면 빌드가 실패한다.
