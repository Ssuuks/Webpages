# BR4 서사 리팩토링 감사 기록 — 2026-12-10

상태: **Draft / HOLD (머지 승인 요청 아님)**. 작업 기준 main fc4f372ce4c8a57e1a89fe116a317980a9ab5744. PR #227. 아래 목록은 기준 트리에서 발견한 경로 인벤토리이며, 본문 전수 검토 완료를 의미하지 않는다.

## 검증 및 범위
- 606 unique 콘텐츠 ID, 인연 55 유지. 전체 11 cast의 조건·effectiveCondition·requiredJoins·requiredSeen 불변 대조(275+331). 현재 소유 경로 보존. 이전 색인 전체 byte parity 및 마지막 331행 재생성 전 일치 확인. 실제 Node CLI --check/CI는 미실행.
- P01~04 본문을 추출하여 보존하고 승인 방향 충돌 부분만 최소 조정. P02 기록 단서 및 얼굴 복선 연출은 검토 필요. 두 엔딩의 승인 구조 보존; 회차별 세부 구현 미검증.
- 주요 8개 활성 문서 1,970→892행(-54.7%). 과거 원본 별도 보존으로 전체 파일 수는 증가.
- 비교 기준 7 commits ahead, 0 behind. 감사 기록 작성 직전 변경 119 경로; 비문서 변경은 생성 색인 외 없음.
- 사용자 결정 없이 선택한 사항: 기존 상대 경로·cast YAML/art 계약 보호를 위해 물리 이동보다 기존 파일 소유권 및 포인터 유지. archive/pre-refactor에 기존 blob 그대로 보존. 대체 공개 매체는 상세 집필에서 승인. 삭제된 녹음의 식별자와 originalLine 등 기존 제품 비교 필드는 저장 보호 때문에 유지.
- 미완료: 전체 문서 본문의 잔존 설정 의미 검토, 링크/앵커/아트 manifest 전수 검증, 실제 엔진 가드·저장·보상 이행 검증, #204~226의 개별 PR 전체 diff 대조. context/concepts와 루트의 레거시 작업 문서 분리, cast 비교 필드의 역사적 자료 물리 분리, #226 완전 흡수 확인 후 이관. #226은 현 단계에서 인계 원본으로 남긴다. 이 때문에 정본 완료 선언 불가.
- P05 잠정 진입점: [BR4-NARRATIVE-INDEX](../BR4-NARRATIVE-INDEX.md). 머지 전에는 이 PR 브랜치 기준만 유효.

## 기준 경로별 인벤토리 (241개)

분류는 경로 및 현재 계획에 따른 검토 방향이다. 미수정은 정합성 검증 PASS가 아니다. 변경 경로는 본 PR에서 정비했으나 최종 의미·링크 검증이 남아 있을 수 있다.

