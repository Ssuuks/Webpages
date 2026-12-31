# 사용자 원칙

사용자(Ssuuks)가 정한 것만 적는다. 에이전트의 제안과 수치는 넣지 않는다. 한 줄에 하나씩 적고 번호는 다시 쓰지 않는다. 바꾸거나 지우는 것은 사용자만 정한다.

절마다 두 가지가 있다.

- `판단 기준`은 무엇을 고를지 정할 때 쓰는 상위 기준이다. 넓은 말이라 PR에 “지킴”이라고 적지 않는다. 판단이 갈리면 화면이나 예를 사용자에게 보인다.
- 번호가 붙은 `원칙`은 지켰는지 확인할 수 있는 것이다. PR의 `원칙 대조`는 이 번호로 적는다. 판단 기준과 원칙이 부딪치면 원칙을 따른다.

**지키는 장치**가 `검사`면 연결된 시험이 해당 동작을 검사한다. `ar-principles`는 원칙 번호와 연결된 시험 제목이 남아 있는지 확인할 뿐, 원칙 전체의 합격을 보증하지 않는다. `화면`은 PR의 전후 화면으로, `사람`은 사용자가 직접 본다. `없음`은 아직 아무것도 막지 않으니 작업자가 직접 확인해 PR에 적는다. 연결된 시험이 꺼져 있거나 사라지면 `ar-principles`가 실패한다.

**바꿀 때:** 원칙이나 판단 기준을 더하거나 고치거나 지우거나 장치를 낮추면, 그리고 연결된 시험의 내용을 바꾸면 PR 검사(`node squad/tools/principles.mjs`)가 전후를 보여 주고 막는다. 사용자가 정한 것이면 커밋 메시지에 `원칙 변경: B2 — 사용자가 언제 무엇을 정했는지`, 시험만 고쳤으면 `원칙 시험: C1 — 이유`를 남긴다. 사용자가 정하지 않았으면 되돌린다.

## 모든 작업

판단 기준

- **플레이어 경험:** 결과의 기준은 플레이어가 겪는 것이다. 실제 제품에서 기능·입력·화면을 확인하고, CI와 봇 승률을 재미와 품질의 증거로 쓰지 않는다
- **작게 먼저:** 비용이 큰 정교화나 전수 변경 전에 원인을 찾고, 작은 개선이 실제로 효과가 있는지 본다
- **정본 하나:** 지금 제품이 쓰는 정본 하나에 코드·콘텐츠·아트·위키·시험을 맞춘다. 옛 구현이나 검사 전용 우회 경로를 만들지 않는다

| 번호 | 원칙 | 지키는 장치 |
| --- | --- | --- |
| A1 | 지나친 정교화보다 이미 재미있던 전투 감각을 지킨다 | 사람 |
| A2 | 플레이할 수 있는 게임을 먼저 완성하고, 해 보며 고친다. 정식 출시 전에는 옛 저장 구조와 맞추지 않고, 버린 옛 기능을 되살리지 않는다. 정식 출시한 버전의 저장은 업데이트로 잃지 않게 한다 | 검사(저장 실패와 정산만): [ar-reload](tests/ar-reload/unit.mjs) “full disk before the result is stored” · [ar-reload](tests/ar-reload/unit.mjs) “full disk after the result is staged” |
| A3 | 머지를 정할 수 있게 머지 **전에** 시안이나 실제 화면을 보여 준다 | 화면 |
| A4 | 화면에 내부 계산값(`R 1.24`)을 내보내지 않는다. ‘아군 소폭 우세’처럼 바로 뜻이 통하게 쓴다 | 검사(방어 화면만): [ar-raid-canon](tests/ar-raid-canon/unit.mjs) “내부 셈(R · 몫 · 배율 · 위협)은 방어 화면에 나오지 않는다” |

## 전투

판단 기준

- **템포와 위협:** 이동 중에도 의미 있는 전투가 이어지고, 적마다 정체성과 대응법이 다르다. 텅 빈 길을 두지 않는다
- **역할 체감:** 스킬은 이해하기 쉽고 상황에 맞게 작동하며, 특화 캐릭터의 역할과 성장이 전투에서 느껴진다
- **성장과 선택:** 전투 중 성장과 영구 성장을 구분한다. 성장 방향과 조합을 고르는 일이 전략이 된다

