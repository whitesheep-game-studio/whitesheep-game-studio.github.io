# 의존성 검증

2026-12-08에 README에서 옮긴 문서다.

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
