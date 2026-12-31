---
wiki_kind: "squad-object"
object_id: "system:defense-raid"
object_kind: "systems"
aliases: ["습격", "수비대", "방어전", "밤 행렬"]
---

# 마을 방어전

제품 조회 — 실제 구현의 소유권은 아래 파일에 있다.

C01 <!--fact:c01.raid-->L20<!--/fact--> 승리 뒤 첫 방어가 온다. 시설과 수비대가 돕는 독립 경로이며 캠페인·무한의 V3 성장을 쓰지 않는다. 대장의 기본 공격만 V3의 역할별 화력을 쓴다(처치·전진 성장 없이). 2장 우두머리의 공격력은 `raidtable.js`의 `blow`다. 특수 시설 해금은 <!--fact:facility.special-->기관총탑 C02 L15, 박격포 C02 L40<!--/fact-->이고, 이야기에 맞춰 여는 시설은 <!--fact:facility.story-->감시탑 C01 L24, 종탑 C01 L33, 조명등 C01 L35, 의무실 C01 L66, 탄약고 C01 L80<!--/fact--> 승리 뒤다. 그 전에 지은 저장은 그대로 쓴다. 해금과 보유·배치는 다르다.

C01 경보는 L20·28·38·43·50·60·70·80·90·100·105·110 승리 뒤 순차 발생. 공병조는 L22 승리 뒤, 저격조·중화기조·의무조·정찰조는 각각 2·4·5·6차 방어 성공 뒤(실패한 경우 다음 경보 때 따라잡음). 경보 중에는 `raidBlocks`가 아직 깨지 않은 레벨의 출격을 막고 방어 준비를 연다. 깬 레벨과 무한모드는 나갈 수 있다. 직접 막기든 자동 방어든 지면 마지막 실패 하나(`raidFall`)를 적고 고르게 한다. 재도전은 준비 화면부터 다시 하며 잃는 것이 없다. 피해 감수(`accept-loss`)는 `lossFolk`만큼 주민이 끌려가고 보상 없이 그 밤을 `'lost'`로 끝낸다. 끌려간 주민(`goneFolk`)은 `rescueCost`를 내면(`rescue-folk`) 또는 다음 밤을 막으면 돌아온다. 수치는 `LOSS`에 있다. 방어전 대장은 `guardLead`가 정한다. 막은 밤의 설계도는 직접 막기와 자동 방어가 같게 준다(`drawBlueprint`). 자동 방어는 코인·부품·새 주민이 직접보다 적다(`sideReward`).

수비대는 마을과 함께 자란다. 병력은 주민의 10%(`guardN`), 장비는 시설 단계 합 2마다 1단계(`guardGear`), 함께 나가는 분대 수는 상한 단계(`unitSlots`)다. 자리가 늘면 그때 한 번, 늘어난 만큼만 대기하던 분대가 들어간다(`fillNewSlots`). 플레이어가 대기로 돌린 분대는 그대로 둔다. 따로 사지 않고 저장하지도 않는다. 주민 수와 수비대 병력은 마을 첫 화면과 마을 방어 화면에 늘 보인다. 분대는 합류할 때 1등급이고, 시설과 분대의 다음 단계 값은 표 하나(`DEF.cost`)를 쓴다. 밤마다의 기준 수비대와 적의 세기는 `raidtable.js` 한 곳에 있고, 자동 방어의 막을 확률도 그 수비대에서 센다.

2장의 밤은 보통 적 하나를 약한 무리 좀비 여럿으로 나눠 보낸다(`raidtable.js` `crowd`, `defense.js` `spreadBodies`). 체력의 합은 그대로이고 정예 · 거구 · 독침은 나누지 않는다.

직접 방어에서 부대에 닿지 않고 방어선을 넘은 적은 `crossLine`이 한 번씩 돌파로 세고, `breachLimit`에 이르면 병력이 남아도 진다. 부딪친 적·홀린 주민·보스가 부른 것은 세지 않는다. 전투 화면 위에 '돌파 n/한도'로 보인다.

