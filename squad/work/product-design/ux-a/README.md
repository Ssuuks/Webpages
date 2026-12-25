# UX-A 공통 UI 후보 라이브러리 (UX-A01/A02)
- manifest: `squad/assets/ui/manifest.json`
- gallery: `squad/assets/ui/gallery.html` (checkout 후 저장소 루트에서 `python -m http.server 8000`, 브라우저에서 `/squad/assets/ui/gallery.html`)
- 원본 보존: `squad/art-concepts/remaster/batches/UX-A-01/sources/` 및 `UX-A-02/sources/`
- 검증: `node squad/work/product-design/ux-a/validate-ui-library.cjs`
- 재현 도구: `extract-atlas.cjs`; atlas 파일의 실제 픽셀을 수동 지정 외곽선으로 분리. 새 UI 도형을 그리지 않음.
- 상태: candidate=미채택 후보, productLinked=false. 공식 문장 두 개는 원본 디자인 채택만 true.
- 원본은 #419/#420/#423에서 인수하되 UI 구현 코드는 병합하지 않음.
- 원본의 백합 문장 프레임 제외. 전술 카드 테마를 실제 게임의 등급으로 해석하지 않는다.
- 출격 V06은 텍스트 포함 보존, 외곽 정리 필요. 승리/패배도 기존 분리본 외곽 정리 필요.
- PNG는 무손실 원본 픽셀, 저장 블록 DEFLATE 사용으로 용량이 다소 큼. 향후 무손실 최적화 가능.
- 9-slice: 장식형 이미지는 fixed-ratio. compact 버튼 3종·슬라이더 트랙은 가로 확장 후보, 신규 단순 네이비/아이보리 패널 2종은 9-slice 후보. 브라우저 검증 전 확장 적용 금지.
- 미완: 본부/마을/훈련/정비/인연 등 의미별 추가 아이콘, 실제 데이터 기준 등급 카드, 게이지 결합 실검증, 보상 상자, 출격 텍스트 없는 파생본, 승패 배너 외곽 및 장식/명판. 기존 후보 중 실제 런타임 매핑 확인 후 진행.

## UX-A02 추가 납품
- 신규 원본 ImageGen 1장 및 투명 분리 PNG 13종 (패널 3, 카드 3, HUD 5, 슬라이더 2).
- 총 80개 제품 후보: 기존 원본 재분리 61 + 기존 분리본/공식 원본 6 + 신규 분리 13.
- 비교 보드: [당시 비교 이미지](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/remaster/batches/UX-A-02/comparison.png). 동일 바이트는 [보관 원장](../../../art-concepts/IMAGE-ARCHIVE.json)에 따라 Drive ZIP에도 보존한다.
- 신규 원본 및 분리본의 SHA-256, 크기, 알파 수치 로컬 검증 및 Drive→GitHub 전달 직전 재검증 완료.
- 신규 카드 프레임은 실제로 중앙이 투명한 오버레이이며 등급 신규 기능 아님. 모든 후보 제품 미연결.
