# 보리 BG3 전투 도트 파일럿 (hero64)

- 기준: PR #531 승인 SD 정본 `hero-motion-review/bori/` 3장, SHA-256 일치(`metadata.json` `canon`).
- 만드는 법: **정본을 그대로 매핑**(2026-12-18 사용자 결정, 손으로 다시 그리지 않음). `python3 squad/tools/hero-dot/herodot.py all bori` (절차: `squad/work/product-design/BG3-HERO-DOT-PIPELINE.md`).
- 매핑 결과: `squad/tools/hero-dot/heroes/bori/mapped.json`. 엔진 데이터: `squad/assets/pix/hero64/bori.js`(생성물).
- 상태: **검수 후보.** 사용자 승인 전. 다른 영웅은 시작하지 않았다.

## 검수 파일

| # | 파일 | 내용 | 만든 곳 |
|---|---|---|---|
| 1 | `01-sd-vs-dot.png` | 정본 ↔ 매핑(정면 기본, 정면 공격 DOWN, 후면 UP), 높이 맞춤 | 로컬 생성 |
| 2 | `02-four-direction.png` | 정면 기본·DOWN·UP 확대 + 앵커·최상단 기준선 + 1×·2× | 로컬 생성 |
| 3 | `03-rear-8f-sheet.png` | 후면 정본 8칸 ↔ 매핑 8F, 프레임별 총구 표시 | 로컬 생성 |
| 4 | `04-rear-advance-10fps.gif` | 후면 전진 10fps(정본·매핑 나란히) | 로컬 생성 |
| 5 | `05-rear-advance-5fps.gif` | 같은 것 5fps | 로컬 생성 |
| 6 | `06-size-48-64-192.png` | 48·64·192px 표시 비교 | 로컬 생성 |
| 7–12 | `capture/` | 실제 전투 기존 ↔ 새 도트, 병력 10/50/200, 모바일 320/360/390, 사격 ↔ 회복, 실제 재생 GIF | CI Chromium |
| – | `master/`, `hero_bori-hero64-sheet.png` | 64×64 마스터 PNG(정면 기본·DOWN·UP·후면 8F), 엔진 15칸 시트 | 로컬 생성 |
| – | `metadata.json`, `validation.json` | 앵커·총구·슬롯·정리 기록, 자동 검증 결과 | 로컬 생성(CI 재검증) |

## 정본과의 차이 (승인 시 확인)

1. **크기.** 인물 높이를 60px(모자 끝 3행 ~ 신발 62행)로 맞췄다. 60px이라 얼굴 세부는 조금 뭉개진다.
2. **정리.** 격자 때문에 생긴 1px 구멍만 메웠다(정면 공격 1, 정면 기본 2, 후면 F1·F5 각 1). 지운 점·다시 그린 곳은 없다.
3. **발 높이.** 후면 8칸은 정본 시트 그대로 공통 배율·공통 발 기준점이라, 정본에서 발이 높은 F2·F3·F6·F7은 가장 아래 줄이 60행(지면선보다 2px 위)이다.
4. **총구.** 매핑된 총 위의 점: 후면 8F 모두 (48,21), 정면 (47,32). 정본·manifest에 발사 프레임 지정이 없어 효과는 엔진의 실제 발사 이벤트에서만 난다.
5. **정본이 없는 것.** 좌우 측면은 만들지 않았다(엔진 슬롯이 쓰지 않음). 깜빡임은 정면 DOWN 그대로, KO는 후면 정지 포즈, 스킬은 후면 F3/F7 재사용(`hero.json` `slotNotes`). 회복 스킬의 하트 효과는 엔진 기존 효과 그대로다.
6. 실제 갤럭시 기기 확인은 하지 못했다(CI Chromium 모바일 에뮬레이션만).

## CI 캡처(capture/)

- 출처: GitHub Actions `squad-hero-dot-preview` 실행 50284509492(커밋 f74f76a, 매핑 도트), Chromium. 원본 18장(`{폭}x{높이}-n{병력}-{old|new}.png`), 스킬 2장, 실제 재생 GIF(`live-old.gif`, `live-new.gif`), 본편 부팅 화면(`game-boot-390.png`), `capture.json`.
- 페이지 오류 0. 새 도트일 때만 `hero_bori` 시트가 구워지고, 본편 부팅에서도 `hero_bori`가 실린다. 실제 재생 36장이 모두 서로 다른 화면이다.
