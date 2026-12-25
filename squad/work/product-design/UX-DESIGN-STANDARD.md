# 숫자부대 돌격 — UX·Asset Design Standard v1.0

> **2026-12-19 · [SSD (Super Simple Design)](SSD.md)** 를 후속 화면의 공통 디자인 기준으로 사용한다. 이전의 장식·패널 지시와 충돌하면 SSD를 우선하고, 기능별 입력·정보·안전 규격은 유지한다.

> **2026-12-16 최신 사용자 결정:** 본 표준은 UX-P의 최종 디자인·배치·시각 검수 정본이다. 선행 [UX-E 기능 완성 계획](UX-FUNCTION-FIRST-PLAN.md) 단계에서는 기본 조작·가독성·실제 기능 검증만 요구하며, 이미지/폰트/미적 품질/최종 위치·QA-08 및 디자인 비교 캡처는 합격 조건이 아니다. UX-P에서 기존 P0/P1 및 QA-01~08을 적용한다. 기존 기능/엔진 권위·어셋 승인 계약은 유지하며 UX-E의 기존 화면 기능 계층 분리 및 격리 목업은 허용한다. 아래 시각 선행·새 작업 트랙 금지 문구는 별도 제품/중복 엔진을 금지한다는 의미로 해석한다.

2026-12-16 KST · **사용자 승인 · 개발 공통 필수 표준 / 문서 전용**. 모바일 UX 연구를 기존 제품·어셋에 연결하는 공통 표현 계약. 2026-12-16 사용자 결정: 코드 기반 초벌 시안의 방향을 수용하고 본 UX 표준을 확정하여 개발원칙에 반영한다. 신규 이미지, 기능, 엔진, 저장 구조의 승인이나 제품 적용을 의미하지 않는다.