| 기준 경로 | 역할/검토 방향 | 본 PR 처리 |
|---|---|---|
| `squad/ARSENAL.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/DESIGN.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/ENDGAME.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/ENGINE.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/PLAN-ARCHIVE.md` | ARCHIVE 후보/참조 | 기준 유지·추가 확인 필요 |
| `squad/PLAN.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/README.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/RULES.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/STORY.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/README.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/battle/README.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/battle/parade-boss/README.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/br-character/ART-DIRECTOR-BOARD.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/br-character/ART-GALLERY.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/br-character/README.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/br-character/bori/README.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/br-character/cat/README.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/br-character/click/README.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/br-character/eutteum/README.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/br-character/moru-sol/ART-PRODUCTION-NOTES.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/br-character/moru-sol/README.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/br-character/moru/README.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/br-character/mungchi/README.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/br-character/nabi/README.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/br-character/newt/README.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/br-character/penguin/LAYOUT-HANDOFF.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/br-character/penguin/PROMPTS.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/br-character/penguin/README.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/br-character/puppy/README.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/br-character/sprite/README.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/regions/README.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/ART_PLAN.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/ART_SPEC.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/NEXT_SESSION.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/PACKAGING.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/PROGRESS.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/README.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/archive/NEXT_SESSION-v13.md` | ARCHIVE 후보/참조 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/v13/README.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/v13/regions/sand-pass/README.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A01.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A02.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A03.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A04.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A05.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A06.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A07.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A08.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A09.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A10.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A11.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A12.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A13.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A14.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A15.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A16.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A17.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A18.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A19.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A20.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A21.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A22.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A23.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A24.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A25.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A26.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A27.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A28.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A29.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A30.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A31.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A32.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A33.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A34.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A35.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A36.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A37.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A38.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A39.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A40.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A41.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A42.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A43.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A44.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A45.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A46.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A47.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A48.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A49.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A50.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A51.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A52.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A53.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A54.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A55.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A56.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A57.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A58.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/A59.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/HANDOFF.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/IMPROVEMENT_BACKLOG.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/PRODUCTION_RULES.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/README.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/remaster/work/VISUAL-ADOPTION-AUDIT.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/story/README.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/town/README.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-concepts/ux-audit/README.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/art-src/town/NEEDS.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/lore/CHARACTERS.md` | 운영/연결/기술 문서 | 수정 및 정본/참조 재편 |
| `squad/lore/FIELD.md` | 운영/연결/기술 문서 | 수정 및 정본/참조 재편 |
| `squad/lore/GLOSSARY.md` | 운영/연결/기술 문서 | 수정 및 정본/참조 재편 |
| `squad/lore/README.md` | 운영/연결/기술 문서 | 수정 및 정본/참조 재편 |
| `squad/lore/SCENARIO.md` | SCENARIO | 수정 및 정본/참조 재편 |
| `squad/lore/SYNOPSIS.md` | 운영/연결/기술 문서 | 수정 및 정본/참조 재편 |
| `squad/lore/SYSTEMS.md` | 운영/연결/기술 문서 | 수정 및 정본/참조 재편 |
| `squad/lore/WORLD.md` | 운영/연결/기술 문서 | 수정 및 정본/참조 재편 |
| `squad/tests/TESTPLAN-sim10.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/work/10-E6.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/6-E2.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/7-E3.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/7-E4.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/8-E4.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/8-E5.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/8-E6.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/BASE-REMASTER.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/CHAT-FIRST.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/DEFENSE-REMASTER.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/GPT.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/PHASE3.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/README.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/UX-INTEGRATION.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/X-E3.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/base-remaster/ART-PIPELINE.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/base-remaster/BR-FUTURE-CHARACTER-NOTES.md` | ROADMAP/후보 | 기준 유지·추가 확인 필요 |
| `squad/work/base-remaster/BR-N1-ENGINEER.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/base-remaster/BR-N2-CLICK.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/base-remaster/BR-N3-CANON-INTEGRATION.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/base-remaster/BR01-EXECUTION.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/base-remaster/BR4-ACCIDENT-BACKGROUND-HANDOFF.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/base-remaster/BR4-ART-DIRECTOR-HANDOFF.md` | 운영/연결/기술 문서 | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/BR4-CONTENT-DIRECTORS.md` | 운영/연결/기술 문서 | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/BR4-CONTENT-PROGRESSION.md` | 운영/연결/기술 문서 | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/BR4-CONTENT-SOURCE-OF-TRUTH.md` | 운영/연결/기술 문서 | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/BR4-EVENT-PLACEMENT.md` | 운영/연결/기술 문서 | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/BR4-INTEGRATION.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/base-remaster/BR4-MASTER-PLAN.md` | 운영/연결/기술 문서 | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/BR4-NARRATIVE-DECISIONS.md` | ARCHIVE 후보/참조 | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/BR4-NARRATIVE-FLOW-REVIEW.md` | ARCHIVE 후보/참조 | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/BR4-NARRATIVE-HANDOFF.md` | 운영/연결/기술 문서 | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/BR4-NARRATIVE-INDEX.md` | 운영/연결/기술 문서 | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/BR4-REWORK-CROSS-REVIEW.md` | ARCHIVE 후보/참조 | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/BR4-REWORK-INTEGRATION.md` | 운영/연결/기술 문서 | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/BR4-SCENARIO-PLAN.md` | 운영/연결/기술 문서 | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/BR4-STORY-HANDOFF.md` | 운영/연결/기술 문서 | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/BR4-THREE-YEAR-MATRIX.md` | ARCHIVE 후보/참조 | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/BR4-TOWN-CONTENT.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/base-remaster/BR4-WORLD-PLAN.md` | 운영/연결/기술 문서 | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/BR56-ENGINE.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/base-remaster/CANON.md` | CANON | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/CONTENT-FIRST.md` | 운영/연결/기술 문서 | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/DLC-ROADMAP.md` | ROADMAP/후보 | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/RELATIONSHIPS.md` | CANON | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/TIMELINE.md` | CANON | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/WRITING-GUIDE.md` | 운영/연결/기술 문서 | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/bosses/README.md` | CANON | 기준 유지·추가 확인 필요 |
| `squad/work/base-remaster/bosses/bingsu.md` | CANON | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/bosses/bogeul.md` | CANON | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/bosses/gomgom.md` | CANON | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/bosses/hareuruk.md` | CANON | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/bosses/jangchang.md` | CANON | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/bosses/parade.md` | CANON | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/bosses/urak.md` | CANON | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/cast/bori.md` | CANON/SCENARIO · 캐릭터 | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/cast/cat.md` | CANON/SCENARIO · 캐릭터 | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/cast/click.md` | CANON/SCENARIO · 캐릭터 | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/cast/eutteum.md` | CANON/SCENARIO · 캐릭터 | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/cast/fox.md` | CANON/SCENARIO · 캐릭터 | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/cast/mungchi.md` | CANON/SCENARIO · 캐릭터 | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/cast/nabi.md` | CANON/SCENARIO · 캐릭터 | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/cast/newt.md` | CANON/SCENARIO · 캐릭터 | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/cast/penguin.md` | CANON/SCENARIO · 캐릭터 | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/cast/puppy.md` | CANON/SCENARIO · 캐릭터 | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/cast/sprite.md` | CANON/SCENARIO · 캐릭터 | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/concepts/physical-scientist.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/base-remaster/concepts/puppy-legacy.md` | ROADMAP/후보 | 기준 유지·추가 확인 필요 |
| `squad/work/base-remaster/concepts/sprite-legacy.md` | ROADMAP/후보 | 기준 유지·추가 확인 필요 |
| `squad/work/base-remaster/context/bori.md` | ARCHIVE 후보/참조 | 기준 유지·추가 확인 필요 |
| `squad/work/base-remaster/context/cat-development-notes.md` | ARCHIVE 후보/참조 | 기준 유지·추가 확인 필요 |
| `squad/work/base-remaster/context/cat.md` | ARCHIVE 후보/참조 | 기준 유지·추가 확인 필요 |
| `squad/work/base-remaster/context/fox.md` | ARCHIVE 후보/참조 | 기준 유지·추가 확인 필요 |
| `squad/work/base-remaster/context/mungchi.md` | ARCHIVE 후보/참조 | 기준 유지·추가 확인 필요 |
| `squad/work/base-remaster/context/nabi.md` | ARCHIVE 후보/참조 | 기준 유지·추가 확인 필요 |
| `squad/work/base-remaster/context/newt.md` | ARCHIVE 후보/참조 | 기준 유지·추가 확인 필요 |
| `squad/work/base-remaster/context/penguin.md` | ARCHIVE 후보/참조 | 기준 유지·추가 확인 필요 |
| `squad/work/base-remaster/context/puppy.md` | ARCHIVE 후보/참조 | 기준 유지·추가 확인 필요 |
| `squad/work/base-remaster/context/sprite.md` | ARCHIVE 후보/참조 | 기준 유지·추가 확인 필요 |
| `squad/work/base-remaster/key-characters/chief.md` | CANON | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/key-characters/commander.md` | CANON | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/key-characters/haru.md` | CANON | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/world-rules/accident.md` | CANON | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/world-rules/erosion.md` | CANON | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/world-rules/last-parade.md` | CANON | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/world-rules/mirror-world.md` | CANON | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/world-rules/reality-anchor.md` | CANON | 수정 및 정본/참조 재편 |
| `squad/work/base-remaster/world-rules/records.md` | CANON | 수정 및 정본/참조 재편 |
| `squad/work/defense-remaster/ART.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/work/defense-remaster/DECISIONS.md` | ARCHIVE 후보/참조 | 기준 유지·추가 확인 필요 |
| `squad/work/defense-remaster/DESIGN.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/work/defense-remaster/ECONOMY.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/work/defense-remaster/ENGINE-TRIAL.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/work/defense-remaster/EXECUTION.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/work/defense-remaster/HANDOFF.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/work/defense-remaster/RELEASE-PLAN-20261211.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/work/defense-remaster/RESEARCH.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/work/defense-remaster/UX.md` | 아트/구현/검증 계약 | 기준 유지·추가 확인 필요 |
| `squad/work/done/6a-E2.md` | ARCHIVE 후보/참조 | 기준 유지·추가 확인 필요 |
| `squad/work/done/7-E1.md` | ARCHIVE 후보/참조 | 기준 유지·추가 확인 필요 |
| `squad/work/done/7-E2.md` | ARCHIVE 후보/참조 | 기준 유지·추가 확인 필요 |
| `squad/work/done/8-E1.md` | ARCHIVE 후보/참조 | 기준 유지·추가 확인 필요 |
| `squad/work/done/8-E2.md` | ARCHIVE 후보/참조 | 기준 유지·추가 확인 필요 |
| `squad/work/done/8-E2b.md` | ARCHIVE 후보/참조 | 기준 유지·추가 확인 필요 |
| `squad/work/done/8-E3.md` | ARCHIVE 후보/참조 | 기준 유지·추가 확인 필요 |
| `squad/work/done/9-E1.md` | ARCHIVE 후보/참조 | 기준 유지·추가 확인 필요 |
| `squad/work/done/README.md` | ARCHIVE 후보/참조 | 기준 유지·추가 확인 필요 |
| `squad/work/gpt/ART_REVIEW.md` | ARCHIVE 후보/참조 | 기준 유지·추가 확인 필요 |
| `squad/work/gpt/BASELINE.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/gpt/DECISIONS.md` | ARCHIVE 후보/참조 | 기준 유지·추가 확인 필요 |
| `squad/work/gpt/G1.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/gpt/G10.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/gpt/G11.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/gpt/G12.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/gpt/G2.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/gpt/G3.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/gpt/G4.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/gpt/G5.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/gpt/G6.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/gpt/G7.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/gpt/G8.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/gpt/G9.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/gpt/README.md` | 운영/연결/기술 문서 | 기준 유지·추가 확인 필요 |
| `squad/work/gpt/REVIEW.md` | ARCHIVE 후보/참조 | 기준 유지·추가 확인 필요 |

