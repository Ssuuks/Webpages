# BV-07 마지막 퍼레이드 차 — 대표 외피 디자인

작업 ID: **BV-07**  
기준 main: `13dbb09298028708dc37479c1a4111f94c7166b8` (#309 머지)  
제품 식별: `boss_parade` / NIGHT_BOSS / 기존 C2-P06 `parade` 사건.  
범위: 대표 원화 후보·정상 상태 개념, 제품용 스프라이트 및 새 전투 기능 제외.

## 콘셉트

한밤 놀이공원의 마지막 축제가 끝나지 못해 반복되는 이동식 공연 무대. 곰곰이는 관객을 찾는 한 공연자, 퍼레이드 차는 관객 전체가 떠나지 못하도록 계속 웃고 안내하는 축제의 외피다. 희망 자체를 악으로 묘사하지 않는다.

정상 상태(개념): 화사한 크림·분홍 장막과 황동 스피커, 전구 미소, 꽃과 바퀴가 있는 이동식 축제 무대. 온전한 도장과 직물, 정돈된 꽃 장식, 불꽃·재·침식 없는 상태. 별도 독립 정상 원화는 필수가 아니므로 개념만 정리.

## 원본 및 계승

최신 main 전체 Git tree(1641 entries, truncated=false)에서 SVG는 아이콘 2개와 시각 비교판 1개뿐이며 퍼레이드 차 독립 SVG는 없음. 실제 원본 `squad/assets/pix/bosses.js`의 `paradeCart(stage, pose)`·`PARADE_PAL`·`horn`을 직접 열람하고 L60 전후 및 외피 단계 WebP 전투 화면을 직접 비교했다. 기존 소스는 순수 도형을 108×104 픽셀 격자에 그리는 그래픽이다.

| 유지 | 확장 |
|---|---|
| 다섯 황동 스피커 금관 | 거대한 무대 천정, 뒤틀린 공연 장식 |
| 두 전구눈·전구 미소 법랑판 | 더 넓고 큰 식별 면적, 개별 전구로 읽히는 곡선 |
| 꽃수레·양 바퀴·장막 | 꽃·리본·살바퀴·황동/목재/직물 질감 |
| 줄에 매달려 손 흔드는 곰곰이 탈 | #309의 캐러멜색, 크림 주둥이, 무광 단추눈, 분홍 나비넥타이, 하트 패치 |
| 양측 웃는 가면 손님 모티프 | 개별 인물을 새로 만들지 않고 장식 가면으로 추상화 |
| 국소 불꽃·보랏빛 재 | 따뜻한 주색과 대비되는 화재·제한된 보라색 균열 |

기존 외피 손상 시 스피커 5→3→1→소멸, 전구 웃음 왜곡과 줄 절단, 탈 낙하를 확인했다. 새 전투 단계/수치/패턴을 정의하지 않는다. 이후 제품 스프라이트는 기존 계약을 기준으로 파생한다.

## 시안 및 사용자 의사

![v01 화려한 기본 외피](parade-final-boss-v01.webp)

v01: 다층 꽃수레에 장막과 스피커를 얹고 전구 얼굴을 차체 중앙에 배치한 화려한 기본 외피. 양측 화재와 보랏빛 균열이 기존 축제색을 침범한다. 사용자가 “이거랑 진보스랑 별개로 이거도 맘에 들어”라고 답하여 v01의 조형을 보존하고, 더 압도적인 침식 원화를 별도 제작한다. 두 원화는 **동일 존재의 표현 후보**이며 별도 인격·보스 ID·신규 전투 단계 추가가 아니다.

![v02 크게 뒤틀린 최종 외피](parade-final-boss-v02.webp)

v02: v01의 조형을 같은 축제 구조물의 더 거대한 비대칭 형태로 확장했다. 휘어진 기둥, 파손된 난간과 바퀴, 늘어진 장막, 커진 불길과 균열이 특징이다. 다섯 스피커·전구 미소·매달린 곰곰이·꽃·바퀴는 유지. 양측 장식 가면은 v02에서 생략됐다. 사용자 후속 요청에 따라 괴물성을 강화한 v03으로 발전. v02는 비교 이력으로 보존한다.

![v03 기괴한 나선형 최종 외피](parade-final-boss-v03.webp)

v03: 사용자 요청에 따라 일본 초현실 공포 만화의 일반적 모티브(반복·나선·불균형·과도한 미소)를 참고하되 기존 작품의 등장괴물이나 그림을 복제하지 않았다. 크기가 다른 전구 눈, 나선형 스피커 내부·바퀴, 가면의 과장된 웃음, 늘어난 전구 미소를 중심으로 동일한 수레의 괴물성을 강화했다. 5개 스피커·꽃·바퀴·줄에 매달린 곰곰이 탈 및 따뜻한 색감은 유지. v01 보존, v03는 비교 이력으로 전환. 새로운 인격이나 단계/규칙을 정하지 않는다.

### v04 최종 채택 — 독립 진보스 원화

![v04 최종 외피](parade-final-boss-v04.webp)

2026-12-12 사용자 후속 결정: 이번 재시안 v04로 기존 진보스 후보를 교체한다. 화려한 축제 외피 v01은 그대로 유지, v02/v03은 역사 비교. v04는 대형 전구 얼굴, 비대칭 나선 바퀴, 크게 강조한 다섯 황동 스피커, 매달린 곰곰이 탈을 유지한다. 세부 장식보다 큰 색상 덩어리와 실루엣을 우선하며 실제 도트 축소 검증은 후속. 같은 존재의 외피 디자인으로 별도 인격·ID·신규 단계·규칙을 추가하지 않는다.

## 공개 가드

- 비인간 이동식 외피. 하루의 인간 얼굴·새 발화·생존, 조종자/별개 인격, 최초 핵의 물리적 구조를 추가하지 않는다.
- 마스코트 탈은 불투명한 봉제로 표현하고 사람 또는 내부를 그리지 않는다. 스피커는 표현 수단이며 별개 인격이 아니다.
- C2-P06 전용 콘셉트, C1에 노출 금지. 기존 엔딩과 사건·대사를 변경하지 않는다.
- 제품 ID·장면/실행 게이트·규칙·버전·실제 제품 에셋·공용 작업판 및 공용 납품 manifest는 미변경. 실제 모바일 축소·제품 스프라이트 검수는 후속 적용 담당.

## 제작 프롬프트

내장 ImageGen으로 제작. 원본 PNG는 생성 세션에 보존하고 GitHub 전달본은 WebP (quality 95)로 변환. 아래는 실제 입력이다.

### v01
Use case: stylized-concept. Asset: standalone full-body representative concept art for the climactic nonhuman final boss of an original anime fantasy RPG, The Last Parade Float.
References: first image is the existing game's actual pixel-art screenshot, use ONLY the RIGHT boss as iconic shape reference (not pixel art or UI). Second image is the accepted normal caramel teddy mascot costume identity, third is its accepted horror variants and rendering mood, fourth is the approved game character illustration style only. 
One monumental parade float, a mobile theatrical stage so grand that it feels like an entire endless festival, towering above a deserted retro amusement park plaza at night. Entire silhouette visible from head-on with slight low three-quarter perspective, centered, unobscured wheels, no people. Keep the original iconic arrangement: low broad pink-red flower carriage on two massive visible ornate spoked wheels, broad DARK oval enamel panel dominating the front, two large round WARM GOLD incandescent bulb eyes and a crescent smile made of distinct smaller warm bulbs (not organic eyes or teeth), crowned ABOVE by exactly FIVE vintage flared brass public-address loudspeakers fanning outward like a gold crown, central horn tallest. A single recognizable caramel plush bear costume suspended between the horn crown and the front smiling face on visibly taut puppet strings; pink bow tie, cream muzzle, stitched fixed smile, matte dark button eyes (one loose on short thread), golden heart chest patch, one padded arm raised in an unnaturally repetitive friendly wave, opaque closed fabric, no person inside visible. Bear remains small relative to giant float, NOT the overall boss's face. Two small abstract smiling carnival mask decorations at the sides near wheel housings echo old masked side motifs; not literal people. 
Expand the architecture like a majestic warped carnival proscenium: layered vintage painted wood/enamel, scalloped rose and cream fabric curtains, ribbon festoons, stylized flower garlands overflowing the chassis, raised tiers of warped ornate gold trim, dramatic curved supporting arches pulled askew, elongated twisted stage decorations. The beautiful smiling front remains eerily welcoming while bent frame, overly taut puppet cords, asymmetric stretched carnival trim and distorted repeating bulb patterns make the entire structure unsettling. Real orange fire consumes localized flower arrangements at sides, sparse violet embers and purple ash in the air, faint violet cracks near loudspeaker metal and rope attachments ONLY. Mostly warm cream, dusty pink, coral, old gold, warm yellow bulbs and dark plum enamel; no full-body purple glow. Strong scale contrast with small abandoned amusement park lamps and distant carousel/ferris wheel, no humans or crowds. Atmosphere majestic, gorgeous, sad, wrong, tragic not malicious. Retro post-apocalyptic painterly anime game art: detailed fine linework, textured matte brushed color, weathered brass and fabric, warm amber lighting against blue-violet night. Highly readable at thumbnail: five horn silhouette, smiling bulbs, strings, flowers, wheels in clean stacked tiers; avoid noisy clutter. Show full vehicle with margin around crown and wheels, single concept illustration, no text or split panels. Do not introduce a driver, human form, human faces, ghost child, exposed core or living occupant. No separate entity, gargoyle, tank, weapons, futuristic robot, gore, flesh, teeth, or skulls. The float is the boss.

### 최종 외피 별도 시안
undefined



### v03 기괴화
Create a drastically new, more disturbing FINAL BOSS concept using the reference as identity, not a simple damage edit. Original Japanese surreal horror manga and grotesque folk-monster motifs: uncanny multiplicity, claustrophobic spiral repetition, radically distorted proportions, absurdly wide fixed grins, a festive object with the presence of something alive, unsettling ink-like textures. Do not copy any existing manga monster or specific art. Keep the same game's richly painterly anime RPG color rendering.
A monstrous, enormous corrupted parade float at an abandoned amusement park at night. Make it truly look like an impossible carnival abomination, not a beautiful cart with extra fire. The entire original vehicle has twisted into a towering crooked, hunched, asymmetric structure made of its own stretched lacquered wood, warped gilded metal and ripped dusty rose theater fabric, almost crawling on its huge deformed wheels; it resembles a monstrous mobile stage, no actual limbs or biological flesh. ORIGINAL iconic face still the focus: giant dark plum enamel faceplate pulled into an impossibly long, lopsided, sickening yet friendly crescent smile made from glowing yellow individual bulbs, not teeth; one huge spiraling concentric incandescent eye and one much smaller offset bulb eye, the eyes remain fixtures. Curving rows of extra tiny bulbs repeat like a hall of mirrors along the bent faceplate, atmospheric dark apertures and impossible curvature; sharp silhouettes of warped ornament, wheel spokes spiraling like involuted patterns, brass ribbons stretching outward in knotlike tentacular loops made of actual bent metal not meat. Some of the side carnival masks have been fused into distorted decorative masks with unnaturally long smiling painted mouths, no real people. MASSIVE five original tarnished brass horn loudspeakers twist grotesquely from its crown, like crooked ceremonial chimneys with spiralling interior rims, loudspeaker shapes recognizable and exactly five. Center a SINGLE small original caramel plush bear mascot with matte black button eyes, cream muzzle, pink bow tie, stitched smile, heart patch suspended by taut crossed marionette cords high inside the stage, one hand waving, dangling limply and wrong; still a closed opaque nonhuman costume. No human identity or other entities. Existing flowers, ribbons, wheels, smoked golden lamps and dusty red/pink/cream fabric remain visible; selectively burning thorn-like rose garlands, purple ash, localized violet fissures, warm gold bulbs still lovely and cheerful against dark indigo night. Mood: claustrophobic, unsettling supernatural manga monster, surreal tragedy of compulsory happiness; the worst thing is that its smile is still welcoming. More grotesque and threatening by fundamental shape change, not black fog or mere aging. Use sharp fine dark hatching, expressive texture, rich painterly antique gold color, strong readable composition and full-body far enough to fit all horns and wheels. No gore, blood, exposed flesh, victim, skeleton, human face, humanoid boss, hidden pilot, new core, guns, teeth, tank, text, or UI. Single full-figure concept, no side-by-side comparison.
