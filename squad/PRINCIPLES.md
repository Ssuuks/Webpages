# 사용자 원칙

사용자(Ssuuks)가 정한 것만 적는다. 에이전트의 제안과 수치는 넣지 않는다. 한 줄에 원칙 하나, 번호는 다시 쓰지 않는다. 바꾸거나 지우는 것은 사용자만 정한다.

**지키는 장치**가 `검사`면 연결된 시험이 해당 동작을 검사한다. `ar-principles`는 원칙 번호와 연결된 시험 제목이 남아 있는지 확인할 뿐, 원칙 전체의 합격을 보증하지 않는다. `화면`은 PR의 전후 화면으로, `사람`은 사용자가 직접 본다. `없음`은 아직 아무것도 막지 않으니 작업자가 직접 확인해 PR에 적는다.

## 모든 작업

| 번호 | 원칙 | 지키는 장치 |
| --- | --- | --- |
| A1 | 지나친 정교화보다 이미 재미있던 전투 감각을 지킨다 | 사람 |
| A2 | 플레이할 수 있는 게임을 먼저 완성하고, 해 보며 고친다. 폐기한 옛 저장 형식·옛 기능을 되살리지는 않는다. 현재 공개판 저장의 정상적인 진행은 D8대로 지킨다 | 사람 |
| A3 | 머지를 정할 수 있게 머지 **전에** 시안이나 실제 화면을 보여 준다 | 화면 |
| A4 | 화면에 내부 계산값(`R 1.24`)을 내보내지 않는다. ‘아군 소폭 우세’처럼 바로 뜻이 통하게 쓴다 | 검사(방어 화면만): [ar-raid-canon](tests/ar-raid-canon/unit.mjs) “내부 셈(R · 몫 · 배율 · 위협)은 방어 화면에 나오지 않는다” |
| A5 | 결과의 기준은 플레이어 경험이다. 실제 제품에서 기능·입력·화면을 확인하고 CI와 봇 승률을 재미와 품질의 증거로 바꾸지 않는다 | 화면 |
| A6 | 비용이 큰 정교화·전수 변경 전에 원인과 작은 개선의 실제 효과를 확인한다 | 사람 |
| A7 | 현재 제품이 쓰는 단일 정본을 기준으로 코드·콘텐츠·아트·위키·시험을 함께 맞춘다. 구 구현이나 검사 전용 우회 경로를 복제하지 않는다 | 사람 |

## 전투