## 실제 PR 변경 목록 (감사 파일 추가 직전)

| 경로 | 상태 |
|---|---|
| `AGENTS.md` | modified |
| `squad/lore/CHARACTERS.md` | modified |
| `squad/lore/FIELD.md` | modified |
| `squad/lore/GLOSSARY.md` | modified |
| `squad/lore/README.md` | modified |
| `squad/lore/SCENARIO.md` | modified |
| `squad/lore/SYNOPSIS.md` | modified |
| `squad/lore/SYSTEMS.md` | modified |
| `squad/lore/WORLD.md` | modified |
| `squad/work/base-remaster/BR4-ART-DIRECTOR-HANDOFF.md` | modified |
| `squad/work/base-remaster/BR4-CONTENT-DIRECTORS.md` | modified |
| `squad/work/base-remaster/BR4-CONTENT-PROGRESSION.md` | modified |
| `squad/work/base-remaster/BR4-CONTENT-SOURCE-OF-TRUTH.md` | modified |
| `squad/work/base-remaster/BR4-EVENT-PLACEMENT.md` | modified |
| `squad/work/base-remaster/BR4-MASTER-PLAN.md` | modified |
| `squad/work/base-remaster/BR4-NARRATIVE-DECISIONS.md` | modified |
| `squad/work/base-remaster/BR4-NARRATIVE-FLOW-REVIEW.md` | modified |
| `squad/work/base-remaster/BR4-NARRATIVE-HANDOFF.md` | modified |
| `squad/work/base-remaster/BR4-NARRATIVE-INDEX.md` | modified |
| `squad/work/base-remaster/BR4-REWORK-CROSS-REVIEW.md` | modified |
| `squad/work/base-remaster/BR4-REWORK-INTEGRATION.md` | modified |
| `squad/work/base-remaster/BR4-REWORK-SOURCE-INDEX.json` | modified |
| `squad/work/base-remaster/BR4-ROADMAP.md` | added |
| `squad/work/base-remaster/BR4-SCENARIO-PLAN.md` | modified |
| `squad/work/base-remaster/BR4-STORY-HANDOFF.md` | modified |
| `squad/work/base-remaster/BR4-THREE-YEAR-MATRIX.md` | modified |
| `squad/work/base-remaster/BR4-WORLD-PLAN.md` | modified |
| `squad/work/base-remaster/CANON.md` | modified |
| `squad/work/base-remaster/CONTENT-FIRST.md` | modified |
| `squad/work/base-remaster/DLC-ROADMAP.md` | modified |
| `squad/work/base-remaster/RELATIONSHIPS.md` | modified |
| `squad/work/base-remaster/TIMELINE.md` | modified |
| `squad/work/base-remaster/WRITING-GUIDE.md` | modified |
| `squad/work/base-remaster/archive/README.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/AGENTS.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/BR4-ART-DIRECTOR-HANDOFF.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/BR4-CONTENT-DIRECTORS.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/BR4-CONTENT-PROGRESSION.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/BR4-CONTENT-SOURCE-OF-TRUTH.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/BR4-EVENT-PLACEMENT.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/BR4-MASTER-PLAN.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/BR4-NARRATIVE-DECISIONS.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/BR4-NARRATIVE-FLOW-REVIEW.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/BR4-NARRATIVE-HANDOFF.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/BR4-NARRATIVE-INDEX.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/BR4-REWORK-CROSS-REVIEW.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/BR4-REWORK-INTEGRATION.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/BR4-SCENARIO-PLAN.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/BR4-STORY-HANDOFF.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/BR4-THREE-YEAR-MATRIX.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/BR4-WORLD-PLAN.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/CANON.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/CONTENT-FIRST.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/DLC-ROADMAP.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/RELATIONSHIPS.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/TIMELINE.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/WRITING-GUIDE.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/bosses/bingsu.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/bosses/bogeul.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/bosses/gomgom.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/bosses/hareuruk.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/bosses/jangchang.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/bosses/parade.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/bosses/urak.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/cast/bori.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/cast/cat.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/cast/click.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/cast/eutteum.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/cast/fox.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/cast/mungchi.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/cast/nabi.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/cast/newt.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/cast/penguin.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/cast/puppy.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/cast/sprite.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/key-characters/chief.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/key-characters/commander.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/key-characters/haru.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/squad/lore/CHARACTERS.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/squad/lore/FIELD.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/squad/lore/GLOSSARY.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/squad/lore/README.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/squad/lore/SCENARIO.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/squad/lore/SYNOPSIS.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/squad/lore/SYSTEMS.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/squad/lore/WORLD.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/world-rules/accident.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/world-rules/erosion.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/world-rules/last-parade.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/world-rules/mirror-world.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/world-rules/reality-anchor.md` | added |
| `squad/work/base-remaster/archive/pre-refactor/world-rules/records.md` | added |
| `squad/work/base-remaster/bosses/bingsu.md` | modified |
| `squad/work/base-remaster/bosses/bogeul.md` | modified |
| `squad/work/base-remaster/bosses/gomgom.md` | modified |
| `squad/work/base-remaster/bosses/hareuruk.md` | modified |
| `squad/work/base-remaster/bosses/jangchang.md` | modified |
| `squad/work/base-remaster/bosses/parade.md` | modified |
| `squad/work/base-remaster/bosses/urak.md` | modified |
| `squad/work/base-remaster/cast/bori.md` | modified |
| `squad/work/base-remaster/cast/cat.md` | modified |
| `squad/work/base-remaster/cast/click.md` | modified |
| `squad/work/base-remaster/cast/eutteum.md` | modified |
| `squad/work/base-remaster/cast/fox.md` | modified |
| `squad/work/base-remaster/cast/mungchi.md` | modified |
| `squad/work/base-remaster/cast/nabi.md` | modified |
| `squad/work/base-remaster/cast/newt.md` | modified |
| `squad/work/base-remaster/cast/penguin.md` | modified |
| `squad/work/base-remaster/cast/puppy.md` | modified |
| `squad/work/base-remaster/cast/sprite.md` | modified |
| `squad/work/base-remaster/key-characters/chief.md` | modified |
| `squad/work/base-remaster/key-characters/commander.md` | modified |
| `squad/work/base-remaster/key-characters/haru.md` | modified |
| `squad/work/base-remaster/world-rules/accident.md` | modified |
| `squad/work/base-remaster/world-rules/erosion.md` | modified |
| `squad/work/base-remaster/world-rules/last-parade.md` | modified |
| `squad/work/base-remaster/world-rules/mirror-world.md` | modified |
| `squad/work/base-remaster/world-rules/reality-anchor.md` | modified |
| `squad/work/base-remaster/world-rules/records.md` | modified |


