# BR-C V0 — 기존 아트 실제 검수 및 납품 결정안

검수 기준 main `b77f0d7cfa30488ad97c295986528059497d0368` (#245/#247 머지), #244 설계 head `3df8d63f5102bd1b4f489feb0dd2e98f4406143b`은 참고(미머지). [납품 계약](ART-HANDOFF-CONTRACT.md), [수동 수요](BR4-ART-REQUIREMENTS.md), [이관 기록](ART-LEGACY-MIGRATION.md), [실제 demand/납품 정본](../../art-concepts/ART-DELIVERY.json)을 따른다. 이 문서는 **한시적 실물 검수 및 사용자 결정 증거**이며 별도 production/delivery manifest 또는 runtime 입력이 아니다. 기존 후보와 원고/제품 코드 불변. 현 시점에는 모든 채택/대체 미승인, 실제 assets/bindings 0.

## 1. 실제 실물 및 기술 검증

아트 총괄 역할의 제한된 실물 감사로 아래 14개 파일을 GitHub exact commit에서 실제 이미지로 열어 확인했다. 별도로 각 파일의 base64 바이트를 직접 디코딩, SHA-256 재계산(표준 abc test vector self-test), PNG/WebP 헤더 width/height, bytes, GitHub 반환 blob SHA를 #245와 대조: **14/14 일치**. 시트 육안으로 프레임/외형 확인; 픽셀 단위 alpha 범위/모든 프레임 nonempty/좌표 자동 디코드, 실기기·실제 스케일/애니메이션·CI는 이번 미수행. 기존 배치의 alpha/bounds는 별도 선행 증거이지 이번 새 측정 아님. 개발 모델에는 아래 텍스트만 전달한다.

| 별칭 | #245 assetId | 이미지 크기(px) | blob prefix | 바이트/해시/헤더 |
|---|---|---:|---|---|
| soldier | `legacy.art.concepts.remaster.v13.allies.soldier.soldier.density2x.test.v01.png.c6392d786418` | 84×56 | c6392d786418 | PASS |
| grunt | `legacy.art.concepts.remaster.v13.enemies.grunt.grunt.density2x.test.v01.png.bdc5bbb1c4aa` | 84×60 | bdc5bbb1c4aa | PASS |
| boss | `legacy.art.concepts.remaster.batches.B02.boss.normal.11f.v02.png.2d8b6b3677e3` | 432×312 | 2d8b6b3677e3 | PASS |
| rage | `legacy.art.concepts.remaster.batches.B02.boss.rage.11f.v02.png.f341517c1b78` | 432×312 | f341517c1b78 | PASS |
| hero | `legacy.art.concepts.remaster.batches.A06.hero.mungchi.15f.v01.png.8d430ab67109` | 360×264 | 8d430ab67109 | PASS |
| sign | `legacy.art.concepts.remaster.batches.A19.sign.64.v01.png.a49552cd4527` | 64×64 | a49552cd4527 | PASS |
| road | `legacy.art.concepts.remaster.batches.A17.sand.pass.road.tile.v01.png.166713f7c9fe` | 16×16 | 166713f7c9fe | PASS |
| sand | `legacy.art.concepts.remaster.batches.A18.sand.pass.sand.tile.v01.png.05a06e65c84c` | 16×16 | 05a06e65c84c | PASS |
| far | `legacy.art.concepts.remaster.batches.A15.sand.pass.far.ridge.v01.png.7ec28f8c3a0d` | 384×128 | 7ec28f8c3a0d | PASS |
| mid | `legacy.art.concepts.remaster.batches.A16.sand.pass.mid.ridge.v01.png.e7a6de69b666` | 384×128 | e7a6de69b666 | PASS |
| portrait | `legacy.art.concepts.br.character.mungchi.base.v02.webp.488074aa78f9` | 336×505 | 488074aa78f9 | PASS |
| oldPortrait | `legacy.assets.town.portraits.webp.ec88e32e2344` | 576×576 | ec88e32e2344 | PASS |
| oldCG | `legacy.assets.town.story.camp.webp.0dc8eeba165f` | 512×512 | 0dc8eeba165f | PASS |
| hud | `legacy.assets.town.hud.icons.webp.432bbc49f35a` | 320×160 | 432bbc49f35a | PASS |

파일 경로·원본 SHA-256·bytes·sourceRefs는 [이관 JSON](../../art-concepts/ART-LEGACY-MIGRATION.json)의 위 assetId로 조회. 이 문서에 원본 바이너리, 해시 전체의 수동 복제나 신규 후보 registry를 추가하지 않는다.

## 2. V0 전체 23개 표현의 결정안

필수 18 / 선택 5. 이 표의 '재사용 권고'는 아트의 시각적 적합성 판단이지 채택/승인/납품 PASS가 아니다. 모든 논리 슬롯은 기존 수동 demand를 사용한다.

| assetKey | 필요성 | 판정 / 결정 | 검수 후보 별칭 | 검수 결과/표현 방향 |
|---|---|---|---|---|
| `scene.c1-p01.start.cg.main` | 필수 | 대체 권고 / D03 | oldCG, portrait | 옛 CG는 붉은 포니테일·보라색 코트·측면 확성기, 일몰 야영지. 현행 귤빛 단발·모자·노란 스카프·지휘관을 내려다보는 1인칭과 불일치. 그대로 바인딩 금지. 초상+지문 및 암전/중앙 카운트 유지, 신규 CG는 전체 시나리오 승인 이후. |
| `portrait.mungchi.default.neutral` | 필수 | 채택 판단 / D02 | portrait, oldPortrait | 신 후보는 귤빛 단발/모자/노란 스카프/확성기 일치, 금색 장식·견장 등 기존 전투복과 차이, 활짝 웃는 발화 표정. 구 atlas도 입을 크게 벌린 발화 표정. 신 후보 권장(기본 말하는 표정으로 승인 필요), 중립 표정이라고 허위 기록하지 말 것. 구 atlas 대안. |
| `prop.c1-p01.sign` | 필수 | 재사용 권고 / D01 | sign | 황갈색 마름모형 표지판, 기둥 포함. 동일 assetKey로 L1~4 반복; 문자·별도 장애물 판정 없음. |
| `battle.ally.soldier.default` | 필수 | 재사용 권고 / D01 | soldier | 청색 제복 뒤쪽/등 보이는 소총 병력. 2x 후보 우선, 1x는 대안(이번 1x 실물 재검수 없음). |
| `battle.foe.grunt.default` | 필수 | 재사용 권고 / D01 | grunt | 녹색 피부·보라색 옷의 전면 적. 2x 후보 우선; 고급 적 선해금 없음. |
| `battle.boss.basic.normal` | 필수 | 서사 확인 / D04 | boss | 청록 괴물, 뿔/금색 장식/몽둥이. generic boss 표기뿐이며 L15 우락이 고유 외형인지 여부가 불명확. 금관 파괴 및 우락이의 고유 정체를 선공개할 위험. 원고/설계 담당이 일반 보스 역할로 허용할지 판단. 불허 시 별도 일반 보스 후보 또는 승인 silhouette. |
| `battle.boss.basic.rage` | 선택 | 서사·선택 검토 / D04 | rage | 갈색/황금 색 변주. 같은 형상이며 normal과 동시 승인 범위 확인. V0에 rage가 필수가 아니라면 독립 슬롯 생략 승인 가능. |
| `battle.hero.mungchi.default` | 필수 | 재사용 권고 / D01 | hero | 등 보이는 제복·확성기/노란 스카프/모자 및 여러 자세, 15프레임. L1 실제 지급 후에만 전투 표시. |
| `vfx.skill.mungchi.activate` | 필수 | 공용 표현 / D05 | hero | skill0/skill1에 확성기·강조 선 확인. 기존 시트 clip과 HUD 상태를 조합. 독립 VFX raster 필요 없음; alias는 같은 asset을 재생하는 것과 clip 선택이 구별되어야 함. |
| `battle.gate.add.positive` | 필수 | 코드 표현 권고 / D05 | — | neutral 판+명시 +숫자, 양수/가산 구분. projection 수치 사용. |
| `battle.gate.add.negative` | 필수 | 코드 표현 권고 / D05 | — | neutral 판+명시 −숫자, 음수/위험 구분; 색 단독 의존 금지. |
| `battle.gate.mul` | 필수 | 코드 표현 권고 / D05 | — | neutral 판+명시 ×숫자, L2 encounter 이전 등장 없음. |
| `battle.projectile.normal` | 필수 | 코드 표현 권고 / D05 | — | neutral 탄 선, collision은 engine projection. 고급 탄종 외형 없음. |
| `vfx.battle.hit` | 선택 | 선택 표현 / D05 | — | 피격 flash 또는 짧은 강조를 코드로 처리; 없어도 피해 판정 유지. |
| `vfx.boss.warning` | 필수 | 코드 표현 권고 / D05 | — | 예고 범위+남은 시간, 실제 projection 우선. 그래픽 파일과 공격 규칙 분리. |
| `background.c1-p01.battle.far` | 선택 | 재사용 권고 / D01 | far | 낮은 채도 보라색 산맥, 투명 상단. 반복/원근은 실제 viewport 확인. |
| `background.c1-p01.battle.mid` | 선택 | 재사용 권고 / D01 | mid | 따뜻한 중경 산맥, 투명 상단. far와 동일 파일 취급 금지. |
| `battle.terrain.sand-pass.road` | 필수 | 재사용 권고 / D01 | road | 갈색/회색 도로 반복 타일; 좌우 이동 경계는 projection 사용. |
| `battle.terrain.sand-pass.sand` | 선택 | 재사용 권고 / D01 | sand | 밝은 모래 타일, 도로 대비 유지. |
| `ui.battle.hud` | 필수 | 코드 표현 권고 / D05 | hud | 8칸 마을 메뉴 atlas로 전투 HUD 전체와 의미가 다름. 병력·진행·보스HP·스킬은 DOM/벡터로 재구성. 아트 파일로 UI 전체를 만들지 않음. |
| `ui.battle.skill.mungchi` | 필수 | 부분 재사용 / D05 | hud | 좌상단 확성기 그림은 스킬 식별 후보(아래 crop은 제안). text button도 가능. L2 소유 이후, ready/cooldown/active는 텍스트/상태 UI. |
| `ui.battle.result` | 필수 | 코드 표현 권고 / D05 | — | 승패/별/정산 숫자/다음 진행을 DOM으로 표시. 포기 보상·별 없음. 별 아이콘 그림은 선택. |
| `ui.common.controls` | 필수 | 코드 표현 권고 / D05 | — | 출격/재시도/다음/닫기/스킵 등 DOM 텍스트 버튼. 조작 기능·접근성 테스트 별도. |

## 3. 실제 납품 기술 메타데이터 인수

아래 사각형/pose는 #245 및 기존 배치의 기록과 이번 이미지 크기/육안 확인을 대조한 것. **anchor 후보는 발 위치(기존 footline)의 좌표 정규화 제안**이며 현재 새 renderer의 승인 anchor 또는 collision 크기가 아니다. grid 좌표는 0-based, row-major. frame rect = [(i % cols) * cellW, floor(i / cols) * cellH, cellW, cellH]. 동일 sheet 재사용 시 파일은 하나, clip/slot 연결은 별도.

| 후보 | grid / cell | 이름·순서 | anchor 후보 및 기존 증거 |
|---|---|---|---|
| soldier | 3×2 / 28×28 | walk0–3, idle0–1 | [0.5,27/28], A20 footline 27. rear, nearest |
| grunt | 3×2 / 28×30 | walk0–3, lunge0–1 | [0.5,29/30], A27 footline 29. front, nearest |
| hero | 5×3 / 72×88 | walk0–3, flap0–3, idle0–1, KO, skill0–1, look, blink | [0.5,83/88], A06 bounds 공통 하단 83, rear 기본/회전 pose 별도. nearest |
| boss/rage | 4×3 / 108×104 | walk0–3, windup, slam, roar0–1, stomp0–1, dead; 12번째 칸 미사용 | B02 rect 11+11, 정확한 발 anchor 미확정; nearest 후보 |
| sign | 단일 64×64 | 정적 | [32/64,59/64], A19 기록 anchor [32,59]. nearest, 장식 전용 |
| road/sand | 단일 16×16 | tile | 기존 반복형, nearest; worldSize/tiling/원근 새 renderer 확인 |
| far/mid | 단일 384×128 | 각각 별도 가로 반복 레이어 | 투명 상단, nearest 후보, parallax/fit/focalPoint 실제 화면 합의 |
| portrait | 단일 336×505 | 기본 발화/미소(중립 아님) | 전체 crop [0,0,336,505], contain·anchor [0.5,0.5]·linear 후보; 얼굴/확성기 보이는 모바일 크롭 확인 |
| oldPortrait | atlas 576×576 | mungchi [0,0,192,192] (기존 명시 crop) | 구 정사각형 발화 초상, 대체 후보 |
| hud | atlas 320×160 | 좌상단 확성기 | [0,0,80,80]은 눈으로 확인한 4×2 배열 기반 crop 제안; 실제 아이콘 의미/투명 패딩 검수 |

**Clip 계약 인계:** soldier walk/idle, grunt walk/lunge(기존 renderer FR.foe idle은 0,2), hero walk(0~7)/idle(8,9)/ko(10)/cast(11,12)/look(13)/blink(14), boss walk/windup/slam/roar/stomp/dead(상기 순서) — 기존 renderer FR의 의미 참고. B02 11번째까지 rect만 사용. durationMs, loop 여부와 pose 전환 시점은 실제 신규 renderer 계약을 합의한 뒤 납품. walk/idle 반복, cast/KO/dead/windup/slam 일회/유지 등은 표현 설계 제안이지 전투의 타이밍 변경이 아니다. 실제 레거시 logical 크기를 world-m으로 자동 변환하지 않는다.

**아직 누락된 필수 납품 필드:** sprite의 render.worldSize(월드 m)·boss anchor·frame duration/clip loop, 배경 tiling/fit/focalPoint, portrait expression/outfit의 실제 승인, visibilityRef 및 adoption proof. #242 schema가 sprite/atlas의 worldSize를 요구하므로 가짜 값을 채운 asset row를 작성하지 않는다. 실제 hit/attack 판정은 엔진이 소유. 모든 sourceRef는 실제 승인되는 rendition의 배치 manifest record 또는 기존 제작 manifest record를 연결, 이 검수 문서/PR은 review evidence로 참조한다.

## 4. 사용자 결정 요청 — 5개 묶음

| ID | 권고 | 결정 후 수행 |
|---|---|---|
| D01 기존 전투/환경 기본 재사용 | soldier·grunt·hero·sign·road·sand·far·mid 8종을 현재 외형 그대로 채택 방향 승인. 2x 병력/적 우선, 1x는 backup. | artReview와 adoption 구분. 새 표시 규격/clip 검증 전 release HOLD. |
| D02 기본 뭉치 초상 | 신 A1 후보를 기본 발화/미소 초상으로 채택 방향 승인. 기존 제복 디테일 차이와 중립 아님을 허용할지 판단. 아니면 구 atlas 유지/중립 후보 추가. | 실제 semantic.expression은 smile 등 사실에 맞게 기록; default neutral 논리 슬롯과 표현 대체 승인 명시. |
| D03 프롤로그 | 구 CG 재사용 제외, 승인 초상+지문+암전/카운트로 V0 대체. 신규 1인칭 CG는 전체 원고 승인 뒤 필요성 결정. | schema portrait_text fallback의 사용자 approvalRef와 공개 가드. 첫 만남에서 actor-owned 가드 사용 금지. |
| D04 일반 보스 | 서사 총괄이 B02가 L15 우락이/금관의 고유 도상을 선공개하지 않는지 확인; 통과하면 normal 재사용, rage는 실제 encounter에 필요할 때 선택. | 확인 전 HOLD. 대안은 기존 다른 일반 보스 후보 또는 사용자 승인 silhouette. 신규 bossId·기믹 확정 없음. |
| D05 코드 기반 표현 | +/−/×, 보통탄, 예고, HUD/정산/버튼, 피격 및 뭉치 스킬 상태는 DOM/벡터·기존 clip 중심. 별도 raster 의무 제외 승인. | #242 fallback kind neutral(표현 기반) 또는 승인 alias; UI 수치/기능은 engine/query 책임. 선택 슬롯 생략도 명시 승인. |

D01~D05 번호는 이 검수의 결정 번호이며 BR-C 기존 D01~D08 기술 결정의 변경이 아니다. 사용자 승인 없이 APPROVED_ASSET / APPROVED_FALLBACK / OMIT_APPROVED를 작성하지 않는다.

## 5. 공개 가드/기능 담당 확인과 인수

- 뭉치는 프롤로그에 실제 등장하므로 기본 초상 및 시작 CG 대체를 actor:mungchi(소유)로 막으면 첫 장면이 깨진다. 초기 공개 승인 및 실제 발생 장면이 표시를 제어한다. 반면 전투 뭉치 sprite/스킬/버튼은 실제 소유 이후; #244 문법에서 actor:mungchi 후보. L2 ×는 공개 가능한 일반 게이트 그래픽이지만 L1 사용은 encounter 데이터가 금지. 공개 가능과 해당 화면 노출은 별개.
- 보스·표지판·배경은 스테이지/도감 노출과 별개로 실제 전투 projection만 그린다. L15 우락이 고유 assetKey는 본 검수 범위 밖. 최종 visibilityRef는 승인 문법의 실제 fact/ID만 기록.
- #244의 builtin neutral은 개별 슬롯마다 어떤 도형/텍스트를 렌더하는지 UX에서 확정해야 한다. neutral binding이 있다는 사실만으로 HUD의 정상 동작/스킬 cue를 PASS 처리하지 않는다. UI의 수치/라벨/조작은 별도 query/command 구현. V0 dev fallback과 release approved fallback 분리.
- 아트 총괄: 승인 받은 슬롯만 기존 #242 delivery schema로 승격; 실제 채택 근거와 art review evidence, 정확한 sourceRef/파일·crop·animation·공개 조건 기록. 미확정 항목은 HOLD. 서사/기능 owner: D04, 공개 조건, pose/timing/worldSize와 #244 slot/cue 의미 확인. 기존 그림 및 서사 원문 변경 금지.
- V0 전체 23 demand 검토 완료(18 필수/5 선택), 14개 실물·byte 검증 완료, 신규 승인 assets/bindings는 여전히 0. 실제 모바일·CI·alpha 검사/renderer 테스트 미수행. 이 단계에서 제품 release PASS 아님. 나머지 127 보관용 원본 보완 이연.


## Approval D01-D05

2026-12-11 사용자 채팅 결정(원문, #248 검수 후):
> D01 기존 전투·환경 그래픽: 기존 외형 그대로 재사용 (추천)
> D02 뭉치 기본 초상: 신규 A1 원화 채택 (추천)
> D03 프롤로그 CG: 초상+지문으로 우선 대체 (추천)
> D04 일반 보스: 별도 일반 보스 그래픽 확보
> D05 게이트·HUD·전투 효과: 기존 코드 기반 표현 재사용 및 재구성 (추천)
> 추가 의견: 뭉치 뭐가 문제지

위 이전 절의 승인 대기/권고 상태는 당시 검수 결과이며, 본 절의 사용자 결정이 우선한다. 외형의 문제는 없음. 신규 A1의 미소/발화 표정과 제복 장식 차이는 사실대로 metadata에 기록하고 SD는 그대로 유지한다. 기존 neutral 논리 슬롯을 유지하며 추가 중립 초상 제작 요구 없음. D04는 이전 D04 권고를 변경: 기존 B02/A41 보스 사용 제외, 별도 일반 보스 그래픽 확보. 전투 로직/보스 ID/능력/패턴 새로 정의하지 않음. 아트/기능 전담은 승인된 일반 적의 화풍을 유지하되 우락이의 고유 도상과 구별되는 일반 보스를 별도 후보로 제공하고 실제 표시 검수 및 채택을 받은 뒤 연결한다. rage는 선택.

### 실제 납품 승격 결과

- V0 23개 중 **17 READY / 6 HOLD**: 실제 파일 5종(뭉치 기본 대화 초상, 원경·중경·도로·모래), 승인 대체 12슬롯(프롤로그 portrait_text + 별도 초상 step, D05 neutral 11슬롯). 전체 108 demand 및 비V0 85행 불변. 필수 18개 중 13개 READY, 선택 5개 중 4개 READY.
- D01의 나머지 4개(표지판/병력/일반 적/뭉치 전투)는 **외형 채택 완료, 기술 납품 HOLD**. #242 schema의 worldSize와 sprite animation의 duration/clip을 임의로 채우지 않는다. 기존 시트/footline/pose는 §3. 개발 owner의 world-m/표시 단위·clip 합의 이후 실제 assets/bindings 추가. 별도 재제작 승인 요구 없음.
- 일반 보스 normal/rage 2개는 그래픽 확보 HOLD(필수 normal 1, 선택 rage 1). 기존 B02 승인 없음. D01 외형 재사용과 별개.
- D05 neutral은 사용자 승인된 시각 대체이며 UI/스킬/보스 예고 구현의 PASS가 아니다. #244 DIP-09 renderer builtin 규칙은 설계 참고, 실제 코드/컴파일/모바일 테스트 필요. D03에서 portrait_text 자체는 이름/대사뿐이므로 별도 승인 초상 step을 반드시 공급한다. 뭉치의 초기 공개는 public, 전투 스킬/버튼은 actor:mungchi. 실제 전투 등장은 데이터/소유로 제어. 다른 공개 조건 미변경.
- 이번 작성자가 확정한 아트 기본 metadata: portrait 전체 crop/contain/중앙 anchor/linear; 환경 원본 crop/native/중앙 focalPoint/nearest/레이어. 이 값은 아트 표시 기본값이지 실제 viewport 스케일/원근/반복 속도나 충돌 판정이 아니다. alpha는 픽셀 단위 재측정하지 않아 새 필드 주장 없음. 이미지 원본 변경 없음.
- ART-DELIVERY.json의 sourceCommit을 이번 승인 대상 검수 기준 main으로 갱신했다. 해당 assets의 sourceRef는 제작 당시 pin 보존, reviewedSourceRefs는 이번 검수 기준. 승인 근거는 본 절. 실제 새 registry/CI/모바일 미실행, release HOLD(필수 미해소 5). 스키마 구조/조건 및 cross-reference는 연결 도구의 검증 코드로 확인, 별도 표준 validator/CI 실행은 아직 없음.

---

> **2026-12-15 역사 증거 인수 (#258):** 아래는 2026-12-11 당시의 검수 및 제작 요청 원문이다. 현행 계획, 신규 제작 지시, 제품 납품 승인 또는 READY 변경이 아니다. 현재 채택 디자인·기술 규격·실제 전투 역할과 배치는 ART-PIPELINE, ART-TECH-SPEC, ART-DELIVERY 및 현행 제품 담당 정본을 우선한다. 당시 보스 제작 프롬프트는 참고만 하며 별도 승인 없이 실행하지 않는다. 원본 [#258 exact HEAD](https://github.com/Ssuuks/Webpages/blob/ec910e81dd79598f82bdae7777b0ddd21fc85675/squad/work/base-remaster/ART-V0-INTAKE-REVIEW.md).

## AP0 관리 인수 — 2026-12-11

기준 main `c42e0ddc301d456faf6c078d6047a7fec95a9e5e`; #254는 열린 상태의 실행계획이며, 사용자 AP0 착수 및 이미지 생성 Work 분리 지시를 직접 근거로 삼는다. #254의 ART-PIPELINE 수정과 충돌하지 않는 본 검수 기록만 갱신한다. 이 절은 검수·인계 기록이며 새로운 제작/납품 manifest가 아니다. ART-DELIVERY의 135 demand/5 assets/23 bindings, V0 17 READY/6 HOLD(필수 5·선택 1)는 그대로다. 기존 17 READY 재작업 없음.

### AP0-01~04: 외형 승인 재사용, 기술 계약만 인수

아래 파일은 현재 기준 SHA에서 다시 fetch하여 Git blob SHA·base64 디코딩 바이트 길이·PNG IHDR 치수(헤더)를 선행 §1 및 ART-LEGACY-MIGRATION 기록과 대조했다. 기존 SHA-256은 동일 blob의 선행 재계산 기록을 사용한다. 이번 작업에서는 새 픽셀 검수/전체 SHA-256 재계산/실기기 검수를 하지 않았다. sourceRef는 기존 이관의 pinned record를 유지한다.

| AP0 | 실제 파일 (squad/art-concepts/remaster/ 기준) | blob / bytes / 치수 | 제작 근거 및 anchor 후보 |
|---|---|---|---|
| 01 | batches/A19/sign-64-v01.png | a49552cd4527 / 16516 / 64×64 | A19 sign, [32/64,59/64], 장식 전용, L1~4 동일 |
| 02 | v13/allies/soldier/soldier-density2x-test-v01.png | c6392d786418 / 6857 / 84×56 | A20 selected scale 2; 3×2, 28×28, [0.5,27/28], walk0–3 idle0–1 |
| 03 | v13/enemies/grunt/grunt-density2x-test-v01.png | bdc5bbb1c4aa / 7426 / 84×60 | A27 selected scale 2; 3×2, 28×30, [0.5,29/30], walk0–3 lunge0–1 |
| 04 | batches/A06/hero-mungchi-15f-v01.png | 8d430ab67109 / 380517 / 360×264 | A06 5×3, 72×88, [0.5,83/88], 15 pose (§3). L1 승리 실제 지급 뒤 전투 노출 |

네 파일의 외형 채택은 D01로 완료되어 재승인/재생성 불필요. DIP-09 §4의 world-m 의미는 확정되었으나 각 asset별 실제 worldSize 수치, static/clip sequence·duration·loop, cue/state→clip 선택 및 발/총구 정렬의 합의는 별개다. 개발/UX 담당이 아래 응답을 공급하면 아트 총괄이 실제 metadata 및 모바일 검수 증거를 대조하여 네 개 demand/binding만 승격한다. 정적 표지판에 가짜 animation을 만들지 않는다. hitArea는 현재 schema에서 허용 여부 및 계약 확인 없이 추가하지 않는다. 충돌·발사·공격 타이밍은 projection/전투 엔진 소유.

### AP0-05~06: Work 제작 인계

이관 파일 목록에서 boss 명칭의 후보는 A41~46/B02 지역 대왕 계열(및 비교판)뿐으로 별도 일반 보스 후보는 확인되지 않았다. 이름이 다른 모든 재고/구 코드 내장 후보의 실물 조사를 마쳤다는 의미는 아니다. Work에서 대상 원형만 마지막 확인 후 적합한 독립 후보가 없으면 1종 제작. B02/A41 우락이 계열 재사용 금지. B02 normal 파일(432×312, blob 2d8b6b3677e3)과 A27 grunt는 스타일/위계 비교용 레퍼런스이며 새 보스 외형 복제 금지.

**Work AP0-05 제작 프롬프트(대표 외형):** A27 기본 적 정면 1프레임, B02 우락이 계열 정면 1프레임을 개별 crop하여 직접 비교하되 생성 입력에는 필요한 시각 참조만 넣는다. 모래 고개에서 무리를 통솔하는 침식된 인간형 선봉대장. 기본 적보다 체격이 크고 어깨가 넓되 우락이처럼 거대한 괴물은 아님. 황갈색·갈색의 낡은 야외 활동복, 가죽 어깨 장비와 짧은 목수건/벨트 등 간결한 통솔자 느낌의 소품(실제 직책이나 과거 설정 확정 아님), 일부 피부에 침식 색 포인트. 인간형 얼굴·두 팔·두 다리, 정면 중심 전신, 작은 모바일 전투에서 판독 가능한 굵은 형태와 기존 도트 그래픽 명암/윤곽/카메라. 투명 배경, 발까지 완전 노출, 새 공격 장치 없음. 금관·뿔 달린 거대 우락이 실루엣·고유 방망이·고어·글자·홍보판 금지. 다른 월드/인물 제작 금지. 대표 외형 후보 1개부터 제출. 명백한 결함이 아니면 80점에서 멈추고 사용자 채택을 받는다.

**대표 외형 채택 후 시트:** 동일 외형을 참조하여 공통 포즈만 제작. B02의 4×3, 108×104 cell, 11 valid + 마지막 transparent empty는 기존 제작 참고 규격이고 신규 renderer 실제 계약을 우선한다. row-major walk0~3, windup, slam, roar0~1, stomp0~1, dead. pose별 정체성/발 anchor/크기 유지, dead의 의도된 자세 변화만 허용. 공격 범위·광원·피격/경고 VFX는 시트에 굽지 않는다. 실제 clip이 덜 필요하면 필수 동작만 제작하며 설계에 없는 새로운 동작/시스템 추가 금지. 후보 원본, 정규화 시트, 실제 frame/alpha/anchor 검사, 1x 및 실제 모바일 표시 스케일의 grunt/basic boss/우락이 비교 증거, 실제 파일 path/blob/sha256/bytes/dimensions와 기존 제작 manifest 방식의 sourceRef를 제출. 새 delivery registry 금지. 사용자 최종 채택 및 개발 표시 검수 전 READY 금지.

**Rage:** DIP-04 §5는 공통 phaseIndex 및 boss-phase cue를 정의한다. DIP-09 §4는 normal|rage 슬롯 선택을 지원한다. V0 실제 encounter가 아직 확정/공급되지 않아 rage 필요성은 미확정. 제안은 동일 normal 시트+기존 renderer 발광/경고 또는 승인 alias; 색상 변주 별도 파일은 필요한 경우에만. 실제 선택 슬롯 미사용을 확인해도 사용자 승인 없이 OMIT_APPROVED 하지 않는다. 신규 독립 rage 제작은 보류.

### 개발/UX 담당 요청 — AP0 기술 회신

DIP-09 §4, DIP-04 §5, ART-HANDOFF-SCHEMA, V0-07/08 계약을 기준으로 다음을 한 번에 회신한다. 개발 모델은 이미지 원본을 열지 않고 본 metadata와 대상 demand 행만 조회한다.

1. sign/soldier/grunt/mungchi/basic boss 각각 render.worldSize의 실제 합의값(단위 world-m) 또는 스키마가 허용하는 명시적 대안 및 projection과의 관계. 구 logical px를 m로 임의 변환 금지.
2. 위 frame order의 clip ID, sequence, frame durationMs, loop, cue/state→clip 및 정적 sign 정책. 새로운 공격 동작을 요구하지 않는다. 기본 보스 11 pose 중 실제 필요 pose 및 공통 규격 확정.
3. anchor 후보 및 표시 fit/filter 확인, soldier muzzle 정렬 및 표지판 비충돌, 뭉치 전투 actor:mungchi 공개 가드(L1 승리 실지급 뒤), 초기 초상 public 분리. 실제 encounter의 rage slot 사용 여부와 normal 재사용/선택 생략의 안전한 방식.
4. 기존 V0 개발 builtin은 계속 사용 가능하나 release 승인으로 간주 금지. 실제 renderer 공급 후 모바일 표시 및 cue 테스트(해당 build/commit) 증거. 변경이 필요한 계약은 owner 결정 경로로 요청.

종료 기준: 필수 18/18 READY, 선택 rage는 실제 사용에 따른 승인 처리, 현재 17 READY 보존, 파일/metadata/schema 및 참조 검증과 실제 renderer 증거. 이번 관리 PR은 이미지/manifest/엔진/서사 변경 없음; 신규 보스 제작, 사용자 채택, 4종 기술 승격, release 검증은 모두 미완료.
