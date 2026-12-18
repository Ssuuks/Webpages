# BG3 영웅 11인 HD3 전투 도트 후보

[#503](https://github.com/Ssuuks/Webpages/pull/503)의 개별 v5 SD 경로와 투명 원화를 기준으로, [#517](https://github.com/Ssuuks/Webpages/pull/517)의 두 단계에 맞춰 후보를 만들었다. 머리 일괄 확대를 적용하지 않았다. 제품 연결, 해금 및 공격 판정은 바꾸지 않는다.

| 영웅 | 후보 폴더 | 확인 범위 |
| --- | --- | --- |
| 뭉치 | [mungchi](mungchi/) | HD3, 모바일 Test Lab |
| 모루 | [fox](fox/) | HD3, 모바일 Test Lab |
| 보리 | [bori](bori/) | HD3, 모바일 Test Lab |
| 나비 | [nabi](nabi/) | HD3, 모바일 Test Lab; #520 채택 원본 별도 유지 |
| 방울 | [penguin](penguin/) | HD3, 모바일 Test Lab |
| 쪽지 | [cat](cat/) | HD3, 모바일 Test Lab |
| 이슬 | [sprite](sprite/) | HD3, 모바일 Test Lab |
| 영차 | [newt](newt/) | HD3, 모바일 Test Lab; 몽키스패너 |
| 짤랑 | [puppy](puppy/) | HD3, 모바일 Test Lab |
| 으뜸 | [eutteum](eutteum/) | HD3 후보; 제품 미연결. 4방향 후면 정지의 부츠 표현은 채택 전 확인 |
| 딸깍 | [click](click/) | HD3 후보; 제품 미연결 |

각 폴더: 4방향 정지용 원본과 후면 전진 8프레임 원본, 각각의 HD3 PNG 및 색상 인덱스 JSON. 4방향 순서는 UP(등), DOWN(정면), LEFT, RIGHT. 8프레임은 8×1, 셀 54×66, 기준점 (27,63). 나비 정지 시트는 옆 방향 장비를 자르지 않기 위해 넓혀서 보존한 검수용이며 아틀라스에 직접 사용하지 않는다. 8프레임 이미지에 자동 사격 효과를 새로 굽지 않았다.

[11인 비교판](BG3-HD3-도트-검수판.png) · [검증 해시](validation.jsonl)

`python check_assets.py`로 PNG 크기, 프레임 수와 중복 여부, 투명도, 셀 경계, 8프레임 기준점 및 파일 해시 확인. `verify_grid.py`는 원본에서 후보 프레임을 분리하고 배경을 정리하는 보조 도구다. JSON 내부의 sourceSha256은 정리된 입력을 가리키며, 납품 원본의 해시는 validation.jsonl의 sourceOriginalSha256이다.

모바일 Chromium Test Lab 비교는 본편 전투 렌더러에 후보 걷기 매트릭스만 끼운 격리 검증이다. 320×568 / 390×844, L1·50명·48틱을 비교했다. 스킬 컷인, 효과 발생점 전체, 캠페인 정산·해금, 실기기 및 장시간 성능은 별도다. 이 비교는 도트 등록 근거이며 채택 판정은 아니다.