| 번호 | 원칙 | 지키는 장치 |
| --- | --- | --- |
| B1 | 캠페인과 무한모드는 같은 규칙과 수치를 쓴다. 남는 불균형은 조합으로 푼다. **예외:** 대장의 전투 중 성장 속도는 무한모드가 따로 쓴다(사용자가 해 보고 정함, 2026-12-28) | 검사(탄종과 예외만): [ar-gun-choice](tests/ar-gun-choice/unit.mjs) “battle content and player text read the same ammo table” · [ar-cd-bal](tests/ar-cd-bal/unit.mjs) “CD-BAL 6 growth pace” |
| B2 | 영웅 승률을 평평하게 맞추지 않는다. 맵·적·특수병에 따라 특정 조합이 압도적으로 강해야 한다. 강점 강화와 약점 보완이 모두 전략이 된다. 범용 조합이 모든 맵에서 1등이면 실패다 | 없음 |
| B3 | 정상 성장과 적절한 플레이면 ★1은 된다. ★3은 특화 조합이 거의 독점해도 된다. 스토리 진행을 강제로 잠그지 않는다 | 없음 |
| B4 | 수치로 약점을 덮지 않는다. 맵·상성·작동 구조가 제대로 도는지 먼저 본다 | 없음 |
| B5 | 보스마다 싸우는 방식이 다르다(근접·소환·분신). 바닥 피하기 하나를 복잡하게만 만들지 않는다. 진보스는 고유 싸움에 연속 패턴을 더한다 | 검사: [ar-boss-duel](tests/ar-boss-duel/unit.mjs) “six named bosses open different fights” |
| B6 | 공격 예고가 꽉 차는 순간과 피해 시점이 맞고, 피할 곳이 있다 | 검사(피할 곳만): [ar-boss-duel](tests/ar-boss-duel/unit.mjs) “combos are fair” |
| B7 | 보스 앞에 가만히 서 있으면 진다. 단, 서 있다고 따로 벌을 주지 않는다. 보스가 오가는 동안에도 프리딜 시간이 없다 | 검사: [ar-boss-duel](tests/ar-boss-duel/unit.mjs) “an average squad that never moves loses” · [ar-boss-duel](tests/ar-boss-duel/unit.mjs) “no hit is ever multiplied for standing still” · [ar-boss-duel](tests/ar-boss-duel/unit.mjs) “no free time” |
| B8 | 산탄총은 짧고 넓은 범위형이다. 길에서는 유리하고 보스에게는 불리하다 | 검사: [ar-gun-choice](tests/ar-gun-choice/unit.mjs) “총의 특성: 산탄총은 무리와 벽” |
| B9 | 맵 유형은 적고 이름만 들어도 알 수 있게 한다. 유형마다 유불리가 분명하다 | 없음 |
| B10 | 무한모드는 한 판 6분쯤의 로그라이트다. 어지간하면 1성, 평범하면 2성, 조합이 좋거나 많이 강화했으면 3성 | 없음 |
| B11 | 방어전은 피할 수 없지만, 지면 피해 감수 혹은 처음 상태에서 재도전을 선택하고 대장을 다시 고를 수 있다. 자동으로 막아도 설계도는 준다 | 검사: [ar-raid-loss](tests/ar-raid-loss/unit.mjs) “지면 고를 때까지 아무것도 잃지 않고” · [ar-m01-m03](tests/ar-m01-m03/unit.mjs) “M03 a night held by the automatic defence gives its blueprint” · [ar-raid-loss](tests/ar-raid-loss/unit.mjs) “방어전 대장은 편성을 건드리지 않고 고르고” · [ar-raid-loss](tests/ar-raid-loss/unit.mjs) “피해 감수는 한 번만 적용되고” |
| B12 | 전투 템포와 위협: 이동 중 의미 있는 전투가 이어지고 적마다 정체성과 대응법이 다르다. 텅 빈 길이나 실제로 작동하지 않는 적을 수치로 덮지 않는다 | 없음 |
| B13 | 스킬은 이해하기 쉽고 상황에 맞게 작동하며, 특화 캐릭터의 역할과 성장 효과가 전투에서 체감돼야 한다. 평균을 맞추려고 정체성을 희석시키지 않는다 | 없음 |
| B14 | 전투 중 성장과 사전 영구 성장은 구분한다. 성장 방향과 조합 선택이 플레이 전략으로 이어져야 한다 | 없음 |

## 전투 화면

| 번호 | 원칙 | 지키는 장치 |
| --- | --- | --- |
| C1 | 부대는 서 있을 때도 계속 걷는다 | 검사: [ar-bg3](tests/ar-bg3/unit.mjs) “a living squad always marches, even standing still” |
| C2 | 총알은 부대 폭 전체에서 나가고, 뒷줄 병사도 쏘는 동작을 한다 | 없음 |
| C3 | 이펙트는 지금 도트에 맞춘다. 옛 파란 도트를 쓰지 않는다 | 화면 |
| C4 | 보스 덩치와 날아가는 탄에 맞게 맞는 느낌이 크다. 딱총처럼 보이지 않는다 | 화면 |
| C5 | HUD는 위에 주요 정보와 영구 성장, 왼쪽에 임시 성장, 오른쪽에 영웅을 둔다. 아래는 되도록 비운다 | 화면 |
| C6 | 보면 아는 것(+ − × ÷)은 설명하지 않는다. 이 게임만의 규칙을 처음 만날 때 한 번 알려 준다 | 검사: [ar-battle-guides](tests/ar-battle-guides/unit.mjs) “보면 아는 것은 멈춰서 설명하지 않는다” · [ar-battle-guides](tests/ar-battle-guides/unit.mjs) “공통 규칙은 한 번, 새 유형에서 한 번 더” |
| C7 | 시인성: 중요한 정보는 즉시 읽히고 전투·인물·조작부를 가리지 않는다. 색·위치·크기·대비·실루엣으로 의미를 전달한다 | 화면 |
| C8 | 화면 안정성: 플레이어가 조작하지 않은 요소는 불필요하게 흔들리거나 튀거나 재배치되지 않는다. 대열과 주요 HUD는 예측 가능한 위치를 지킨다 | 화면 |
| C9 | 시각 피드백: 선택·성장·공격·피격·회피의 결과가 명확해야 한다. 효과는 최신 아트 스타일과 게임의 실제 판정에 맞춘다 | 화면 |
| C10 | 조작감과 접근성: 작은 화면에서도 조작이 자연스럽고 필수 전투 동작·예고가 유지된다. 미적 애니메이션은 설정으로 줄이거나 다시 켤 수 있다 | 화면 |