| 번호 | 원칙 | 지키는 장치 |
| --- | --- | --- |
| B1 | 캠페인과 무한모드는 같은 규칙과 수치를 쓴다. 남는 불균형은 조합으로 푼다. **예외:** 대장의 전투 중 성장 속도는 무한모드가 따로 쓴다(사용자가 해 보고 정함, 2026-12-28) | 검사(탄종과 예외만): [ar-gun-choice](tests/ar-gun-choice/unit.mjs) “battle content and player text read the same ammo table” · [ar-cd-bal](tests/ar-cd-bal/unit.mjs) “CD-BAL 6 growth pace” |
| B2 | 영웅 승률을 평평하게 맞추지 않는다. 맵·적·특수병에 따라 특정 조합이 압도적으로 강해야 한다. 강점 강화와 약점 보완이 모두 전략이 된다. 범용 조합이 모든 맵에서 1등이면 실패다 | 없음 |
| B3 | 정상 성장과 적절한 플레이면 ★1은 된다. 본편 공격전에서 별 기준 병력(par)의 110%는 보스 진입 병력을 비교하는 참고값이다. 움직이는 봇이 최종 ★1 이상을 얻으면 성공이다. 진입 병력이 참고값보다 적다는 이유만으로 난이도를 낮추지 않는다. 보스 직전 병력은 별 1개 +10%가 최소이고, 높은 성장이나 좋은 조합에서 별 3개 +10%가 된다. ★3은 특화 조합이 거의 독점해도 된다. 스토리 진행을 강제로 잠그지 않는다 | 검사(판정식만): [ar-c02-hordes](tests/ar-c02-hordes/unit.mjs) “보스 진입 110%와 움직이는 봇의 ★1 성공을 따로 판정한다” |
| B4 | 수치로 약점을 덮지 않는다. 맵·상성·작동 구조가 제대로 도는지 먼저 본다 | 없음 |
| B5 | 보스마다 싸우는 방식이 다르다(근접·소환·분신). 바닥 피하기 하나를 복잡하게만 만들지 않는다. 진보스는 고유 싸움에 연속 패턴을 더한다. 공통 공격을 일괄 추가하지 않는다. 약한 보스는 그 보스의 핵심 패턴을 강화한다 | 검사: [ar-boss-duel](tests/ar-boss-duel/unit.mjs) “six named bosses open different fights” |
| B6 | 공격 예고가 꽉 차는 순간과 피해 시점이 맞고, 피할 곳이 있다 | 검사(피할 곳만): [ar-boss-duel](tests/ar-boss-duel/unit.mjs) “combos are fair” |
| B7 | 보스 앞에 가만히 서 있으면 진다. 단, 서 있다고 따로 벌을 주지 않는다. 보스가 오가는 동안에도 프리딜 시간이 없다 | 검사: [ar-boss-duel](tests/ar-boss-duel/unit.mjs) “an average squad that never moves loses” · [ar-boss-duel](tests/ar-boss-duel/unit.mjs) “no hit is ever multiplied for standing still” · [ar-boss-duel](tests/ar-boss-duel/unit.mjs) “no free time” |
| B8 | 산탄총은 짧고 넓은 범위형이다. 길에서는 유리하고 보스에게는 불리하다 | 검사: [ar-gun-choice](tests/ar-gun-choice/unit.mjs) “총의 특성: 산탄총은 무리와 벽” |
| B9 | 맵 유형은 적고 이름만 들어도 알 수 있게 한다. 유형마다 유불리가 분명하다 | 없음 |
| B10 | 무한모드는 한 판 6분쯤의 로그라이트다. 어지간하면 1성, 평범하면 2성, 조합이 좋거나 많이 강화했으면 3성 | 없음 |
| B11 | 방어전은 피할 수 없지만, 지면 피해 감수 혹은 처음 상태에서 재도전을 선택하고 대장을 다시 고를 수 있다. 자동으로 막아도 설계도는 준다. 보스가 등장해도 살아 있는 적은 사라지지 않는다 | 검사: [ar-raid-boss-retain](tests/ar-raid-boss-retain/unit.mjs) · [ar-raid-loss](tests/ar-raid-loss/unit.mjs) “지면 고를 때까지 아무것도 잃지 않고” · [ar-m01-m03](tests/ar-m01-m03/unit.mjs) “M03 a night held by the automatic defence gives its blueprint” · [ar-raid-loss](tests/ar-raid-loss/unit.mjs) “방어전 대장은 편성을 건드리지 않고 고르고” · [ar-raid-loss](tests/ar-raid-loss/unit.mjs) “피해 감수는 한 번만 적용되고” |

