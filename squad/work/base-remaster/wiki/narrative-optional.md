# C01 서사 연결 인덱스 · 인연과 모닥불

[C01 본편·합류](narrative-links.md) · [인연·모닥불](narrative-optional.md) · [일상](narrative-daily.md)

기준: `9583bb9`. [인덱스 사용법과 검증 범위](narrative-links.md). 조건에 따라 열리는 자료이며 이 표의 행 순서는 플레이 순서가 아니다.

P01 인물 뭉치·모루·보리의 공개 인연·일상·모닥불 72개는 [집필 규격](../VN-P01.md)의 지휘관 시점으로 검토한다. 이 수는 원고 묶음이며, 72개가 L1–L15에서 전부 열린다는 뜻은 아니다. 인연 다시보기는 본편이 저장한 장면 ID로 조회하며 점수와 열람 이력을 다시 기록하지 않는다. 공개 대장에 없는 정착·성장 후보는 제품에서 재생되지 않는다.

## 본편과 선택 서사 맥락 대조

뭉치·모루·보리의 공개 인연·일상·모닥불 75개(P01 원고 묶음 72개와 P04 배치 3개)를 교차 검토했다. 미출시 후보는 검수 대상이나 런타임 근거에 넣지 않았다.

- 뭉치 인연 2화는 옛 퍼레이드 사진·사인 일화로 유지한다. 사진을 보고 흉내 내는 장면이지 옛 공연을 구체적으로 기억해 내는 장면이 아니다. 하루·약속·사고의 첫 공개는 [놀이공원 본편](../../../lore/SCENARIO.md#ep5--둘만의-약속--l15-승리-뒤-confession), 인연 4·5와 모닥불 3은 그 고백 이후다.
- 모루의 광장 일상은 실제 훈련·칭찬·내기를 한 것으로 처리하지 않는다. 보리 인연 1·5 배경은 원고 장소인 마을 광장으로 연결한다.
- [마을 콘텐츠 첫 노출 표](../../../lore/SCENARIO.md#마을-콘텐츠-리밸런싱--p01-이월-및-p02-첫-노출-우선순위-사용자-방향-승인-세부-후보)는 순서 후보이며 실제 공개 대장과 구분한다. 모루 일상 05는 현행 03(나비)·04(보리)를 거친다. 보리 NPC 생활 대사는 정본상 전투 소유와 별개지만 현재 광장 기능은 전투 소유 이후만 제공하며, 일상 12는 09의 전역 L56 조건을 상속한다. 이 편차는 문구 수정으로 해결된 것으로 보지 않는다.
- P02의 `br_p02_familiar_face`는 `raid_form` 열람과 전역 L21–24만 요구해 안전 귀환으로 열리는 `br_p02_chief` 취임보다 먼저 나올 수 있다. 간단히 가드를 추가하면 L24를 넘긴 저장에서 선택 컷이 사라질 수 있어 노출 창의 정책을 함께 다뤄야 한다.

## 인연 · 43개

| 장면 ID → 제품 | 승인 원고 위치 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`br_mungchi_bond_01`](../../../assets/catalog/narrative-product.js#L12653) | [mungchi.md:122](../../../work/base-remaster/cast/mungchi.md#L122) | `event` `bond:mungchi:1` | 9 | `town-plaza` | `clean:mungchi` |
| [`br_mungchi_bond_02`](../../../assets/catalog/narrative-product.js#L12829) | [mungchi.md:151](../../../work/base-remaster/cast/mungchi.md#L151) | `event` `bond:mungchi:2` | 15 | `town-plaza` | `clean:mungchi` |
| [`br_mungchi_bond_03`](../../../assets/catalog/narrative-product.js#L13095) | [mungchi.md:180](../../../work/base-remaster/cast/mungchi.md#L180) | `event` `bond:mungchi:3` | 18 | `town-night` | `clean:mungchi` |
| [`br_mungchi_bond_04`](../../../assets/catalog/narrative-product.js#L13406) | [mungchi.md:209](../../../work/base-remaster/cast/mungchi.md#L209) | `event` `bond:mungchi:4` | 21 | `town-night` | `clean:mungchi` |
| [`br_mungchi_bond_05`](../../../assets/catalog/narrative-product.js#L13769) | [mungchi.md:238](../../../work/base-remaster/cast/mungchi.md#L238) | `event` `bond:mungchi:5` | 22 | `town-hq` | `clean:mungchi` |
| [`br_fox_bond_01`](../../../assets/catalog/narrative-product.js#L16222) | [fox.md:123](../../../work/base-remaster/cast/fox.md#L123) | `event` `bond:fox:1` | 6 | `town-plaza` | `clean:fox` |
| [`br_fox_bond_02`](../../../assets/catalog/narrative-product.js#L16360) | [fox.md:152](../../../work/base-remaster/cast/fox.md#L152) | `event` `bond:fox:2` | 6 | `town-hq` | `clean:fox` |
| [`br_fox_bond_03`](../../../assets/catalog/narrative-product.js#L16498) | [fox.md:181](../../../work/base-remaster/cast/fox.md#L181) | `event` `bond:fox:3` | 14 | `town-plaza` | `clean:fox` |
| [`br_fox_bond_04`](../../../assets/catalog/narrative-product.js#L16756) | [fox.md:210](../../../work/base-remaster/cast/fox.md#L210) | `event` `bond:fox:4` | 9 | `town-hq` | `clean:fox` |
| [`br_fox_bond_05`](../../../assets/catalog/narrative-product.js#L16939) | [fox.md:239](../../../work/base-remaster/cast/fox.md#L239) | `event` `bond:fox:5` | 12 | `town-hq` | `clean:fox` |
| [`br_bori_bond_01`](../../../assets/catalog/narrative-product.js#L19088) | [bori.md:130](../../../work/base-remaster/cast/bori.md#L130) | `event` `bond:bori:1` | 8 | `town-hq` | `clean:bori` |
| [`br_bori_bond_02`](../../../assets/catalog/narrative-product.js#L19271) | [bori.md:159](../../../work/base-remaster/cast/bori.md#L159) | `event` `bond:bori:2` | 10 | `p01-infirmary` | `clean:bori` |
| [`br_bori_bond_03`](../../../assets/catalog/narrative-product.js#L19491) | [bori.md:189](../../../work/base-remaster/cast/bori.md#L189) | `event` `bond:bori:3` | 8 | `town-hq` | `clean:bori` |
| [`br_bori_bond_04`](../../../assets/catalog/narrative-product.js#L19681) | [bori.md:219](../../../work/base-remaster/cast/bori.md#L219) | `event` `bond:bori:4` | 12 | `p01-infirmary` | `clean:bori` |
| [`br_bori_bond_05`](../../../assets/catalog/narrative-product.js#L19931) | [bori.md:249](../../../work/base-remaster/cast/bori.md#L249) | `event` `bond:bori:5` | 10 | `town-hq` | `clean:bori` |
| [`br_nabi_bond_01`](../../../assets/catalog/narrative-product.js#L21835) | [nabi.md:116](../../../work/base-remaster/cast/nabi.md#L116) | `event` `bond:nabi:1` | 8 | `town-plaza` | `clean:nabi` |
| [`br_nabi_bond_02`](../../../assets/catalog/narrative-product.js#L21996) | [nabi.md:144](../../../work/base-remaster/cast/nabi.md#L144) | `event` `bond:nabi:2` | 6 | `town-plaza` | `clean:nabi` |
| [`br_nabi_bond_03`](../../../assets/catalog/narrative-product.js#L22127) | [nabi.md:172](../../../work/base-remaster/cast/nabi.md#L172) | `event` `bond:nabi:3` | 6 | `town-plaza` | `clean:nabi` |
| [`br_penguin_bond_01`](../../../assets/catalog/narrative-product.js#L24003) | [penguin.md:137](../../../work/base-remaster/cast/penguin.md#L137) | `event` `bond:penguin:1` | 6 | `p02-comms` | `clean:penguin` |
| [`br_penguin_bond_02`](../../../assets/catalog/narrative-product.js#L24150) | [penguin.md:165](../../../work/base-remaster/cast/penguin.md#L165) | `event` `bond:penguin:2` | 8 | `town-hq` | `clean:penguin` |
| [`br_penguin_bond_03`](../../../assets/catalog/narrative-product.js#L24327) | [penguin.md:193](../../../work/base-remaster/cast/penguin.md#L193) | `event` `bond:penguin:3` | 8 | `p02-comms` | `clean:penguin` |
| [`br_penguin_bond_04`](../../../assets/catalog/narrative-product.js#L24504) | [penguin.md:221](../../../work/base-remaster/cast/penguin.md#L221) | `event` `bond:penguin:4` | 6 | `p02-comms` | `clean:penguin` |
| [`br_penguin_bond_05`](../../../assets/catalog/narrative-product.js#L24651) | [penguin.md:249](../../../work/base-remaster/cast/penguin.md#L249) | `event` `bond:penguin:5` | 9 | `town-plaza` | `clean:penguin` |
| [`br_cat_bond_01`](../../../assets/catalog/narrative-product.js#L27472) | [cat.md:149](../../../work/base-remaster/cast/cat.md#L149) | `event` `bond:cat:1` | 6 | `town-plaza` | `clean:cat` · `fullbody.resident.vn.base` |
| [`br_cat_bond_02`](../../../assets/catalog/narrative-product.js#L27609) | [cat.md:177](../../../work/base-remaster/cast/cat.md#L177) | `event` `bond:cat:2` | 9 | `p03-office` | `clean:cat` |
| [`br_cat_bond_03`](../../../assets/catalog/narrative-product.js#L27785) | [cat.md:205](../../../work/base-remaster/cast/cat.md#L205) | `event` `bond:cat:3` | 13 | `p03-office` | `clean:cat` |
| [`br_cat_bond_04`](../../../assets/catalog/narrative-product.js#L28028) | [cat.md:233](../../../work/base-remaster/cast/cat.md#L233) | `event` `bond:cat:4` | 14 | `p03-open-road` | `clean:cat` |
| [`br_cat_bond_05`](../../../assets/catalog/narrative-product.js#L28286) | [cat.md:261](../../../work/base-remaster/cast/cat.md#L261) | `event` `bond:cat:5` | 17 | `town-plaza` · `town-lit` | `clean:cat` |
| [`br_sprite_bond_01`](../../../assets/catalog/narrative-product.js#L30268) | [sprite.md:127](../../../work/base-remaster/cast/sprite.md#L127) | `event` `bond:sprite:1` | 6 | `p04-forest` | `clean:sprite` |
| [`br_sprite_bond_02`](../../../assets/catalog/narrative-product.js#L30399) | [sprite.md:156](../../../work/base-remaster/cast/sprite.md#L156) | `event` `bond:sprite:2` | 7 | `p04-forest` | `clean:sprite` |
| [`br_sprite_bond_03`](../../../assets/catalog/narrative-product.js#L30545) | [sprite.md:185](../../../work/base-remaster/cast/sprite.md#L185) | `event` `bond:sprite:3` | 8 | `town-plaza` | `clean:sprite` |
| [`br_sprite_bond_04`](../../../assets/catalog/narrative-product.js#L30706) | [sprite.md:214](../../../work/base-remaster/cast/sprite.md#L214) | `event` `bond:sprite:4` | 8 | `p04-memorial` | `clean:sprite` |
| [`br_sprite_bond_05`](../../../assets/catalog/narrative-product.js#L30874) | [sprite.md:243](../../../work/base-remaster/cast/sprite.md#L243) | `event` `bond:sprite:5` | 8 | `p04-forest` | `clean:sprite` |
| [`br_newt_bond_01`](../../../assets/catalog/narrative-product.js#L32654) | [newt.md:126](../../../work/base-remaster/cast/newt.md#L126) | `event` `bond:newt:1` | 9 | `p05-valley` | `clean:newt` |
| [`br_newt_bond_02`](../../../assets/catalog/narrative-product.js#L32830) | [newt.md:155](../../../work/base-remaster/cast/newt.md#L155) | `event` `bond:newt:2` | 10 | `p05-workshop` | `clean:newt` |
| [`br_newt_bond_03`](../../../assets/catalog/narrative-product.js#L33021) | [newt.md:184](../../../work/base-remaster/cast/newt.md#L184) | `event` `bond:newt:3` | 7 | `town-night` · `p05-valley` | `clean:newt` |
| [`br_newt_bond_04`](../../../assets/catalog/narrative-product.js#L33167) | [newt.md:213](../../../work/base-remaster/cast/newt.md#L213) | `event` `bond:newt:4` | 13 | `p05-workshop` | `clean:newt` |
| [`br_newt_bond_05`](../../../assets/catalog/narrative-product.js#L33410) | [newt.md:242](../../../work/base-remaster/cast/newt.md#L242) | `event` `bond:newt:5` | 13 | `town-plaza` | `clean:newt` |
| [`br_puppy_bond_01`](../../../assets/catalog/narrative-product.js#L35532) | [puppy.md:149](../../../work/base-remaster/cast/puppy.md#L149) | `event` `bond:puppy:1` | 6 | `p06-entrance` | `clean:puppy` |
| [`br_puppy_bond_02`](../../../assets/catalog/narrative-product.js#L35663) | [puppy.md:177](../../../work/base-remaster/cast/puppy.md#L177) | `event` `bond:puppy:2` | 6 | `p06-entrance` | `clean:puppy` |
| [`br_puppy_bond_03`](../../../assets/catalog/narrative-product.js#L35794) | [puppy.md:205](../../../work/base-remaster/cast/puppy.md#L205) | `event` `bond:puppy:3` | 7 | `p06-entrance` | `clean:puppy` |
| [`br_puppy_bond_04`](../../../assets/catalog/narrative-product.js#L35940) | [puppy.md:233](../../../work/base-remaster/cast/puppy.md#L233) | `event` `bond:puppy:4` | 8 | `p06-entrance` | `clean:puppy` |
| [`br_puppy_bond_05`](../../../assets/catalog/narrative-product.js#L36108) | [puppy.md:261](../../../work/base-remaster/cast/puppy.md#L261) | `event` `bond:puppy:5` | 9 | `p06-entrance` | `clean:puppy` |

## 모닥불 · 26개

| 장면 ID → 제품 | 승인 원고 위치 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`br_mungchi_camp_01`](../../../assets/catalog/narrative-product.js#L14147) | [mungchi.md:267](../../../work/base-remaster/cast/mungchi.md#L267) | `event` `camp:mungchi:0` | 1 | `town-campfire` | `clean:mungchi` |
| [`br_mungchi_camp_02`](../../../assets/catalog/narrative-product.js#L14210) | [mungchi.md:295](../../../work/base-remaster/cast/mungchi.md#L295) | `event` `camp:mungchi:1` | 1 | `town-campfire` | `clean:mungchi` |
| [`br_mungchi_camp_03`](../../../assets/catalog/narrative-product.js#L14273) | [mungchi.md:323](../../../work/base-remaster/cast/mungchi.md#L323) | `event` `camp:mungchi:2` | 1 | `town-campfire` | `clean:mungchi` |
| [`br_fox_camp_01`](../../../assets/catalog/narrative-product.js#L17160) | [fox.md:268](../../../work/base-remaster/cast/fox.md#L268) | `event` `camp:fox:0` | 1 | `town-campfire` | `clean:fox` |
| [`br_fox_camp_02`](../../../assets/catalog/narrative-product.js#L17223) | [fox.md:296](../../../work/base-remaster/cast/fox.md#L296) | `event` `camp:fox:1` | 1 | `town-campfire` | `clean:fox` |
| [`br_fox_camp_03`](../../../assets/catalog/narrative-product.js#L17286) | [fox.md:324](../../../work/base-remaster/cast/fox.md#L324) | `event` `camp:fox:2` | 1 | `town-campfire` | `clean:fox` |
| [`br_bori_camp_01`](../../../assets/catalog/narrative-product.js#L20151) | [bori.md:279](../../../work/base-remaster/cast/bori.md#L279) | `event` `camp:bori:0` | 1 | `town-campfire` | `clean:bori` |
| [`br_bori_camp_02`](../../../assets/catalog/narrative-product.js#L20212) | [bori.md:308](../../../work/base-remaster/cast/bori.md#L308) | `event` `camp:bori:1` | 1 | `town-campfire` | `clean:bori` |
| [`br_bori_camp_03`](../../../assets/catalog/narrative-product.js#L20273) | [bori.md:337](../../../work/base-remaster/cast/bori.md#L337) | `event` `camp:bori:2` | 1 | `town-campfire` | `clean:bori` |
| [`br_nabi_camp_01`](../../../assets/catalog/narrative-product.js#L22258) | [nabi.md:256](../../../work/base-remaster/cast/nabi.md#L256) | `event` `camp:nabi:0` | 1 | `town-campfire` | `clean:nabi` |
| [`br_nabi_camp_02`](../../../assets/catalog/narrative-product.js#L22319) | [nabi.md:284](../../../work/base-remaster/cast/nabi.md#L284) | `event` `camp:nabi:1` | 1 | `town-campfire` | `clean:nabi` |
| [`br_penguin_camp_01`](../../../assets/catalog/narrative-product.js#L24843) | [penguin.md:277](../../../work/base-remaster/cast/penguin.md#L277) | `event` `camp:penguin:0` | 1 | `town-campfire` | `clean:penguin` |
| [`br_penguin_camp_02`](../../../assets/catalog/narrative-product.js#L24904) | [penguin.md:304](../../../work/base-remaster/cast/penguin.md#L304) | `event` `camp:penguin:1` | 1 | `town-campfire` | `clean:penguin` |
| [`br_penguin_camp_03`](../../../assets/catalog/narrative-product.js#L24965) | [penguin.md:331](../../../work/base-remaster/cast/penguin.md#L331) | `event` `camp:penguin:2` | 1 | `town-campfire` | `clean:penguin` |
| [`br_cat_camp_01`](../../../assets/catalog/narrative-product.js#L28589) | [cat.md:289](../../../work/base-remaster/cast/cat.md#L289) | `event` `camp:cat:0` | 1 | `town-campfire` | `clean:cat` |
| [`br_cat_camp_02`](../../../assets/catalog/narrative-product.js#L28650) | [cat.md:318](../../../work/base-remaster/cast/cat.md#L318) | `event` `camp:cat:1` | 1 | `town-campfire` | `clean:cat` |
| [`br_cat_camp_03`](../../../assets/catalog/narrative-product.js#L28711) | [cat.md:347](../../../work/base-remaster/cast/cat.md#L347) | `event` `camp:cat:2` | 1 | `town-campfire` | `clean:cat` |
| [`br_sprite_camp_01`](../../../assets/catalog/narrative-product.js#L31035) | [sprite.md:272](../../../work/base-remaster/cast/sprite.md#L272) | `event` `camp:sprite:0` | 1 | `town-campfire` | `clean:sprite` |
| [`br_sprite_camp_02`](../../../assets/catalog/narrative-product.js#L31096) | [sprite.md:299](../../../work/base-remaster/cast/sprite.md#L299) | `event` `camp:sprite:1` | 1 | `town-campfire` | `clean:sprite` |
| [`br_sprite_camp_03`](../../../assets/catalog/narrative-product.js#L31157) | [sprite.md:326](../../../work/base-remaster/cast/sprite.md#L326) | `event` `camp:sprite:2` | 1 | `town-campfire` | `clean:sprite` |
| [`br_newt_camp_01`](../../../assets/catalog/narrative-product.js#L33646) | [newt.md:273](../../../work/base-remaster/cast/newt.md#L273) | `event` `camp:newt:0` | 1 | `town-campfire` | `clean:newt` |
| [`br_newt_camp_02`](../../../assets/catalog/narrative-product.js#L33707) | [newt.md:303](../../../work/base-remaster/cast/newt.md#L303) | `event` `camp:newt:1` | 1 | `town-campfire` | `clean:newt` |
| [`br_newt_camp_03`](../../../assets/catalog/narrative-product.js#L33768) | [newt.md:333](../../../work/base-remaster/cast/newt.md#L333) | `event` `camp:newt:2` | 1 | `town-campfire` | `clean:newt` |
| [`br_puppy_camp_01`](../../../assets/catalog/narrative-product.js#L36291) | [puppy.md:291](../../../work/base-remaster/cast/puppy.md#L291) | `event` `camp:puppy:0` | 1 | `town-campfire` | `clean:puppy` |
| [`br_puppy_camp_02`](../../../assets/catalog/narrative-product.js#L36352) | [puppy.md:320](../../../work/base-remaster/cast/puppy.md#L320) | `event` `camp:puppy:1` | 1 | `town-campfire` | `clean:puppy` |
| [`br_puppy_camp_03`](../../../assets/catalog/narrative-product.js#L36413) | [puppy.md:349](../../../work/base-remaster/cast/puppy.md#L349) | `event` `camp:puppy:2` | 1 | `town-campfire` | `clean:puppy` |

