# 390×844 모바일 UX 검증

`main` `abcd9f72`(v2.87.2)와 v2.87.3을 Chromium의 터치 뷰포트로 비교했다. 캡처는 왼쪽이 변경 전, 오른쪽이 변경 후다. 수비대·후반 레벨은 별도 검수 저장을 사용했다.

| 화면 | 비교 | 확인한 변화 |
| --- | --- | --- |
| 원화가 없는 오프라인 마을 | [WebP](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/ux-audit/town-offline.webp) | 능선과 이름표가 있던 자리에 현재 단계의 건물과 길을 그린다. 드래그와 전체 보기, 시설 목록과 본부 진입이 작동한다. |
| 코인 0개의 첫 밤 행렬 | [WebP](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/ux-audit/raid-shortage.webp) | 부족한 소모품을 고르기 전에 알 수 있다. 무료 직접 방어와 성공 보상은 곧바로 보인다. |
| 수비대 막사 | [WebP](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/ux-audit/barracks.webp) | 위에서 브리핑으로 돌아가며 선택한 소모품과 펼친 항목을 유지한다. 출전 가능 병력과 부상 수가 함께 보인다. |
| 감시탑 침식 | [WebP](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/ux-audit/fort.webp) | 감시탑 가동 중단, 잠든 주민, 유료 복구 견적, 무료 의뢰를 한 화면에서 구분한다. |
| 2회차 L60 | [WebP](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/ux-audit/boss-hud.webp) | 4px였던 체력 막대가 163px로 표시되고, 보스 이름·패턴·접근 시간을 함께 읽을 수 있다. |
| 첫 행렬 내려찍기 | [WebP](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/ux-audit/raid-warning.webp) | 사격·스킬 효과 사이에서 빨간 위험 범위의 경계와 방향 표식이 유지된다. 경계는 기존 충돌 범위를 따랐다. |

## 이미지와 용량

대체 마을은 기존 `ridge.webp`(1536×1024, 221,766바이트)와 `atlas.webp`(2048×1215, 691,230바이트)를 사용한다. 배경은 768×432 논리 좌표의 마을에 맞추고, 건물 도트는 단계별 원화의 터치 영역 안에 맞춘다. 방어 화면 기본 표식과 전투 숫자·경고는 CSS와 기존 도트 렌더러로 그린다. 실사용 그림 파일의 추가 용량은 0바이트다.

| HTTPS 빈 캐시 | 전체 설치 응답 본문 · 전 → 후 (바이트) | 오프라인 캐시 본문 · 전 → 후 (바이트) |
| --- | --- | --- |
| 새 저장 · 피난 캠프 | 11,058,705 → 8,261,494 | 6,905,345 → 4,803,747 |
| 진척 저장 · 고갯읍 | 11,104,553 → 8,307,342 | 6,905,345 → 4,812,353 |

로컬 HTTPS 서버의 `Content-Length` 합과 Cache Storage의 응답 본문 크기를 따로 쟀다. 기존 설치는 마을 원화 넷을 담았다. 적용 뒤 새 저장은 캠프 708,224바이트, 진척 저장은 고갯읍 716,830바이트를 각각 한 번만 받았다. 미방문 단계에서 대체 마을과 시설을 열고, 연결 복귀 이벤트 뒤 그 단계 원화가 한 번 추가되며 다시 오프라인에서 열리는 것을 확인했다. Chromium에서 연결 단절을 에뮬레이션하고, 복귀 뒤 브라우저의 `online` 이벤트를 재현했다.

모래 고개에서 전투 아틀라스 3페이지, 눈보라 기지·L60에서 4페이지, 그리는 중 늦은 굽기 0을 확인했다. 눈보라 기지 레이어와 후속 시안은 게임 요청·설치 용량에 들어가지 않는다.