## 0. 단일 정본과 적용 경계
- 실행/owner: [UX-R](UX-R-PRODUCT-PLAN.md), [VD/VN/BT](PRODUCT-TRACKS.md). UX-R01의 공통 규칙을 상세화한다. 공통 UX 배치·표현·터치·검수에 상충하는 이전 규격은 본 승인 표준을 우선한다. 엔진/저장/콘텐츠/트랙 고유 계약은 그대로 유지한다.
- 구도: [31개 시안·5개 보드](ux-references/README.md) (#416). 시각 방향만 승인. 시안의 가상 기능·수치·장비·캐릭터는 구현 금지.
- 어셋 기술 메타데이터: [UI manifest](../../assets/ui/manifest.json), [gallery](../../assets/ui/gallery.html), [UX-A 생산/검증](ux-a/README.md) (#430). 기존 ID·renderMode·slice·contentSafeArea·recommendedDisplay·states·status·aliases를 소비한다. 중복 registry/manifest 생성 금지.
- 제품 승인·binding 정본: [ART-DELIVERY](../../art-concepts/ART-DELIVERY.json). 후보/채택/납품/제품 연결은 별개. 공식 문장 정본, 승인 캐릭터·마을·전투 어셋 우선.
- 검수: [Test Lab](../../testlab/README.md) (#414) 및 기존 실제 제품 renderer. #423/#443/#411/#438/#428 등 열린 작업의 최신 소유권 확인. 새 화면/엔진/프레임워크 신설 금지. 기존 JS ESM/HTML/CSS/Canvas 유지.
- 목표: 기존 고품질 이미지로 실제 기능을 편안하게 사용. P0/P1, 30→80. 신규 이미지 생산은 기존 후보에 적합한 것이 없을 때 결손을 기록하고 기존 아트 담당으로 이관.

## 1. 공통 UX 원칙
| ID | 우선 | 규칙 / 검수 |
|---|---|---|
| UX-01 | P0 | 빈도 높은 행동은 안전 영역 위 하단 또는 중앙 하단. 재화/제목/설정은 상단. 좌우 손 모두 주요 행동 접근. 전투 시야·드래그, 세계관 hotspot은 예외; 실기 파지 검수 필요. |
| UX-02 | P0 | 독립 조작부는 실제 hit target 48×48 CSS px 목표/기본 최소, 인접 독립 hit target 간격 8px 기본. 시각 아이콘과 hit box 분리. 기존 UX-R 44px는 하한으로서 320px 화면/밀집 HUD 등 사유·실측을 기록한 예외만 허용. target 겹침 금지. |
| UX-03 | P0 | 화면/현재 문맥마다 지배적 CTA 하나. 동등한 분기 선택·전술 카드·복수 스킬은 동등 위계 허용. 위험/취소/비활성은 의미가 분명해야 함. |
| UX-04 | P0 | 같은 역할은 크기·정렬·여백·위치 일관. 4px 간격 단위, 공통 토큰과 컴포넌트 재사용. 배경/원화의 의도적 비정형 구도는 예외. |
| UX-05 | P0 | 기존 등록 어셋과 이미 적용·승인된 표현을 먼저 대조. 적합한 후보를 실제 화면에서 확인한 뒤 ART-DELIVERY 절차로 연결. 후보를 임의로 READY 승격하지 않음. 더 좋은 승인 어셋을 저품질 임시 도형/이모지로 대체 금지. |
| UX-06 | P0 | 종횡비 보존, 원화 불필요 크롭 금지. 확대 허용 방식은 manifest의 renderMode만 따름. text overlay는 contentSafeArea 계약 준수. |
| UX-07 | P0 | 공통 글꼴·크기·행간·수치 정렬. 일반 본문 대비 4.5:1, WCAG 큰 글자 조건 충족 시 3:1; 실제 합성 배경에서 확인. 핵심 숫자/게이트는 원거리 판독. |
| UX-08 | P0 | 동일 의미의 색/아이콘/상태 일관. 색상만으로 의미 전달 금지. 기본/선택/눌림/비활성 및 잠금 이유, 필요 시 로딩/오류. |
| UX-09 | P0 | safe-area·동적 viewport, 작은 폰 대응. 버튼·텍스트를 전체 화면 비례 축소하지 않음. 콘텐츠 스크롤/탭으로 해결, 게임 캔버스 논리좌표·판정 유지. |
| UX-10 | P1 | 현재 판단에 필요한 정보 즉시 노출, 상세는 점진 공개. 강화 전후/비용/잔액/해금 조건을 실제 데이터에서 표시. 모든 메뉴를 항상 노출하지 않음. |
| UX-11 | P1 | 불필요한 클릭·모달·복귀 제거. 기존 다음 전투/재도전 경로가 가능할 때 결과에서 한 번 조작 목표. 필수 서사·정산·해금·고위험 확인은 유지. 신규 자동전투/자동 보상 규칙 금지. |
| UX-12 | P1 | 입력 수신과 처리 결과를 분리하여 표시. 성공·실패·변화량·쿨타임 명확. 저장/복귀/재시도는 기존 권위와 receipt/continuation을 소비. 정산 완료 전 성공 연출 금지. |
| UX-13 | P0 | **화면 문구(2026-12-23 사용자 결정).** 쓰는 말은 [화면 표준 용어](../../lore/GLOSSARY.md#화면-표준-용어)만 따르고 같은 것을 다른 이름으로 부르지 않는다. 새 말은 그 표에 먼저 넣는다. 320px에서 두 줄 이내, 내부 계산값·개발 용어 금지. 줄이더라도 기준값·대상·조건·모드 차이·자동 여부는 남기고 코드의 실제 규칙과 대조한다.<br>**줄나눔:** 폰마다 가로 길이는 비슷하니 폭에 맡기지 않고 뜻이 끊기는 곳에서 나눈다. 상세 창은 효과 하나에 한 줄, 긴 괄호 조건은 다음 줄. 원문에서 ` · `는 나눠도 되는 자리, 붙은 `·`는 한 덩어리(적·보스), `, `는 조건 하나에 딸린 효과다. 낱말 가운데, `Lv2 → Lv3`, `공격력 60% 피해`, `(최대 8마리)`는 끊지 않는다. 새 화면도 `assets/text-lines.js`를 쓴다. 검사: `tests/ux-e/ui-terms.mjs`, `tests/ux-e/text-lines.mjs`. |

연구의 수치 구분: Android 48dp 및 8dp 간격 권고, WCAG 2.2 2.5.8 AA 24 CSS px(예외 포함), 2.5.5 AAA 44 CSS px(예외 포함). 위 48px는 승인된 게임 자체의 보수적 기본 기준이며 단위 간 동일 물리 크기를 주장하지 않는다. 엄지 도달 영역은 기기·손에 따라 달라 고정 비율의 절대 규칙이 아니다. 일반 앱의 Z 패턴이나 색상 수 제한을 게임에 강제하지 않는다.

## 2. 공통 Design Token (승인 기본값)
CSS 논리 px. 기존 공통 스타일을 먼저 조사하여 동일 의미 토큰을 통합하고 중복 변수를 추가하지 않는다.
| 역할 | 값 |
|---|---|
| 간격 | 4 / 8 / 12 / 16 / 24 / 32 |
| 화면 좌우 여백 | 16 기본, 작은 화면 12 허용; full-bleed 배경은 제외 |
| 독립 터치 영역 | 48 기본, 승인 예외 44 |
| 버튼 hit 높이 | 일반 48, 주요 56~64; 원본 비율에 따라 visual은 별개 |
| 메뉴/일반 아이콘 visual | 24~40, 의미와 실제 어셋에 맞춰 결정 |
| 스킬 hit | 56~64 목표; HUD 공간·실제 슬롯 수 및 드래그 검증 |
| 폰트 | 보조 12, label 14, body/button 16, section 18, title 24, display 28 |
| 대사 | 16~18, 행간 1.4~1.6, 긴 문장 스크롤/페이지 처리 |
| 굵기 | 400/600/700 중심; 핵심 수치 tabular-nums 가능한 폰트 |
| 색 | 기존 UX-R01 초안(#0B1527, #15233C, #FFF4DB, #C3CDE0, #EDCD91) 및 실제 승인 어셋/실사용 토큰 대조 후 단일화 |
배경은 남색/청회색, 아이보리 텍스트, 금색 주요 강조의 기존 시각 언어 유지. 위험/증가/잠금 색은 텍스트·기호 병행. 폰트 패밀리는 기존 제품의 한글 가독성/라이선스/오프라인 조건을 확인해 확정; 본 문서가 새 폰트를 지정하지 않음.

## 3. 실제 UX-A 라이브러리 사용 계약
2026-12-16 main manifest 조회 결과: 152개 (buttons 15, icons 58, panels 11, navigation 11, ornaments 6, controls 9, hud 11, cards 18, results 7, rewards 6). manifest 상태상 userAccepted 2개(공식 문장), productLinked true 0개. 실사용 코드 전수 확인은 별도이며 이 수치만으로 런타임 미사용을 단정하지 않는다.
| renderMode (기존 enum) | 수량 | 규칙 |
|---|---:|---|
| fixed-ratio | 55 | 비균등 확대 금지, 원본 비율 유지. 컨테이너 안 contain 기본. |
| icon | 83 | contain, 독립 hit box와 분리 |
| horizontal-expand | 4 | 명시된 slice로 가로만 확장, 높이는 원본 스케일 기준. |
| 9-slice | 2 | 명시된 inset으로 모서리 보존. 변/중앙 확장, 이음새·최소 크기 검증. |
| ornament-overlay | 3 | 콘텐츠 위 투명 오버레이, hit 가로채지 않음. |
| gauge-frame | 2 | 원본 비율·내부 안전 영역 유지. |
| gauge-fill | 3 | 실제 상태 비율에 맞춰 clip/mask. 프레임과 정렬. |

확장 후보는 정확히 다음 6개뿐이다. (2026-12-18 사용자 결정으로 button.primary.gold 3-slice가 추가되어 7개, §9 참조.)
- panel.plain.navy / panel.plain.ivory: 9-slice, 상하좌우 27 source px.
- button.compact.navy / button.compact.ivory / button.compact.disabled: horizontal-expand, L/R 12, T/B 10 source px.
- control.slider.track: horizontal-expand, L/R 22, T/B 9 source px.
모두 candidate-slice-browser-unverified. 실제 브라우저에서 최소/기본/최대 크기, DPR, 이음새, alpha 경계 및 텍스트 영역 검증 전 확장 적용 금지. CSS border-image 또는 얇은 공통 renderer 가능. source inset과 CSS border-width는 다른 단위; 의도한 표시 배율로 변환. 원본 파일 분리 불필요. fixed-ratio의 자동 9-slice 변환 금지.

contentSafeArea는 원본 픽셀의 [x,y,width,height], null은 텍스트 오버레이 계약 없음. fixed-ratio는 원본→실제 표시 rect의 균일 스케일/offset 적용; slice 모드는 보호 영역과 늘어난 중앙 좌표에 맞춰 변환. safeArea가 비면 임의 텍스트 합성 금지, 별도 label 배치 또는 기술 검증 후 소유 manifest 보완. recommendedDisplay는 시각 표시 권고이며 hit size나 절대 고정 폭 아님. 예: button.primary.gold 175×38 권고는 폭을 늘리거나 고정 비율로 표시하고 별도 48~56 hit 확보. 56px visual을 강제해 250px 이상 폭이 필요한 상황에는 스택/compact 후보 선택.

## 4. 역할별 어셋 선택표 (후보, 제품 승인 아님)
아래는 152개 원장을 복제하지 않는 대표 의미→ID 사용 가이드. 대안은 manifest/gallery 참조. 실제 기존 승인/연결이 더 적합하면 유지하고 사유 기록.
| 역할 | 대표 ID | 배치·제약 |
|---|---|---|
| 출격 CTA | button.sortie.clean / button.sortie.blank | 중앙 하단, 원본 비율, DOM 문구. V06 글자 포함 원본은 보존; 실제 화면 외곽/텍스트 검수 후 하나 선택. |
| 주요 행동 | button.primary.gold | 강화·다음·확인; 화면에 지배적 CTA 하나, 3-slice L/R 64 (§9, 2026-12-18 사용자 결정) |
| 보조 행동 | button.secondary.navy / button.secondary.ivory / button.decorated.navy | 보조 위계; 장식 과다 금지 |
| 작은 버튼 | button.compact.navy / button.compact.ivory / button.compact.disabled | 가로 확장 검증 전 기존 비율; hit 영역 별도 |
| 일반 패널 | panel.plain.navy / panel.plain.ivory | 9-slice 후보; 긴 본문/동적 내용. |
| 특수 프레임 | panel.standard.navy / panel.landscape.ivory / panel.modal.titled | fixed-ratio; 콘텐츠가 넘치면 plain 패널 또는 스크롤, 왜곡 금지 |
| 하단/측면 내비 | navigation.bottom.frame / navigation.left.rail | fixed-ratio, 공통 내비 과잉 노출 금지. 측면 rail은 엄지 접근 검수, 모든 화면 강제 아님 |
| 제어 | icon.control.back / icon.control.close / icon.control.check / navigation.control.home | 24~32 visual, 독립 hit; 동일 기능 대표 ID 한 개 |
| 메뉴 | icon.site.headquarters / icon.site.village / icon.menu.roster / icon.growth.progress / icon.site.shop / icon.story.archive / icon.bond.relationship | 실제 기능과 텍스트 레이블 병용; 기존 aliases 사용 |
| 시설/명판 | plate.facility.name / icon.site.training / icon.site.maintenance / icon.site.infirmary | 승인 지도 좌표/시설 데이터 유지; 안전 영역 안 텍스트 |
| 재화 | icon.wallet.coins / icon.wallet.parts / icon.wallet.signal / icon.wallet.relic-ticket / icon.wallet.blueprint / icon.wallet.supply | 실제 wallet ID에만 연결, 신규 재화 신설 금지. hud.resource.capsule은 fixed-ratio |
| 스테이지 | stage.medal.locked / stage.medal.available / stage.medal.cleared / stage.medal.star-one~three | 실제 잠금/별 수. 선택 가능 여부는 원장 데이터에서 읽음 |
| 탭·목록 | tab.normal / tab.selected / tab.disabled / row.normal / row.selected / row.locked | 비율 유지, 동일 슬롯 정렬; 내용 초과 시 DOM 재배치 |
| 영웅 카드 | portrait.frame.normal / portrait.frame.selected / portrait.frame.locked | 초상과 프레임 분리, 크기가 다른 테두리의 외곽 슬롯/앵커 통일; 승인 원화 |
| 판내 카드 | card.frame.normal / card.frame.selected / card.frame.locked; card.tactical.attack 등 | overlay와 실제 효과 표시 분리. 그림 테마를 신규 희귀도/효과로 해석 금지 |
| 전투 HUD | hud.pause / hud.info.navy / hud.gauge.boss.frame / hud.gauge.compact.frame / hud.gauge.fill.red·cyan·gold | 보스/진행/상태 실제 값, gauge 0/1/50/99/100% 결합 검증. 스킬은 승인 영웅 얼굴 자산 별도 |
| 입력 | control.checkbox.checked / control.checkbox.unchecked / control.radio.on/off / control.toggle.on/off / control.slider.track / control.slider.knob | 실제 HTML semantics/키보드·터치; 상태를 이미지에만 의존 금지 |
| 보상 | reward.supply.closed / reward.supply.open / reward.coin.pouch 등 | 기존 보상 데이터만; 이미지가 지급을 결정하지 않음 |
| 결과 | result.victory.clean / result.defeat.clean / button.result.next / button.result.retry / button.result.home | 정산 결과 표시. 일반 판 승패와 장 완료 연출 분리 |
| 장 완료 | result.chapter.medal / plate.chapter.title | 기존 완료 메달 승인 파생본 확인; 반복 승리에 과사용 금지 |
| 상태/알림 | icon.status.locked / icon.status.warning / icon.status.complete / panel.toast.navy | 짧고 비차단; 필수 경보 예외 |
| 공식 문장 | ornament.emblem.formal / ornament.emblem.simple | 정본 용도 구분. 새 디자인 생성 금지 |
VN은 승인된 배경·전신·표정 원화를 유지하고 [SSD](SSD.md)의 무테 메뉴와 그라데이션을 사용한다. 합류 화면은 해당 화면의 기존 기능과 입력 규격을 유지한다.

## 5. 화면별 배치 패턴
| 패턴 / 기존 시안 | 상단 | 중앙 | 하단 | 금지 |
|---|---|---|---|---|
| 허브 H01 | 재화/설정 | 채택 원화/주요 서비스 | 출격, 기존 내비 | 모든 메뉴 gold, 가상 서비스 |
| 마을 V01/V02 | 상태·경보 | 승인 V1~V4 지도/시설 | 출격·자주 쓰는 기존 진입 | 배경 과도한 가림, 시설 좌표 임의 변경 |
| 출격 H02/B03 | 제목·뒤로 | 지역/실제 115판/별/잠금·편성 | 출격/기존 편성 | 신규 스태미나·소모품 |
| 전투 B01/B02 | 스테이지·진행·pause | 적·게이트·공격 예고·병력 | 드래그 및 실제 영웅 슬롯 | 일반 내비, 발사/이동 버튼 신규 생성, 판정 변경 |
| 캐릭터 H03~05 | 이름/뒤로 | 승인 원화·실제 역할/능력 | 강화/편성/인연 등 문맥 CTA | 4+2 슬롯·새 장비·전투력 |
| 목록 H04/H05/R01~06/V02 | 제목/필터 | 일관된 행·카드, 내부 스크롤 | 문맥 조작 | 미해금 원화·스토리 노출 |
| VN N01~07/R07~09 | 기존 작은 제어 | 배경·승인 전신/감정/CG | 대화창·실제 선택 | 머리 잘림, 인원수에 따라 일괄 축소, 신규 보이스 |
| 결과 B04/R10~12 | 승패/장 제목 | 실제 성적·정산·보상 | 다음/재시도, 복귀 | 중복 지급·가상 보상 |
| 설정 H06/공통 팝업 V02 | 제목/닫기 | 실제 옵션·설명 | 확인/취소 | 새 계정·불필요 모달 |

BT는 #443 진행분의 병력 하향·연속 원근·원경·스킬 얼굴·진형 표현을 소유자가 인수한다. 입력, 논리좌표, 충돌/게이트/예고와 표시의 정합성 유지. 병력 주변 숫자 및 전방 시야 확보, 스킬 터치와 drag pointer capture 충돌 금지. 방어전은 실제 규칙과 레이아웃에 맞게 적용.
VN은 [SSD 구도 기준](SSD.md)을 따른다. 단독은 전신·허벅지·상체를 선택할 수 있다. 2인 대화에서는 얼굴이 겹치지 않도록 좌우를 분리한다. CG는 승인된 별도 구도를 따른다.
VD는 #444 채택 V1 원화 및 실제 명판/조명 좌표 유지. 시설 직접 접근과 기존 메뉴 병행 가능, 기능 중복 노출 과다 금지.

## 6. 구현 및 운영

**시각 디렉팅 계약 (2026-12-16 사용자 승인):** [#445 코드 레퍼런스 및 V1 Pilot](ux-reference/README.md)는 실행 가능한 구도·타이포·버튼·패널·재화 표시의 참조이며 기존 승인된 화면별 아트/기능은 보존한다. 기존 UI/CSS의 보존 자체는 목표가 아니다. 실제 제품에 적용할 때 공통 표현 primitive를 기존 스타일과 통합하고, 더 좋은 기존 제품 디자인은 유지 근거를 남긴다. 새 UI 엔진, 별도 데이터 SSOT, fixture 런타임 복사 금지. 모든 화면을 관리 앱처럼 복제할 필요는 없으며 마을·전투·VN의 화면별 목적을 유지한다. 독립 시안은 제품 PASS나 개별 후보 채택을 의미하지 않는다. QA-08은 실제 제품 화면에서 평가한다.
U02-C와 U01 기존 공통 CSS/헬퍼를 조사, 필요한 공통 표현 primitive만 추가한다. 논리적 책임: layout/safe area, page header, resource bar, asset button/icon/panel, tabs/navigation, cards, modal, gauge, stat comparison. 위 이름은 역할이지 신규 파일/클래스 강제가 아니다.
- Manifest=어셋 기술 속성; CSS token=표현 수치; 레이아웃=화면 배치; 기존 도메인 query/command=기능·수치·저장 권위. 화면별 에셋 경로 하드코딩/중복 매핑 지양. 기존 ART-DELIVERY runtime binding을 따른다.
- 배경은 의도된 cover/crop, 캐릭터는 승인 앵커/contain 기본. decorative layer pointer-events none; DOM 텍스트와 native semantics 유지.
- safe-area-inset과 dynamic viewport 사용. 320px 화면에서 핵심 hit target을 줄이기보다 재배치/스크롤. 시스템 제스처 충돌·브라우저 Back 및 앱 모달 Back 확인.
- 기존 UX-R R01~07 순서/owner 유지. 대표 P01 실제 흐름 먼저, 30→80 확인 후 확대. 새 UX 엔진/작업 트랙 금지. #423 초벌을 인수·비교하고 동일 작업 중복 금지.
- 임시 시안/원본 전체·미사용 후보를 런타임 preload/SW에 넣지 않음. 실제 연결 파일만 기존 캐시 정책에 따라 관리.
- 예외 기록: rule ID, screen, 실제 근거/비교 캡처, 영향, 대안, owner. P0 예외는 사용자 결정/기존 승인 경계에 따름.

## 7. 검수/합격 게이트
기존 UX-R의 320×568/360×640/390×844는 필수 기준으로 보존. 360×800, 412×915, 430×932는 대표 화면 추가 권장. CSS px/DPR/브라우저/exact HEAD 명시.
| ID | 검증 |
|---|---|
| QA-01 | P0 실제 hit rect, overlap, safe-area, overflow, CTA 접근/좌우 손. 브라우저 치수와 실기 파지는 별개. |
| QA-02 | P0 공통 토큰·폰트·정렬, HTML 텍스트, 표준 용어와 두 줄 이내(UX-13), 대비, 긴 한글/큰 숫자, selected/disabled/error. |
| QA-03 | P0 등록 ID/경로·승인 및 binding 상태·파일 로딩, renderMode 준수, 비율·alpha·안전 영역. 후보의 실사용 검증 별도. |
| QA-04 | P0 6종 slice 후보 최소/기본/최대에서 모서리·테두리 두께·seam·contentSafeArea 검증. 미검증 확장 금지. |
| QA-05 | P0 BT 실제 드래그/스킬/예고/게이트·성능, VD 명판/시설 hit/경보, VN 1/2인/긴 대사·복귀. 기존 판정/저장/정산 회귀. |
| QA-06 | P1 강화 전후/비용·해금 이유, 반복 전투/재도전, 불필요 모달, 즉각 피드백. 기존 필수 경로는 유지. |
| QA-07 | P0 동일 상태 before/after 실제 제품 캡처, 신규 저장→전투→정산→VN→마을→재출격 및 오류/재진입/오프라인을 변경 영향에 따라 검수. Test Lab 저장 격리·자동 발견 계약 유지. |
| QA-08 | **P0 시각 품질:** 승인 시안과 같은 해상도의 실제 제품 before/after 캡처 비교. 시각적 위계·어셋 품질·타이포·정렬·간격·밀도·공백·몰입을 별도 판정한다. 단순 터치 규격 보정/CI PASS/원화 자체 품질로 디자인 합격을 대체하지 않는다. 사용자 승인 수준에 크게 미달하거나 시각 증거가 없으면 HOLD. |

P0 미충족은 HOLD(사전 승인 예외 제외), P1은 해결 또는 명시적 잔여/사용자 승인. 자동 검사와 육안 검수와 실기 검수 결과를 구분한다. 초벌과 최종 완료 구분. 문서 PR은 화면/CI/실기 합격을 주장하지 않는다.

## 8. 출처 및 미확정
- [Android touch target](https://support.google.com/accessibility/android/answer/7101858)
- [WCAG 2.2 target size minimum](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html), [enhanced](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html), [contrast minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
- [CSS border-image-slice](https://developer.mozilla.org/en-US/docs/Web/CSS/border-image-slice)
- [NN/g recognition rather than recall](https://www.nngroup.com/articles/recognition-and-recall/)
기존 문서와 사용자 제공 연구를 통합한 승인 표준. 48px 기본(44px 승인 예외), §2 수치 기본값과 §4 어셋 선택 정책을 적용한다. 색상 최종값·폰트 패밀리 및 개별 후보 제품 채택은 실제 화면 대조 후 기존 승인 절차로 확정한다. 코드 기반 초벌 시안 수용은 전체 제품/개별 이미지/9-slice/게이지 검증 통과를 뜻하지 않는다. 실제 이미지 전수 육안 검토, 제품의 현재 토큰/사용 매핑/실기/9-slice/게이지 검증은 후속 작업. 신규 어셋, 런타임, 저장, manifest 승인 상태 변경 없음.

## 9. UI-STD 규격표 (2026-12-18 사용자 결정)
사용자 지시: "양식을 지켜서 표준화가 핵심", "필요하면 양식을 고쳐도 좋아", "폰트 크기의 일관성, 디자인 맥락이 한 게임으로 이어지게… 3 slices 기법 등 상식적인 선 준수, 특별한 의미가 없는 한 같은 크기나 패턴". 미적 판단이 아니라 아래 표를 기계적으로 따른다. 구현: `assets/ux-r.css` 끝의 UI-STD 블록.

| 요소 | 규격 |
|---|---|
| 글자 단계 | 안내 팝업 본문은 16. 12 캡션 · 14 라벨/보조문 · 16 본문/보조 버튼 · 18 주 버튼/소제목 · 24 제목. 한 글꼴(system-ui → Noto Sans KR/CJK KR → Apple SD Gothic Neo 순, 화면 요소에 직접 지정). 큰 레벨 숫자 등 의미 있는 표시만 예외 |
| 주 버튼 | button.primary.gold, 3-slice `0 64 fill / 0 45px`, 높이 56 고정, 18/800, 글자 #2a1b08, 맥락당 하나, 부모 너비 꽉. 비활성은 같은 에셋 회색조 |
| 보조 버튼 | button.compact.navy, `10 12 fill / 10px 12px`, 높이 48(두 줄일 때만 늘어남), 16/700, 안쪽 여백 8. 비활성 button.compact.disabled. 위험 행동은 같은 버튼, 글자색 #ffb4a6만 |
| 머리글 행동(닫기) | 버튼 틀 없이 아이콘 20 + 글자 14/700 금색, 터치 높이 44 (UX-02 예외). 제목이 한 줄에 들어가게 하기 위함 |
| 줄 배치 | 나란한 버튼은 `repeat(auto-fit,minmax(144px,1fr))` 같은 너비, 간격 8. 안 들어가면 아래로. 두 칸 줄의 홀수 마지막 버튼은 줄 전체. 주 버튼이 든 줄은 한 칸씩. 한 줄짜리 보조 버튼은 가로 꽉. 예외: 레벨 카드의 `함께 출격: …` 버튼은 이어 붙는 이름 수가 정해져 있지 않아 두 줄 허용(가운데, 줄 길이 고르게). 첫 화면(`#scrLanding`)의 짧은 보조 2개는 320에서도 1fr 1fr 한 줄(세로로 쌓이면 로고를 가림) |
| 정렬 | 버튼 글자 가로·세로 가운데. 버튼 안 아이콘 20 |
| 패널 | 최상위 면은 panel.plain.navy 9-slice `27 / 16px`(테두리만) + 가운데 단색 #1a263c, 안쪽 여백 4. 가운데 결을 늘리면 긴 화면에서 세로 줄무늬가 생기므로 fill 금지. 그림자는 drop-shadow(상자 그림자 금지). 안쪽 묶음은 테두리 그림 없이 #0b1527a6 · 1px 선 · 반경 8 |
| 제목 | 팝업(일시정지·안내)은 가운데 24. 쪽 화면은 왼쪽 24 + 오른쪽 끝 행동, 아래 section-divider 하나. 폭 340 이하에서만 쪽 제목 20(UX-09 예외, 줄바꿈 방지) |
| 알림 | 메뉴 화면에서는 화면 맨 위(내용·버튼을 가리지 않게), panel.plain.navy 9-slice 12px, 14/600 |

| 마을 기능 탭 | 작전본부·훈련소·모닥불 안 어디서나 같은 보조 버튼, 라벨 14 · 한 줄(UX-09 라벨 단계). 묶음 이름은 캡션 14 |
| 초점과 선택 | 제품 화면에서는 키보드 초점용 외곽선·밑줄·배경 하이라이트를 따로 표시하지 않는다. 키보드 이동·실행, 입력 커서, 선택 탭·인벤토리, 비활성 상태와 전투 경고는 유지한다. 원화 자체의 금테·패널 프레임은 건드리지 않는다. |
| 에셋 자르기 | 9/3-slice 에셋은 좌우(상하) 테두리가 대칭이어야 한다. 2026-12-18 button.compact.navy가 원본 아틀라스에서 오른쪽 3px 덜 잘려 오른쪽 금테가 없던 것을 같은 원본에서 다시 잘라 고침(폭 101→105, 왼쪽 모양을 좌우 대칭, manifest crop·sha256 갱신) |
| VN 대화 화면 | [SSD](SSD.md) 적용. 이름 1줄·본문 3줄. 텍스트 버튼은 44×44px 이상, 선택지는 높이 48px 이상. LOG는 화자 색과 문단 여백으로 구분한다. |

적용 범위: 첫 화면, 지역 선택(이어하기 카드), 출격 카드, 일시정지, 안내, 설정·세이브 관리, 백업, 함께 출격, 패치 노트, 플레이 기록, 동료 숙소, 일반·방어전 정산, 모닥불, 마을 첫 화면의 기능 묶음 3개, 마을 기능 탭의 버튼·제목·패널, VN 대화 화면의 글자·조작 단추 크기. 결과 화면의 승리/패배 그림·별·코인 보상 칸은 의미 있는 장식으로 유지. 방어전 정산은 전용 배너를 유지하며 다시 막기가 가능하면 그 버튼만, 불가능하면 마을로만 주 버튼으로 표시한다. 작은 화면에서 정산 내역만 스크롤되고 행동 버튼은 계속 보인다. 제외(각자 디자인 유지): 습격 브리핑·수비대 막사·방어 시설 같은 현장 화면(VD)과 생활 시설·만족도 본문(현행 제품 UI 미사용), VN의 그림·배치(대화창·인물·CG), 합류 화면, 전투 HUD·캔버스, 마을 첫 화면의 출격·메뉴, 레벨 타일, 동료 숙소 상세 내부 배치.
