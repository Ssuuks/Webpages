---
wiki_kind: "squad-object"
object_id: "system:save-recovery"
object_kind: "systems"
aliases: ["세이브 관리", "새 슬롯", "저장", "새 게임", "세이브"]
---

# 저장·복구·새 게임

제품 조회 — 실제 구현의 소유권은 아래 파일에 있다.

게임은 앱 계층이 저장소(IndexedDB)에 한 번에 확정해 저장한다. 옛 저장·불러오기 함수는 지웠고, `save.js`에는 끝난 방어전 결과를 저장될 때까지 두는 보관함만 남아 있다. 저장 읽기 오류가 곧 데이터 삭제는 아니다. 저장을 읽지 못해도 안내 창과 세이브 관리에서 새 게임을 시작할 수 있고, 등록된 이전 버전의 저장은 이어받는다. 대장 수치처럼 저장 검증에 쓰이는 값을 바꾸면 이전 버전도 함께 등록한다. 영구 진행과 전투 체크포인트는 별개이며 콘텐츠/세션 정합 검사를 건너뛰지 않는다. 전투 데이터를 바꾸는 작업은 이전 저장이 읽히는지 함께 확인한다.

저장 실패 이벤트는 전투 캔버스를 초기화하지 않는다. 체크포인트 쓰기가 성공하면 실패 상태를 해제한다. 수동 저장 후 나가기 실패 시 현재 판을 유지하여 다시 저장할 수 있다. 저장소가 막혔거나 다른 탭이 판을 이어받았으면 붙잡지 않고 나간다.

전투 체크포인트의 숫자 게이트 투과 속성은 필드의 게이트 ID를 기준으로 검증하며, 속성이 없는 이전 체크포인트도 같은 게이트 판정으로 복원한다.

본편 출격 저장에는 첫 보스 진입 체크포인트도 함께 보관한다. 보스 패배 이후 결과 대기 상태를 저장하고, 다시 열면 동일 출격 번호의 보스 재도전 또는 패배 정산을 선택한다. 복구한 전투가 실제 보스 진입 상태인지 같은 출격·레벨·규칙으로 검증한다. 최종 정산 전에만 되돌릴 수 있다.

## 원본

- [assets/app/product.js](../../../../../assets/app/product.js)
- [assets/app/app.js](../../../../../assets/app/app.js)
- [assets/app/backup.js](../../../../../assets/app/backup.js)
- [assets/app/writer.js](../../../../../assets/app/writer.js)
- [assets/persistence/repository.js](../../../../../assets/persistence/repository.js)
- [assets/persistence/envelope.js](../../../../../assets/persistence/envelope.js)
- [assets/persistence/idb.js](../../../../../assets/persistence/idb.js)
- [assets/battle/runtime.js](../../../../../assets/battle/runtime.js)

## 관련 객체

[출격 해금·전투 정산](progress-settlement.md) · [캠페인 출격](campaign.md) · [development.md](../../development.md)

[시스템 조회](index.md) · [객체 조회](../../objects-index.md)
