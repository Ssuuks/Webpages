# 공통 엔진 최적화·로딩 — 측정 기록과 소유자 제안

2026-12-17 사용자 지시(OPT-01~04, LOAD-01~05)의 진행 정본. 원칙: 측정으로 확인된 병목만 고치고, 결과 동일성(parity 해시)을 지키며, 효과 없는 변경은 채택하지 않는다. 다른 소유자의 파일은 고치지 않고 아래 `제안`으로 넘긴다.

## 1. 머지된 엔진 변경

| PR | 내용 | 측정(전 → 후) | 동일성 |
|---|---|---|---|
| #498 | 전투 틱 deepFreeze 경량화 | Node 틱 CPU −9~16%. 브라우저(4배 감속)에서는 프레임당 스크립트 7.03 → 7.22ms로 차이 없음(유지, 결과 동일) | parity 6종 해시 불변 |
| #499 | 체크포인트 저장 canonical/verifySealed | 저장 −29~33% | 해시 불변, 저장 시험 통과 |
| #502 | 서비스워커 새 버전 설치 시 바뀐 파일만 받기 | 파일 변화 없는 업데이트: 367개 79.6MB → 1개 0.02MB(366개 304). 오프라인 재실행 정상 | 제품 동작 불변 |
| #504 | 브라우저 측정 도구 `tools/browser-perf.mjs` + Actions | 도구만, 제품 버전 불변 | — |

측정 환경: GitHub Actions ubuntu, Chromium(playwright), 412×915@2, 4배 CPU 감속, L9 자동 전투 20초 × 3회. 잡음 폭(같은 코드 비교) 첫 로딩 ±100ms.

## 2. 전투 프레임 프로파일 (L9, 4배 감속, 200µs 샘플)

| 함수 | 자기 시간 비율 | 소유 |
|---|---|---|
| `pix/bg3-vfx.js` draw | 23.5% | BG3 |
| `pix/ground.js` fillPat + draw | 15.0% | UX |
| drawImage / fillRect(네이티브) | 10.6% | — |
| `battle/hud-status.js` number | 4.3% | UX(BG3 HUD) |
| render.js draw, main.js frame | 4.4% | UX/공유 |
| 엔진(deepFreeze, canonical, buildView, moveProjectiles 등) | 약 6% | 엔진 |

`audio.js` unlock 1.7%는 headless에서 오디오가 시작되지 않아 생기는 측정 환경 현상으로 본다.

## 3. 소유자 제안

### DRAW-HUD — HUD 숫자 서식기 재사용 (`제안`, 결과 동일)

- 위치: `squad/assets/battle/hud-status.js`의 `number`, `rateText`. 매 프레임 `toLocaleString('ko-KR',…)`을 부르며, 호출마다 서식기를 새로 만든다.
- 제안: 모듈 상단에 `new Intl.NumberFormat('ko-KR',{maximumFractionDigits:0})`(및 `rateText`용 소수 1자리 서식기)를 한 번 만들고 `format()`만 부른다.
- 근거: 무작위·경계값 400,013개에서 출력 불일치 0. Node 기준 호출당 22.2µs → 0.49µs. 프로파일 4.3%.

### DRAW-VFX — 산탄 투사체 그림 캐시 (`제안`, 결과 동일 확인 필요)

- 위치: `render.js` 투사체 경로가 `pellet`을 `p=.23` 고정, 탄마다 같은 seed·각도·크기로 매 프레임 다시 그린다.
- 근거: `node squad/tools/vfx-cost.mjs .` 기준 산탄 투사체 1발 그리기 = fillRect 약 1,830회. 프레임 예산(비용 4, 한도 64)으로 최대 16발 → 프레임당 최대 약 29,000회.
- 제안: 위치 이동은 정수로 반올림되므로, 같은 (seed, 각도, 크기, 색 옵션, alpha 1) 조합은 매 프레임 같은 픽셀이다. 이 조합을 키로 오프스크린 캔버스에 한 번 그려 두고 정수 위치에 drawImage 한다. alpha가 1이 아니거나 각도가 바뀌면 지금 경로로 그린다. 탄이 사라지면 캐시도 비운다.
- 채택 조건: 캐시 전후 화면 픽셀 비교로 동일성 확인, `tools/browser-perf.mjs`로 프레임당 시간 감소 확인. 효과가 없으면 채택하지 않는다.

### 바닥(ground.js) — 제안 없음

이미 Int32 버퍼·`copyWithin` 채우기로 최적화돼 있고, 남은 비용은 2배 픽셀 수에 비례한다. 결과가 같은 절감안은 찾지 못했다. 해상도를 낮추는 안은 화면이 바뀌므로 디자인 결정이라 제안하지 않는다.

## 4. 로딩(LOAD-02~05)

- 서비스워커 업데이트 다운로드는 #502로 해결.
- 전투·마을·이야기 진입 로딩은 공통 가림막 `assets/scene-cover.js`가 맡는다(2026-12-22 사용자 요청). 그림 목록이나 로더를 새로 두지 않고 렌더러의 준비 작업(`renderer.prepareEntryArt`), VN의 `warmImages`, 화면이 실제로 쓰는 CSS 그림을 기다린다. 열린 #508의 같은 범위를 최신 main에서 대체한다. 다음 이야기의 그림은 타이틀·마을·지역 선택·결과 화면의 쉬는 틈에 미리 받는다(`story.prepare`: 첫 장면은 전부, 이어질 두 장면은 첫 컷만). 앞 6장만 디코딩하고 나머지는 브라우저 캐시에만 둔다. 데이터 절약 모드와 전투 중에는 받지 않는다. 남은 빈 곳은 디코딩된 이미지 해제다.
- GitHub Pages 실제 ETag/304 동작은 아직 확인하지 못했다.
