# BT-SPRITE-SPEC — 전투 스프라이트 제작 규격 (BT-S01~03)

- 작업: BT-S01(현행 소비 규격) · BT-S02(최종 제작 규격) · BT-S03(표준 스프라이트 실물). 계획: [BT-COMBAT-PRODUCT-PLAN §4](BT-COMBAT-PRODUCT-PLAN.md#4-bt-s--전투-스프라이트-표준-선행-및-비주얼-완성-2026-12-15-kst)
- 기준 main `4e62c7a6f54beb9e3f9e35952ac08f7c6ff2ba82`(#435 머지)
- BT-S03b(2026-12-16, 기준 main `dc1092b5`, #458 머지): 1회차 115판에 실제로 그려지는 나머지 시트(왕관 2·작은 효과 5)와 중간보스 가상 표준을 더했다. 빠진 시트와 사유는 §6.
- 이 문서는 [ART-TECH-SPEC](../base-remaster/ART-TECH-SPEC.md)(HD2·알파·성능)과 [ART-DELIVERY.json](../../art-concepts/ART-DELIVERY.json)(납품·승인·binding 유일 SSOT)을 **대체하지 않는다.** 전투 동작형 시트를 어떻게 그려 납품하는지(프레임·자세·접지·총구)만 정한다.
- 수치 표(부록 A, §4 표)는 실행 코드에서 도구가 뽑는다. 손으로 고치지 않는다: `node squad/tools/bt-sprite.mjs`(갱신) · `--check`(어긋나면 exit 1, 단위 시험이 부른다).
- 표준 시트 실물: [`art-concepts/battle/sprite-standard/`](../../art-concepts/battle/sprite-standard/README.md) — 역할 `STANDARD_REFERENCE`(검수 기준 그림). 제품 아트·승인 binding이 아니며 READY/APPROVED_ASSET로 올리지 않는다.
- 검수 화면: Test Lab `testlab/sprites.html`(표준 목록·전 프레임·정속/저속 재생·칸/접지/총구/관절·예전/지금 비교) · 전투 탭 「표준 스프라이트」(`?std=1`, 실제 전투에 표준을 겹쳐 그림).

## 1. BT-S01 — 현행 소비 규격 요약

전수 표는 부록 A(A~G). 요약:

| 항목 | 현행(엔진이 실제로 쓰는 값) | 출처 |
|---|---|---|
| 화면·논리 해상도 | 논리 버퍼 약 195×422(390×844에서 pixelScale 2 = HD2). 저사양은 pixelScale 1 → 예전 도트 그대로 | render.js `resizeSurface`, atlas `setDensity` |
| 카메라 | 분대 깊이에서 내려다보는 각 30.2°(390×844), 25.6°(360×640), 23.5°(1280×800). 원근 투영, 멀수록 작게(LOD 단계 1/0.75/0.5/0.33) | render.js `lensOpt`, art.js 시트 `lod` |
| 방향 | 아군(분대·특수병·영웅)은 **뒷모습**으로 화면 위로 전진. 적·포로·보스는 **앞모습**으로 화면 아래로 다가옴. 좌우 반전 그림 없음 | render.js `drawMember/drawSpecial/drawHero/drawFoe/drawBoss` |
| 칸·rect | 논리 칸 = 외곽선 전 그림 크기. 굽기에서 외곽선 1px씩 더함. HD 원본 rect = s × (칸 + 2), s = 2(보스·거구는 s = 1) | atlas `hdSheetSource`, battle-hd intake |
| 접지점 | 발끝 아래 가운데 한 점에 찍는다(atlas `draw`). 예전 도트는 칸 맨 아래 줄, HD 원본은 납품 anchor [x, y] | atlas `draw` |
| 프레임 순서 | render.js `FRAMES` 묶음이 동작 → 프레임 번호를 정한다(부록 A-A). 예: 분대 걷기 0-3 · 대기 4-5, 보스 걷기 0-3 · 내려찍기 준비 4 · 내려찍기 5 · 포효 6-7 · 쿵쿵 8-9 · 죽음 10 | render.js `FRAMES` |
| fps | 분대 걷기 기준 10/10/8/8(주행 속도 연동 0.65~1.35배) · 대기 2/2/2/3(TIER), 특수병 10, 영웅 발 9fps + 2박 4fps, 좀비 7(달리기 12, 거구 5), 보스 4(격노 5), 포로 4, 톱날 30, 드럼통 2.5. 굴러오는 통은 **시간이 아니라 굴러온 거리**로, 지뢰는 **상태**로 고른다 | 부록 A-C(코드 문자열을 `--check`가 감시) |
| 상태 전환 | 로켓 발사 0.12초씩 6→7→걷기, 화염병 0.1/0.12초 6→7, 독침 예고 쏘기 0.35초 전 tell 0→1→2, 좀비 달려듦 4→5(거구 1번 하나), 피격 = 흰빛 변형(`white`) + 흔들기(코드), 적 죽음 = 터짐 입자(코드), 보스 죽음 = 10번 | 부록 A-C |
| 총구 | 분대 4계층만 프레임마다 총구 칸(art.js `muzzles`, 논리 칸 좌표)을 쓴다. 다른 시트의 `.muzzle` 한 점은 저장만 되고 쓰이지 않는다 | render.js `drawMember` |
| 시트가 아닌 그림 | 탄환·궤적(선·점), 상자·철창·문·벽(칸·선), 배경(HD_ENV + ground.js), 숫자·아이콘·패널(화면 고정) | 부록 A-F |

움직이는 시트 108개(부록 A-D), 한 장짜리 68개(A-E). 영웅 얼굴(face_*, 평소·외침 2칸)과 펫(pet_*)·작은 입자(heart·plus·glint·dust 등)·왕관 겹침·대포 정예 6칸·행진 보스 17칸은 §6 「이번 표준 시트가 없는 것」에 사유를 적었다.

## 2. 지금 HD 원본과 예전 도트의 차이(품질이 떨어진 이유, 수치)

부록 A-G 표가 근거다(그림을 보지 않고 프레임 픽셀 통계만 셈).

- **걷기 박이 없어졌다.** 예전 도트 걷기는 0·2번이 두 발 접지, 1번 왼발·3번 오른발이 들리고(바닥 줄 `LR ·R LR L·`), 들린 박에 몸이 1px 올라간다(맨 위 줄 1/0/1/0). 지금 HD 원본은 걷는 인간형 10개(soldier·sq10·sq100·rocket·flame·hero·grunt·runner·brute·boss) 중 7개가 네 프레임 모두 두 발이 바닥에 닿아 있고(`LR LR LR LR`), 맨 위 줄이 거의 일정하다(예: soldier 2/2/2/2, sq100 20/20/20/20). 화면에서는 다리를 벌린 채 좌우로 흔들며 미끄러지는 모양이 된다(BV-D08 관찰과 일치).
- **영웅·보스는 한쪽 발로만 서 있다.** hero_mungchi `L· L· L· L·`, boss `L· L· ·R ·R` — 걷기 네 박이 아니라 두 자세를 되풀이한다.
- **원인 가설(코드로 확인한 것, 인과는 아직 확정 아님):** #425 `battle-hd.mjs deriveSheet`는 생성 그림을 가로로 똑같이 나누고 알파 합집합으로 잘라 바닥 가운데를 anchor로 잡는다. 프레임마다 자세가 맞는지, 어느 박인지 보지 않는다. sq100의 위쪽 빈 줄 20px도 합집합 자르기 흔적으로 보인다. 위 수치는 바닥 줄 알파 통계라서, 실제 접지·프레임 문제의 원인은 원본과 파생 시트를 맞대어 본 뒤(S04) 확정한다.
- **분대 100은 표현 자체가 바뀐다.** 지금 소비 중인 sq100(예전 도트·현재 HD)은 두 다리로 걷는 중화기병 모양이고 위 걷기 통계에 들어간다. 사용자가 채택한 AP2 대표 디자인은 「100 기계화보병 = 올리브 6륜 장갑차」(ART-PIPELINE AP2)다. 그래서 표준은 sq100을 6륜 장갑차로 그리고, 현행 소비(6칸·20×20·fps·총구)만 그대로 지킨다. 전차(sq1000)와는 별도 표준이다(궤도 ↔ 바퀴).
- 표준(BT-S03)은 같은 통계로 예전 박을 지킨다: 후면 소총수 `L· ·R ·R L·`(1번 왼발·3번 오른발 들림 — 앞뒤 보폭이라 접지 박에서 뒷발이 원근상 1줄 아래), 맨 위 줄 3/1/3/1(들린 박에 1 논리 px 올라감).

## 3. BT-S02 — 최종 제작 규격

### 3.1 바꾸지 않는 것

프레임 수 · 프레임 번호의 뜻(`FRAMES`) · fps와 프레임 고르는 코드 · 논리 칸 크기 · s(보스·거구 1, 나머지 2) · HD rect = s × (칸 + 2) · 좌우 반전 없음 · 피격 흰빛·터짐 같은 코드 연출 · 판정·조작·밸런스·저장·정산. 현행 프레임 수와 속도는 지금 화면에서 잘 작동하므로(사용자 확인) 늘리지 않는다. 8프레임 같은 숫자 기준도 두지 않는다.

### 3.2 카메라·방향

- 투영: 위에서 **30°** 내려다보는 정사영으로 그린다(390×844 분대 깊이 30.2°의 반올림. 다른 화면비는 23~26°라 30°면 조금 더 위에서 본 그림이 되지만 칸 크기에서 1px 안쪽 차이).
- 아군은 뒷모습(화면 위가 진행 방향), 적·포로·보스는 앞모습. 좌우 반전으로 만들지 않는다 — 왼손·오른손 장비가 바뀐다.
- 깊이: 진행 방향 앞으로 나간 발은 뒷모습에서 **화면 위**, 앞모습에서 **화면 아래**로 보인다(30° 투영으로 보폭 × sin30°).

### 3.3 칸·rect·anchor·접지 들림

- 프레임 rect = s × (논리 칸 + 2). 칸보다 크거나 작게 그리지 않는다(넘치면 납품 검수에서 떨어진다).
- anchor = [rect 가로 가운데, rect 높이 − 들림] — 시트 안 모든 프레임에 **같은 값**. 들림(lift) = 지면 기준점(골반 바로 아래 바닥) 아래로 내려오는 발끝 깊이. 원근 때문에 뒤(앞모습에서는 앞)로 나간 발이 기준점보다 조금 아래에 찍힌다. §4 표의 「접지 들림」이 표준값이다.
- 프레임마다 anchor를 다르게 주거나 알파 합집합 바닥으로 자동 계산하지 않는다(그러면 발이 프레임마다 위아래로 튄다). `battle-hd.mjs --propose`가 찍어 주는 anchor는 합집합 바닥이라 초안일 뿐이다 — 납품 행에는 표준 manifest의 anchor를 그대로 쓴다.
- 위 여백: 칸 위쪽에 빈 줄을 남기지 않는다(머리·무기 끝이 칸 위 1~2 논리 px 안).

### 3.4 프레임 순서·동작·fps

§4 표(manifest에서 생성)가 시트별 정답이다. 계열별 뜻:

| 계열 | 프레임(번호 뜻) | 규칙 |
|---|---|---|
| 후면 소총수(분대 1·10, 의무병·저격수) | 0 접지-오른발 앞 · 1 지나감-왼발 들림 · 2 접지-왼발 앞 · 3 지나감-오른발 들림 · 4 대기 위 · 5 대기 아래 | 걷기 4박(§3.5), 총구 매 프레임 |
| 후면 바퀴 차량(분대 100 기계화보병 = 6륜 장갑차) | 0-3 바퀴 홈 무늬가 1/4씩 돎(같은 쪽 세 바퀴가 같은 위상) · 1·3번 차체 1px 올라감(바퀴는 땅에 그대로) · 4 대기 · 5 대기(엔진 떨림 1px) | 현행 6칸·20×20·fps 8/2·총구(오른쪽 위) 그대로. 발이 없으니 들림 0, 바퀴 맨 아래가 접지선 |
| 후면 차량(분대 1000 전차) | 0-3 궤도 무늬 한 칸씩 이동 · 1·3번 차체 1px 올라감 · 4-5 대기(차체 숨) | 바퀴·궤도 무늬가 한 방향으로 흘러야 한다(앞뒤로 왔다 갔다 금지) |
| 후면 특수(로켓) | 0-5 소총수와 같은 걷기·대기 · 6 발사 버팀(뒤로 후폭풍) · 7 반동 | 발사 0.12초씩 6→7→걷기 0 |
| 후면 특수(화염병) | 0-5 걷기·대기 · 6 던지기 준비(팔 뒤로) · 7 던짐(팔 앞으로) | 0.1/0.12초 |
| 후면 영웅 | 0-3·4-7 걷기 두 벌(목도리·망토가 다른 박) · 8-9 대기 · 10 쓰러짐(앉음) · 11-12 스킬(들기·내지르기) · 13 뒤돌아봄 · 14 뒤돌아봄 눈 깜박 | 발 9fps, 두 벌은 4fps로 번갈아 |
| 정면 포로 | 0-1 손 흔들기(왼손·오른손) · 2 풀 죽음 | 4fps |
| 정면 좀비(보통·정예) | 0-3 걷기 4박(정면 이름 §3.5) · 4 달려들기 웅크림 · 5 도약 | 대기는 0·2번을 다시 씀 |
| 정면 고속(러너) | 보통 좀비와 같은 칸, 상체 앞으로 22° 숙임, 팔 크게 흔듦 | 12fps |
| 정면 원거리 예고(침 좀비) | 0-1 대기 · 2 몸 젖힘 · 3 볼 부풂 · 4 뱉음(독 덩어리 효과점) | 쏘기 0.35초 전부터 2→3→4 |
| 정면 대형(거구) | 0-3 걷기(1번 팔 들어 달려들기 겸용) | 5fps, 달려들기 = 1번 |
| 정면 보스 | 0-3 걷기 · 4 내려찍기 준비 · 5 내려찍기 · 6-7 포효 · 8-9 쿵쿵(발 들기·내리기) · 10 죽음(주저앉음) | 4fps(격노 5) |
| 정면 중간보스(1회차 `bboss:mid-*` 6종) | 보스와 같은 11칸·같은 뜻. 몸은 거구 비례, 칸 88×85(보스 108×104의 5.2/6.4 — 화면 키 5.2 대 6.4로 보스보다 한 단 작다), s = 1 | 제품 시트가 아직 없다. 지금 엔진은 거구 시트 0-3(걷기)·그 밖 1번으로 임시로 그린다(부록 A-C '중간보스(임시)'). 시트가 생기면 보스와 같은 프레임 선택을 받는다(§7-3) |
| 왕관(정예 `crown_elite`·대왕 `crown_king`) | 0 바로 · 1 비뚤어짐(줄마다 위는 오른쪽·아래는 왼쪽으로 민 모양, 돌리지 않는다) | 엔진 `BOSS_CROWN[보스 시트][보스 프레임] = [dx, dy, 왕관 프레임]`이 자세마다 자리·프레임을 고른다. 접지점 = 테 아래 가운데. 정예 깃털·보석 색은 지역 alts가 바꾼다(팔레트 p·P·q만 쓴다) |
| 깃발(분대 200명 이상) | 0-1 천 물결 두 위상, 왼쪽 깃대 | 3fps(깃발마다 위상 0.5), 접지점 = 깃대 밑 |
| 오브젝트 회전(톱날) | 0-3 이 8개가 한 프레임에 11.25°씩 | 30fps |
| 오브젝트 상태(드럼통·지뢰) | 0 켜짐 · 1 꺼짐 | 드럼통 2.5fps 깜박, 지뢰는 상태로 |
| 오브젝트 구름(굴러오는 통) | 0-3 띠 무늬 한 칸씩 | 굴러온 거리 0.1m마다 |
| VFX(섬광·불꽃·연기·폭발·동전·하트·별·반짝임·먼지) | 시트 프레임 순서 그대로, 커지거나 퍼지는 방향으로. 하트·먼지는 0번만, 별은 1번만 입자로 쓴다(FR.one·FR.star) — 두 칸 다 같은 그림의 큰·작은 판 | fx 묶음 fps, 입자는 엔진이 색을 입힌다 |

### 3.5 걷기 4박(BV-D08)

- 0 접지(오른발 앞 디딤, 왼발 뒤에서 밈) → 1 지나감(왼발 들어 앞으로 가져옴, 몸 +1 논리 px) → 2 접지(왼발 앞) → 3 지나감(오른발 들림, 몸 +1). 예전 도트와 같이 **1번에서 화면 왼쪽 발**, 3번에서 화면 오른쪽 발이 들린다.
- 정면(적·보스)은 이름이 0 접지-왼발 앞 · 1 지나감-오른발 들림 · 2 접지-오른발 앞 · 3 지나감-왼발 들림이다. 캐릭터의 오른발이 화면 왼쪽이라, 화면에서는 후면과 같이 1번에 화면 왼쪽 발이 들린다.
- 팔은 반대쪽 다리와 함께 나간다(오른발 앞 = 왼팔 앞). 총을 든 분대는 두 손이 총에 붙어 흔들지 않는다.
- 다리는 **앞뒤로** 엇갈린다. 발끝 가로 위치는 엉덩이 폭 안(좌우로 벌려 흔들지 않음). 무릎이 굽고 펴지며, 팔은 반대쪽 다리와 함께 앞뒤로, 몸통은 지나감 박에 살짝 올라간다.
- 모든 프레임에서 한 발 이상이 접지선에 닿는다(공중 부유 금지). 도약(정면 좀비 5번)과 쿵쿵 들기(보스 8번)만 예외.

### 3.6 총구·효과점

- 총구는 분대 4계층(soldier·sq10·sq100·sq1000)만 엔진이 쓴다: 프레임마다 art.js `muzzles`의 논리 칸. 표준은 총·포신 끝을 그 칸 위에 정확히 둔다(manifest `muzzle` = 시트 HD px). 총구 칸은 비어 있으면 안 된다.
- 다른 시트(로켓 후폭풍, 침 덩어리, 영웅 스킬 손끝)는 manifest/검수판에 효과점으로만 표시한다. 엔진은 지금 이 점을 읽지 않는다(바꾸지 않음).

### 3.7 관절·뼈대

인간형은 17개 관절(머리·목·골반·엉덩이/무릎/발목/발끝 좌우·어깨/팔꿈치/손 좌우)을 프레임마다 manifest `joints`(rect 안 HD px)에 기록하고 검수판에 그린다(파랑 = 왼쪽, 주황 = 오른쪽). 아티스트는 이 뼈대 위에 캐릭터를 입힌다.

### 3.8 색·알파·외곽선

- 알파는 0 또는 255만(반투명 금지). 외곽선은 굽기가 1 HD px 더하므로 원본에 따로 그리지 않아도 된다.
- 표준은 시트 팔레트 색만 쓰고, 왼쪽·오른쪽 팔다리를 다른 두 톤으로 칠해 어느 다리가 앞인지 보이게 했다. 이 두 톤은 참조판을 읽기 쉽게 하려는 것이지 캐릭터 채색 규칙이 아니다. 표준의 색 전체가 그렇다(장갑차 표준은 부대 회색조이고, 채택 디자인의 올리브를 대신하지 않는다).

### 3.9 납품 방법

1. 표준 시트(`sprite-standard/<sheet>.png` + 검수판)를 밑그림으로, 같은 rect·같은 anchor·같은 프레임 순서로 캐릭터를 그린다.
2. 납품 행(ART-DELIVERY)에 **명시 rect와 표준 anchor**를 적는다. `deriveSheet`(균등 분할·합집합 자르기)로 만들지 않는다.
3. `node squad/tools/battle-hd.mjs`가 기존 intake 검수(프레임 수·rect 크기·rect가 그림 안·anchor 정수·알파 0/255·빈 프레임 없음)를 그대로 한다.
4. Test Lab `sprites.html`에서 표준과 나란히, 전투 탭에서 실제 크기로 확인한다.

### 3.10 정적 그림·코드 그림

한 장짜리 시트(부록 A-E)는 지금 칸·HD rect 규격만 따른다 — 모션을 더하지 않는다. 상자·철창·문·벽·탄환 궤적·배경·UI는 코드 그림이라 스프라이트 표준 대상이 아니다(부록 A-F).

## 4. BT-S03 — 표준 시트 목록

파일: 시트마다 `<sheet>.png`(투명, 제품과 같은 HD rect) · `<sheet>.svg`(벡터 원본) · `<sheet>.board.svg/.png`(칸·접지선·anchor·총구·뼈대·프레임 이름) + `manifest.json`(sha256 포함). 「대신하는 제품 시트」는 프레임 묶음과 칸 크기가 같아 이 표준을 그대로 밑그림으로 쓰는 시트다(도구가 계산).

<!-- BT-SPRITE:STD:BEGIN — 생성 블록. 손대지 말 것: node squad/tools/bt-sprite.mjs -->
| 표준 시트 | 계열 | 방향 | 대신하는 제품 시트 | s | 칸(논리 px, 첫 프레임) | 접지 들림(HD px) | 프레임 순서(번호 의미) | 동작 묶음·fps | 총구 |
|---|---|---|---|---|---|---|---|---|---|
| soldier | rear-humanoid-rifle | rear | medic, sniper, soldier | 2 | 12×12 | 1 | 0 walk_contactR · 1 walk_passL · 2 walk_contactL · 3 walk_passR · 4 idle_up · 5 idle_down | tier.walk [0,1,2,3] 10fps<br>tier.idle [4,5] 2fps | 있음 |
| sq10 | rear-humanoid-rifle | rear | sq10 | 2 | 16×16 | 1 | 0 walk_contactR · 1 walk_passL · 2 walk_contactL · 3 walk_passR · 4 idle_up · 5 idle_down | tier.walk [0,1,2,3] 10fps<br>tier.idle [4,5] 2fps | 있음 |
| sq100 | rear-vehicle-wheeled | rear | sq100 | 2 | 20×20 | 0 | 0 wheel_0 · 1 wheel_1 · 2 wheel_2 · 3 wheel_3 · 4 idle_0 · 5 idle_1 | tier.walk [0,1,2,3] 8fps<br>tier.idle [4,5] 2fps | 있음 |
| sq1000 | rear-vehicle | rear | sq1000 | 2 | 28×20 | 0 | 0 tread_0 · 1 tread_1 · 2 tread_2 · 3 tread_3 · 4 idle_0 · 5 idle_1 | tier.walk [0,1,2,3] 8fps<br>tier.idle [4,5] 3fps | 있음 |
| rocket | rear-humanoid-special-fire | rear | rocket | 2 | 12×13 외 | 2 | 0 walk_contactR · 1 walk_passL · 2 walk_contactL · 3 walk_passR · 4 idle_up · 5 idle_down · 6 fire_brace · 7 fire_recoil | special.walk [0,1,2,3] 10fps<br>special.idle [4,5] 2fps<br>special.hit [4] 상태로 고름<br>rocket.fire [6,7] 9fps |  |
| flame | rear-humanoid-special-throw | rear | flame | 2 | 12×13 외 | 2 | 0 walk_contactR · 1 walk_passL · 2 walk_contactL · 3 walk_passR · 4 idle_up · 5 idle_down · 6 throw_windup · 7 throw_release | special.walk [0,1,2,3] 10fps<br>special.idle [4,5] 2fps<br>special.hit [4] 상태로 고름<br>flame.throw [6,7] 9fps |  |
| hero_mungchi | rear-hero | rear | hero_bori, hero_cat, hero_fox 외 6 | 2 | 16×20 외 | 2 | 0 walkA_contactR · 1 walkA_passL · 2 walkA_contactL · 3 walkA_passR · 4 walkB_contactR · 5 walkB_passL · 6 walkB_contactL · 7 walkB_passR · 8 idle_up · 9 idle_down · 10 ko_sit · 11 cast_raise · 12 cast_thrust · 13 look · 14 look_blink | hero.walk [0,1,2,3,4,5,6,7] 9fps<br>hero.idle [8,9] 2fps<br>hero.ko [10] 상태로 고름<br>hero.cast [11,12] 상태로 고름<br>hero.look [13] 상태로 고름<br>hero.blink [14] 상태로 고름 |  |
| captive_medic | front-captive | front | captive_flame, captive_medic, captive_rocket 외 1 | 2 | 12×13 | 2 | 0 wave_left · 1 wave_right · 2 sad | captive.wave [0,1] 4fps<br>captive.sad [2] 상태로 고름 |  |
| grunt | front-humanoid-walk | front | bt_foe_bomb, bt_foe_firez, bt_foe_healer 외 14 | 2 | 12×13 | 3 | 0 walk_contactL · 1 walk_passR · 2 walk_contactR · 3 walk_passL · 4 lunge_crouch · 5 lunge_leap | foe.walk [0,1,2,3] 7fps<br>foe.idle [0,2] 상태로 고름<br>foe.lunge [4,5] 12fps |  |
| runner | front-humanoid-fast | front | runner, runner_city, runner_forest 외 3 | 2 | 12×13 | 4 | 0 walk_contactL · 1 walk_passR · 2 walk_contactR · 3 walk_passL · 4 lunge_crouch · 5 lunge_leap | foe.walk [0,1,2,3] 12fps<br>foe.idle [0,2] 상태로 고름<br>foe.lunge [4,5] 12fps |  |
| spit | front-ranged-tell | front | spit, spit_city, spit_forest 외 3 | 2 | 12×13 | 2 | 0 idle_up · 1 idle_down · 2 tell_lean · 3 tell_puff · 4 tell_spit | spit.idle [0,1] 3fps<br>spit.tell [2,3,4] 상태로 고름 |  |
| brute | front-large | front | brute, brute_city, brute_forest 외 3 | 1 | 28×31 | 3 | 0 walk_contactL · 1 walk_passR_armsUp · 2 walk_contactR · 3 walk_passL | brute.walk [0,1,2,3] 5fps<br>brute.lunge [1] 상태로 고름 |  |
| boss | front-boss | front | boss, boss_city, boss_city_night 외 9 | 1 | 108×104 | 13 | 0 walk_contactL · 1 walk_passR · 2 walk_contactR · 3 walk_passL · 4 windup · 5 slam · 6 roar_0 · 7 roar_1 · 8 stomp_up · 9 stomp_down · 10 dead | boss.walk [0,1,2,3] 4fps<br>boss.windup [4] 상태로 고름<br>boss.slam [5] 상태로 고름<br>boss.roar [6,7] 8fps<br>boss.stomp [8,9] 6fps<br>boss.dead [10] 상태로 고름 |  |
| midboss | front-midboss | front |  | 1 | 88×85 | 11 | 0 walk_contactL · 1 walk_passR · 2 walk_contactR · 3 walk_passL · 4 windup · 5 slam · 6 roar_0 · 7 roar_1 · 8 stomp_up · 9 stomp_down · 10 dead | boss.walk [0,1,2,3] 4fps<br>boss.windup [4] 상태로 고름<br>boss.slam [5] 상태로 고름<br>boss.roar [6,7] 8fps<br>boss.stomp [8,9] 6fps<br>boss.dead [10] 상태로 고름 |  |
| crown_elite | crown | flat | crown_elite | 2 | 24×14 | 0 | 0 upright · 1 tilted | frames [0,1] 상태로 고름 |  |
| crown_king | crown | flat | crown_king | 2 | 24×14 | 0 | 0 upright · 1 tilted | frames [0,1] 상태로 고름 |  |
| heart | vfx | flat | heart | 2 | 5×5 외 | 0 | 0 big · 1 small | one.f [0] 상태로 고름 |  |
| star | vfx | flat | star | 2 | 5×4 외 | 0 | 0 five · 1 four | star.f [1] 상태로 고름 |  |
| glint | vfx | flat | glint | 2 | 5×5 | 0 | 0 plus · 1 cross | fx2.f [0,1] 12fps |  |
| dust | vfx | flat | dust | 2 | 4×2 | 0 | 0 mound · 1 spread | one.f [0] 상태로 고름 |  |
| flag | vfx | flat | flag | 2 | 8×14 | 0 | 0 wave_a · 1 wave_b | fx2.f [0,1] 3fps |  |
| saw | object-rotate | flat | saw | 2 | 17×17 | 0 | 0 rot_0 · 1 rot_1 · 2 rot_2 · 3 rot_3 | fx4.f [0,1,2,3] 30fps |  |
| drum | object-state | flat | drum | 2 | 13×15 | 0 | 0 lit_on · 1 lit_off | drum.lit [0,1] 2.5fps |  |
| drumRoll | object-roll | flat | drumRoll | 2 | 13×9 | 0 | 0 roll_0 · 1 roll_1 · 2 roll_2 · 3 roll_3 | frames [0,1,2,3] 상태로 고름 |  |
| landmine | object-state | flat | landmine | 2 | 11×5 | 0 | 0 lit_on · 1 lit_off | frames [0,1] 상태로 고름 |  |
| flash | vfx | flat | flash | 2 | 3×3 외 | 0 | 0 small · 1 big | fx2.f [0,1] 12fps |  |
| spark | vfx | flat | spark | 2 | 3×3 외 | 0 | 0 small · 1 big | fx2.f [0,1] 12fps |  |
| puff | vfx | flat | puff | 2 | 20×20 | 0 | 0 0 · 1 1 · 2 2 · 3 3 | fx4.f [0,1,2,3] 12fps |  |
| boomfx | vfx | flat | boomfx | 2 | 16×16 외 | 0 | 0 flash · 1 fireball | fx2.f [0,1] 12fps |  |
| coin | vfx | flat | coin | 2 | 4×4 외 | 0 | 0 face · 1 turn_a · 2 edge · 3 turn_b | fx4.f [0,1,2,3] 10fps |  |
| smoke | vfx | flat | smoke | 2 | 3×3 외 | 0 | 0 small · 1 big | fx2.f [0,1] 12fps |  |
<!-- BT-SPRITE:STD:END -->

## 5. 엔진 변경과 사유

- `assets/render.js createRenderer(cvs, opt)`: `opt.hdSource`를 받으면 그 HD 원본을 쓴다. 넘기지 않으면 지금과 같이 `createHDSource(...)`. 제품 코드는 넘기지 않으므로 동작이 같다. 사유: 표준을 **실제 전투 렌더러**로 재생하려면 HD 원본을 바꿔 끼울 자리가 필요하다(Test Lab `?std=1`만 사용).
- 그 밖의 엔진(판정·프레임 선택·fps·atlas·battle-hd) 변경 없음. 제품 버전 불변(제품 동작 변경 없음).

## 6. 이번 표준 시트가 없는 것(사유)

기준: 지금 제품(1회차 115판, `campaign-view.js`가 넘기는 이벤트만 그림)에서 실제로 그려지는가. 2회차(엔딩 뒤)는 지금 범위 밖이다(#454 계획).

| 대상 | 사유 | 다음 |
|---|---|---|
| 펫 `pet_*` | `PET_ART`·`PET_SHEETS`는 art.js만 가져다 쓰고, 전투·화면 어디에서도 그리지 않는다 | 펫을 다시 넣을 때 |
| 영웅 얼굴 도트 `face_*` | 그린 초상(`PORTRAITS_SRC`)이 대신 그려진다. 도트는 초상을 못 읽을 때의 예비뿐이다 | 칸 규격만(부록 A-D) |
| 회복 십자 `plus` · 로켓탄 `rocketShot` · 화염병 `bottle` · 파편 `shard` | 그리는 이벤트(heal·rocket·flame·slam)를 BT 전투가 만들지 않는다(`campaign-view.js`는 boss·bossDead·flip·gate·heroCast·kill·lose·loss·shot·spGet·spUp만). `rockets`·`spits`도 채우지 않는다. 화염병 특수병은 무한모드 전용 | 그 이벤트를 BT에 넣을 때 |
| 행진 보스 `boss_parade`(17칸) | 2회차 60판에만 나온다. `paradeFrame` 전용 순서(포즈 × 피 단계 + 쓰러짐)라 일반 보스 표준과 칸 수가 다르다 | HOLD — 2회차를 손볼 때 |
| 손수레 정예 `bt_foe_cart`(6칸) | 2회차 17판부터만 나온다(1회차 정예는 독·분열뿐). 바퀴 달린 탈것이 섞여 사람 걷기 4박을 강제하지 않는다. 사람 부분은 정면 좀비 걷기, 바퀴는 §3.4 바퀴 차량 규칙 | 칸 규격만(부록 A-D). 2회차 때 |
| 대포 정예 `bt_foe_cannon`(6칸) | 2회차 39판에만 나온다. 엔진은 침 좀비 자리에서 0-4칸만 쓴다(FR.spit) — 침 좀비 표준(5칸)이 0-4칸 밑그림이다(§4 표 spit 대상에 포함). 5번 칸은 쓰이지 않는다 | 칸 수 정리는 2회차 때 |
| 불길 `flick` | 불길 길(`level.fires`)이 2회차에만 있다(43판, 첫 판 18) | 2회차 때 |

## 7. 사용자 결정이 필요한 것

1. 표준의 접지 규칙(시트 공통 anchor + 들림)을 제품 그림 제작 기준으로 채택할지(BT-S04). 좌우 두 톤은 참조판 표시일 뿐 채택 대상이 아니다.
2. 지금 HD 원본(#425, `deriveSheet`로 만든 89행) 중 걷기 박이 없는 시트를 표준 기준으로 다시 납품받을지, 어느 계열부터인지(BT-S05).
3. 중간보스 6종 시트를 표준대로 보스 11칸 계약으로 만들지(BT-S03b 표준), 지금 엔진이 쓰는 거구 4칸만 만들지. 11칸이면 내려찍기·포효·쿵쿵 자세가 화면에 보이고, 시트를 넣을 때 render.js의 임시 줄(`mid ? (fr < 4 ? fr : 1)`)을 보스와 같이 바꾼다. 4칸이면 지금 코드 그대로 쓰되 패턴 자세는 걷기 1번으로 남는다.

## 8. 검증 상태·HOLD

- Node에서 확인: 표준 31시트(BT-S03b에서 왕관 2·작은 효과 5·중간보스 1 추가) 전부 기존 납품 검수(`battle-hd intake`) 통과, 알파 0/255, 총구 칸 채워짐, 연속 프레임 중복 없음, 걷기 4박 접지 교대, 발끝이 엉덩이 폭 안, 표준이 HD 경로(`hdSheetSource`)로 구워짐(DOM 대역), 생성물 = 파일(`--check`), render.js 프레임 선택 코드 감시.
- **실제 브라우저:** 작업 환경에는 브라우저가 없어, PR CI의 `squad-bt-sprite-preview`(Chromium, 모바일 390×844·데스크톱 1280×900)로 돌렸다. `sprites.html` 표준 전 시트 그리기·한 프레임 넘기기, 전투 `?std=0/1`(stage·foe·boss) 실행, 페이지·콘솔 오류 0 — 통과. 이것은 "깨지지 않고 그려진다"까지이고, 움직임 품질은 사람 눈 확인(S04)이 남는다. Galaxy 미확인.
- 카메라 각은 화면비마다 다르다(23.5~30.2°). 표준은 휴대폰 세로(30°) 기준.
- 버전 표기: PR을 처음 열 때 main은 `patch.js` 2.112.3 · `sw.js` squad-v2.112.4로 어긋나 있었고(이 PR 밖), 이후 main이 2.112.5로 맞췄다. 이 PR은 최신 main을 합쳤고 버전을 건드리지 않는다.

## 부록 A. 현행 소비 규격 전수(생성)

<!-- BT-SPRITE:ASIS:BEGIN — 생성 블록. 손대지 말 것: node squad/tools/bt-sprite.mjs -->
카메라 내려다보는 각(분대 깊이, render.js lensOpt): 390×844 30.2° · 360×640 25.6° · 1280×800 23.5° → 표준 PITCH 30°.

### A. 프레임 묶음(render.js FRAMES — 엔진이 시트 프레임 번호를 고르는 약속)

| 묶음 | 시트 | 동작 → 프레임 번호 |
|---|---|---|
| tier | soldier, sq10, sq100, sq1000 | walk [0,1,2,3] · idle [4,5] |
| special | 'unit'(특수병 4종) | walk [0,1,2,3] · idle [4,5] · hit [4] |
| rocket | rocket | fire [6,7] |
| flame | flame | throw [6,7] |
| flick | flick | f [0,1,2] |
| hero | 'hero'(영웅 시트 전부) | walk [0,1,2,3,4,5,6,7] · idle [8,9] · ko [10] · cast [11,12] · look [13] · blink [14] |
| captive | 'captive'(포로 시트 전부) | wave [0,1] · sad [2] |
| foe | grunt, runner, grunt_snow, grunt_city, grunt_forest, grunt_lava 외 6 | walk [0,1,2,3] · idle [0,2] · lunge [4,5] |
| brute | brute, brute_snow, brute_city, brute_forest, brute_lava, brute_park | walk [0,1,2,3] · lunge [1] |
| spit | spit, spit_snow, spit_city, spit_forest, spit_lava, spit_park | idle [0,1] · tell [2,3,4] |
| boss | boss, boss_snow, boss_city, boss_forest, boss_lava, boss_park | walk [0,1,2,3] · windup [4] · slam [5] · roar [6,7] · stomp [8,9] · dead [10] |
| fx2 | flash, spark, glint, boomfx, flag, rocketShot, smoke, bottle | f [0,1] |
| fx4 | saw, puff, coin | f [0,1,2,3] |
| one | bubble, tear, helmetBit, plus, heart, dust, riotShield | f [0] |
| drum | drum | lit [0,1] |
| star | star | f [1] |

### B. 분대 계층(render.js TIER)

| 계층 | 시트 | 칸(논리 px) | 걷기 fps | 대기 fps |
|---|---|---|---|---|
| 1 | soldier | 14×14 | 10 | 2 |
| 10 | sq10 | 18×18 | 10 | 2 |
| 100 | sq100 | 22×22 | 8 | 2 |
| 1000 | sq1000 | 30×22 | 8 | 3 |

### C. 프레임 선택 코드(render.js, --check가 문자열 그대로 있는지 본다)

| 대상 | 코드 | 뜻 |
|---|---|---|
| 분대 1·10·100·1000 걷기 | `FR.tier.walk[((runStride * T.fps + ph) \| 0) & 3]` | TIER.fps(10·10·8·8) × 주행 위상(runStride, 속도/8을 0.65~1.35로 제한)으로 0→1→2→3 |
| 분대 대기 | `FR.tier.idle[((time * T.idleFps + u.id * 0.31) \| 0) & 1]` | TIER.idleFps(2·2·2·3) |
| 분대 총구 불꽃 | `m = SHEETS[sheet].muzzles[fr]` | 프레임마다 총구 칸(art.js muzzles) 위에 불꽃 |
| 특수병 걷기 | `FR.special.walk[((time * 10 + i * 0.5) \| 0) & 3]` | 10fps |
| 로켓 발사 | `t < 0.12 ? FR.rocket.fire[0] : t < 0.24 ? FR.rocket.fire[1]` | 발사 뒤 0~0.12초 6번, 0.12~0.24초 7번, 그 뒤 걷기 0번 |
| 화염병 던짐 | `t < 0.1 ? FR.flame.throw[0] : t < 0.22 ? FR.flame.throw[1]` | 0~0.1초 6번, 0.1~0.22초 7번 |
| 영웅 걷기 | `HF.walk[(((time * 9) \| 0) & 3) + 4 * (((time * 4 + 0.5) \| 0) & 1)]` | 발은 9fps 0→3, 0~3/4~7 묶음은 4fps로 번갈아(목도리·망토 2박) |
| 좀비 걷기 속도 | `f.kind === 'runner' ? 12 : f.kind === 'brute' ? 5 : 7` | 달리기 12fps, 거구 5fps, 그 밖 7fps |
| 독침 예고 | `f.cd < 0.12 ? T[2] : f.cd < 0.23 ? T[1] : T[0]` | 쏘기 0.35초 전부터 tell 0→1→2(시트 2→3→4) |
| 좀비 달려듦 | `f.foe === 'brute' ? FR.brute.lunge[0] : FR.foe.lunge[u > 0.5 ? 1 : 0]` | 거구는 1번 하나, 그 밖은 4→5 |
| 포로 손 흔들기 | `FR.captive.wave[((time * 4 + p.id) \| 0) & 1]` | 4fps |
| 보스 걷기 | `time * 4 * (b.enraged ? 1.25 : 1)` | 4fps(격노 5fps) |
| 톱날 회전 | `atlas.draw(ctx, 'saw', ((time * 30) \| 0) & 3` | 30fps |
| 굴러오는 통 | `((Math.floor(-p.z / 0.1) % 4) + 4) % 4` | 굴러온 거리 0.1m마다 다음 프레임(시간이 아니라 거리) |
| 드럼통 깜박임 | `((time * 2.5 + p.id * 0.37) \| 0) & 1` | 2.5fps |
| 지뢰 불 | `atlas.draw(ctx, 'landmine', lit ? 0 : 1` | 켜짐 0, 꺼짐 1 |
| 중간보스(임시) | `const spriteFrame = mid ? (fr < 4 ? fr : 1)` | 제품 시트가 없어 거구 시트 0-3(걷기)·그 밖 자세는 1번으로 그린다 — 표준 midboss는 보스 11칸 계약(제품 시트가 생기면 fr 그대로) |
| 왕관 자리 | `const c = BOSS_CROWN[bs] && BOSS_CROWN[bs][fr]` | 보스 자세(fr)마다 [dx, dy, 왕관 프레임] — 0 바로, 1 비뚤어짐. 중간보스·행진 보스는 왕관 없음 |
| 깃발 | `atlas.draw(ctx, 'flag', ((time * 3 + i * 0.5) \| 0) & 1` | 3fps, 깃발마다 위상 0.5 |

참고: art.js ANIM은 문서용 fps 표다(엔진은 위 코드로 고른다). 다른 값: soldier.walk 10, soldier.idle 2, sq10.walk 10, sq10.idle 2, sq100.walk 8, sq100.idle 2, sq1000.walk 8, sq1000.idle 3, medic.walk 10, medic.idle 2, sniper.walk 10, sniper.idle 2, rocket.walk 10, rocket.idle 2, rocket.fire 9, flame.walk 10, flame.idle 2, flame.throw 9, hero.walk 9, hero.flutter 4, hero.idle 2, hero.act 6, captive.wave 4, grunt.walk 7, grunt.lunge 12, runner.walk 12, runner.lunge 12, spit.idle 3, brute.walk 5, boss.walk 4, boss.roar 8, boss.stomp 6, saw.spin 30, puff.pop 12, coin.spin 10.

### D. 움직이는 시트 전수(art.js SHEETS × FRAMES × pix/hd-sheets.js)

칸 = 외곽선 전 논리 그림 크기(외곽선 1px씩 더한 rect = 칸 + 2). HD rect = s × (칸 + 2). 총구 = art.js muzzles(논리 칸 좌표, 프레임마다).

| 시트 | 계열 | 프레임 묶음 | 프레임 수 | 칸(논리 px) | 세상 키 WORLD_H | 변형 | 총구(muzzles) | HD 원본 |
|---|---|---|---|---|---|---|---|---|
| boomfx | VFX | fx2 | 2 | 16×16(0) 20×20(1) |  | lod 1/0.5 |  | 없음(예전 도트) |
| boss | 정면 보스 | boss | 11 | 108×104 | 6.4 | rage, lod 1/0.75/0.5/0.33, 피격 흰빛 |  | s=1 110×106 |
| boss_city | 정면 보스 | boss | 11 | 108×104 | 6.4 | rage, lod 1/0.75/0.5/0.33, 피격 흰빛 |  | s=1 110×106 |
| boss_city_night | 정면 보스 | — | 11 | 108×104 | 6.4 | lod 1/0.75/0.5/0.33 |  | 없음(예전 도트) |
| boss_forest | 정면 보스 | boss | 11 | 108×104 | 6.4 | rage, lod 1/0.75/0.5/0.33, 피격 흰빛 |  | s=1 110×106 |
| boss_forest_night | 정면 보스 | — | 11 | 108×104 | 6.4 | lod 1/0.75/0.5/0.33 |  | 없음(예전 도트) |
| boss_lava | 정면 보스 | boss | 11 | 108×104 | 6.4 | rage, lod 1/0.75/0.5/0.33, 피격 흰빛 |  | s=1 110×106 |
| boss_lava_night | 정면 보스 | — | 11 | 108×104 | 6.4 | lod 1/0.75/0.5/0.33 |  | 없음(예전 도트) |
| boss_night | 정면 보스 | — | 11 | 108×104 | 6.4 | lod 1/0.75/0.5/0.33 |  | 없음(예전 도트) |
| boss_parade | 정면 보스 | — | 17 | 108×104 | 6.4 | lod 1/0.75/0.5/0.33, 피격 흰빛 |  | 없음(예전 도트) |
| boss_park | 정면 보스 | boss | 11 | 108×104 | 6.4 | rage, lod 1/0.75/0.5/0.33, 피격 흰빛 |  | s=1 110×106 |
| boss_park_night | 정면 보스 | — | 11 | 108×104 | 6.4 | lod 1/0.75/0.5/0.33 |  | 없음(예전 도트) |
| boss_snow | 정면 보스 | boss | 11 | 108×104 | 6.4 | rage, lod 1/0.75/0.5/0.33, 피격 흰빛 |  | s=1 110×106 |
| boss_snow_night | 정면 보스 | — | 11 | 108×104 | 6.4 | lod 1/0.75/0.5/0.33 |  | 없음(예전 도트) |
| bottle | VFX | fx2 | 2 | 3×6(0) 6×4(1) |  |  |  | 없음(예전 도트) |
| brute | 정면 대형 | brute | 4 | 28×31 | 2.1 | a, b, lod 1/0.75/0.5, 피격 흰빛 |  | s=2 60×66 |
| brute_city | 정면 대형 | brute | 4 | 28×31 | 2.1 | a, b, lod 1/0.75/0.5, 피격 흰빛 |  | 없음(예전 도트) |
| brute_forest | 정면 대형 | brute | 4 | 28×31 | 2.1 | a, b, lod 1/0.75/0.5, 피격 흰빛 |  | 없음(예전 도트) |
| brute_lava | 정면 대형 | brute | 4 | 28×31 | 2.1 | a, b, lod 1/0.75/0.5, 피격 흰빛 |  | 없음(예전 도트) |
| brute_park | 정면 대형 | brute | 4 | 28×31 | 2.1 | a, b, lod 1/0.75/0.5, 피격 흰빛 |  | 없음(예전 도트) |
| brute_snow | 정면 대형 | brute | 4 | 28×31 | 2.1 | a, b, lod 1/0.75/0.5, 피격 흰빛 |  | 없음(예전 도트) |
| bt_foe_bomb | 정면 인간형(정예) | foe(정예) | 6 | 12×13 |  | lod 1/0.75/0.5, 피격 흰빛 |  | s=2 28×30 |
| bt_foe_cannon | 정면 인간형(정예) | spit(대포 정예) | 6 | 12×13 |  | lod 1/0.75/0.5, 피격 흰빛 |  | s=2 28×30 |
| bt_foe_cart | 정면 인간형(정예) | foe(정예) | 6 | 12×13 |  | lod 1/0.75/0.5, 피격 흰빛 |  | s=2 28×30 |
| bt_foe_firez | 정면 인간형(정예) | foe(정예) | 6 | 12×13 |  | lod 1/0.75/0.5, 피격 흰빛 |  | s=2 28×30 |
| bt_foe_healer | 정면 인간형(정예) | foe(정예) | 6 | 12×13 |  | lod 1/0.75/0.5, 피격 흰빛 |  | s=2 28×30 |
| bt_foe_ice | 정면 인간형(정예) | foe(정예) | 6 | 12×13 |  | lod 1/0.75/0.5, 피격 흰빛 |  | s=2 28×30 |
| bt_foe_mole | 정면 인간형(정예) | foe(정예) | 6 | 12×13 |  | lod 1/0.75/0.5, 피격 흰빛 |  | s=2 28×30 |
| bt_foe_mycelium | 정면 인간형(정예) | foe(정예) | 6 | 12×13 |  | lod 1/0.75/0.5, 피격 흰빛 |  | s=2 28×30 |
| bt_foe_officer | 정면 인간형(정예) | foe(정예) | 6 | 12×13 |  | lod 1/0.75/0.5, 피격 흰빛 |  | s=2 28×30 |
| bt_foe_shield | 정면 인간형(정예) | foe(정예) | 6 | 12×13 |  | lod 1/0.75/0.5, 피격 흰빛 |  | s=2 28×30 |
| bt_foe_split | 정면 인간형(정예) | foe(정예) | 6 | 12×13 |  | lod 1/0.75/0.5, 피격 흰빛 |  | s=2 28×30 |
| bt_foe_thief | 정면 인간형(정예) | foe(정예) | 6 | 12×13 |  | lod 1/0.75/0.5, 피격 흰빛 |  | s=2 28×30 |
| bt_foe_toxic | 정면 인간형(정예) | foe(정예) | 6 | 12×13 |  | lod 1/0.75/0.5, 피격 흰빛 |  | s=2 28×30 |
| bubble | 기타 | one | 1 | 7×8 |  |  |  | 없음(예전 도트) |
| captive_flame | 정면 인간형(포로) | captive | 3 | 12×13 | 1 | lod 1/0.75/0.5 |  | 없음(예전 도트) |
| captive_medic | 정면 인간형(포로) | captive | 3 | 12×13 | 1 | lod 1/0.75/0.5 |  | 없음(예전 도트) |
| captive_rocket | 정면 인간형(포로) | captive | 3 | 12×13 | 1 | lod 1/0.75/0.5 |  | 없음(예전 도트) |
| captive_sniper | 정면 인간형(포로) | captive | 3 | 12×13 | 1 | lod 1/0.75/0.5 |  | 없음(예전 도트) |
| coin | VFX | fx4 | 4 | 4×4(0) 3×4(1,3) 1×4(2) |  |  |  | 없음(예전 도트) |
| crown_elite | 기타 | — | 2 | 24×14 |  | desert, snow, city, forest, lava, park, lod 1/0.75/0.5/0.33 |  | 없음(예전 도트) |
| crown_king | 기타 | — | 2 | 24×14 |  | lod 1/0.75/0.5/0.33 |  | 없음(예전 도트) |
| drum | 오브젝트 상태 | drum | 2 | 13×15 | 1 | lod 1/0.75/0.5, 피격 흰빛 |  | s=2 30×34 |
| drumRoll | 오브젝트 상태 | — | 4 | 13×9 | 0.6 | lod 1/0.75/0.5, 피격 흰빛 |  | s=2 30×22 |
| dust | 기타 | one | 2 | 4×2 |  |  |  | 없음(예전 도트) |
| face_bori | 기타 | — | 2 | 30×30 |  |  |  | 없음(예전 도트) |
| face_cat | 기타 | — | 2 | 30×30 |  |  |  | 없음(예전 도트) |
| face_fox | 기타 | — | 2 | 30×30 |  |  |  | 없음(예전 도트) |
| face_mungchi | 기타 | — | 2 | 30×30 |  |  |  | 없음(예전 도트) |
| face_nabi | 기타 | — | 2 | 30×30 |  |  |  | 없음(예전 도트) |
| face_newt | 기타 | — | 2 | 30×30 |  |  |  | 없음(예전 도트) |
| face_penguin | 기타 | — | 2 | 30×30 |  |  |  | 없음(예전 도트) |
| face_puppy | 기타 | — | 2 | 30×30 |  |  |  | 없음(예전 도트) |
| face_sprite | 기타 | — | 2 | 30×30 |  |  |  | 없음(예전 도트) |
| flag | VFX | fx2 | 2 | 8×14 |  |  |  | 없음(예전 도트) |
| flame | 후면 인간형(특수병) | special, flame | 8 | 12×13(0,1,2,3,4,5) 12×12(6,7) |  | hurt |  | s=2 28×30 |
| flash | VFX | fx2 | 2 | 3×3(0) 5×5(1) |  |  |  | 없음(예전 도트) |
| flick | VFX | flick | 3 | 3×5(0) 3×3(1) 1×2(2) |  |  |  | 없음(예전 도트) |
| glint | VFX | fx2 | 2 | 5×5 |  |  |  | 없음(예전 도트) |
| grunt | 정면 인간형(좀비) | foe | 6 | 12×13 | 1.17 | a, b, lod 1/0.75/0.5, 피격 흰빛 |  | s=2 28×30 |
| grunt_city | 정면 인간형(좀비) | foe | 6 | 12×13 | 1.17 | a, b, lod 1/0.75/0.5, 피격 흰빛 |  | 없음(예전 도트) |
| grunt_forest | 정면 인간형(좀비) | foe | 6 | 12×13 | 1.17 | a, b, lod 1/0.75/0.5, 피격 흰빛 |  | 없음(예전 도트) |
| grunt_lava | 정면 인간형(좀비) | foe | 6 | 12×13 | 1.17 | a, b, lod 1/0.75/0.5, 피격 흰빛 |  | 없음(예전 도트) |
| grunt_park | 정면 인간형(좀비) | foe | 6 | 12×13 | 1.17 | a, b, lod 1/0.75/0.5, 피격 흰빛 |  | 없음(예전 도트) |
| grunt_snow | 정면 인간형(좀비) | foe | 6 | 12×13 | 1.17 | a, b, lod 1/0.75/0.5, 피격 흰빛 |  | 없음(예전 도트) |
| heart | 기타 | one | 2 | 5×5(0) 5×4(1) |  |  |  | 없음(예전 도트) |
| helmetBit | 기타 | one | 1 | 5×3 |  |  |  | 없음(예전 도트) |
| hero_bori | 후면 인간형(영웅) | hero | 15 | 16×20(0,1,2,3,4,5,6,7,8,9,11,12,13,14) 16×14(10) |  |  |  | s=2 36×44 |
| hero_cat | 후면 인간형(영웅) | hero | 15 | 16×20(0,1,2,3,4,5,6,7,8,9,11,12,13,14) 16×14(10) |  |  |  | s=2 36×44 |
| hero_fox | 후면 인간형(영웅) | hero | 15 | 16×20(0,1,2,3,4,5,6,7,8,9,11,12,13,14) 16×14(10) |  |  |  | s=2 36×44 |
| hero_mungchi | 후면 인간형(영웅) | hero | 15 | 16×20(0,1,2,3,4,5,6,7,8,9,11,12,13,14) 16×14(10) |  |  |  | s=2 36×44 |
| hero_nabi | 후면 인간형(영웅) | hero | 15 | 16×20(0,1,2,3,4,5,6,7,8,9,11,12,13,14) 16×14(10) |  |  |  | s=2 36×44 |
| hero_newt | 후면 인간형(영웅) | hero | 15 | 16×20(0,1,2,3,4,5,6,7,8,9,11,12,13,14) 16×14(10) |  |  |  | s=2 36×44 |
| hero_penguin | 후면 인간형(영웅) | hero | 15 | 16×20(0,1,2,3,4,5,6,7,8,9,11,12,13,14) 16×14(10) |  |  |  | s=2 36×44 |
| hero_puppy | 후면 인간형(영웅) | hero | 15 | 16×20(0,1,2,3,4,5,6,7,8,9,11,12,13,14) 16×14(10) |  |  |  | s=2 36×44 |
| hero_sprite | 후면 인간형(영웅) | hero | 15 | 16×20(0,1,2,3,4,5,6,7,8,9,11,12,13,14) 16×14(10) |  |  |  | s=2 36×44 |
| landmine | 오브젝트 상태 | — | 2 | 11×5 | 0.33 | lod 1/0.75/0.5 |  | s=2 26×14 |
| medic | 후면 인간형(특수병) | special | 6 | 12×12 |  | glow, hurt |  | s=2 28×28 |
| pet_cat | 기타 | — | 2 | 9×9 |  |  |  | 없음(예전 도트) |
| pet_fox | 기타 | — | 2 | 9×9 |  |  |  | 없음(예전 도트) |
| pet_newt | 기타 | — | 2 | 10×8 |  |  |  | 없음(예전 도트) |
| pet_penguin | 기타 | — | 2 | 9×9 |  |  |  | 없음(예전 도트) |
| pet_puppy | 기타 | — | 2 | 11×9 |  |  |  | 없음(예전 도트) |
| pet_sprite | 기타 | — | 2 | 9×9 |  |  |  | 없음(예전 도트) |
| plus | 기타 | one | 2 | 3×3(0) 5×5(1) |  |  |  | 없음(예전 도트) |
| puff | VFX | fx4 | 4 | 20×20 |  | lod 1/0.5 |  | 없음(예전 도트) |
| riotShield | 기타 | one | 1 | 7×6 |  | lod 1/0.75/0.5, 피격 흰빛 |  | 없음(예전 도트) |
| rocket | 후면 인간형(특수병) | special, rocket | 8 | 12×13(0,1,2,3,4,5) 12×12(6) 12×11(7) |  | hurt | (대표 10,0) | s=2 28×30 |
| rocketShot | VFX | fx2 | 2 | 3×6 |  |  |  | 없음(예전 도트) |
| runner | 정면 인간형(좀비) | foe | 6 | 12×13 | 1.04 | a, b, lod 1/0.75/0.5, 피격 흰빛 |  | s=2 28×30 |
| runner_city | 정면 인간형(좀비) | foe | 6 | 12×13 | 1.04 | a, b, lod 1/0.75/0.5, 피격 흰빛 |  | 없음(예전 도트) |
| runner_forest | 정면 인간형(좀비) | foe | 6 | 12×13 | 1.04 | a, b, lod 1/0.75/0.5, 피격 흰빛 |  | 없음(예전 도트) |
| runner_lava | 정면 인간형(좀비) | foe | 6 | 12×13 | 1.04 | a, b, lod 1/0.75/0.5, 피격 흰빛 |  | 없음(예전 도트) |
| runner_park | 정면 인간형(좀비) | foe | 6 | 12×13 | 1.04 | a, b, lod 1/0.75/0.5, 피격 흰빛 |  | 없음(예전 도트) |
| runner_snow | 정면 인간형(좀비) | foe | 6 | 12×13 | 1.04 | a, b, lod 1/0.75/0.5, 피격 흰빛 |  | 없음(예전 도트) |
| saw | 오브젝트 상태 | fx4 | 4 | 17×17 | 1.6 | lod 1/0.75/0.5 |  | s=2 38×38 |
| shard | 기타 | — | 2 | 2×2 |  |  |  | 없음(예전 도트) |
| smoke | VFX | fx2 | 2 | 3×3(0) 5×4(1) |  |  |  | 없음(예전 도트) |
| sniper | 후면 인간형(특수병) | special | 6 | 12×12 |  | hurt | (대표 11,0) | s=2 28×28 |
| soldier | 후면 인간형(분대) | tier | 6 | 12×12 |  | hurt | 11,4 11,3 11,4 11,3 11,4 11,5 | s=2 28×28 |
| spark | VFX | fx2 | 2 | 3×3(0) 5×5(1) |  |  |  | 없음(예전 도트) |
| spit | 정면 원거리 예고 | spit | 5 | 12×13 | 1.25 | a, b, lod 1/0.75/0.5, 피격 흰빛 |  | s=2 28×30 |
| spit_city | 정면 원거리 예고 | spit | 5 | 12×13 | 1.25 | a, b, lod 1/0.75/0.5, 피격 흰빛 |  | 없음(예전 도트) |
| spit_forest | 정면 원거리 예고 | spit | 5 | 12×13 | 1.25 | a, b, lod 1/0.75/0.5, 피격 흰빛 |  | 없음(예전 도트) |
| spit_lava | 정면 원거리 예고 | spit | 5 | 12×13 | 1.25 | a, b, lod 1/0.75/0.5, 피격 흰빛 |  | 없음(예전 도트) |
| spit_park | 정면 원거리 예고 | spit | 5 | 12×13 | 1.25 | a, b, lod 1/0.75/0.5, 피격 흰빛 |  | 없음(예전 도트) |
| spit_snow | 정면 원거리 예고 | spit | 5 | 12×13 | 1.25 | a, b, lod 1/0.75/0.5, 피격 흰빛 |  | 없음(예전 도트) |
| sq10 | 후면 인간형(분대) | tier | 6 | 16×16 |  | hurt | 15,3 15,2 15,3 15,2 15,3 15,4 | s=2 36×36 |
| sq100 | 후면 인간형(분대) | tier | 6 | 20×20 |  | hurt | 17,1 17,0 17,1 17,0 17,1 17,2 | s=2 44×44 |
| sq1000 | 후면 차량(분대 1000) | tier | 6 | 28×20 |  | hurt | 14,1 14,0 14,1 14,0 14,1 14,0 | s=2 60×44 |
| star | 기타 | star | 2 | 5×4(0) 3×3(1) |  |  |  | 없음(예전 도트) |
| tear | 기타 | one | 1 | 2×3 |  |  |  | 없음(예전 도트) |

### E. 한 장짜리 시트(움직임 없음 — 표준 스프라이트에 모션을 더하지 않는다)

| 분류 | 개수 | HD 원본 | 칸 크기(논리 px, 예) |
|---|---|---|---|
| 방어시설(bt_fac_*) | 8 | 8 | 30×30 |
| 소품·기타 | 38 | 1 | 11×11 / 11×10 / 8×10 / 8×5 |
| 전장 소품(bt_field_*) | 6 | 6 | 18×12 / 18×13 / 14×15 / 13×11 |
| 펫 | 1 | 0 | 9×10 |
| 환경 소품(bt_env_*) | 15 | 15 | 38×12 / 22×24 |

### F. 시트가 아닌 전투 그림(코드가 그린다 — 이번 표준의 스프라이트 대상이 아니다)

- 배경·환경: 지역 원경·중경·도로 `pix/hd-sheets.js HD_ENV`(5지역, far 96×64·mid 96×32·road 64×64 HD) + `pix/ground.js`.
- 탄환·궤적: render.js `tracer()`·`part()` 선과 점(색·굵기만), 로켓탄·화염병은 fx2 시트(rocketShot·bottle).
- 상자·철창·문·벽: render.js가 칸·선으로 그린다(crate·cage·door·wall), 부서진 잔해(crateLost)도 코드 그림.
- 전투 UI: 숫자 글꼴(art.js FONT)·아이콘(art.js ICONS)·패널 — 화면 크기 고정, 원근 없음.

### G. 기존 도트 ↔ 현재 HD 원본 ↔ 표준(BT-S03) 수치 비교(그림을 보지 않고 프레임 픽셀 통계만)

바닥 줄에 닿은 쪽: L = rect 왼쪽 절반, R = 오른쪽 절반, · = 없음. 걷기 도트는 0·2번이 두 발 접지, 1번 왼발·3번 오른발이 들린다(제자리 걸음) — HD도 같은 박을 지켜야 한다.

| 시트 | 걷기 0-3 바닥 줄에 닿은 쪽(도트) | 같은 값(HD) | 같은 값(표준) | 걷기 0-3 윤곽 맨 위 줄(도트, 논리 px) | 같은 값(HD, HD px) | 같은 값(표준, HD px) | HD 그림 아래 빈 줄(px) | HD 앞 프레임과 똑같은 프레임 수 |
|---|---|---|---|---|---|---|---|---|
| soldier | LR ·R LR L· | L· L· LR L· | L· ·R ·R L· | 1/0/1/0 | 3/2/3/2 | 3/1/3/1 | 0~1 | 0 |
| sq10 | LR ·R LR L· | ·R L· ·R L· | L· ·R ·R L· | 1/0/1/0 | 1/0/1/0 | 3/1/3/1 | 0~1 | 0 |
| sq100 | LR LR LR L· | LR LR LR LR | LR LR LR LR | 1/0/1/0 | 13/13/13/13 | 4/2/4/2 | 1~1 | 0 |
| sq1000 | LR LR LR LR | LR LR LR LR | LR LR LR LR | 1/0/1/0 | 5/5/5/5 | 3/1/3/1 | 1~1 | 0 |
| rocket | LR ·R LR L· | LR LR LR LR | L· ·R ·R L· | 1/0/1/0 | 1/1/2/1 | 2/1/2/1 | 0~2 | 0 |
| flame | LR ·R LR L· | LR L· LR L· | L· ·R ·R L· | 1/0/1/0 | 2/1/2/1 | 2/1/2/1 | 0~2 | 0 |
| hero_mungchi | LR ·R LR L· | ·R LR LR L· | L· ·R ·R L· | 1/1/1/1 | 9/9/9/9 | 5/3/5/3 | 1~2 | 0 |
| grunt | LR ·R LR L· | LR LR LR ·R | ·R ·R L· L· | 1/0/1/0 | 4/1/5/1 | 2/1/2/1 | 1~7 | 0 |
| runner | LR ·R LR L· | LR ·R ·R ·R | ·R ·R L· L· | 1/0/1/0 | 4/1/5/4 | 2/1/2/1 | 1~8 | 0 |
| spit | LR LR LR LR | LR LR LR LR | LR LR LR LR | 0/0/0/0 | 2/4/2/5 | 2/4/1/2 | 1~1 | 0 |
| brute | LR ·R LR L· | L· L· ·R L· | ·R ·R L· L· | 1/2/1/2 | 9/1/10/11 | 3/1/3/4 | 4~6 | 0 |
| boss | ·R LR L· LR | LR ·R LR ·R | ·R ·R L· L· | 0/0/0/0 | 7/6/8/7 | 13/12/13/12 | 13~14 | 0 |
| saw | LR ·R L· L· | LR LR LR LR | LR L· LR ·R | 1/0/0/0 | 8/8/9/8 | 2/1/2/1 | 0~0 | 0 |
<!-- BT-SPRITE:ASIS:END -->