## 후기 세계관 재구축 후속 (사용자 재지시 2026-12-10)
- 기존 압축본은 설정의 발전 의미를 충분히 보존하지 못했음. 후기 사용자 결정 및 승인 원문을 재인수하여 13개 핵심 정본과 9개 참고/시나리오 문서를 수정. 별도 의사결정 복원 근거 [BR4-LATE-DECISION-RECOVERY](BR4-LATE-DECISION-RECOVERY.md).
- 나비의 과거 군 사고 직접 연계 및 초기 단계 분류를 제거; 기존 가드·원고·인연 및 실제 저장은 보존. 11 cast 전체의 606 unique ID 및 가드 필드가 직전 index와 동일함을 실제 소스 스캔으로 확인. 자동 색인 생성 알고리즘을 동일하게 적용했으나 Node CLI/CI는 미실행.
- #227은 여전히 draft/HOLD. 남은 전수 참조·앵커·아트 및 실제 실행 검증, #226 인계 이관, 기존 저장/구 가드 이행은 완료 선언 금지. 기존 시스템 사양과 원문은 보존하고 후기 서사와 구분. 촌장 정확한 나이·후반 대사, 우락이 인형의 상세 장면, 지휘관 3년 경험은 미확정.


## 활성 문서 일원화 — 2026-12-10 사용자 후속 지시
- 기존 완료/폐기 작업 문서 22개 원문 blob 그대로 archive/retired/로 이동, 기존 archive/pre-refactor/에 원본이 있는 중복 포인터 9개 삭제. 31개 활성 Markdown 경로 감소. 후보 원문/미채택 매력 연구 보존. #226 인계 원본 이관.
- 콘텐츠 총괄·아트 운영·마을 배치 계약을 현재 소유 문서로 합침. 상위 PLAN 및 BASE-REMASTER 최신 상태 P01~04 승인/P05 다음으로 정비. BR01/BR56은 기술 계약으로 보존.
- 11 cast의 현재 대사, compactFallback, originalLine, ID, requiredSeen/requiredJoins/effectiveCondition은 직전 검수 head 495f3071과 동일. canonRefs의 구 context/작업판 의존 제거. 짤랑 수전노·얀데레형 승인 표현 복원.
- condition 설명 2건(br_newt_progress_tape5, br_click_progress_tapes)만 최신 공개 내용으로 변경. 실제 기존 tape ID/requiredSeen 유지, 구 조건 원문은 pre-refactor cast 및 495f3071에서 복원 가능. 제품 이행 BR-C.
- 606 고유 ID/55 인연 보존. 동일 생성 알고리즘으로 색인 재생성. Node CLI/CI 및 제품 실제 이행은 미실행. 아트 원본/manifest 이력 SHA 그대로.