## 전투 화면

판단 기준

- **시인성:** 중요한 정보는 바로 읽히고 전투·인물·조작부를 가리지 않는다. 색·위치·크기·대비·실루엣으로 뜻을 전한다
- **화면 안정성:** 플레이어가 조작하지 않은 것은 흔들리거나 튀거나 자리를 바꾸지 않는다
- **시각 피드백:** 선택·성장·공격·피격·회피의 결과가 분명하고, 보이는 효과가 실제 판정과 맞는다
- **조작감과 접근성:** 작은 화면에서도 조작이 자연스럽다. 꾸밈 애니메이션은 설정으로 줄여도 필수 동작과 예고는 남는다

| 번호 | 원칙 | 지키는 장치 |
| --- | --- | --- |
| C1 | 부대는 서 있을 때도 계속 걷는다 | 검사: [ar-bg3](tests/ar-bg3/unit.mjs) “a living squad always marches, even standing still” |
| C2 | 총알은 부대 폭 전체에서 나가고, 뒷줄 병사도 쏘는 동작을 한다 | 없음 |
| C3 | 이펙트는 지금 도트에 맞춘다. 옛 파란 도트를 쓰지 않는다 | 화면 |
| C4 | 보스 덩치와 날아가는 탄에 맞게 맞는 느낌이 크다. 딱총처럼 보이지 않는다 | 화면 |
| C5 | HUD는 위에 주요 정보와 영구 성장, 왼쪽에 임시 성장, 오른쪽에 영웅을 둔다. 아래는 되도록 비운다 | 화면 |
| C6 | 보면 아는 것(+ − × ÷)은 설명하지 않는다. 이 게임만의 규칙을 처음 만날 때 한 번 알려 준다 | 검사: [ar-battle-guides](tests/ar-battle-guides/unit.mjs) “보면 아는 것은 멈춰서 설명하지 않는다” · [ar-battle-guides](tests/ar-battle-guides/unit.mjs) “공통 규칙은 한 번, 새 유형에서 한 번 더” |

## 메뉴와 해금

판단 기준

- **신뢰성:** 진행·획득·보상은 저장과 복구에서 어긋나지 않는다. 중복 지급이나 조용한 저장 실패를 만들지 않는다. 버전 사이의 저장 호환은 A2를 따른다
- **정보 공개:** 플레이어가 겪은 이야기와 해금 상태까지만 보여 준다. 합류·보상·새 기능을 미리 드러내지 않는다
- **일관된 UX:** 정보 위계·용어·아이콘·글꼴·조작 방식이 어디서나 같다. 긴 설명보다 짧은 말과 예측되는 동선을 고른다

| 번호 | 원칙 | 지키는 장치 |
| --- | --- | --- |
| D1 | 모든 화면 맨 위는 뒤로가기와 메뉴명 한 줄이고, 자원 표시는 어디서나 같다 | 검사: [ar-topbar](tests/ar-topbar/unit.mjs) “every menu screen with a way back uses the shared top bar” |
| D2 | 알림은 할 일이 있을 때만 뜨고, 확인하면 사라지며, 어디로 가야 하는지 점으로 이어진다. 전투 강화는 마을 알림에 넣지 않는다 | 검사: [ar-alerts](tests/ar-alerts/unit.mjs) “sortie upgrades never call from the village” · [ar-alerts](tests/ar-alerts/unit.mjs) “a mark leads from the group” · [ar-n01-n03](tests/ar-n01-n03/unit.mjs) “opening a screen reads its own news only” |
| D3 | 전투가 끝나면 이야기가 먼저 나오고 그다음 메뉴가 나온다. ‘마을로’를 누른 뒤 이야기가 끼어들지 않는다 | 검사(이긴 뒤 이야기 → 합류 → 결과 순서만): [ar-qa-l8](tests/ar-qa-l8/unit.mjs) “won campaign displays every pending acquisition before result” |
| D4 | 새 기능은 앞 이야기에서 이어져 열린다. 뜬금없이 열지 않는다 | 검사(이야기가 먼저 나오는지만): [ar-village-talk](tests/ar-village-talk/unit.mjs) “using a feature for the first time plays its scene first” |
| D5 | 현장 의뢰는 2장 엔딩 뒤에 연다. 이미 깬 판을 다시 하게 하는 장치다 | 검사(소개 장면 전에는 숨김만): [ar-village-talk](tests/ar-village-talk/unit.mjs) “field requests stay out of sight until their scene is seen” |
| D6 | 인연은 지역을 깨서가 아니라 많이 대화하고 많이 써야 열린다. 지원으로 나가도 1점. 이야기 조건은 스포일러가 될 때만 더한다 | 검사: [ar-n01-n03](tests/ar-n01-n03/unit.mjs) “bond pace: thresholds, talk weight, support point” · [ar-n01-n03](tests/ar-n01-n03/unit.mjs) “bond spoiler gates” |
| D7 | 마을은 이야기 사건에 맞춰 커진다. 발전소를 얻으면 전기가 들어오는 식이다 | 검사(커지는 시점만): [ar-product-rules](tests/ar-product-rules/rules.mjs) “마을은 L45 · 1장 엔딩” |
| D8 | 인연은 전투에 합류한 동료와만 쌓는다. 마을에 와 있는 것만으로는 열리지 않는다 | 검사: [ar-n01-n03](tests/ar-n01-n03/unit.mjs) “D8: settlement alone never opens daily talk or bonds” |

