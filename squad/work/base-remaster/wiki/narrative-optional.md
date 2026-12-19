# C01 서사 연결 인덱스 · 인연과 모닥불

[C01 본편·합류](narrative-links.md) · [인연·모닥불](narrative-optional.md) · [일상](narrative-daily.md)

기준: [main `de8759c`](https://github.com/Ssuuks/Webpages/commit/de8759c2a3121390b9c20934fc268f303e722fc4). [인덱스 사용법과 검증 범위](narrative-links.md). 조건에 따라 열리는 자료이며 이 표의 행 순서는 플레이 순서가 아니다.


## 실행 검증 · 인연 재열람과 모닥불

- **인연 재열람 불일치.** [마을 인연 버튼](../../../assets/matesview.js#L191-L205)은 공개된 글을 ‘다시 보기’로 표시한다. [인연 버튼의 재생 분기](../../../assets/main.js#L954-L966)는 `br_mungchi_bond_01`처럼 짧은 ID로 완료 이력을 확인한다. 하지만 [N01 저장](../../../assets/domain/scene.js#L184-L205)은 장면 발생 ID를 사용하고, 발행된 43개 인연은 모두 `narrative-scene:`이 붙는다. 본편 N01에 뭉치 인연1을 큐 등록 → 시작 → 9컷 진행 → 완료한 실험에서, 같은 인연 버튼 콜백은 재생 분기로 못 들어가고 새 장면 큐도 비어 `false`를 반환했다. 반면 ‘지난 이야기’ 목록에서는 읽은 장면으로 조회된다. 43개에서 동일한 ID 형식 차이를 확인했으며, 버튼 재현은 한 장면의 격리 실행이다. 일상 선행 ID 결함과는 호출 경로가 다르다.
- **모닥불의 서사 조건은 별도 경로.** [모닥불 선택](../../../assets/main.js#L711-L750)은 첫 컷과 답변 두 개를 표시하고, 답변 날짜·순번·보상은 [N02](../../../assets/domain/relationship.js#L66-L81)에서 확정한다. 발행된 26개가 모두 1컷·답변 2개다. [기존 후보 선택](../../../assets/bond.js#L116-L159)은 원고 공개 조건도 확인한다. 실제 `campInfo` 실행에서 뭉치3은 고백, 쪽지3은 도시 새벽, 이슬3은 숲 새벽, 영차3은 협곡 새벽, 짤랑3은 엔딩 전에는 후보에서 빠지고 해당 장면 이력이 생긴 뒤에만 후보가 됐다. 출시 목록에 없는 나비3은 C01 현행 플레이 불가이며 앞선 두 문답과 구분한다.
- **공동 대화는 현재 미발행.** [P02–P03 원고](../../../lore/SCENARIO.md#L415-L445)의 방울–나비·뭉치–방울 휴대 무전 등은 선택 배치안이다. [레거시 조합표](../../../assets/story.js#L1097-L1103) 5조합은 장면 본문이 비어 있고 발행 카탈로그에 `pair:` 이벤트가 0건이다. [모닥불 인연 화면](../../../assets/main.js#L824-L835)은 일치 이벤트가 없으면 ‘동료 이야기’ 버튼을 그리지 않는다. 이건 조건을 충족해도 숨겨진 루트가 아니라 현재 제품 발행 범위 차이다.

## 인연 · 43개

| 장면 ID → 제품 | 승인 원고 위치 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`br_mungchi_bond_01`](../../../assets/catalog/narrative-product.js#L12723) | [mungchi.md:122](../../../work/base-remaster/cast/mungchi.md#L122) | `event` `bond:mungchi:1` | 9 | `town-plaza` | `clean:mungchi` |
| [`br_mungchi_bond_02`](../../../assets/catalog/narrative-product.js#L12899) | [mungchi.md:151](../../../work/base-remaster/cast/mungchi.md#L151) | `event` `bond:mungchi:2` | 15 | `town-plaza` | `clean:mungchi` |
| [`br_mungchi_bond_03`](../../../assets/catalog/narrative-product.js#L13165) | [mungchi.md:180](../../../work/base-remaster/cast/mungchi.md#L180) | `event` `bond:mungchi:3` | 18 | `town-night` | `clean:mungchi` |
| [`br_mungchi_bond_04`](../../../assets/catalog/narrative-product.js#L13476) | [mungchi.md:209](../../../work/base-remaster/cast/mungchi.md#L209) | `event` `bond:mungchi:4` | 21 | `town-night` | `clean:mungchi` |
| [`br_mungchi_bond_05`](../../../assets/catalog/narrative-product.js#L13839) | [mungchi.md:238](../../../work/base-remaster/cast/mungchi.md#L238) | `event` `bond:mungchi:5` | 22 | `town-hq` | `clean:mungchi` |
| [`br_fox_bond_01`](../../../assets/catalog/narrative-product.js#L16280) | [fox.md:123](../../../work/base-remaster/cast/fox.md#L123) | `event` `bond:fox:1` | 6 | `town-plaza` | `clean:fox` |
| [`br_fox_bond_02`](../../../assets/catalog/narrative-product.js#L16418) | [fox.md:152](../../../work/base-remaster/cast/fox.md#L152) | `event` `bond:fox:2` | 6 | `town-hq` | `clean:fox` |
| [`br_fox_bond_03`](../../../assets/catalog/narrative-product.js#L16556) | [fox.md:181](../../../work/base-remaster/cast/fox.md#L181) | `event` `bond:fox:3` | 14 | `town-plaza` | `clean:fox` |
| [`br_fox_bond_04`](../../../assets/catalog/narrative-product.js#L16814) | [fox.md:210](../../../work/base-remaster/cast/fox.md#L210) | `event` `bond:fox:4` | 9 | `town-hq` | `clean:fox` |
| [`br_fox_bond_05`](../../../assets/catalog/narrative-product.js#L16997) | [fox.md:239](../../../work/base-remaster/cast/fox.md#L239) | `event` `bond:fox:5` | 12 | `town-hq` | `clean:fox` |
| [`br_bori_bond_01`](../../../assets/catalog/narrative-product.js#L19152) | [bori.md:130](../../../work/base-remaster/cast/bori.md#L130) | `event` `bond:bori:1` | 8 | `town-hq` | `clean:bori` |
| [`br_bori_bond_02`](../../../assets/catalog/narrative-product.js#L19335) | [bori.md:159](../../../work/base-remaster/cast/bori.md#L159) | `event` `bond:bori:2` | 10 | `p01-infirmary` | `clean:bori` |
| [`br_bori_bond_03`](../../../assets/catalog/narrative-product.js#L19555) | [bori.md:189](../../../work/base-remaster/cast/bori.md#L189) | `event` `bond:bori:3` | 8 | `town-hq` | `clean:bori` |
| [`br_bori_bond_04`](../../../assets/catalog/narrative-product.js#L19745) | [bori.md:219](../../../work/base-remaster/cast/bori.md#L219) | `event` `bond:bori:4` | 12 | `p01-infirmary` | `clean:bori` |
| [`br_bori_bond_05`](../../../assets/catalog/narrative-product.js#L19995) | [bori.md:249](../../../work/base-remaster/cast/bori.md#L249) | `event` `bond:bori:5` | 10 | `town-hq` | `clean:bori` |
| [`br_nabi_bond_01`](../../../assets/catalog/narrative-product.js#L21899) | [nabi.md:116](../../../work/base-remaster/cast/nabi.md#L116) | `event` `bond:nabi:1` | 8 | `town-plaza` | `clean:nabi` |
| [`br_nabi_bond_02`](../../../assets/catalog/narrative-product.js#L22060) | [nabi.md:144](../../../work/base-remaster/cast/nabi.md#L144) | `event` `bond:nabi:2` | 6 | `town-plaza` | `clean:nabi` |
| [`br_nabi_bond_03`](../../../assets/catalog/narrative-product.js#L22191) | [nabi.md:172](../../../work/base-remaster/cast/nabi.md#L172) | `event` `bond:nabi:3` | 6 | `town-plaza` | `clean:nabi` |
| [`br_penguin_bond_01`](../../../assets/catalog/narrative-product.js#L24067) | [penguin.md:137](../../../work/base-remaster/cast/penguin.md#L137) | `event` `bond:penguin:1` | 6 | `p02-comms` | `clean:penguin` |
| [`br_penguin_bond_02`](../../../assets/catalog/narrative-product.js#L24214) | [penguin.md:165](../../../work/base-remaster/cast/penguin.md#L165) | `event` `bond:penguin:2` | 8 | `town-hq` | `clean:penguin` |
| [`br_penguin_bond_03`](../../../assets/catalog/narrative-product.js#L24391) | [penguin.md:193](../../../work/base-remaster/cast/penguin.md#L193) | `event` `bond:penguin:3` | 8 | `p02-comms` | `clean:penguin` |
| [`br_penguin_bond_04`](../../../assets/catalog/narrative-product.js#L24568) | [penguin.md:221](../../../work/base-remaster/cast/penguin.md#L221) | `event` `bond:penguin:4` | 6 | `p02-comms` | `clean:penguin` |
| [`br_penguin_bond_05`](../../../assets/catalog/narrative-product.js#L24715) | [penguin.md:249](../../../work/base-remaster/cast/penguin.md#L249) | `event` `bond:penguin:5` | 9 | `town-plaza` | `clean:penguin` |
| [`br_cat_bond_01`](../../../assets/catalog/narrative-product.js#L27536) | [cat.md:149](../../../work/base-remaster/cast/cat.md#L149) | `event` `bond:cat:1` | 6 | `town-plaza` | `clean:cat` · `fullbody.resident.vn.base` |
| [`br_cat_bond_02`](../../../assets/catalog/narrative-product.js#L27673) | [cat.md:177](../../../work/base-remaster/cast/cat.md#L177) | `event` `bond:cat:2` | 9 | `p03-office` | `clean:cat` |
| [`br_cat_bond_03`](../../../assets/catalog/narrative-product.js#L27849) | [cat.md:205](../../../work/base-remaster/cast/cat.md#L205) | `event` `bond:cat:3` | 13 | `p03-office` | `clean:cat` |
| [`br_cat_bond_04`](../../../assets/catalog/narrative-product.js#L28092) | [cat.md:233](../../../work/base-remaster/cast/cat.md#L233) | `event` `bond:cat:4` | 14 | `p03-open-road` | `clean:cat` |
| [`br_cat_bond_05`](../../../assets/catalog/narrative-product.js#L28350) | [cat.md:261](../../../work/base-remaster/cast/cat.md#L261) | `event` `bond:cat:5` | 17 | `town-plaza` · `town-lit` | `clean:cat` |
| [`br_sprite_bond_01`](../../../assets/catalog/narrative-product.js#L30332) | [sprite.md:127](../../../work/base-remaster/cast/sprite.md#L127) | `event` `bond:sprite:1` | 6 | `p04-forest` | `clean:sprite` |
| [`br_sprite_bond_02`](../../../assets/catalog/narrative-product.js#L30463) | [sprite.md:156](../../../work/base-remaster/cast/sprite.md#L156) | `event` `bond:sprite:2` | 7 | `p04-forest` | `clean:sprite` |
| [`br_sprite_bond_03`](../../../assets/catalog/narrative-product.js#L30609) | [sprite.md:185](../../../work/base-remaster/cast/sprite.md#L185) | `event` `bond:sprite:3` | 8 | `town-plaza` | `clean:sprite` |
| [`br_sprite_bond_04`](../../../assets/catalog/narrative-product.js#L30770) | [sprite.md:214](../../../work/base-remaster/cast/sprite.md#L214) | `event` `bond:sprite:4` | 8 | `p04-memorial` | `clean:sprite` |
| [`br_sprite_bond_05`](../../../assets/catalog/narrative-product.js#L30938) | [sprite.md:243](../../../work/base-remaster/cast/sprite.md#L243) | `event` `bond:sprite:5` | 8 | `p04-forest` | `clean:sprite` |
| [`br_newt_bond_01`](../../../assets/catalog/narrative-product.js#L32718) | [newt.md:126](../../../work/base-remaster/cast/newt.md#L126) | `event` `bond:newt:1` | 9 | `p05-valley` | `clean:newt` |
| [`br_newt_bond_02`](../../../assets/catalog/narrative-product.js#L32894) | [newt.md:155](../../../work/base-remaster/cast/newt.md#L155) | `event` `bond:newt:2` | 10 | `p05-workshop` | `clean:newt` |
| [`br_newt_bond_03`](../../../assets/catalog/narrative-product.js#L33085) | [newt.md:184](../../../work/base-remaster/cast/newt.md#L184) | `event` `bond:newt:3` | 7 | `town-night` · `p05-valley` | `clean:newt` |
| [`br_newt_bond_04`](../../../assets/catalog/narrative-product.js#L33231) | [newt.md:213](../../../work/base-remaster/cast/newt.md#L213) | `event` `bond:newt:4` | 13 | `p05-workshop` | `clean:newt` |
| [`br_newt_bond_05`](../../../assets/catalog/narrative-product.js#L33474) | [newt.md:242](../../../work/base-remaster/cast/newt.md#L242) | `event` `bond:newt:5` | 13 | `town-plaza` | `clean:newt` |
| [`br_puppy_bond_01`](../../../assets/catalog/narrative-product.js#L35596) | [puppy.md:149](../../../work/base-remaster/cast/puppy.md#L149) | `event` `bond:puppy:1` | 6 | `p06-entrance` | `clean:puppy` |
| [`br_puppy_bond_02`](../../../assets/catalog/narrative-product.js#L35727) | [puppy.md:177](../../../work/base-remaster/cast/puppy.md#L177) | `event` `bond:puppy:2` | 6 | `p06-entrance` | `clean:puppy` |
| [`br_puppy_bond_03`](../../../assets/catalog/narrative-product.js#L35858) | [puppy.md:205](../../../work/base-remaster/cast/puppy.md#L205) | `event` `bond:puppy:3` | 7 | `p06-entrance` | `clean:puppy` |
| [`br_puppy_bond_04`](../../../assets/catalog/narrative-product.js#L36004) | [puppy.md:233](../../../work/base-remaster/cast/puppy.md#L233) | `event` `bond:puppy:4` | 8 | `p06-entrance` | `clean:puppy` |
| [`br_puppy_bond_05`](../../../assets/catalog/narrative-product.js#L36172) | [puppy.md:261](../../../work/base-remaster/cast/puppy.md#L261) | `event` `bond:puppy:5` | 9 | `p06-entrance` | `clean:puppy` |

## 모닥불 · 26개

| 장면 ID → 제품 | 승인 원고 위치 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`br_mungchi_camp_01`](../../../assets/catalog/narrative-product.js#L14217) | [mungchi.md:267](../../../work/base-remaster/cast/mungchi.md#L267) | `event` `camp:mungchi:0` | 1 | `town-campfire` | `clean:mungchi` |
| [`br_mungchi_camp_02`](../../../assets/catalog/narrative-product.js#L14280) | [mungchi.md:295](../../../work/base-remaster/cast/mungchi.md#L295) | `event` `camp:mungchi:1` | 1 | `town-campfire` | `clean:mungchi` |
| [`br_mungchi_camp_03`](../../../assets/catalog/narrative-product.js#L14343) | [mungchi.md:323](../../../work/base-remaster/cast/mungchi.md#L323) | `event` `camp:mungchi:2` | 1 | `town-campfire` | `clean:mungchi` |
| [`br_fox_camp_01`](../../../assets/catalog/narrative-product.js#L17218) | [fox.md:268](../../../work/base-remaster/cast/fox.md#L268) | `event` `camp:fox:0` | 1 | `town-campfire` | `clean:fox` |
| [`br_fox_camp_02`](../../../assets/catalog/narrative-product.js#L17281) | [fox.md:296](../../../work/base-remaster/cast/fox.md#L296) | `event` `camp:fox:1` | 1 | `town-campfire` | `clean:fox` |
| [`br_fox_camp_03`](../../../assets/catalog/narrative-product.js#L17344) | [fox.md:324](../../../work/base-remaster/cast/fox.md#L324) | `event` `camp:fox:2` | 1 | `town-campfire` | `clean:fox` |
| [`br_bori_camp_01`](../../../assets/catalog/narrative-product.js#L20215) | [bori.md:279](../../../work/base-remaster/cast/bori.md#L279) | `event` `camp:bori:0` | 1 | `town-campfire` | `clean:bori` |
| [`br_bori_camp_02`](../../../assets/catalog/narrative-product.js#L20276) | [bori.md:308](../../../work/base-remaster/cast/bori.md#L308) | `event` `camp:bori:1` | 1 | `town-campfire` | `clean:bori` |
| [`br_bori_camp_03`](../../../assets/catalog/narrative-product.js#L20337) | [bori.md:337](../../../work/base-remaster/cast/bori.md#L337) | `event` `camp:bori:2` | 1 | `town-campfire` | `clean:bori` |
| [`br_nabi_camp_01`](../../../assets/catalog/narrative-product.js#L22322) | [nabi.md:256](../../../work/base-remaster/cast/nabi.md#L256) | `event` `camp:nabi:0` | 1 | `town-campfire` | `clean:nabi` |
| [`br_nabi_camp_02`](../../../assets/catalog/narrative-product.js#L22383) | [nabi.md:284](../../../work/base-remaster/cast/nabi.md#L284) | `event` `camp:nabi:1` | 1 | `town-campfire` | `clean:nabi` |
| [`br_penguin_camp_01`](../../../assets/catalog/narrative-product.js#L24907) | [penguin.md:277](../../../work/base-remaster/cast/penguin.md#L277) | `event` `camp:penguin:0` | 1 | `town-campfire` | `clean:penguin` |
| [`br_penguin_camp_02`](../../../assets/catalog/narrative-product.js#L24968) | [penguin.md:304](../../../work/base-remaster/cast/penguin.md#L304) | `event` `camp:penguin:1` | 1 | `town-campfire` | `clean:penguin` |
| [`br_penguin_camp_03`](../../../assets/catalog/narrative-product.js#L25029) | [penguin.md:331](../../../work/base-remaster/cast/penguin.md#L331) | `event` `camp:penguin:2` | 1 | `town-campfire` | `clean:penguin` |
| [`br_cat_camp_01`](../../../assets/catalog/narrative-product.js#L28653) | [cat.md:289](../../../work/base-remaster/cast/cat.md#L289) | `event` `camp:cat:0` | 1 | `town-campfire` | `clean:cat` |
| [`br_cat_camp_02`](../../../assets/catalog/narrative-product.js#L28714) | [cat.md:318](../../../work/base-remaster/cast/cat.md#L318) | `event` `camp:cat:1` | 1 | `town-campfire` | `clean:cat` |
| [`br_cat_camp_03`](../../../assets/catalog/narrative-product.js#L28775) | [cat.md:347](../../../work/base-remaster/cast/cat.md#L347) | `event` `camp:cat:2` | 1 | `town-campfire` | `clean:cat` |
| [`br_sprite_camp_01`](../../../assets/catalog/narrative-product.js#L31099) | [sprite.md:272](../../../work/base-remaster/cast/sprite.md#L272) | `event` `camp:sprite:0` | 1 | `town-campfire` | `clean:sprite` |
| [`br_sprite_camp_02`](../../../assets/catalog/narrative-product.js#L31160) | [sprite.md:299](../../../work/base-remaster/cast/sprite.md#L299) | `event` `camp:sprite:1` | 1 | `town-campfire` | `clean:sprite` |
| [`br_sprite_camp_03`](../../../assets/catalog/narrative-product.js#L31221) | [sprite.md:326](../../../work/base-remaster/cast/sprite.md#L326) | `event` `camp:sprite:2` | 1 | `town-campfire` | `clean:sprite` |
| [`br_newt_camp_01`](../../../assets/catalog/narrative-product.js#L33710) | [newt.md:273](../../../work/base-remaster/cast/newt.md#L273) | `event` `camp:newt:0` | 1 | `town-campfire` | `clean:newt` |
| [`br_newt_camp_02`](../../../assets/catalog/narrative-product.js#L33771) | [newt.md:303](../../../work/base-remaster/cast/newt.md#L303) | `event` `camp:newt:1` | 1 | `town-campfire` | `clean:newt` |
| [`br_newt_camp_03`](../../../assets/catalog/narrative-product.js#L33832) | [newt.md:333](../../../work/base-remaster/cast/newt.md#L333) | `event` `camp:newt:2` | 1 | `town-campfire` | `clean:newt` |
| [`br_puppy_camp_01`](../../../assets/catalog/narrative-product.js#L36355) | [puppy.md:291](../../../work/base-remaster/cast/puppy.md#L291) | `event` `camp:puppy:0` | 1 | `town-campfire` | `clean:puppy` |
| [`br_puppy_camp_02`](../../../assets/catalog/narrative-product.js#L36416) | [puppy.md:320](../../../work/base-remaster/cast/puppy.md#L320) | `event` `camp:puppy:1` | 1 | `town-campfire` | `clean:puppy` |
| [`br_puppy_camp_03`](../../../assets/catalog/narrative-product.js#L36477) | [puppy.md:349](../../../work/base-remaster/cast/puppy.md#L349) | `event` `camp:puppy:2` | 1 | `town-campfire` | `clean:puppy` |
