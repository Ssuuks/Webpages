---
wiki_kind: "squad-object"
object_id: "system:save-recovery"
object_kind: "systems"
aliases: ["세이브 관리", "새 슬롯", "저장", "새 게임", "세이브"]
---

# 저장·복구·새 게임

제품 조회 — 실제 구현의 소유권은 아래 파일에 있다.

게임은 앱 계층이 저장소(IndexedDB)에 한 번에 확정해 저장한다. `save.js`와 `store.js`에 남은 저장·불러오기 함수는 게임이 쓰지 않는 옛 경로다. 저장 읽기 오류가 곧 데이터 삭제는 아니다. 복구 코드와 기존 저장을 보존한 별도 새 게임 경로를 제공한다. 영구 진행과 전투 체크포인트는 별개이며 콘텐츠/세션 정합 검사를 건너뛰지 않는다. 전투 데이터를 바꾸는 작업은 이전 저장이 읽히는지 함께 확인한다.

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