## 2026-12-11 정본 일관성 후속 검수
- 기준 69999e0 및 cb09eff: 활성 서사/상위/개별 원본 Markdown 55개에서 상대 Markdown 링크 대상 경로 존재 확인. 앵커·외부 링크·아트 manifest는 별도 검수 대상. 과거 자료의 원문 및 제품 코드/아트는 변경하지 않음.
- 용어집의 고정 10판·현실 유지 공식·딸깍 비전투 전용·스피커 동일시 및 사라진 절 번호를 현재 소유 원본에 맞춰 정리. 보스 소형 NPC 생환 금지와 DLC 사망 원칙 일원화. 관계의 녹음 ID는 제품 가드로 명시. SSOT 원문 비교 필드 보존 명문화.
- 딸깍 28세/실제 전투 소유 후 인연·모닥불은 BR-N3 확정 근거로 통일. 기존 originalLine 1건 main 원문 복원, 현재 lines 및 compactFallback 불변. 방울 공개 메타데이터에서 폐기된 군 사고 연결 제거, 나비 기지 반응 맥락 명료화. 실제 가드·placement·대사·인연 변경 없음.
- build-content-index.mjs의 scan/rebuild 알고리즘을 동일하게 적용해 기존 606행을 재현한 후 변경된 cast의 실제 Git blob SHA로 생성 색인 재생성. 606 고유 ID/55 인연, condition/effectiveCondition/requiredJoins/requiredSeen 및 placement 전수 변경 0. Node CLI 직접 실행은 미수행. 실제 제품 이행, 앵커·아트 검수 및 모든 과거 의사결정 전수 대조는 HOLD. main 머지하지 않음.