## 메뉴와 해금

| 번호 | 원칙 | 지키는 장치 |
| --- | --- | --- |
| D1 | 모든 화면 맨 위는 뒤로가기와 메뉴명 한 줄이고, 자원 표시는 어디서나 같다 | 검사: [ar-topbar](tests/ar-topbar/unit.mjs) “every menu screen with a way back uses the shared top bar” |
| D2 | 알림은 할 일이 있을 때만 뜨고, 확인하면 사라지며, 어디로 가야 하는지 점으로 이어진다. 전투 강화는 마을 알림에 넣지 않는다 | 검사: [ar-alerts](tests/ar-alerts/unit.mjs) “sortie upgrades never call from the village” · [ar-alerts](tests/ar-alerts/unit.mjs) “a mark leads from the group” · [ar-n01-n03](tests/ar-n01-n03/unit.mjs) “opening a screen reads its own news only” |
| D3 | 전투가 끝나면 이야기가 먼저 나오고 그다음 메뉴가 나온다. ‘마을로’를 누른 뒤 이야기가 끼어들지 않는다 | 없음 |
| D4 | 새 기능은 앞 이야기에서 이어져 열린다. 뜬금없이 열지 않는다 | 검사(이야기가 먼저 나오는지만): [ar-village-talk](tests/ar-village-talk/unit.mjs) “using a feature for the first time plays its scene first” |
| D5 | 현장 의뢰는 2장 엔딩 뒤에 연다. 이미 깬 판을 다시 하게 하는 장치다 | 검사(소개 장면 전에는 숨김만): [ar-village-talk](tests/ar-village-talk/unit.mjs) “field requests stay out of sight until their scene is seen” |
| D6 | 인연은 지역을 깨서가 아니라 많이 대화하고 많이 써야 열린다. 지원으로 나가도 1점. 이야기 조건은 스포일러가 될 때만 더한다 | 검사: [ar-n01-n03](tests/ar-n01-n03/unit.mjs) “bond pace: thresholds, talk weight, support point” · [ar-n01-n03](tests/ar-n01-n03/unit.mjs) “bond spoiler gates” |
| D7 | 마을은 이야기 사건에 맞춰 커진다. 발전소를 얻으면 전기가 들어오는 식이다 | 검사(커지는 시점만): [ar-product-rules](tests/ar-product-rules/rules.mjs) “마을은 L45 · 1장 엔딩” |
| D8 | 신뢰성: 현재 공개판의 진행·획득·보상은 저장·복구·업데이트에서도 일관되어야 한다. 중복 지급이나 조용한 저장 실패를 만들지 않는다 | 검사(저장 실패·정산): [ar-reload](tests/ar-reload/unit.mjs) “full disk before the result is stored” · [ar-reload](tests/ar-reload/unit.mjs) “full disk after the result is staged” |
| D9 | 정보 공개는 플레이어가 경험한 이야기와 해금 상태를 따른다. 합류·보상·새 기능을 미리 스포일러하지 않는다 | 검사(합류 순서): [ar-qa-l8](tests/ar-qa-l8/unit.mjs) “won campaign displays every pending acquisition before result” |
| D10 | 단순하고 일관된 UX: SSD의 정보 위계·공통 용어·아이콘·폰트·조작 패턴을 유지한다. 복잡한 설명과 임의 축소보다 자연스럽고 짧은 표현과 예측 가능한 동선을 고른다 | 화면 |

