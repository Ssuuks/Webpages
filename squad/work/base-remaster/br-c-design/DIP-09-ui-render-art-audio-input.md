# DIP-09 — Canvas/DOM·아트·음향·입력

요구: VN01~VN05, AS01, BT04(표현), EV08(반응 표시), TW01~03(화면), V09/V10/V18~V21, Q01(렌더 격리) · 단계: V0(전투 화면·장면 플레이어·정산·허브 최소) → V1(마을·성장 패널) → V2(방어 화면·경보) → V3(무한·도감) · 코드 계약: `query.ts`(GameApplication/HubView/SceneView/SettlementView/BootState), `scene.ts`(frameAt), `battle.ts`(BattleProjection/VisualCue), `ports.ts`

## 1. 모듈

| 파일 | 책임 |
|---|---|
| `ui/shell.ts` | 화면 라우팅: BootState → 오류/새 게임/인계 화면, active → 전투/장면/정산, 그 외 허브 |
| `ui/hub/*` | 스테이지 목록, 편성, 알림(ack), 필수 장면 진입, 선택 장면 목록 |
| `ui/town/*`, `render/town/*` | 마을 지도·NPC·건물·장식·서비스 패널(V1~) |
| `ui/scene-player/*` | 장면 프레임 표시, 탭 진행, 스킵, 선택지 |
| `ui/battle-hud/*` | HUD DOM(병력, 진행, 스킬 버튼, 보스 hp, 일시정지/포기) |
| `render/battle/*` | Canvas 2D 전투 렌더러(투영 소비) |
| `render/atlas/*` | 스프라이트/아틀라스 캐시, 래스터 생성 자산(A15 이식) |
| `platform/assets.ts` | AssetPort 구현: URL 매핑, fetch/decode, 실패 시 fallback |
| `platform/audio.ts` | AudioPort 구현(A16 이식: 신스/효과음/음악) |
| `platform/input.ts` | InputPort 구현: 터치 드래그(target x)·키보드(axis)·스킬 버튼 latched edge |

UI는 `GameApplication`만 호출한다(`boundaries.test.mjs`: ui → contracts/render만 import). 문구·배치·색·애니메이션은 UX 재량, 상태 의미는 query가 정한다.

| 화면 | read model(`query.ts`) | 명령 |
|---|---|---|
| 허브·출격 목록·알림 | `hub()` HubView(stages[].start, mandatory/blocked, pending, alarms, endless, notices) | start-stage, start-scene, scene-dismiss, ack-grants, start-endless, plaza-tap |
| 마을 | `town()` TownView(locations/buildings/services/residents/decor) | service-action, decor-buy/place |
| 강화·영웅·편성·연구·개발 | `growth()` GrowthView | upgrade-track, hero-level/rank, gun-level, set-loadout, research, develop |
| 상점·호출·파견 | `economy()` EconomyView | buy, call, dispatch |
| 방어 준비·경보 | `defensePrep()` + HubView.alarms | guard-class-up, facility-*, equipment-up, start-defense, auto-defend, delegate-defense |
| 도감·지난 이야기 | `codex()` CodexView + `replayFrame()` | start-scene(형식 재열람) |
| 장면 | `scene()` SceneView + `sceneAdvance()` | scene-choose, scene-skip, cancel-start |
| 전투 | `battle()`/`drainCues()` | abort-battle |
| 정산 | `settlement(runId)`(run receipt 기반 — active=null 이후에도 표시) | — |
| 부팅 | `boot()` BootState | takeOver(), newGame() |

버튼 활성/비활성과 사유 문구는 ActionView(`enabled`, `reason`, `cost`)만으로 결정한다(UI에서 규칙 재계산 금지).

## 2. 렌더 루프와 격리 (V09/V10/Q01)

- 렌더는 `app`이 tick 후 넘겨주는 `BattleProjection`(이전/현재)과 alpha로 보간 그리기만 한다. 시뮬 상태·RNG 접근 없음. 효과 난수는 `Math.random`(렌더 전용) 또는 렌더 자체 시드.
- `VisualCue`는 사운드/파티클/진동 트리거. cue 소비가 늦어도 시뮬 결과는 변하지 않는다.
- DPR 상한 2, 내부 해상도 = CSS 크기 × min(DPR,2). 리사이즈 시 캔버스만 재설정.
- 그림-충돌 일치: 분대 반경·적 반경·게이트 폭은 투영 값 그대로(레거시 render.js L334 composeSquad·L517 formArrange·L615 formationPlan의 병력 배치는 **표시 전용**으로 이식).