## 2026-12-11 사건/세계 법칙 소유권 및 구 사고 연결 정합
- P02 무전 기록의 빈 시기는 반년 전 대침식인데 P03에서 3년 전 사고 날짜와 동일하게 대조하던 실제 대사/지문을 발견. P03의 3개 대사와 연결 설명을 최소 교정하고, P04의 연결 메모에서 P02 사고 연계 제거. P03 경위서의 3문장 및 쪽지 반응, P04 추모비와의 대비는 유지. 대체 3개 대사 문안은 편집 제안으로 사용자 검토 대상. 기존 원문은 직전 head f856b40 및 archive/pre-refactor에 보존.
- C2-P01 독립 프롤로그의 승인 구조를 미러월드 원본에서 SCENARIO로 이관(무전/재방문/물리 진입/후보와 미결 사항 보존). 미러 원본은 물리적 세계 제약을 소유. chief56의 옛 레벨 표기 분리. 세계 법칙 문서의 판 수·시간축·엔딩 순서는 해당 원본 참조로 수정. 빙수 자발적 근무 및 촌장 단계별 공개, 딸깍 연구 역할의 구설정 문구 정합.
- cast·생성 색인·제품 코드·아트 및 인연 원문 무변경. 신규 설정 확정 없음. SCENARIO의 P03 대사 변경은 모순 제거용 편집안이며 사용자 검토 전 최종 승인 주장 금지.