공병조와 정찰조의 장비는 `raid-session.js`가 마을 시설 뒤에 이번 판만 쓰는 시설(`squad-wall` · `squad-flare-1~3`)로 놓는다. 바리케이드는 마을 것이든 공병조 것이든 길을 가로막아 걷는 적을 세우고(`facilities.js` `roadWalls` · `tearWall`, 적의 멈춤은 `foes.js` `moveFoes`), 공병조 것만 `rebuild` 초 뒤 다시 선다(`facilities.js` `restoreTick`). 화면은 `screen.crewGear`와 `crew*` 사건으로, 결과는 `raidContributionGroups`가 실제 아군 피해를 본대·대장/동료·지원분대·시설 네 그룹으로 합산하고, `crewResultStats`와 시설 기록을 펼쳐 읽는다. 회복·복귀·내구도·작동은 피해와 별도로 보여 주며 자동 방어에는 실제 직접 피해가 없다. 바리케이드 기여는 병력 흡수 수가 아닌 소모된 내구도로 표시하며, 내구도의 소수점 누적은 0~1 미만으로 유지해 엔진 체크포인트 복원에서도 일치시킨다.

직접 방어에서는 밤 행렬에 홀린 주민이 적 사이에 섞여 걸어온다(<!--fact:raid.folk-->4무리, 한 무리는 시작 병력의 10%(2명 이상)<!--/fact-->). 부대가 그쪽에 서 있으면 합류하고, 지나치면 마을로 들어간다. 놓쳐도 손해가 없고 표적도 아니다. 막으면 그날 걸어온 주민 모두가 새 주민이 된다(`raidFolk`, 자동 방어는 70%). 차례는 `planFolk`, 합류는 `folkRunner`가 정한다. 감시탑·기관총탑·박격포의 공격력은 시작 병력에 비례한다(`perTroop`). 수비대는 원정대와 별도다. 방향은 [방어전 개편](../../../../defense-remaster/RESCUE-JOIN.md)이 정한다.

방어 대장 고정 Lv3 기준, 쪽지는 시설 공격 ×1.40 및 출격 시 시설 내구도 ×1.50(명시 내구도가 있는 공병 목책 제외), 5초 스킬 동안 시설 공격 추가 ×1.95다. 자체 병력 피해 감소는 추가하지 않았다. 짤랑은 주민 무리를 맞이해 얻는 전투 병력 ×1.35, 스킬 증원 ×1.55다. 주민의 마을 합류 인원이나 정산 보상은 바뀌지 않는다. 당시 시설 자체 공격력·해금·비용은 변화 없었다. 현행 직접 공격 시설은 시작 병력당 감시탑 1.5, 기관총탑 0.04, 박격포 0.24, 각 바닥값 4/1/12와 단계별 +10%를 적용한다. 공격 시설 피해는 낮췄고 시설 내구도·지원 효과·해금·비용·자동 방어 점수는 유지한다.

직접 방어에서 보스 등장 시 살아 있는 이전 적은 사라지지 않고 계속 싸운다. 보스의 등장 시각, 적의 체력·정상 공격·처치와 돌파 규칙은 그대로다. 보스 등장을 이유로 처치 수를 추가하거나 적을 없애지 않는다.

## 원본

- [assets/defense.js](../../../../../assets/defense.js)
- [assets/guard.js](../../../../../assets/guard.js)
- [assets/raidtable.js](../../../../../assets/raidtable.js)
- [assets/raidview.js](../../../../../assets/raidview.js)
- [assets/domain/defense.js](../../../../../assets/domain/defense.js)
- [assets/battle/raid-session.js](../../../../../assets/battle/raid-session.js)
- [assets/catalog/battle-allies.js](../../../../../assets/catalog/battle-allies.js)
- [assets/battle/facilities.js](../../../../../assets/battle/facilities.js)

## 관련 객체

[마을 홈](village-home.md) · [전투 실행](battle-runtime.md) · [facilities/barricade](../facilities/barricade.md) · [facilities/tower](../facilities/tower.md) · [facilities/lamp](../facilities/lamp.md) · [facilities/bell](../facilities/bell.md) · [facilities/magazine](../facilities/magazine.md) · [facilities/infirmary](../facilities/infirmary.md) · [facilities/mg_tower](../facilities/mg_tower.md) · [facilities/mortar](../facilities/mortar.md)

[시스템 조회](index.md) · [객체 조회](../../objects-index.md)