## 서사

판단 기준

- **호흡:** 사건과 동료 관계는 앞선 경험에서 쌓이고 알맞은 판에 나뉜다. 급한 소개·합류와 불필요한 대사 추가를 피한다
- **몰입:** 사건과 일러스트가 맞물려 충분히 보이고, 불필요한 시점·구도 전환으로 대화를 끊지 않는다. 연결된 시험: [ar-vn-source](tests/ar-vn-source/unit.mjs) “all 55 bonds show their own delivered illustrations across adjacent story beats” · [ar-vn-source](tests/ar-vn-source/unit.mjs) “reviewed still CG windows are contiguous and never repeat a motion or hide a framing/actor cue”

글의 맛은 사용자가 한 건씩 본다. 아래는 원고를 내기 전에 작업자가 스스로 대조할 것이다. 자세한 기준은 [대사 디렉팅](work/base-remaster/WRITING-GUIDE.md#대사-디렉팅--처음-보는-플레이어-기준).

| 번호 | 원칙 | 지키는 장치 |
| --- | --- | --- |
| E1 | 인물마다 핵심 성격 한두 개. 대사는 아무나 할 말이 아니라 그 인물이라서 하는 말이다. 상황 설명 대사에 억지로 입히지 않는다 | 사람 |
| E2 | 인물끼리 대화한다. 각자 맡은 정보를 차례로 발표하지 않는다 | 사람 |
| E3 | 정해진 결론을 향해 말하지 않는다. 엔딩을 아는 작가의 시점이 아니라, 인물이 그 순간 아는 사실과 당장 해야 할 행동에 맞춰 쓴다. 앞 사건에서 자연스럽게 이어진다 | 사람 |
| E4 | 1장은 모여서 우당탕탕 적을 무찌르는 이야기다. 기억 상실 같은 설정은 2장에서 꺼낸다. 처음 하는 사람이 모르는 것을 아는 듯 쓰지 않는다 | 사람 |
| E5 | 2장이 어두워질수록 이미 아는 인물의 개그가 중요하다 | 사람 |
| E6 | 중간보스는 말없이 나와도 된다. 지역 대장은 왜 나타났고 우리와 무슨 사이인지 보인다 | 사람 |
| E7 | 1장의 지역 대장은 대화하지 않고 기본 단어를 메아리처럼 외친다. 침식된 대왕이 됐을 때 말이 늘어 진보스 전임을 알 수 있다 | 사람 |
| E8 | 지문은 지휘관이 보고 듣고 하는 것만 짧게 쓴다. ‘나는’은 꼭 필요할 때만. 입 밖에 낸 말만 이름표를 단다 | 사람 |

## 그림

판단 기준

- **일관성:** 정본의 인물·복장·소품·비례·그림체를 지킨다. 용도에 맞게 만든 파생 그림도 구도와 품질을 갖춘다
- **품질과 연결:** 승인본을 쓰되 저품질 표현은 고친다. 원본과 제품용 파일을 구분하고, 실제 제품에 등록되어 보이는지까지 확인한다

| 번호 | 원칙 | 지키는 장치 |
| --- | --- | --- |
| F1 | 원화의 인물과 같은 사람으로 보인다. 특징은 더 강조해도 된다 | 화면 |
| F2 | 요청하지 않은 수정을 시키지 않는다. 그림 아래를 비우라는 지시도 넣지 않는다 | 사람 |
| F3 | 지휘관 손이 나오면 남색 소매에 장갑이다 | 화면 |
