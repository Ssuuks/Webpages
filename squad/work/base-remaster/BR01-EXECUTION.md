# BR0~1 — 기본 모드 대표 구현 실행 명세
2026-12-09 KST · 문서 전용 · 부모 계획 [BASE-REMASTER](../BASE-REMASTER.md) · 코드/자산 감사 main 9ff1660f719b1fb3a66574c54d27c16fcb7202d1 (v2.100.1), 최종 문서 기준 main 5a096769dca822b13d028a0299d726b119eb6a3c (#149 머지).

## 0. 상태 / 범위 / 승인
#148 머지 및 총괄 지시에 따라 G0의 계획 범위를 인수한다. 기존 디자인 심층 연구를 다시 수행하지 않는다. BR0 코드/런타임 자산 delta와 대표 원본 시각 감사 완료, BR1 실행 명세 제출. 실제 모바일 baseline·대표 구현·사용자 G1은 미실행 HOLD. 작성 중 #149 BR2 공통 서사 정본이 머지되어 CANON/TIMELINE/RELATIONSHIPS 및 대표 3인 context를 확인했다. 9ff1660f→5a096769의 delta는 BR2 신규 문서 13개뿐이며 런타임/에셋 불변. 본 문서는 BR2의 승인된 정보 공개/집필 책임을 따른다. 연출 후보는 정본 대사 승인이 아니다.
#144(시설 8×3), #147(전투 보스/초상/아이콘), #148은 실제 merged 확인. DR10/X-E4/X-T4/X-T5의 출시 게이트 통과는 이 감사에서 확인하지 않았으므로 제품 착수는 HOLD. 현재 제품 코드/저장/버전/CI/에셋 변경 0. 계획 PR 머지는 G1 승인이나 기존 출시 PASS가 아니다. G1 전 대표 외 전량 제작 금지. G0 범위 내 비제품 대표 원형 준비만 허용. 사용자 최종 머지. AGENTS 파일 소유권 및 외부 계정 호출 금지.

## 1. BR0 delta 감사
계획 작성 기준 b61ca2ddb56515939054353455e49c21954db3b2 → 최신 9ff1660f 비교: DR 시설 core/defense/facilities/guard/store/fortview/raidview/townworld/townview/pix/townprops/main 및 시험, B02 boss-direct/atlas/render 및 PNG 12장/manifest, 버전·SW, BR 계획/PLAN 변경. 4 tier 배경/atlas/portraits/town-cast/settlementart/townscene/roster/mates/village/story 원본과 규칙의 해당 delta에는 변경 없음. DR과 B02 기능 보존이 BR의 출발점이다.
- #144: 8 시설 각 Lv1~3의 코드 도트 34×50 타일; facilityRaster, FACILITY_ART_IDS, defenseCanvas/drawDefenseFacility 및 전투 atlas/event 경로. 고정 앵커/실제 소유·파손/비활성 snapshot·가격/해금/정산 불변. '24종'은 8종×3단계이며 24개의 신규 PNG 제작 지시가 아니다.
- #147: B02 6종×일반/격노×11=132프레임, 4 LOD=528, 기존 공격 예고/왕관 및 195×422 유지. 전투 초상 9종 30×30은 기존 portraits 원화 기반, 특수병 4종 9×9, A55 fallback 보존. BR 마을 초상 변형은 별도 시트로 하고 portraits 기본 셀 및 전투 매핑은 변경 금지.
- 발견/획득: main.newlyEarned는 HERO_IDS 3인+seenHeroes, 나머지 6인은 paid 정산의 joinByProgress 반환 필터와 story.playAfter. roster.MATES/LEAD_IDS 전원 9인; mates.joinByProgress는 진행 조건으로 미소유만 Lv1/1성/신호0/공명0 신규 등록. addSig 역시 미소유를 등록할 수 있다. 호출/선택 신호와 진행 합류를 혼동하거나 기존 소유자를 재지급하지 않는다. 기존 heroLvOf/normalize의 실제 소유/레벨 보정, canLead/canSup 및 파견 조건 검토가 BR5 필수.
- 마을: townview.world.update는 LEAD_IDS 중 heroLvOf>0을 mates로 전달; townworld.syncAgents는 방문자 맵에 같은 id가 있으면 일반 mate 제외. 파견 중 표시 계약은 추가 확인 필요(현재 이 필터만으로 제외가 보장된다고 판단하지 않는다). MAX_FOLK=14는 주민 수 상한이지 전체 agent 상한이 아니다. ROLES/방문자/좀비 추가 존재.
- 실제 생활 렌더: townscene.TOWN_SCENES, SCENE_W/H=768×432, 제작 그리드 768×512의 y에 432/512 적용. sceneStation은 DUTIES의 위치를 실제 그림의 노드에 대응. 구 WORLD_W/H, NODES/ROADS/LOOKS 좌표계와 섞지 말 것. pick은 free가 없으면 opts로 되돌아가 같은 station 점유 가능, send는 graph route 실패시 [S.node]로 직행할 수 있음. pair/footprint 개선에서 이 두 경로를 fail-safe 처리한다. 기존 town-cast 앞/옆 합성, up 방향 및 미로드 때 HEROINE_SHEETS, walk/citizenFrame 합성, drawTool, alpha/shadow 등 활용. 현재 보리 medic=idle, 방울 radio=signal(잠금), 모루 train1=train. 화덕/광장 등 기존 talk pose는 근접 시 말풍선이지 실제 pair 예약이 아니다.
- 알림: village.keep / NEWS_MAX=16, townNews, newsText. main.showTownNews/dismissTownNews는 FIFO head identity 비교 후 기존 소비 API 사용. 알려지지 않은 항목 소비로 큐 정체 방지. 현재 정보형 text/닫기 중심. DR alarm과 별개로 descriptor 제안. 기존 dot/모달/스토리 우선순위 보존.

## 2. 런타임 에셋 인벤토리 / 처리 결정
아래 16개는 기준 SHA에서 GitHub file bytes 직접 읽어 WebP 헤더 크기/실제 byte count 확인. 경로 공통 squad/assets/town/. 시각 직접 열람은 별표 4개(tent/wood/cast/portraits). 나머지 원화의 픽셀 내용 및 art-src 전체 미사용 후보는 아직 전수 열람하지 않았으며, 제작 담당자가 해당 재사용 후보가 필요할 때 manifest와 원본을 대조한다. SW SHELL 등록 확인.
| 파일 | px | bytes | 처리 |
|---|---:|---:|---|
| scene-tent.webp* | 1672×941 | 708224 | 원화 보존, 기존 건물 국소 overlay 기준 |
| scene-wood.webp* | 1672×941 | 690796 | 동일 |
| scene-stone.webp | 1672×941 | 716830 | 보존, G1 이후 확대만 |
| scene-steel.webp | 1672×941 | 706296 | 동일 |
| town-cast.webp* | 216×288 | 40402 | 9인 72×96 3×3, 전신/정지/이동 재사용 |
| portraits.webp* | 576×576 | 110018 | 9인 192×192 3×3, 기본 표정/획득 재사용 |
| atlas.webp | 2048×1215 | 691230 | 기존 건물 카드/보조 소품 및 fallback 보존 |
| hud-icons.webp | 320×160 | 29576 | 기존 UI 유지 |
| ridge.webp | 1536×1024 | 221766 | 유지 |
| scene-gates.webp | 896×174 | 52614 | 224×174×4, DR 유지 |
| story-camp.webp | 512×512 | 72776 | 프롤로그/합류 배경 후보 재사용, 장소 맞을 때만 |
| story-procession.webp | 512×512 | 48218 | 기존 장면/DR 유지 |
| story-campfire.webp | 512×512 | 59120 | 정착/모닥불 재사용 가능 |
| story-mask.webp | 512×512 | 56742 | 엔딩 보존 |
| story-festival.webp | 512×512 | 78440 | 2회차 프롤로그 보존 |
| story-dawn.webp | 512×512 | 90812 | 2회차 엔딩 보존 |

원본 시각 감사: 두 마을 모두 석축/경사지/굽은 길, 보랏빛 원경과 주황 노을, 등불/화덕의 국소 온색 조명, 녹슨 금속·청록 천·갈색 목재 및 벚꽃. 천막 단계에도 이미 집/석축이 원화에 그려져 있어 단순 천막만으로 재해석하면 이질적이다. 목재 단계는 더 큰 다층 목조 본부·숙소·훈련소·울타리·곰 광장. 마을의 기존 건물을 원화 위에 통째로 하나 더 얹는 방식 금지. 기존 건물 내부/현관 주변의 작은 역할별 전경 패치, 또는 기존 원화의 일부를 정확히 마스킹한 국소 수정만 허용. 일치하지 않으면 신규 건물 PNG보다 기존 원화 크롭을 우선.
- townart.SPRITES의 lodge0~3, camp0~3, radio0~3, forge, depot, lab, hq, bench, crates, lamp 등은 카드 및 fallback 후보. 원본 atlas 교체 금지. pix/townprops.PROPS의 tent/hut/cottage/shop/board/bench/sacks/dummy/target/laundry/well/fireRing 등은 대체 가능한 경우 우선 재사용. decoRaster/DECOS/소유 장식 및 LIFE_ART/기존 배치·hit/click 유지. 생활 장식과 구매/효과 있는 시설을 혼동하지 않도록 별도 visual-only namespace.
- 9인 전신 및 기본 얼굴은 교체 대상 아님. 대표 3인의 생활 pose만 추가 또는 부착 손동작으로 보강. 기본 초상은 유지하며 별도 표정 1종/인물은 G1 결손이 입증된 경우에만 선택. A01~A59 승인된 전투 원본/팔레트/애니메이션, B02, HUD/컷인/4 특수병, DR 24종은 변경 금지. 신규 동물/새 배경 전면 생성 제외.
- 실측되지 않은 결손: 실제 모바일에서 캐릭터 높이·픽셀 식별성, 접지/가림, 현 마을 체감 프레임/메모리/부팅. §7 baseline에서 측정. 파일이 존재하는 것과 실제 사용/시각 품질 PASS는 별개.

## 3. 발견 → 구조 → 합류 → 획득 → 정착 (BR5/BR7)
실제 진행 조건(1회차 maxL > L 또는 별): 뭉치 L2, 모루 fox L3, 보리 bori L8, 방울 penguin L14, 나비 별30(순서 비고정), 쪽지 L23, 이슬 L33, 영차 L43, 짤랑 L53. 전원 기존 HEROES/PETS/LEAD_IDS; HERO_IDS 전역 확대 금지. 천막→목재는 현 단계 엔진 capStage 기준이며 1회차 중 L14를 깼다고 목재로 전환하지 않는다. 목재의 3인은 이미 합류한 정상 진행 또는 테스트 전용 상태로 생활감 비교하며, 1회차 합류를 목재에서 새 이벤트로 강제 재현하지 않는다.

| ID/화면 | 트리거 | 표시 / 행동 | 종료 / 재개 |
|---|---|---|---|
| F0 발견 | 해당 미합류 진행 후보의 기존 레벨 진입/결과 전후, BR2가 허용한 정보만 | 지도/결과에 장소 한 줄·기존 장면 활용; 실전 진행 방해 금지, L1 즉시 출격 보존 | 넘기기 가능, 실패 후 과장된 구조 성공 없음 |
| F1 구조 결과 | 기존 paid 승리/실제 구조 기록 조건 충족 | 기존 결과 및 구조 수 그대로, 인물 사건과 연결; 새로운 구조 버튼/가짜 선택/추가 보상 금지 | 기존 정산 먼저 완료. unpaid/재시도 시 신규 지급 없음 |
| F2 합류 선택 | 기존 join_fox/join_bori/join_penguin 등 story.playAfter 및 실제 소유 발생 | 기존 장면 ID, 동료가 자발적으로 합류한다는 맥락. BR2 정본대로 뭉치는 먼저 지휘관을 깨운 인물, 나비는 스스로 찾아오는 인물이며 모든 동료에게 구조/구원 연출을 강제하지 않는다. BR2 승인 지문만 사용; 2~3 짧은 장면 총량 내 | 사용자 읽기/탭/스킵. 이야기 replay는 획득 아님 |
| F3 획득 카드 | 저장된 미확인 신규 ownership receipt | 큰 기존 초상(96~128 CSS px 제안), 이름, '합류 완료', 실제 Lv/성(신규 정상 Lv1/1성), 역할, 대장/지원 기술명, 생활 역할, 편성/숙소/나중에 | '편성'은 편성 화면 이동 또는 명시적인 setLead 선택, 지원 칸/파견/잠금 재검사. 나중에/뒤로도 소유 불변. 확인 처리 성공 후 다음 카드 |
| F4 정착 | 첫 정상 마을 복귀 및 미확인 정착 cue | 해당 기존 station에서 첫 재회, 1회 이름/짧은 말풍선/숙소 바로가기, 경보이면 안전 fallback | 재회는 연출만, 스킵/다시 보기로 인연/보상 변경 없음. 방문 중 일반 agent 중복 금지 |

대표 카드/연출: 모루=무너진 휴게소(join_fox), 솥/식사 및 훈련, 원투·카운터/크리티컬. 보리=고개 보건소(join_bori), 의무/물·붕대, 응급처치(현 build의 실제 표시명 우선)·괜찮아 주사/응급 키트. 방울=기지 통신실(join_penguin), 수신/기록, 좌표 수신·포격 요청/멀리 쏘기. 카드 이름/기술/상태는 실제 roster와 build별 API를 렌더; 본 예시를 하드코딩하지 말 것. 장소를 보여줄 알맞은 원화가 없으면 기존 지역 배경+초상/텍스트를 이용, 무관한 프롤로그 장면을 새 장소라고 표시하지 않는다.

UI: 390×844 기준 safe area/세로 스크롤, 카드 제목·초상·역할을 상단에, 행동 버튼 하단 고정 영역(48 CSS px 안팎), 5초 이내 이름/획득/사용처 인식. 자동 비대화 2.8~4.5초 이내 제안, 카드 강조 약 1초, 즉시 넘기기/reduced motion(동일 정보). 결과→스토리→획득→마을 순서 단일 coordinator; 다른 modal/경보가 있을 때 pending 보존. 강제 대장 변경 금지.
엔진 BR5 계약(구현 전 확정): source-aware receipt/read/ack queue, 지급 트랜잭션과 신규 획득 receipt의 영속 일관성, paid run ID/기존 정산 경합 보존. 기존 addSig 호출/고르는 신호도 실제 신규 소유 여부를 검토하여 카드와 기존 응답 안내 중복 방지. '발견' 또는 join_* seen만으로 receipt를 생성하지 않음. 구세이브에서 기존 소유 receipt 소급 대량 생성 금지, 미확인 신규는 reload/offline/동시 writer 후 유지. read는 읽기 전용, ack는 정확한 receipt(중복 ack 무해), 명시적 선택으로 setLead/toggleSup 기존 API만. 과거 seenHeroes 의미 보존. 신규 필드 필요 여부/normalize/backup은 엔진 소유. UX는 data 직접 mutation 금지. 파견/편성/전투 중 상태 경합, 한 정산 복수 신규, 나비 순서 변형, 재생, 모달 back, 구세이브/normalize 및 현재 버전 정산 경쟁 검증.

## 4. 행동형 알림 (BR6)
현 news k 전수: bond(id,lv), quest(L), send(id,to,coin,sig,parts,deco), lab(coin,sig), deco(id,from), joy(lv), mig(n), fest(parts). 실제 기존 payload 기준이며 새로운 보상 종류 아니다.
| 원인 | CTA / 목적지 | 현재 상태 검증 및 fallback |
|---|---|---|
| bond | '동료 만나기' → 숙소 openHero + matesView.setView(id) 후 render 또는 실제 활성 방문/모닥불 | id/소유/대화 가능 확인, 대화 불가하면 해당 동료 상세. 자동 인연 지급 없음 |
| quest | '의뢰 확인' → fieldView.openBoard, 해당 L/완료 내역 강조 가능한 경우 | 이미 정산된 정보이면 보상 수령 CTA 금지, 해당 행 없으면 게시판/정보형 |
| send | '돌아온 동료 보기' → openPet / matesView.setRadio(id) 후 render, 파견 섹션 가능한 경우 | 이미 지급된 자원; 다시 수령/자동 파견 금지, 잠금이면 숙소 |
| lab | '연구소 보기' → fieldView.openLab | 자동 투자/수령 없음, 잠금·침식이면 사유/마을 복귀 |
| deco | '꾸미기 보기' → decoView.open, 실제 id 강조 | 보유/배치/열림 검사, 배치 완료면 정보형 또는 상세 |
| joy | '마을 보기' → 현재 마을 overview/기존 꾸미기 화면 | 현재 단계, 기존 지급 불변; 동료/시설 클릭 강제 없음 |
| mig | 정보형 '확인', 선택적 마을 보기 | 이주민 지급 완료, 별도 수령 없음 |
| fest | 정보형 '확인', 선택적 모닥불/광장 보기(실제 열림 시) | 부품 이미 지급, 미개방은 정보형 |
| 현재 DR alarm (news k 아님) | 기존 경보 CTA → raidView.openBarracks/현 실제 경보 경로 | 경보/수비 상태를 다시 읽고 기존 방어전 진입 조건 유지. FIFO와 분리 |

descriptor 제안 {kind, destination(enum), targetId, availability, reason, fallback(enum), label}; raw DOM/URL/임의 함수명 금지. openBuilding의 기존 opens 매핑과 field/hero/radio/deco 화면을 allowlist로 연결. 세부 id focus가 없는 API는 UX에 최소 target setter 추가, 실제 없는 탭/버튼을 명세에서 완료라고 하지 않는다. 경보가 우선이나 열린 이야기/정산 modal 가로채기 금지. 일반 FIFO 16/unknown 소비/overflow 계약 유지. '나중에'는 head 유지하고 같은 방문 동안 재팝업 방지, 다른 화면으로 이동 성공→대상 확인 후 해당 head만 기존 API로 소비; 실패 시 ack 금지. '닫기'는 사용자 명시 확인으로 기존 소비 API. 경보 우선순위는 큐 reorder하지 않는다. stale descriptor는 클릭 직전 재검사. 잠금/침식/완료 대체 경로 2탭 이내; 정상 목적지 한 탭. 화면 이탈/뒤로가기/다중 모달/재로드/unknown/stale/경보 중에도 다른 알림 오소비 0. 기존 dot/알림 숫자/정보형 표현 보존.

## 5. 생활 행동 / 교류 명세 (BR7)
기존 STATIONS + DUTIES + scene graph를 사용한다. 새 생활 경제/시간 대기/피로/인연 자동 증가/전투 RNG/저장 변화 금지. 아래 신규 action 이름은 시각용 proposed ID이며 기존 station은 유지.
| 캐릭터 | 실제 기존 st | 대표 우선 행동 / fallback |
|---|---|---|
| 보리 bori | medic3, well2, talk3 2, house2 | medic에서 가방 열기/붕대 정리, well은 wood부터 물 준비, tent talk1 또는 lodgeBench 허용 여부 재검사 후 안전한 house/medic |
| 방울 penguin | radio6, board3, talk2 1 | radio 수신/기록 (need radio, ending1 이후 개통), 이전/잠금 시 휴대 무전기와 board/board2 기록(실제 해금 확인), talk2 또는 house/idle |
| 모루 fox | train1 4, yard2, lodgeBench2 | train1 연습, yard 식사 준비는 동선·공간 검수된 곳에서 시각 전용, lodgeBench/house 휴식 |
| 뭉치 | steps/yard/talk1/board | 지휘·훈련·게시판 유지 |
| 나비 | lodgeBench/sit1/aim/sit2 | 감시·저격 연습·휴식; 미합류/별 순서 안전 |
| 쪽지 cat | board/board2/steps | 기록·게시판 유지 |
| 이슬 sprite | crops/pond/fire1/lodgeBench | 돌봄·휴식, tier에 맞는 행동 |
| 영차 newt | anvil/bench1/logs | 공구·수리, 실제 DR 복구와 무관 |
| 짤랑 puppy | 기존 MATES station | 상점·장부 역할, 실제 동작 목록 최신 코드 재확인 후 확대 |

가중치 제안(화면 전용): 낮 기본 역할 1.5×, 휴식 0.7×; 노을 역할1×, 교류/식사1.5×; 밤 역할0.5×(방울 통신 및 기존 guard 예외 1×), 휴식/house2×; 새벽 역할1×/휴식1×. 기존 tierOk/need 잠금 먼저 적용. 가중치 0이거나 모두 예약이면 안전한 현재 위치 idle 2~4초 후 재시도; 점유 중인 station을 강제로 고르지 않는다. 기존 속도 mate14, 기존 주민 cap 유지. 기존 낮/노을/밤/새벽은 출격 날짜에서 읽으며 실제 wall clock 상태 추가 금지.
pair P01 보리↔모루: 국 배식/휴식 식사 및 물 건네기(RELATIONSHIPS의 fox 소유/bori 검수). P02 방울↔보리: 연락 기록, P03 방울↔모루: 휴식 식사는 BR2 관계표에 없는 시각 전용 후보로 대사/새 관계 설정 없이 필요시만 시험. 정본 교류로 채택하거나 대사를 추가하려면 총괄 작가 승인 필요. BR2 승인된 비스포일러 대사만, 상대 소유/실제 표시 가능/미파견/방문자 여부/경보/잠금 모두 확인. 천막 talk1/talk2, 목재 talk3/talk4 또는 기존 사용 가능 pair를 독점 예약; 화덕 fire1/fire2는 tent만. pair는 두 station 동시 acquire, 상대 도착까지 안전 idle, 양쪽 도착 후 3~6초 교류(제안), 완료·timeout(이동 경로 길이/속도 기반 +3초 여유)·숨김·경보·이탈·tier 변경 모두 release. pair 1쌍 동시 상한(대표), 반복 cooldown 20~40초 후보, RNG는 화면 로컬. 상대가 없으면 단독 역할 행동. 한 agent 한 active reservation, 현재/목표 중복 확인, route 실패시 직행/건물 관통 금지; 기존 road graph 안에서 reachable 대체 선택. 최종 station 접근 짧은 구간은 그림의 보행 가능 다각형 검수. spawn 재배치/tier/resize/visibility에서 route 재검사, 방문자와 일반 actor 원자적 handoff, 돌아온 파견은 재동기화. 경보 시 pair 종료 후 기존 gate/house 등 안전 행동(실제 수비/파견 데이터 변경 없음), 새 경보 전투를 자동 수행하지 않음.
시각: 앞·옆 town-cast와 뒤 HEROINE fallback을 유지, 손/도구는 기존 pose 위 부착 또는 별도 cell; 단순 흔들기만 아니라 역할 식별 가능한 정지 silhouette, 도구 접점/좌우 방향/깊이 정렬. reduced motion은 대표 정지 pose, 말풍선 강제 반복 없음. 20초 화면 관찰에서 역할 식별, 60초 경로/중복 검사, max agents와 빠른 4 phase/tier/overview 전환은 §7.

## 6. BR8 대표 화면 및 실제 제작 manifest
대표 구성은 3인×2tier, 실제 390×844 세로 화면의 overview와 확대 카메라를 각각 사용. 6장은 배경 합성 원형, 제품 runtime 실사용 여부는 별도 검증. 정상 진행상 목재에는 세 명이 이미 합류해 있으므로 아래 목재 장면은 재회/성장 비교이며 중복 지급 상황을 만들지 않는다. 정상 잠금/경보/파견 상태도 별도 캡처.

| 화면 | 천막(tent) | 목재(wood) |
|---|---|---|
| 보리 | 숙소 옆 medic: 붕대 상자, 낮/노을의 따뜻한 진료 준비. L8 결과→획득→마을 | 같은 숙소, 목재 차양/선반 정리 및 물 준비; 실제 해금시 well |
| 방울 | 1회차 L14에서는 휴대 무전기로 광장 board 기록; 무전탑 개통 가정 금지. L14 결과→획득→마을 | ending1 이후 실제 개통된 무전탑의 수신·로그 기록, 차양/작은 정돈된 작업대; 밤 램프 |
| 모루 | 훈련소 앞 train1 연습, 식사/솥 준비는 안전한 마당의 시각 연출. L3 결과→획득→마을 | 목재 훈련소의 훈련/공용 식사 공간, 글러브·솥으로 인지 |
| 교류 및 공통 UX | talk1/2 또는 fire1/2, 3인 실제 합류 순서, action news | talk3/4, 광장 동선 성장 대비, action news |
획득 카드 3종은 실제 기본 초상 192×192 셀(보리 [192,0], 모루 [0,192], 방울 [192,192]), 기존 대사 ID. cast 셀(보리 [72,0], 모루 [0,96], 방울 [72,96])은 72×96. 기존 앞/옆 draw scale .265, nominal cell 19.08×25.44 scene units(투명 여백 실제 높이는 baseline 실측); 그림의 사람과 비교하여 임의 확대 금지.

### 6.1 건물 3종 × 2단계 (최대 6개 지역 패치, BA01~03)
기존 전체 배경과 클릭 rect/door 유지. 아래 rect/anchor는 townscene의 768×512 제작 그리드, 렌더는 y×0.84375; 표의 rect는 기존 hit bounds이지 새 스프라이트의 강제 크기가 아니다. 먼저 실제 원화 1672×941를 768×432로 축소한 비교 위에서 국소 footprint/접점 polygon을 확정. source crop은 원본 좌표에서 작업하고 runtime 위치·크기·pivot을 manifest에 기록. 기존 sprite lodge0/1, radio0/1, camp0/1 재사용 가능하면 새 패치 0.
| ID | 대상 | tent hit rect [x,y,w,h] / door node | wood | 제작 지시 |
|---|---|---|---|---|
| BA01 | 동료 숙소 lodge | [46,170,175,69], [175,245] | [79,176,148,84], [185,255] | 기존 청록 차양/목재·석축 유지; 현관 옆 의료 도구를 수납하는 작은 천막/목재 선반, 붕대 표식은 생활용. DR infirmary처럼 보이지 않게 |
| BA02 | 무전탑 radio | [520,46,93,105], [555,157] | [505,39,79,113], [549,156] | 기존 탑 실루엣/전파 접시 보존, 기단 통신 작업대/작은 덮개; locked일 때 기능 동작 없음 |
| BA03 | 훈련소 camp | [103,91,151,61], [191,159] | [118,103,124,59], [187,156] | 기존 과녁/천막→목재 지붕 유지. 작은 훈련도구 거치대·솥 공간, 보행로 차단 및 전투 시설 모방 금지 |

제작 출력: BA01-tent.webp 등 최대 6개 투명 국소 overlay(원본 해상도 기준으로 그린 뒤 실제 scale 결정), 필요 시 정확한 부분 마스크. 셀 경계 2px 이상 투명 padding, RGBA, premultiplied edge 검수, 원본의 baked shadow/light가 중복되지 않게. 파일별 grid rect, original crop, logical draw width/height, ground pivot, footprint, occlusion, existing hit overlap, phase variant 방식 기록. 전체 1672×941 배경 재생성/교체 금지.

### 6.2 생활 소품 6종 (BP01~06, 2tier 공유)
신규 제작 상한 6개; 기존 prop/atlas로 동등 식별이 가능하면 재사용. 현장 이동/도구 확인용, 구매/효과/클릭 신설 없음. 아래 size는 768×432 논리 크기 제안, 캐릭터 nominal 25.4 높이와 비교 후 확정. 2× 또는 3× 원본, foot bottom center, 알파 padding 포함. 실제 placement는 station 근처에 graph/footprint/DR 앵커 검사 후 manifest로 확정; 표에 없는 임의 고정 월드 좌표 사용 금지.
| ID | 소품 | 크기(scene px) | 장소/사용 |
|---|---|---|---|
| BP01 | 붕대/하트 의무 가방 | 10×9 | medic, 보리 손/바닥, 의무시설 아이콘과 구분 |
| BP02 | 물 대야·천 | 14×8 | medic/laundry/well의 실제 열림 조건, 정돈 |
| BP03 | 소형 휴대 무전기·헤드셋 | 9×9 | radio 또는 board, 방울 수신 포즈; 기존 캐릭터 장비 크롭 우선 |
| BP04 | 펼친 통신 기록판/연필 | 12×7 | radio/board, 기존 board 클릭과 겹치지 않게 |
| BP05 | 글러브·작은 훈련 샌드백 | 12×20 | train1 옆, 기존 dummy/target 재사용 우선 |
| BP06 | 솥/주전자·그릇 | 15×11 | yard/lodgeBench 주변 안전한 접지, 기존 barrel/fireRing/솥 원화 활용; 화덕 중복 금지 |

### 6.3 인물 동작 및 공용 연출
BC01 보리 bandage/sort·offerWater, BC02 방울 receive·writeLog, BC03 모루 punch·serveMeal. 각 행동 A/B 2프레임 → 최대 12 신규 72×96 cell(기존 cast와 동일 비율/정체성, 필요하면 몸 전체 대신 손/도구 overlay). 앞/옆에서 동작 식별, 뒤는 기존 fallback+도구 안전 표현. 걷기/idle/기본 얼굴은 재사용. 회전, 보행, 시선, 중복 가방·글러브·헤드셋 없음. 1명당 새 전신 1장이나 표정 변형은 기존 시트 결손 입증 시에만 별도 G1 대표 추가 제안; 전투 얼굴 파일 변경 금지. 신규 공용 작은 effect BE01 교류 인사/건넴, BE02 수신 표시: 기존 말풍선/아이콘/스파크를 우선, 재사용되면 새 파일 0. 텍스트/emoji를 픽셀 이미지에 구워 넣지 않는다.
최소 실제 공급: BA01~03 2tier 지역 패치 최대 6, BP01~06 최대 6, BC01~03 12셀(한 소형 행동 atlas로 묶기), BE01~02 재사용 우선. 즉 신규 원본 후보 상한 6+6+12+2=26개 시각 단위(파일 수 아님); 기본 얼굴/전신/배경 및 DR은 신규 수량 0. G1 이전 다른 6인/stone/steel/6지역 overlay/표정 전량 금지. 대표에서 필요하지 않은 자산은 생성하지 않는다. 작업물은 비제품 원형 경로 art-concepts 하위 br-representative/ 또는 총괄 승인 경로; G1 전 실제 제품 등록 금지(제품 BR8 대표 적용은 DR 출시 이후). 공급 manifest는 ID, source/ref SHA, author/reuse, output, px, cell, anchor, pivot, alpha, phase, tier, visible state, SHA, 실제 소비 함수, capture, status(reuse/new/hold/reject) 포함. 승인된 것만 제품 assets/town 및 SW에 통합.

### 6.4 원근·광원·색·접지 공통
기존 배경은 경사면을 내려다보는 3/4 원근과 깊이에 따른 소실. grid→scene 좌표 변환을 한번만 적용; 원화 crop의 x=grid x×1672/768, y=grid y×941/512; scene draw y=grid y×432/512. mobile zoom은 existing camera 변환만. BA 접점은 실제 건물 바닥/계단 입구 기준, BP feet/agent feet 기준 y-sort. 건물 roof/울타리가 가릴 때 occlusion mask/깊이 band로 캐릭터 하반신을 자연스럽게 가림; 배경 앞에 떠 있거나 벽 안 걷는 모습 금지. 실제 클릭 bounds/기존 스크롤/overview 유지. 각 tier 3개 대표 anchor와 도로 clear polygon을 실캡처에 표기.
색상은 실제 배경 주변 5~10곳 샘플링하여 기준 swatch 문서화. 기존 코드의 OUT #241A2C, WOOD #B58556/#8E6440/#6A4630, CANVAS #E2D4AE/#C4B28A, WIN #FFD88A는 fallback 참조이지 원화 샘플 실측값 아님. 상부/좌우 조명을 하나로 고정하지 말고 장면별 노을/화덕/창의 방향에 맞춤. 어두운 보라 갈색 외곽선(순검정 두꺼운 테두리 금지), 명암 3~5단, 과도한 채도/흰 테두리/글로우 금지. 인물의 기존 SD 비례·색/복장/나이 표현 유지. 야간은 기존 phase tint와 lamp overlay를 재사용, 이미 따뜻한 노을이 baked되어 있어 두 번 tint 금지. shadow는 기존 접지 방식과 크기에 맞추고 반투명 연회색/검정 halo 없음. 투명 원본 가장자리/잘린 도구/흰 fringe 0. scene background smooth와 픽셀 cast의 기존 샘플링 규칙 유지, 전역 필터 변경 금지.
승인 캡처에 원본/합성, 실제 draw 좌표, 1×/overview/확대, 낮/밤, 동일 tier/카메라/폰 viewport를 함께 기록. 신규 PNG 파일만 보여주는 것은 승인 근거 아님.

## 7. 성능 / 검증 / 승인
BR0 baseline은 아직 브라우저/실기기 실행을 하지 못함. 원본 바이트/코드 감사와 실측을 분리. 기존 DR 출시를 지연시키지 않고 Test A가 최종 출시 SHA에서 동일 테스트 브라우저/폰/OS/해상도/dpr/네트워크/저장 seed 및 phase/tier/카메라/부하를 고정, BR8에서도 동일 조건. 390×844, 작은 360×640, 회전/복귀, reduced motion, offline SW warm/cold, overview/확대. 최소 3회 cold/warm boot·60초 프레임 trace 각각, p50/p95 frame time/long task, 전송 byte/캐시 byte/JS heap 또는 제공되는 메모리 지표 및 atlas count/lateBakes 기록. 메모리 API 미지원이면 proxy와 미실측 표시, 임의 수치 채우지 않음.
제안 대표 증분 예산(총괄/G1 승인 필요, 기존 더 엄격한 승인 예산 우선): 신규 최종 전송 총 350KiB 이하, peak 추가 decoded atlas/patch 4MiB 이하(실제 w×h×4와 cache 사본 포함), 3회 중앙 cold boot 및 60초 p95 frame time ≤ 기존+10%, warm ≤ 기존+10%, 같은 device에서 장시간 누적 heap 상승/RAF 숨김 실행 0, 기존 lateBakes=0 계약/전투 195×422 및 SW shell offline 무결성 유지. CPU/메모리 지표가 환경에서 불가능하면 기술 HOLD이며 대체 증거 합의. 실제 baseline가 기준보다 느린 경우 절대 FPS를 임의 승인하지 않고 이유와 개선/사용자 결정. 기존 MAX_FOLK 및 pair 1쌍 상한; atlas on-demand cache 재사용, per-frame 이미지 decode/DOM 추가 금지. 성능 예산 초과면 새 시각 단위 축소/재사용 후 다시 대표만 검증.
Test A: 정확한 SHA, 기존 run/town/story/관련 art/DR/저장/캐시 테스트 실제 목록과 workflow를 최신 tree에서 선정. fixture로 3인×2tier + 4 phase/경보/파견/방문자/lock/overview, 60초 graph·footprint·pair 예약 해제·중복 0, 20초 역할 관찰, FIFO/unknown/ack, 모달·reload·offline·replay·나비 순서/동시 정산, 뭉치/프롤로그 회귀. 직접 실제 정상 진행 저장에서 L3/L8/L14 및 최초 마을 정착, 목재 단계에서 생활 화면; fixture만으로 정상 진행 PASS 주장 금지. 기존 필수 CI/독립 head 검증과 DR/B02 영향 범위 증거 보존. 변경 무관 전체 반복 금지, 최종 BR11에서 전체 통합. Test B: 경제/전투 수치/해시 무변경 및 실제 성장/소유/정산 영향 검토; 신규 밸런스 실험 금지. Test C: 동일 화면 전후 실제 플레이 비교, 3인 역할을 대사 없이 구분, 자연스러운 교류/사용처, 배경과 소품의 이질감/접지/가림 여부, 조작 방해 확인. 정확한 기기/버전/캡처 기재.
G1 체크리스트(전부 충족 전 BR9 금지): (1) 기존 출시 게이트 PASS/최신 main 정합 (2) 대표 3인×2tier 실제 runtime 캡처, 기존 동일 조건 전후 (3) 발견/합류/획득/정착, 행동형 알림 목적지, 교류/role 식별, 신규 자산 실제 소비 검증 (4) 대표 성능 비교 및 오프라인 PASS (5) P0/P1=0 및 필수 CI/독립 기술 판정 (6) 사용자 시각 승인(기존보다 역할·생활감 향상, 그림에 자연스러운 접지, 기존 레트로 보존). G1 사용자 시각 승인과 기술 PASS 별개; 미실측은 HOLD. P2는 backlog, 단 역할 식별 불가/사용처 불명/경로 결손은 대표 기준 실패. G2는 BR11 별도, G1이 출시를 자동 승인하지 않음.

## 8. 역할별 직접 전달용 구현 프롬프트
아래 각 프롬프트의 공통 조건: Ssuuks/Webpages 최신 main, AGENTS.md, squad/PLAN.md, squad/work/BASE-REMASTER.md, squad/work/base-remaster/BR01-EXECUTION.md 및 실제 코드/관련 PR을 확인. #144/#147/DR 24종과 전투 그래픽·저장·경제·규칙·2회차/엔딩 보존. 기존 DR10/X-E4/X-T4/X-T5 종료 전 제품 런타임 변경 금지. G1 전 3인×2tier 대표 범위 밖 생성 금지. 문서 PR은 버전 불변, 제품 PR은 머지 직전 버전 3곳 및 SW 최신 정합, 필수 CI 및 독립 head 검증, 사용자가 머지. 외부 계정 호출/담당 지정/리뷰 요청 금지. G0 범위 내 비제품 대표 원형만 준비할 수 있고 G1/제품 승인과 구분한다.

[엔진 BR5/6] 최신 출시 게이트 확인 후 최소 read/ack/queue/source 및 descriptor 계약을 실제 구현한다. main.newlyEarned/HERO_IDS/seenHeroes, joinByProgress/addSig/normalize/heroLvOf, 기존 story seen/replay, lastRunId 및 paid 정산을 대조한다. 기존 소유/신규 수신/진행 합류와 획득 확인 분리, 기존 save/backup/current-version 정산 경쟁 안전, 구소유 대량 팝업 금지. village.news k/정확한 head ack/allowlist destination/stale 상태를 정리하여 UX에 함수·payload·오류/성공 계약과 관련 시험을 제출. 신규 전투/경제/생활 상태 시뮬레이션 금지. 기존 출시 게이트 미통과면 설계·테스트 계획만. BR2 정본 및 UX에 필요한 최소 계약과 협력.

[UX BR5/6] 출시 게이트와 엔진 계약 이후 공통 9인 카드/발견·결과·story·획득·정착 coordinator, 8 news k+경보 목적지 라우팅을 구현한다. 대표 세 인물 실제 조건 L3/8/14, 기존 초상·story IDs 사용. 390×844/작은 화면/skip/back/reduced motion/offline, 안전한 단일 모달/실패 재시도/편성 명시 선택/정확한 ack를 검증. data 직접 수정 금지. 대상 focus API 없는 경우 최소 연결, 실제 목적지 없는 가짜 버튼 금지. G1 전 전체 아트 생성 금지. 제품 PR에 실제 전후 캡처와 변경범위 CI 인계.

[UX BR7] 기존 townworld/scene/ROADS·graph/STATIONS/DUTIES/route/pick/send/spawn/syncAgents/cast를 확장. 보리·방울·모루의 §5 동작, tier/phase/lock/경보/파견/방문자/resize/hidden 안전, pair 원자 예약과 해제, 미합류 fallback. 현재 station free 없음→opts 공유 및 route 실패 직행 결손을 최소 수정. 기존 speed/agent cap/저장/RNG/DR facility draw 보존. 엔진의 실제 상태만 읽고 생활 자원/새 simulation 금지. 역할 차이가 보이는 캡처 및 60초 trace/동작 manifest를 PR로 제출.

[아트 BR8] §2의 기존 배경·캐스트·초상 실제 원본 및 atlas/props를 먼저 열고 재사용한다. BA01 숙소, BA02 무전탑, BA03 훈련소 각 tent/wood의 국소 patch(최대6), BP01~06 생활 소품(최대6), BC01~03 2행동×2셀(최대12), BE01~02 기존 공용 effect 우선. 얼굴·전신·배경은 기존 그대로. 실제 그림의 768×512 제작→768×432 scene 변환, ground pivot/occlusion/click/footprint, 광원·팔레트 swatch 및 모바일 스케일을 맞춘다. 비제품 원형 manifest/6장 비교 합성 및 사용 후보 목록 제출. 제품 적용은 기존 출시 및 BR5/7 대표 계약 이후, G1 이전 범위 확대 금지. DR 시설 24종/보스·전투 아이콘 원본 교체 금지. 재사용 가능한 자산은 새 생성하지 않는다.

[Test A BR0/8] 기존 출시 검증 먼저. 완료된 최신 head에서 §7 기준선 측정 후 대표 exact SHA를 독립 시험. 원본/실제 draw/오프라인/성능·신규 경로와 기존 정산 안전을 확인하고 재사용 가능한 DR/B02 증거는 변경 영향으로 구분. P0/P1 또는 미실측 필수 항목 HOLD, 실제 미실행은 PASS 금지. 실행명령·run/job·SHA·결과·캡처 및 G1 적합 여부 기록. 제품 코드 수정 금지.

[Test B] 기존 출시 종료 후 BR 대표의 무변경 경제/성장/전투/원정/DR 계약을 검증. 신규 시뮬레이터·밸런스 탐색 금지. 소유/중복 지급·정산·실제 성장 경로 및 기존 해시 증거 재사용, 결함만 보고.

[Test C / 실제 플레이] 기존 DR/B02 출시판 먼저, 이후 대표판 동일 저장/기기 조건의 천막·목재를 비교. 3인 역할이 대사 없이 구분되는지, 발견/합류/정착 애착, 행동 알림 효용, 교류와 배경의 접지/시각 조화, 오프라인·조작 체감 기록. 레트로 자체는 결함 아님. P0/P1 즉시 보고, P2 누적, 코드 변경/독립 기술시험 반복 금지.

[총괄] 문서 PR에서 설계 범위 및 보존 목록 검토, BR2와 정보 공개/장면 IDs 조정, 기존 DR 출시 게이트 확보 후 BR5~8 대표 통합. baseline HOLD 해결 및 실제 G1 캡처를 사용자에게 제시하고 승인된 이후에만 BR9 전체 확대. 대표 디자인/수치 예산은 여기서 제안한 값이며 사용자 승인 전 확정된 제품 정책으로 간주하지 않음.

## 9. 문서 PR 검증 및 남은 일
기준 main/PR merge 상태/비교 파일 목록, AGENTS·BASE-REMASTER·roster/mates/main/town/scene/world/view/village/deco/send/bond/quest/lab/story/settlementart/townart/props/SW 코드 및 런타임 WebP 16개 header를 확인했다. 두 대표 배경과 cast/portrait의 원본 시각 확인. 기존 연구 재실행 없음. 신규 이미지·제품 코드·버전·테스트 변경 없음. 실제 배포/브라우저 캡처·성능·정확한 patch footprint·원본 RGB swatch는 미측정; 기준선/BR8에서 수치 및 좌표 확정한다. art-src 미사용 후보 전체 파일명·픽셀 전수 감사 미완료, 현재 runtime 직접 소비 목록을 먼저 확정한 것. #149의 BR2 정본/공개표/교차 관계는 적용했으며 BR3~4의 실제 신규 대사 및 신규 교류 후보는 별도 총괄 검수 필요. 이후 최신 main delta를 출시 종료 시 재확인. 문서 변경만이므로 제품 실행 PASS 주장하지 않는다.
