# 그림 규칙

원화·도트·모션·납품을 다룰 때 읽는다. 사용자 원칙은 [PRINCIPLES](../../PRINCIPLES.md)가 먼저다. 아래는 2026-12-28에 AGENTS.md에서 뜻을 바꾸지 않고 옮긴 규칙이다.

> **BG3 영웅 도트화 입력 잠금 (2026-12-18 사용자 확정):** [영웅 11인 최종 SD 정본과 도트화 인수](../../art-concepts/bg3-sd-roster-v2/engine-pilots/hero-motion-review/README.md)의 manifest에 승인된 기본 정면·공격 정면·후면 8프레임만 제작 입력으로 사용한다. 명시 경로 및 SHA-256이 맞지 않으면 해당 작업을 HOLD하고, 기존 v5·투명 원화·지난 PR/Library 비교·2×2 방향 연구·구 도트로 대체하지 않는다. 기존 Clean 기본 입력 규칙에 대한 **BG3-04 도트화 한정 예외**이며 제품·VN·서사 정본은 유지한다.

> **게임 CI 로고:** [4종 디자인 정본](../../art-concepts/game-ci/README.md) 및 manifest 우선 참조. 최초 타이틀에는 인물 없는 CI 사용을 권장하며 미공개 영웅 노출 금지. 부대 문장과 게임 브랜드는 별개. 원본 임의 재생성/제품 자동 적용 금지.

> **공통 부대 문장:** [디자인 정본](../../art-concepts/common-emblem/README.md) 적용. 문장이 필요한 신규/수정 아트는 정식·약식 용도 및 원본 참조 규칙을 따른다. 기존 채택/제품 상태는 변경하지 않는다.

