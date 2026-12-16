# AP-BOSS-VN — 보스 형태별 전신 포트레잇 인계

## 범위

- 일반형 6종·진보스형 6종, 총 12종의 VN 전신 포트레잇 매핑을 등록했다.
- #456에서 우락이·빙수·와장창·뽀글이·화르륵 일반형 5종은 그대로 재사용했다. 기존 파일은 변경하지 않았다.
- 곰곰이 일반형·진보스형과 나머지 5종 진보스형은 신규 제작했다.
- 동일 보스의 actor ID는 기존 값을 유지하고, 형태별 artKey를 독립 등록했다.
- 서사 원고와 VN/전투 엔진은 변경하지 않았다.

## 12종 매핑표

| 월드 | 캐릭터 ID | VN actor ID | 형태 | 전투 객체 ID | artKey | 원화 경로 | 출처 |
|---|---|---|---|---|---|---|---|
| P01 | urak (우락이) | urak | 일반형 | bboss:desert | fullbody.urak.vn.general | squad/art-concepts/br-character/urak/urak-fullbody-v01-transparent.png | #456 재사용 |
| P01 | urak (우락이) | urak | 진보스형 | bboss:desert-king | fullbody.urak.vn.king | squad/art-concepts/br-character/urak/urak-fullbody-king-v01-transparent.png | squad/art-concepts/br-boss/urak/urak-boss-tier-board-final.webp |
| P02 | bingsu (빙수) | bingsu | 일반형 | bboss:snow | fullbody.bingsu.vn.general | squad/art-concepts/br-character/bingsu/bingsu-fullbody-v01-transparent.png | #456 재사용 |
| P02 | bingsu (빙수) | bingsu | 진보스형 | bboss:snow-king | fullbody.bingsu.vn.king | squad/art-concepts/br-character/bingsu/bingsu-fullbody-king-v01-transparent.png | squad/art-concepts/br-boss/bingsu/bingsu-boss-tier-board-v05.webp |
| P03 | jangchang (와장창) | jangchang | 일반형 | bboss:city | fullbody.jangchang.vn.general | squad/art-concepts/br-character/jangchang/jangchang-fullbody-v01-transparent.png | #456 재사용 |
| P03 | jangchang (와장창) | jangchang | 진보스형 | bboss:city-king | fullbody.jangchang.vn.king | squad/art-concepts/br-character/jangchang/jangchang-fullbody-king-v01-transparent.png | squad/art-concepts/br-boss/jangchang/jangchang-boss-tier-board-final.webp |
| P04 | bogeul (뽀글이) | bogeul | 일반형 | bboss:forest | fullbody.bogeul.vn.general | squad/art-concepts/br-character/bogeul/bogeul-fullbody-v01-transparent.png | #456 재사용 |
| P04 | bogeul (뽀글이) | bogeul | 진보스형 | bboss:forest-king | fullbody.bogeul.vn.king | squad/art-concepts/br-character/bogeul/bogeul-fullbody-king-v01-transparent.png | squad/art-concepts/br-boss/bogeul/bogeul-boss-tier-board-v05.webp |
| P05 | hareuruk (화르륵) | hareuruk | 일반형 | bboss:lava | fullbody.hareuruk.vn.general | squad/art-concepts/br-character/hareuruk/hareuruk-fullbody-v01-transparent.png | #456 재사용 |
| P05 | hareuruk (화르륵) | hareuruk | 진보스형 | bboss:lava-king | fullbody.hareuruk.vn.king | squad/art-concepts/br-character/hareuruk/hareuruk-fullbody-king-v01-transparent.png | squad/art-concepts/br-boss/hareuruk/hareuruk-boss-king-v01.webp |
| P06 | gomgom (곰곰이) | gomgom | 일반형 | bboss:park | fullbody.gomgom.vn.general | squad/art-concepts/br-character/gomgom/gomgom-fullbody-general-v01-transparent.png | squad/art-concepts/br-boss/gomgom/gomgom-boss-general-v02.webp |
| P06 | gomgom (곰곰이) | gomgom | 진보스형 | bboss:park-king | fullbody.gomgom.vn.king | squad/art-concepts/br-character/gomgom/gomgom-fullbody-king-v01-transparent.png | squad/art-concepts/br-boss/gomgom/gomgom-boss-king-v02.webp |

## 납품·검수

- 신규 7개 PNG는 모두 1024×1536, RGBA이며 실제 알파 채널에 완전 투명 픽셀이 있음을 확인했다.
- 신규 파일별 바이트 수, SHA-256, Git blob SHA, 투명 픽셀 수와 원화 출처는 `ap-boss-vn-manifest.json`에 기록했다.
- 신규 7종을 모두 실물로 확인했다. 승인된 비인간 실루엣, 금관/정점 표식, 체형과 국소 침식 표현을 반영했고 인물 정체·배경·문자·감정 변형을 추가하지 않았다.
- #456 재사용 파일의 기존 해시와 정본 출처는 변경하지 않았다.
- ART-DELIVERY에 형태별 demand, asset, binding을 각각 추가했다. 형태별 artKey는 캐릭터 ID와 전투 객체 ID를 포함한 매핑표와 일치한다.

## 서사 인수

동일 인물의 `actorId`는 그대로 사용한다. 일반형 조우에서는 해당 캐릭터의 `.vn.general` artKey를, C1 최종 결착의 `-king` 전투 객체에서는 `.vn.king` artKey를 선택한다. `-king`을 새 화자 ID로 만들지 않으며, 감정 expression과 보스 형태를 같은 필드로 섞지 않는다. 이 표와 machine-readable manifest만으로 12종을 찾아 연결할 수 있다.

### 검수·적용 상태

본 PR은 이미지 생산과 등록만 포함한다. 실제 장면 선택 코드의 변경은 포함하지 않는다.
