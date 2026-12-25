# VD04 · 마을 레이어 검토
VD02 원지형 유지. V1 본부 고정, V2 수직 탐색, V3 이후 전체 이동. V4 증축 보류. 원경 침식은 유지한다. 송신탑, 진료소 등 기능 해금과 NPC 이동은 구현 범위 밖이다.
ZIP 해제 후 VD04.html을 브라우저에서 연다. 단계 버튼으로 전환하고 화면을 끈다. V3부터 확대·축소 가능. 검토 전용 합성 이미지 사용.
vd4에서 python layers.py → python assemble.py → python verify.py → node test.cjs. Pillow, NumPy, SciPy 필요. preview.py는 VD02에서 재사용한 HTML 템플릿이며 직접 실행하지 않는다. base.webp 위에 stageN.json 배열 순서대로 [파일명, 좌상단 X,Y, 폭, 높이]를 적용한다. V1.json 등은 과거 배치를 참고한 제작 입력이다.
woodTrail과 stoneTrail은 (190,950)에 놓는 경로 오버레이. 두 절벽에 걸친 접지용 주변 지형 일부 포함. stairs는 V3부터 동쪽으로 이어지는 기존 직선 계단. 지면 차도는 정문과 정비소 구간만 지원한다. 침식 수목·균열·안개 등은 독립 PNG와 haze 레이어로 분리했다.
잔여 검수는 실기기 조작, 초기 캠프 동쪽 경계, V3 방벽 연결 및 도로 가장자리, 계단과 건물 접지, 조명과 침식 애니메이션. 미채택, 제품 연결 없음.

[VD04 ZIP](https://drive.google.com/file/d/1uPPzUdCmMHOXeA_UQsi6aDNICBMePh2k/view) · [검토 HTML](https://drive.google.com/file/d/1zL4veM0ir86u5YxOw-2bfYQA06bM5wZL/view)

- life.png 1NWs_WPnkOUGpXI4vQymWXIH8RcCnoEil
- camp.png 1T_71R0PDYXe8tECNLdrmmINJN9Fr-0Os
- wood.png 14WrD9jCdK_TOwG279_zw7Bn2EQDyHi0j
- stone.png 1r3lDZwhFjx3me2sLe3-Z0IEIJtzqPFhD
- blight.png 14hC_NuWtFNGl_mtzUKRgUdt_yx_F2GLk
- stages.jpg 1Ez50SamGJ7zbJIoRJTstN1z9UsWqQE5P
- route.jpg 1LLTt9oCgYFjCDJEwgE7sAbUt8_ke3n0a
- town.jpg 10HJiZxWHKQOytqQcPwkl4JFUvY0pQ7Vj
- thorn.png 1_DUct78WVf-1kLiiVVA3cc60v7TvDdop
- woodTrail.webp 1wOb8jSXKJq23oPGn4ugzUHsDdZuoIdpy
- stoneTrail.webp 1p19y4MwOOMfGQJE4y7VXJaThoDHfZXY0

2026-12-25: route.jpg, town.jpg는 과거 비교/출력 증거로 [보관 원장](../../../art-concepts/IMAGE-ARCHIVE.json)에 따라 Drive 원본과 고정 Git 이력을 보존하고 현행 트리에서 제외한다. 필요한 경우 원본을 복원해 검수한다.
