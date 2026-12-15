# VN-I01 — MD → 서사 카탈로그 생산 계약

- 정본: lore/SCENARIO.md (메인), work/base-remaster/cast/*.md (개별 대사). STORY.md/과거 inventory는 원고가 아니다.
- narrative-intake.json은 출시 선택·정확한 원고 범위·실행 가드·프레임별 배경/배우/감정만 소유한다. 대사 사본을 만들지 않는다.
- build-narrative.mjs는 선택된 원고를 읽어 narrative-product.js를 생성한다. 브라우저는 MD를 파싱하지 않는다. 제품과 테스트랩은 #440의 카탈로그를 읽는다.
- MD 변경 시 해당 블록 fingerprint를 다시 검토하여 갱신한다. fingerprint는 정합성용 FNV-1a 64(UTF-16), 암호 서명 아님. 다른 블록 수정은 해당 블록에 영향을 주지 않는다.
- 명시적인 publish=true 및 cast placement.state=approved가 필요. prose는 고유 heading/until로 선택하며 작가 지시문은 범위에서 제외한다. 해석 불가능한 서식은 실패. speaker 괄호 지문은 narr 프레임으로 유지.
- runtime.condition은 사람이 승인된 원고의 발생 조건을 엔진 DSL로 번역한 것. card는 월드/내부 판 번호로 지정. 임의 문자열 평가 금지. 조건/공개 순서를 기계가 추측하지 않는다.
- visuals는 대사 순서와 1:1. #429 배경, #439 전신 감정의 실제 파일 및 스키마를 검사한다. 새로운 모션/선택지/분기 가드는 추가 계약이 필요하다.
- 원고 수정 → 해당 장면/연출·조건 검토 → node --experimental-default-type=module squad/tools/build-narrative.mjs → 동일 PR 커밋. CI --check로 산출물 불일치 차단.
- 초기 제품 범위는 이미 카탈로그에 있던 P03/P04/P05 진입 세 장면. cast 파서도 실제 뭉치 승인 원고로 테스트하지만 아직 제품 등록하지 않는다. 신규 C1 장면과 인연·일상·모닥불(N02/N03) 전체 이관 및 구 데이터 퇴역은 별도 진행한다.
- 원고 미편집. 현재 3개 진입의 대사 누락을 정본에서 복구하고 신규 연출을 명시했다. 신규 해금/보상 없음.

- #439의 44개 감정 WebP는 기존 SW/export 목록에서 누락되어 있어 이 PR에서 전체 등록한다.
