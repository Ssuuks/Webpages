# BG3 적·보스 SD 모션 인수 후보

> 검수용 드래프트. 기존 디자인 정본, 제품 스프라이트, 전투 엔진·판정·VFX를 변경하지 않는다. 검수 통과가 곧 채택·본편 적용을 의미하지 않는다.

## 참조와 실행 규격

- 기본 적 4종은 #530의 지정 원화, 나머지 적은 #507의 SD v4, 중간·일반·진 보스는 #507의 지역별 SD 원화에서 출발했다. IDs는 `squad/assets/catalog/battle-foes.js` 기준이다.
- 아군과 달리 카메라는 정면, 화면 아래쪽이 전진 방향이다. 기본/행동 정면 PNG와 순서가 명시된 8프레임 원본을 분리했다. 원본은 64px로 덮어쓰지 않았다.
- 각 manifest의 crop은 반개구간 [left, top, right, bottom)이며 프레임 순서는 1부터 시작한다. 루프 검수는 10fps(0.8초)다. 모션 중 공격 준비/행동/복귀를 확인하되, 게임의 판정과 VFX는 별도로 연결해야 한다.
- `REVIEW_REQUIRED`는 원본 8컷·알파·프레임 경계 검사를 통과한 시각 검수 대상이다. `HOLD` 표기 또는 미수록 항목은 런타임 변환 입력으로 쓰지 않는다. 기존 게임 정본 대신 사용하지 않는다.

## 대상별 상태