## 3. 장면 플레이어 (VN01~VN05)

```
SceneView.frame(PresentationFrame) 표시 규칙:
  배경: background → assets.resolve(assetId) → image(alias 경유 포함) | builtin | omit·absent: 단색 배경(§4)
  CG:   cg → image 전체 화면, 대사창은 CG 위 | builtin·omit·absent: CG 없이 진행(지문/초상 유지 — VN03 정상 완료)
  대사: wait.kind say → 이름판(speaker.name), 초상(step.portraitId ?? speaker/actor portraitId) | faceless → 초상 없음(지휘관 비식별)
        현재 화자 강조, 직전 화자 초상은 흐리게(복수 화자 전환 — VN01)
  narrate/center/emphasis/countdown → 지문/중앙 문구/강조/카운트(VN04)
  choice → 선택지 2~4 버튼(big 표시는 UX 재량 아님: 데이터 의미 그대로 보상이 큰 선택 — 표시 여부는 UX 결정)
  cues(sound/fx) → 라이브 진입 시에만 재생(복구 프레임에서는 재생 안 함)
입력: 탭 = sceneAdvance(occId, beat) (이전 줄 타이핑 중이면 먼저 전체 표시), 스킵 버튼 = scene-skip(확인 다이얼로그는 UX),
      선택 = scene-choose. 명령 실패(stale/storage-error)는 현재 프레임 유지 + 재시도 안내.
긴 원고: 줄 단위 자동 줄바꿈, 잘림 금지(스크롤 가능한 대사창, 390×844에서 최대 6줄 후 스크롤).
다시보기(도감): history의 sceneId/variantId로 frameAt를 로컬 cursor로 진행. 명령 호출 없음.
```
- 기능 해금 장면(`feature-unlocked` 트리거, DIP-03 §3)은 일반 장면과 같은 플레이어로 재생한다. 같은 `feature:<id>`의 notice는 장면이 끝난 뒤에만 허브에 강조한다(장면이 큐/목록에 남아 있는 동안 notice 강조 보류 — 같은 해금을 두 번 알리지 않음). 장면이 없는 해금은 notice만.

## 4. 에셋 연결과 대체 (AS01/V18/V19)

- 입력: 아트 총괄 납품 manifest([ART-HANDOFF-CONTRACT](../ART-HANDOFF-CONTRACT.md)) → compiler가 승인 binding만 registry로 만든다(01 §7, DIP-01 §4). 실행 에셋 = `catalog.assets`(슬롯 id = assetKey)뿐. 파일은 asset-audit 도구가 `public/assets/`로 복사·sha256 검증(모델은 이미지 열람 금지, manifest 행과 도구 결과 텍스트만).
- `AssetPort.resolve(slotId)`(ports.ts) 결과별 표현:

| 결과 | 장면 플레이어 | 전투/마을 렌더 | UI 아이콘 |
|---|---|---|---|
| image | crop → fit(contain/cover/stretch/native) → focalPoint 기준 자르기, textSafeArea를 대사 상자가 피함 | anchor를 투영 위치(x,z)에 맞추고 worldSize(world-m=투영 월드 단위)로 그림. hitArea가 있으면 그 영역이 투영 radius/폭과 같아지도록 배율 보정, 둘 다 null이면 투영 radius 기준 크기. clip은 표시용(durationMs), 충돌은 투영 값 | rect 그대로, filter nearest/linear → imageSmoothing |
| builtin `portrait_text` | 초상 칸 없이 화자 이름판 + 대사 | — | 이름 텍스트 |
| builtin `silhouette` | 화자 위치의 단색 실루엣 판 | 단색 외곽 도형(투영 radius) | 단색 원형 |
| builtin `neutral` | 단색/그라디언트 배경, CG 층 비움 | 벡터 기본 도형(병력 점·적 원·게이트 판·탄 선, 숫자 라벨) | 중립 아이콘 틀 |
| omit | 해당 층 비움 | 그리지 않음(충돌·HUD는 그대로) | 비움 |
| absent(dev만) | neutral과 같고 모서리에 “ASSET MISSING <slotId>” | neutral과 같음 + 같은 표시 | neutral |

