# AP1-B01 나비 대표 디자인 — v05 채택

- 나비(nabi), 27세 성인 여성, 경계 저격수·탈력계 쿠데레. [cast 정본](../../../work/base-remaster/cast/nabi.md).
- 2026-12-13 사용자 “그래 이걸로가자” — v05 채택. v01~04는 검토 이력.
- [초기 채택 전신](nabi-fullbody-v05.webp) · [기존 기본 초상 재사용](../nabi-base-v02.webp) · [제작 manifest](manifest.json).
- 핵심 상징색 민트 그린, 보조색 분홍색 나비 리본·버건디 목도리·황갈색 및 차콜 군용색.
- 긴 민트빛 머리, 졸린 반달눈, 큰 분홍 나비 리본, 큰 저격총, 넉넉한 황갈색 롱코트. 코트 안쪽은 몸에 맞는 차콜 상의와 슬림핏 전술 카고 바지. 목도리는 상의의 불필요한 돌출 묘사를 완화하되 지나치게 덮지 않는다. 안정적인 자연스러운 체형과 힘을 뺀 자세.
- 소형 도트: 긴 민트색 머리·큰 분홍 나비 리본·긴 저격총·롱코트 색면을 우선 유지. 옷 주름과 장비 장식은 단순화 가능.
- C1-P02 실제 발견 이전 외형 공개 금지. 이후 전투 소유·서사 공개 조건 유지. 능력·전투 ID 변경 없음.
- 기존 assetKey `portrait.nabi.default.neutral` REQUESTED 유지. 기존 초상 자체는 대표 외형과 정합하여 재사용. 제품 크기·crop·anchor·alpha/표시 규격은 후속 검증. 신규 assetKey/asset/binding·제품 버전 변경 없음.

## AP1-C03 — V15 채택 이력

- **[V15](nabi-fullbody-v15.webp) 기본 대표 전신 채택 이력**: #354의 노출 강화 시안을 메인으로 사용한다는 최신 사용자 결정. 기존 사고·위기 전용 예비 참조 분류 해제. 찢어진 차콜 이너, 버건디 목도리, 황갈색 롱코트, 민트 머리, 분홍 리본, 저격총과 나른한 인상 유지. 도트는 민트 머리·나비 리본·롱코트·저격총 우선.
- [V07](nabi-fullbody-v07.webp)은 이전 대표안/대안 백업, V05도 이력 보존. 기존 [V02 기본 초상](../nabi-base-v02.webp)은 유지하되 V15와 이너/목도리 차이가 있어 U02에서 정합 및 실제 크롭 여부 검토. 기존 원화/CG 자동 교체 금지.
- 이전 #354 기록의 V07 대표/V15 위기 백업은 역사적 결정으로 manifest에 보존하며 당시 기준은 V15. 기존 공개 가드, REQUESTED, 기존 제품 binding 유지. 기술 검증 정보는 manifest 참조.

## AP1-C03 — 최종 톤 정비 V23 (2026-12-13)

- **[V23](nabi-fullbody-v23.webp) 현재 유일한 대표 전신**. 사용자가 직접 첨부한 완료본의 디자인 톤 정비본을 최종 채택하고 실제 파일 등록. 추가 외형 재설계 종료.
- 저채도 은회색 민트 장발·더스티 핑크 나비 장식·버건디 목도리·황갈색 롱코트·차콜 이너와 전술 바지·저격총·부츠. 나른한 표정과 자세, 소재·손상 의상 형태는 승인 원화 기준으로 보존; 향후 파생 에셋에서 임의 변경 금지. 회화적 질감, 균일한 피부, 정리된 조명과 배경을 기준으로 삼는다.
- V15와 V07은 대안 백업, V05는 과거 채택 이력. 기존 V02 기본 초상은 U02에서 V23과 정합 및 표시 규격 검토. 기존 CG·공개 가드·REQUESTED·제품 binding 유지. 신규 제품 적용 승인 아님.

## 제작용 투명 마스터 (Clean) — 2026-12-14

- **후속 제작 기본 입력:** [nabi-fullbody-v23-transparent.png](nabi-fullbody-v23-transparent.png) — 사용자 채택, [manifest](manifest.json)의 `defaultGenerationReference: true` 항목.
- **디자인 정본(Master):** [nabi-fullbody-v23.webp](nabi-fullbody-v23.webp) 불변 보존. Clean은 대표 외형의 제작용 투명 파생이며 미세 형상 차이가 있을 수 있다. 새 초상·표정·모션·스프라이트·CG 제작은 Clean에서 시작하고 세부 외형/특수 상태 정합이 필요하면 기존 승인 원화와 cast를 참조한다.
- 기존 초상, 제품 납품 상태, 공개 조건 및 runtime binding은 변경하지 않는다. 제품용 crop/anchor/압축/실표시는 별도 검증한다.

- **애니메이션 후처리:** [공통 아트 제작 지침](../../../work/base-remaster/ART-PIPELINE.md#애니메이션-제작용-후처리--2026-12-14-사용자-결정) 및 [animated-webp-cleaner Skill](../../../../.agents/skills/animated-webp-cleaner/SKILL.md) 적용. 승인 Clean 기반 모션의 원본 크기·프레임·시간 유지; 제품 규격·납품 승격은 U02 이후 별도.

## BG3 HD3 도트 원화 — 사용자 지정 (2026-12-18)

- **채택 원본**: [4방향 원본](../../bg3-sd-roster-v2/engine-pilots/nabi/four-direction-source.png) · [전진 걷기 8프레임 원본](../../bg3-sd-roster-v2/engine-pilots/nabi/forward-walk-source.png). 두 파일은 사용자가 업로드한 도트 원화 원본이며 원본 PNG를 보존한다.
- **HD3 Test Lab 후보**: [파일럿 기록](../../bg3-sd-roster-v2/engine-pilots/nabi/README.md) · [후보 데이터](../../../testlab/bg3-nabi-pilot.js). 팔레트 보정 전진 8프레임을 64×64 원화 셀, 기준점 (32,62)로 정규화한 뒤 HD3 66×66 엔진 셀, 기준점 (33,63)에 패딩해 `hero_nabi` 걷기 슬롯에 연결한다. 엔진 스케일은 3×다.
- 4방향 시트는 참조용이다. 파일럿은 걷기 8프레임을 교체하고 기존 행동 프레임 7개를 보존한다. 제품 바인딩은 변경하지 않는다.
- 원본·파생 SHA, 채택 상태와 엔진 매핑은 [제작 manifest](manifest.json)의 `entries` 및 `bg3EnginePilot`에서 관리한다.