| 대상 | 상태 | 근거 |
|---|---|---|
| [기본 좀비](enemy-common/grunt/manifest.json) (`bfoe:grunt`) | HOLD_GAIT | 양손을 내미는 공격 실루엣을 다시 그렸지만, 루프 연결에서 좌우 보행 추가 정리 필요. |
| [질주 좀비](enemy-common/runner/manifest.json) (`bfoe:runner`) | REVIEW_REQUIRED | 전진 컷 사이에 준비·행동·복귀 컷을 삽입. 실제 효과·판정 미연동. |
| [거구 좀비](enemy-common/brute/manifest.json) (`bfoe:brute`) | REVIEW_REQUIRED | 큰 주먹을 들어 예고하고 앞으로 내리치는 컷으로 교체. 타격 효과·판정은 별도. |
| [침뱉이](enemy-common/spit/manifest.json) (`bfoe:spit`) | REVIEW_REQUIRED | 공격 준비 → 고개를 앞으로 내밀어 방출 → 복귀. 투사체는 그리지 않음. 작은 화면에서 방출 타이밍 확인 필요. |
| [방패병](enemy-common/shield/manifest.json) (`bfoe:shield`) | REVIEW_REQUIRED | 전진 컷 사이에 준비·행동·복귀 컷을 삽입. 실제 효과·판정 미연동. |
| [빙결병](enemy-common/ice/manifest.json) (`bfoe:ice`) | REVIEW_REQUIRED | 전진 컷 사이에 준비·행동·복귀 컷을 삽입. 실제 효과·판정 미연동. |
| [치유형](enemy-common/healer/manifest.json) (`bfoe:healer`) | HOLD_GAIT | 치유 자세 확보, 좌우 보행 재작업 |
| [장교형](enemy-common/officer/manifest.json) (`bfoe:officer`) | REVIEW_REQUIRED | 전진 컷 사이에 준비·행동·복귀 컷을 삽입. 실제 효과·판정 미연동. |
| [자폭형](enemy-special/bomb/manifest.json) (`bfoe:bomb`) | REVIEW_REQUIRED | 시각 검수용 후보 |
| [운반차](enemy-special/cart/manifest.json) (`bfoe:cart`) | REVIEW_REQUIRED | 정면 배치 유지, 좌우 차체 기울기와 밀기 동작 구분. 작은 크기에서 바퀴 회전 별도 확인. |
| [포격형](enemy-special/cannon/manifest.json) (`bfoe:cannon`) | REVIEW_REQUIRED | 포격 자세의 몸 낮추기는 읽힘. 짧은 반동은 파생 도트에서 확인 필요. |
| [오염형](enemy-special/toxic/manifest.json) (`bfoe:toxic`) | REVIEW_REQUIRED | 시각 검수용 후보 |
| [분열형](enemy-special/split/manifest.json) (`bfoe:split`) | REVIEW_REQUIRED | 시각 검수용 후보 |
| [균사형](enemy-special/mycelium/manifest.json) (`bfoe:mycelium`) | REVIEW_REQUIRED | 시각 검수용 후보 |
| [화염형](enemy-special/firez/manifest.json) (`bfoe:firez`) | REVIEW_REQUIRED | 시각 검수용 후보 |
| [굴착형](enemy-special/mole/manifest.json) (`bfoe:mole`) | REVIEW_REQUIRED | 시각 검수용 후보 |
| [도둑형](enemy-special/thief/manifest.json) (`bfoe:thief`) | REVIEW_REQUIRED | 시각 검수용 후보 |
| [도약형](enemy-special/leap/manifest.json) (`bfoe:leap`) | REVIEW_REQUIRED | 웅크림 → 이륙 → 착지. F4 안전 여백이 1px이므로 엔진용 변환 전 다시 여백 확인. |
| [길 잃은 거인](boss-mid/mid-lost-giant/manifest.json) (`bboss:mid-lost-giant`) | REVIEW_REQUIRED | 정면 모션 후보. 실제 판정·타격 시점·게임 내 크기는 미연동. |
| [설인](boss-mid/mid-yeti/manifest.json) (`bboss:mid-yeti`) | REVIEW_REQUIRED | 정면 모션 후보. 실제 판정·타격 시점·게임 내 크기는 미연동. |
| [철거 작업자](boss-mid/mid-demolition/manifest.json) (`bboss:mid-demolition`) | REVIEW_REQUIRED | 정면 모션 후보. 실제 판정·타격 시점·게임 내 크기는 미연동. |
| [균사 거인](boss-mid/mid-mycelium/manifest.json) (`bboss:mid-mycelium`) | REVIEW_REQUIRED | 정면 모션 후보. 실제 판정·타격 시점·게임 내 크기는 미연동. |
| [석탄 노동 거인](boss-mid/mid-coal/manifest.json) (`bboss:mid-coal`) | REVIEW_REQUIRED | 정면 모션 후보. 실제 판정·타격 시점·게임 내 크기는 미연동. |
| [악단 지휘자](boss-mid/mid-conductor/manifest.json) (`bboss:mid-conductor`) | REVIEW_REQUIRED | 정면 모션 후보. 실제 판정·타격 시점·게임 내 크기는 미연동. |
| [우락이](boss-named/desert/manifest.json) (`bboss:desert`) | REVIEW_REQUIRED | 시각 검수용 후보 |
| [대왕 우락이](boss-named/desert-king/manifest.json) (`bboss:desert-king`) | REVIEW_REQUIRED | 정면 모션 후보. 실제 판정·타격 시점·게임 내 크기는 미연동. |
| [빙수](boss-named/snow/manifest.json) (`bboss:snow`) | REVIEW_REQUIRED | 시각 검수용 후보 |
| [진 빙수](boss-named/snow-king/manifest.json) (`bboss:snow-king`) | REVIEW_REQUIRED | 바깥 윤곽의 좌우 흔들림이 커서 작은 화면에서는 중심 재확인. |
| [와장창](boss-named/city/manifest.json) (`bboss:city`) | REVIEW_REQUIRED | 예고 뒤 앞쪽 받침을 내딛는 프레임. 사용자의 보스 모션 검수 대기. |
| [진 와장창](boss-named/city-king/manifest.json) (`bboss:city-king`) | REVIEW_REQUIRED | 보라 비콘과 현수막 유지, 중앙 받침 접지 확인. |
| [뽀글이](boss-named/forest/manifest.json) (`bboss:forest`) | REVIEW_REQUIRED | 시각 검수용 후보 |
| [진 뽀글이](boss-named/forest-king/manifest.json) (`bboss:forest-king`) | REVIEW_REQUIRED | 시각 검수용 후보 |
| [화르륵](boss-named/lava/manifest.json) (`bboss:lava`) | REVIEW_REQUIRED | 시각 검수용 후보 |
| [진 화르륵](boss-named/lava-king/manifest.json) (`bboss:lava-king`) | REVIEW_REQUIRED | 시각 검수용 후보 |
| [곰곰이](boss-named/park/manifest.json) (`bboss:park`) | REVIEW_REQUIRED | 시각 검수용 후보 |
| [진 곰곰이](boss-named/park-king/manifest.json) (`bboss:park-king`) | REVIEW_REQUIRED | 시각 검수용 후보 |

## 모션 재생 검수

- [일반 적](enemy-common/motion-review.gif)
- [특수 적](enemy-special/motion-review.gif)
- [중간 보스](boss-mid/motion-review.gif)
- [일반·진 보스](boss-named/motion-review.gif)