## 서사

글의 맛은 사용자가 한 건씩 본다. 아래는 원고를 내기 전에 작업자가 스스로 대조할 것이다. 자세한 기준은 [대사 디렉팅](work/base-remaster/WRITING-GUIDE.md#대사-디렉팅--처음-보는-플레이어-기준).

| 번호 | 원칙 | 지키는 장치 |
| --- | --- | --- |
| E1 | 인물마다 핵심 성격 한두 개. 대사는 아무나 할 말이 아니라 그 인물이라서 하는 말이다. 상황 설명 대사에 억지로 입히지 않는다 | 사람 |
| E2 | 인물끼리 대화한다. 각자 맡은 정보를 차례로 발표하지 않는다 | 사람 |
| E3 | 정해진 결론을 향해 말하지 않는다. 앞 사건에서 자연스럽게 이어진다 | 사람 |
| E4 | 1장은 모여서 우당탕탕 적을 무찌르는 이야기다. 기억 상실 같은 설정은 2장에서 꺼낸다. 처음 하는 사람이 모르는 것을 아는 듯 쓰지 않는다 | 사람 |
| E5 | 2장이 어두워질수록 이미 아는 인물의 개그가 중요하다 | 사람 |
| E6 | 중간보스는 말없이 나와도 된다. 지역 대장은 왜 나타났고 우리와 무슨 사이인지 보인다 | 사람 |
| E7 | 1장의 지역 대장은 대화하지 않고 기본 단어를 메아리처럼 외친다. 침식된 대왕이 됐을 때 말이 늘어 진보스 전임을 알 수 있다 | 사람 |
| E8 | 지문은 지휘관이 보고 듣고 하는 것만 짧게 쓴다. ‘나는’은 꼭 필요할 때만. 입 밖에 낸 말만 이름표를 단다 | 사람 |
| E9 | 서사 호흡: 사건과 동료 관계는 앞선 경험에서 쌓이고 적절한 판에 나누어 보여 준다. 급한 소개·합류와 불필요한 대사 추가를 피한다 | 사람 |
| E10 | 서사 몰입: 사건과 일러스트가 맞물려 충분히 보이게 하고, 불필요한 시점·구도 전환으로 대화 흐름을 끊지 않는다 | 검사(연속 CG 구간): [ar-vn-source](tests/ar-vn-source/unit.mjs) “all 55 bonds show their own delivered illustrations across adjacent story beats” · [ar-vn-source](tests/ar-vn-source/unit.mjs) “reviewed still CG windows are contiguous and never repeat a motion or hide a framing/actor cue” |

## 그림

| 번호 | 원칙 | 지키는 장치 |
| --- | --- | --- |
| F1 | 원화의 인물과 같은 사람으로 보인다. 특징은 더 강조해도 된다 | 화면 |
| F2 | 요청하지 않은 수정을 시키지 않는다. 그림 아래를 비우라는 지시도 넣지 않는다 | 사람 |
| F3 | 지휘관 손이 나오면 남색 소매에 장갑이다 | 화면 |
| F4 | 캐릭터와 세계관의 일관성: 정본의 인물·복장·소품·비례·시각 스타일을 유지하고 용도별 파생 원화의 구도와 품질을 확보한다 | 화면 |
| F5 | 아트 품질과 제품 정합: 승인본을 활용하되 저품질 표현은 개선한다. 원본·제품 최적화 파일·용도를 구분하고 실제 제품의 등록과 표시까지 확인한다 | 화면 |
