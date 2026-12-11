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
| 부팅 | `boot()` BootState | takeOver(), newGame(), abandonRun() |

버튼 활성/비활성과 사유 문구는 ActionView(`enabled`, `reason`, `cost`)만으로 결정한다(UI에서 규칙 재계산 금지).

## 2. 렌더 루프와 격리 (V09/V10/Q01)

- 렌더는 `app`이 tick 후 넘겨주는 `BattleProjection`(이전/현재)과 alpha로 보간 그리기만 한다. 시뮬 상태·RNG 접근 없음. 효과 난수는 `Math.random`(렌더 전용) 또는 렌더 자체 시드.
- `VisualCue`는 사운드/파티클/진동 트리거. cue 소비가 늦어도 시뮬 결과는 변하지 않는다.
- DPR 상한 2, 내부 해상도 = CSS 크기 × min(DPR,2). 리사이즈 시 캔버스만 재설정.
- 그림-충돌 일치: 분대 반경·적 반경·게이트 폭은 투영 값 그대로(레거시 render.js L334 composeSquad·L517 formArrange·L615 formationPlan의 병력 배치는 **표시 전용**으로 이식).

## 3. 장면 플레이어 (VN01~VN05)

```
SceneView.frame(PresentationFrame) 표시 규칙:
  배경: background → resolve(asset, fallback, required=false) → ready/fallback 이미지 | absent: 단색 배경
  CG:   cg → ready/fallback 전체 화면, 대사창은 CG 위 | absent: CG 없이 진행(지문/초상 유지 — VN03 정상 완료)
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

## 4. 에셋 연결과 대체 (AS01/V18/V19)

- 실행 에셋 = catalog.assets(채택 행)뿐. 경로는 `public/assets/<path>`(자동화 도구가 manifest 원본에서 복사·sha256 검증, 모델은 이미지 열람 금지).
- 해석 순서: assetId → fallbackId 사슬 → (absent) 기본 표현. `required=true` 사용처가 absent면 개발 빌드는 화면 모서리에 “ASSET MISSING <id>” 표시, release check(DIP-10)는 실패로 보고.
- 필수 사용처 목록: 아트 총괄 manifest의 사용처 행(장면 id·step 위치·kind) → compiler가 `requiredAssetUsages`로 보고(현재 manifest에 필드 없음 → UD-05).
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
- 전투 cue → 효과음 표(UX 소유 매핑), 장면 `sound`/`music` step → 재생/교체. hidden 시 음악 일시정지.
- 레거시 audio.js L123 sfx, music.js L49 SONGS/L214 tuneOf/L225 createMusic은 P(그대로 모듈 이식, 전역 상태는 인스턴스화).

## 7. 화면 상태 (오류 포함)

| BootState / 상황 | 화면 |
|---|---|
| loading | 로딩 |
| new-game-required | 새 게임 시작(1버튼) |
| taken-over | “다른 탭에서 진행 중” + 이 탭에서 계속(takeOver) |
| catalog-mismatch | 진행 중인 판 포기 안내(1버튼) |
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
| AS01-b | 필수 에셋 누락 시 release check 실패, 선택 누락은 정상 진행 | Node |