> **BG3 병사 도트화 입력 잠금 (2026-12-18 사용자 확정):** [병사 6종 도트화 인수](../../art-concepts/bg3-sd-roster-v2/engine-pilots/soldier-motion-review/README.md)의 manifest에 지정된 기본 정면·행동 정면·후면 8프레임만 BG3-02/03 도트화에 사용한다. 파일이나 SHA-256이 불일치하면 HOLD한다. 구 비교판·갤러리·과거 PR을 대용하지 않는다. 이 규칙은 영웅 #531 및 기존 제품 어셋/규격에 영향을 주지 않는다.
- **아트·에셋 단일 진입점:** [ART-PIPELINE](../base-remaster/ART-PIPELINE.md) (디렉팅·운영·현재 AP), [ART-DELIVERY.json](../../art-concepts/ART-DELIVERY.json) (제품 요구·납품·binding SSOT), [ART-LEGACY-MIGRATION.json](../../art-concepts/ART-LEGACY-MIGRATION.json) (기존 재고 이관 증거), [납품 계약](../base-remaster/ART-HANDOFF-CONTRACT.md) / [스키마](../base-remaster/ART-HANDOFF-SCHEMA.json). 먼저 관련 demand/assetKey 및 소유 제작 manifest만 조회한다. 과거 PR 반복 탐색, 재인벤토리화, 중복 에셋맵/SSOT 신설 금지. 개별 제작 manifest는 대표 디자인·후보·원본 이력, ART-DELIVERY만 제품용 승인/연결 정본이다. 대표 디자인 채택 시 기존 관련 demand에 제작 manifest/디자인 참조를 연결하되 기술 규격 미확정이면 READY 승격 금지. 런타임 registry는 승인 데이터의 생성 결과이며 활성 `squad/` 연결은 개발 담당. 개발·설계 모델은 원화·갤러리·Drive 이미지·inline 픽셀/RLE/base64를 직접 컨텍스트에 넣지 않는다. 필요한 metadata만 조회하고 파일 검사·copy/hash/디코딩은 자동화한다. 부족하면 아트 담당에게 요청/HOLD. 직접 시각 검수는 아트 전담 또는 지정된 화면/결함 검증만.
- **아트 저장소·계정:** [ART-PIPELINE의 저장소·계정 운영](../base-remaster/ART-PIPELINE.md#아트-저장소계정-운영-2026-12-14-전환-정책안)을 단일 정본으로 사용한다. 메인/가족용 Drive에 신규 게임 파일을 쓰지 않는다. 게임 전용 `개인용` 계정과 검증된 프로젝트 루트만 사용하며 전환 중 루트 미확인 시 Drive 쓰기 HOLD(직접 GitHub 등록은 가능). GitHub는 승인 Master/Clean·필수 참조·제품/manifest 정본, Drive는 원본 아카이브 및 전달. 실행·빌드·CI의 Drive 의존 금지. 기존 파일·이력·권한 변경/삭제는 별도 승인.
- **아트 파일 전달:** ImageGen 원본을 GitHub에 직접 등록할 수 없으면 [ART-PIPELINE의 Drive → GitHub 바이너리 전달](../base-remaster/ART-PIPELINE.md#drive--github-바이너리-전달)을 먼저 실행한다. Drive 원본 업로드 → raw Base64 조회 → GitHub blob/tree/commit → 정확한 commit readback 대조 → 기존 manifest/PR 기록. 미리보기나 텍스트를 바이너리로 대체하지 않고 Base64는 도구 간 직접 전달한다. 사용자에게 동일 방법을 반복 설명하게 하지 않는다. 세부 절차는 ART-PIPELINE 단일 정본.
- **캐릭터 제작 기본 입력:** AP1 11인의 후속 시각 에셋 생성은 개별 제작 manifest의 사용자 채택 Clean(`defaultGenerationReference: true`)에서 시작한다. 대표 Master는 불변 디자인 정본, 제품 납품/READY/binding은 별도다. [ART-PIPELINE §0](../base-remaster/ART-PIPELINE.md#투명-배경-우선-제작-2026-12-13-사용자-결정)의 예외 및 공개 가드를 따른다. 합격 Clean 재생성·과거 PR 반복 탐색 금지.
- **캐릭터 GIF 사용처/로딩:** 편성·인연 조회·로딩 화면 또는 관련 에셋을 변경하기 전에 [ART-PIPELINE §GIF 사용처와 로딩 결정](../base-remaster/ART-PIPELINE.md#gif-사용처와-로딩-결정)과 해당 캐릭터의 제작 manifest를 읽는다. GIF 전체를 모델에 넣어 용도·구도·해금을 추론하지 않는다. 제품 슬롯과 승인 상태는 ART-DELIVERY를 따른다.
- **애니메이션 후처리 Skill (단계별 승인):** [animated-webp-cleaner](../../../.agents/skills/animated-webp-cleaner/SKILL.md)는 후처리 참조·검증 도구. **2026-12-14 사용자 승인 갱신:** 쪽지 `jjokji_medium_plus_outline.webp` 및 `jjokji_blend_verified.webp`, 보리 `bori_air_noise_clean.webp`가 시각 품질 기준이다. 투명 애니메이션의 허공 저알파 잔상 제거 `air_noise.py`는 승인된 최종 단계로 사용한다. #370 미채택 자동 변환 및 원본 GIF→중간본 전체 자동화의 일괄 적용 HOLD는 유지한다. 이미 채택된 모션은 재처리하지 않는다. 원본 크기/프레임/시간/loop 보존, ImageGen 후처리·중복 보정 금지. U02 제품 승인 경계 유지.

## 그림의 판단 기준을 확인하는 예

- 용도가 다른 #380 계열 및 기존 전신·GIF는 유지한다. VN용 상반신 정지 원화는 별도 용도로 표정별 고해상도 원화를 사용하고 저화질 크롭으로 대체하지 않는다. 채택된 원화의 얼굴·복장·소품·비율 일관성을 확인한다.
- 승인 원화의 구도를 유지하며 필요한 경우 배경 아웃포커싱과 최소 크롭을 사용한다. 생성 로고, 어색한 이목구비, 녹색 테두리 등 품질 결함을 검수한다. 도트는 승인 SD 정본과 발 기준·비율·모션을 유지하고 살아 있는 주민은 좀비와 색·실루엣을 확연히 구분한다.
- 그림 변경은 후보 제작과 실제 제품 연결을 구분해 manifest·해시·제품 표시를 함께 확인한다. 원본 보존 및 제품 WebP 최적화는 기존 납품 계약에 따른다.