- 필수/선택: demand.required ∧ scope ≤ 빌드 scope인 슬롯이 registry에 없으면 release 컴파일이 실패한다(DIP-01 §4f, DIP-10 §4). 화면 코드는 required를 판단하지 않는다.
- **전투 고정 슬롯 표(DD34, UX 소유 상수 `render/battle/slots.ts`).** catalog가 `spriteId`로 참조하지 않는 전투 요소(칸·위험물·탄·공용 vfx·HUD)는 renderer가 아래 표로 슬롯을 고른다. 키는 계약 종류(catalog.ts `CellSchema`·`HazardSchema`)이고 값은 납품 `assetKey`다. 표에 없는 슬롯 이름을 새로 만들지 않는다. “demand 없음”은 [아트 총괄] demand 등록 전까지 resolve가 absent(dev) → neutral 도형으로 그린다.

| 계약 종류 | 슬롯(assetKey) | 비고 |
|---|---|---|
| empty | 슬롯 없음(그리지 않음) | 표의 명시 행 |
| gate add (value ≥ 0 / < 0) | `battle.gate.add.positive` / `battle.gate.add.negative` | V0 |
| gate mul | `battle.gate.mul` | V0 |
| gate div | demand 없음 | V2 요청 |
| fire-gate / wall / crate / cage | `battle.obstacle.shot-gate` / `battle.obstacle.wall` / `battle.obstacle.crate` / `battle.obstacle.cage` | V1 |
| door | `battle.obstacle.armored-door` | V2 |
| drum (speed = 0 / > 0) | `battle.obstacle.drum` / `battle.obstacle.drum-roll` | 같은 계약 종류, 그림만 둘 |
| saw / rock / pool / fire / shutter | `battle.obstacle.saw` / `battle.obstacle.boulder` / `battle.hazard.poison-pool` / `battle.hazard.fire` / `battle.obstacle.shutter` | V3(manifest scope) |
| lucky, fork, lanes, pad, mine, wind, fog | demand 없음 | V2(fork)·V3 요청 |
| 탄 / 피격 / 보스 경고 / 왕관 파괴 | `battle.projectile.normal` / `vfx.battle.hit` / `vfx.boss.warning` / `vfx.crown.break` | |
| HUD / 결과 / 조작 | `ui.battle.hud` / `ui.battle.result` / `ui.common.controls` | |

  적·보스·키트는 데이터의 `spriteId`가 슬롯을 고른다(`battle.foe.<subject>.default`, `battle.boss.<subject>.normal|rage`). 납품 subject와 계약 behavior 대응: suicide → bomber, contaminated → poison, spit → spitter, split → splitter, fire → burner(나머지는 같은 이름). 이 대응은 데이터 파일(V1-01·V2-04·V3-09)이 `spriteId`로 적는다.
