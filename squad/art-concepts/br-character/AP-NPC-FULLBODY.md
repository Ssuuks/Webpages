# AP-NPC — 기본 전신 원화 일괄 제작

## 납품 범위

C1 VN에 사용할 지원 인물·NPC·보스 11종의 기본 전신 원화. 각 캐릭터는 별도 생성된 1024×1536 RGBA PNG이며, 알파 채널의 완전 투명 픽셀을 확인했다. 화풍 기준은 #365의 기존 채택 전신 원화와 #439의 전신 등록 규격이다.

| ID | 파일 | 설정 판단 및 외형 결정 |
|---|---|---|
| `bcast` | [PNG](../../../squad/art-concepts/br-character/bcast/bcast-fullbody-v01-transparent.png) | 방송/안내 음성의 실제 화자는 원고에 외형이 명시되지 않아, 마을·작전 안내를 맡는 여성 진행자로 해석했다. 마이크와 이어셋은 역할을 알아보기 위한 최소 소품이다. |
| `bingsu` | [PNG](../../../squad/art-concepts/br-character/bingsu/bingsu-fullbody-v01-transparent.png) | P02의 기존 표준 보스 조형을 유지한 비인간 설원 감시령. 인간 얼굴이나 숨겨진 신분 표식은 넣지 않았다. |
| `bogeul` | [PNG](../../../squad/art-concepts/br-character/bogeul/bogeul-fullbody-v01-transparent.png) | P04의 기존 표준 보스 조형을 유지한 비인간 버섯 보스. 넓은 버섯 갓, 균사체 몸통, 뿌리형 다리와 황금빛 눈을 반영했다. |
| `chief` | [PNG](../../../squad/art-concepts/br-character/chief/chief-fullbody-v01-transparent.png) | P01 노인과 동일 인물이라는 서사 판단에 따라 p01Elder와 얼굴·복장을 연결하고, 마을을 이끄는 자세만 더했다. |
| `cmd` | [PNG](../../../squad/art-concepts/br-character/cmd/cmd-fullbody-v01-transparent.png) | CANON의 지휘관 정체 비공개 원칙을 지키기 위해 성별·얼굴·이름이 드러나지 않는 가림 실루엣으로 처리했다. |
| `hareuruk` | [PNG](../../../squad/art-concepts/br-character/hareuruk/hareuruk-fullbody-v01-transparent.png) | P05 기존 표준 조형을 따른 살아 있는 석탄 발전소 보스. 사람 형태나 안전모·인간 신체 설정은 추가하지 않았다. |
| `jangchang` | [PNG](../../../squad/art-concepts/br-character/jangchang/jangchang-fullbody-v01-transparent.png) | P03 기존 표준 조형을 따른 폐허 건축물형 보스. 콘크리트·철 구조와 다리 실루엣으로 표현하고 인간형 과거사는 추가하지 않았다. |
| `medic` | [PNG](../../../squad/art-concepts/br-character/medic/medic-fullbody-v01-transparent.png) | 원고에는 의료 인력으로만 제시되어 있어, 현장 구조복을 입은 성인 여성 의무병 한 명을 대표 외형으로 추정했다. |
| `p01Elder` | [PNG](../../../squad/art-concepts/br-character/p01Elder/p01Elder-fullbody-v01-transparent.png) | P01 마을의 노인 생존자. 이후 chief와 동일 인물로 이어지는 전신 기준 원화로 만들었다. |
| `resident` | [PNG](../../../squad/art-concepts/br-character/resident/resident-fullbody-v01-transparent.png) | 집단 표기인 resident의 이해를 돕기 위한 성인 여성 주민 1명의 대표 예시다. 이름 있는 신규 인물이나 모든 주민의 공통 외형으로 확정하지 않는다. |
| `urak` | [PNG](../../../squad/art-concepts/br-character/urak/urak-fullbody-v01-transparent.png) | P01 기존 표준 사막 석상 오우거를 반영했다. 비인간 정체성과 호박빛 눈을 유지하고 인간 정체나 왕 표식은 추가하지 않았다. |

## 서사·디자인 근거

- #449의 승인된 C1 서사와 제품 데이터, #452의 장면 연출·미확보 목록을 참조했다.
- 보스 `bingsu`, `bogeul`, `urak`, `jangchang`, `hareuruk`은 각 `squad/art-concepts/br-boss/<id>/DESIGN.md`의 기존 표준 조형을 따랐다. 인간형 비밀 정체나 새로운 설정을 추가하지 않았다.
- `chief`와 `p01Elder`는 같은 노인 여성이라는 서사적 연속성을 반영했다.
- `cmd`는 CANON의 얼굴·성별·이름 비공개 원칙에 따라 익명으로 유지했다.
- 외형이 고정되지 않은 `bcast`, `medic`, `resident`는 안내 음성, 의료 인력, 집단 주민이라는 역할만으로 최소한의 대표 외형을 추정했다. 추정은 위 표에 각각 기록했다. `resident`는 전체 주민의 통일 외형을 뜻하지 않는다.

## 검수·적용 상태

- 11/11 파일: PNG/RGBA, 1024×1536, 파일별 SHA-256 및 Git blob SHA 기록.
- 알파 채널에 투명 픽셀이 있음을 파일 디코딩으로 확인했다. 전신이 프레임 안에 있고 캐릭터별 파일로 독립 생성했다.
- 이번 PR은 이미지와 아트 등록 정보만 추가한다. VN 런타임 연결, 엔진 변경, 감정 변형, 애니메이션, 서사 수정은 포함하지 않는다.
- 일괄 제작 지침에 따라 개별 승인 대기 없이 채택 상태로 등록했다.