- 납품 현황(v1, #248·#250 이후): 전체 demand 135(V0 23·V1 12·V2 15·V3 85), V0 demand 23, V0 binding 23(#248): APPROVED_ASSET 5(뭉치 초상·배경 4), APPROVED_FALLBACK 12(프롤로그 CG → portrait_text, 게이트·탄·vfx·HUD·결과·조작 → neutral), HOLD 6(표지판·분대·졸개·뭉치 전투체·보스 normal = 필수 5, 보스 rage = 선택). V0 개발은 위 builtin/absent 표현으로 끝까지 진행하고(VN03), V0 release는 아트 binding 공급까지 HOLD.
- 개발 측 해석 3건(아트 총괄 확인 요청, 확인 전에는 이 해석으로 구현): (1) `visibilityRef` 문법 = `public` | `scene:` | `actor:` | `stage:` | `feature:` + id(DIP-01 §4c) (2) `portrait_text`/`silhouette`/`neutral` = 이미지 없는 renderer 기본 표현(위 표) (3) `world-m` = 전투/마을 투영의 월드 단위. 추가 요청 1건: 납품 스키마 `render`에 선택 필드 `hitArea`(정규화 rect, 충돌 정렬용) — 없으면 null로 처리.
- 공개 가드(VN05): 도감/썸네일은 asset.reveal 참 ∧ 해당 장면 read일 때만. 장면 재생 중 표시는 장면 자체가 공개 근거.
- 로드 예산(목표, 구현 시 실측 확정): 첫 화면 ≤ 1.5MB 전송, 장면 진입 전 해당 장면 에셋 preload, 디코드 실패는 fallback으로 진행(흐름을 막지 않는다).

## 5. 입력 (V21)

| 입력 | 매핑 |
|---|---|
| 터치 드래그(전투 영역) | `target x` = 손가락 x를 도로 좌표로 변환(상대 드래그: 시작 시 분대 x 기준 오프셋) |
| 키보드 ←/→, A/D | `axis` −1/+1 |
| 스킬 버튼 탭 / Space | `skill` latched edge(눌린 다음 tick 1회 소비) |
| 화면 밖/다중 터치 | 첫 포인터만 이동, 두 번째 포인터 탭 = 스킬 아님(오조작 방지) |
- 입력은 tick마다 1회 sample. 프레임 사이 이동은 마지막 값 사용. 일시정지(hidden) 중 입력 무시.
- 390×844(V21) 기준 레이아웃: 하단 엄지 영역에 스킬 버튼, 상단 HUD. 실제 기기 검증은 DIP-10.

## 6. 음향 (VN04/A16)

- 첫 사용자 제스처에서 `audio.unlock()`. 실패/차단 시 무음으로 계속(흐름 차단 금지).
- 전투 cue → 효과음 표(UX 소유 매핑), 장면 `sound`/`music` step의 `cueId` → `catalog.audioCues`(합성음 `synth` 기호 또는 승인 오디오 슬롯 `assetKey`) → 재생/교체. hidden 시 음악 일시정지. synth 기호 목록은 platform/audio 이식 표가 정본이고, 테스트가 catalog의 모든 synth 기호가 표에 있는지 확인한다(VN04).
- 레거시 audio.js L123 sfx, music.js L49 SONGS/L214 tuneOf/L225 createMusic은 P(그대로 모듈 이식, 전역 상태는 인스턴스화).

## 7. 화면 상태 (오류 포함)

| BootState / 상황 | 화면 |
|---|---|
| loading | 로딩 |
| new-game-required(no-save) | 새 게임 시작(1버튼) |
| new-game-required(other-version) | “이전 버전 저장은 이어갈 수 없음” + 새 게임(확인 1단계, 기존 저장은 확인 후에만 삭제) |
| ready(discarded ≠ null) | 1회 안내: “버전이 바뀌어 진행 중이던 전투/정산/장면을 종료했습니다(보상 없음)” |
| taken-over | “다른 탭에서 진행 중” + 이 탭에서 계속(takeOver) |
| corrupt | 원본 내보내기 + 새 게임(2단계 확인) |
| storage-error | 재시도 |
| 명령 storage-error | 토스트 + 상태 유지(성공 연출 금지 V15) |

## 8. 테스트 명세

| ID | 검증 | 형태 |
|---|---|---|
| VN01-a | 복수 화자 전환 시 이름/초상 일치, faceless 초상 없음 | DOM 단위(jsdom 불사용, Playwright 컴포넌트 페이지) |
| VN03-a | CG absent 장면이 끝까지 진행 | Playwright |
| V09 | 30/60/120Hz 프레임 공급에서 같은 입력열 → 같은 결과 | Node(app loop를 가짜 FrameClock으로) |
| V10 | 렌더/오디오 호출 횟수 변화가 snapshot hash 불변 | Node |
| V18/V19 | 승인 대사·초상·CG 표시, 승인 대체 표시 | Playwright + 스크린샷(지정 실제 화면 검증 담당만 시각 확인) |
| V21 | 390×844 터치 이동·스킬, 실제 대상 기기 1대 이상 | 수동 + Playwright 모바일 에뮬레이션 |
| AS01-c | 고정 슬롯 표가 `CellSchema`·`HazardSchema`의 모든 kind를 덮고(누락 0), 표의 assetKey는 모두 납품 demand에 있음(“demand 없음” 행 제외) | Node(manifest 메타데이터만) |
| AS01-b | resolve: alias 사슬·builtin·omit·absent 결과가 위 표대로 그려짐(합성 registry); scope 내 required demand 미해소 → release 실패, 선택 슬롯 누락은 정상 진행 | Node + Playwright 합성 페이지 |
