# 인연 그림의 배경 초점 검수

[기준 커밋 63249214](https://github.com/Ssuuks/Webpages/commit/63249214ef65bd57bc1708d1d922d09019bfa2e3) 위에 적용한 제품 파생본이다. 55편 57장 중 이슬 5장은 제외했다. 나머지 52장 중 34장에 적용했다(약 12 · 중 20 · 강 2). 기존 13장과 2026-12-27 사용자가 제공해 채택한 짤랑 v02 5장은 제공된 초점 그대로 유지한다. 독립 검토와 사용자 승인을 기다린다.

## 비교판

처음 다섯 장은 위에 기존 제품·새 제품·기존 VN·새 VN, 아래에 두 곳의 2배 확대 전후를 배치했다. 나머지 비교판은 동료별로 기존 제품·새 제품·실제 VN(390×844) 순이다. 짤랑의 새 비교판만 직전 #740 `35689bd4` 제품과 v02 제품 2열 정적 비교이며 새 VN 캡처는 아직 확인하지 않았다. 비교용 축소판은 제품에서 읽지 않는다. 픽셀 판정에는 아래 표의 원본과 제품을 사용한다.

| 첫 비교 | 확인한 경계 |
| --- | --- |
| [뭉치 1](boards/mungchi-bond01.webp) | 야외 원경의 산과 망루, 모자 옆 잔머리와 두 손에 든 빵 |
| [모루 1](boards/fox-bond01.webp) | 근접 팔씨름, 묶은 머리와 맞잡은 손, 탁자 |
| [보리 3](boards/bori-bond03.webp) | 실내 약병 선반, 양갈래 머리와 손가락, 끌어안은 빵 |
| [영차 1](boards/newt-bond01.webp) | 실내 식탁, 고글 옆 머리카락과 장갑, 수첩 선 |
| [딸깍 3](boards/click-bond03.webp) | 빗속의 손끝과 젖은 머리카락, 물방울과 카메라 |

[이슬 2·5편](boards/sprite.webp)의 숲과 시장처럼 장소를 알아볼 수 있게 원경을 조정했다. 겹친 잔머리는 사이에 보이는 배경까지 일부 남겼다. 딸깍 3편은 팔 사이 배경을 잘라낸 뒤 물방울을 다시 보호했다. 영차 4편의 헬멧과 방울 1편의 모자 둘레는 보호선을 좁혔다. 뭉치 4편은 머리에 붙은 등불 전체를 보호했다.

**모바일 확인 범위** · Chromium 터치 에뮬레이션에서 Test Lab의 제품 VN 재생기를 사용했다. 직전 #740 `35689bd4` 기준으로 320×568, 360×640, 390×844에서 각 그림의 첫 표시 지점 57개씩을 캡처했다. 이후 대체한 짤랑 5장은 실제 VN 캡처를 다시 확인해야 한다. 이미지 디코딩과 크기·대사 패널 표시·가로 넘침·페이지 오류를 검사했다. 실기기는 확인하지 않았다.

**기존 구도에서 남는 제약** · [320×568 화면](boards/320.webp)에서 딸깍 4편 카메라, 으뜸 1편 달걀, 보리 1편 아래 스케치 일부가 대사·그라데이션과 겹친다. 짤랑 2편은 새 정본으로 바뀌었으므로 기존 캡처를 재검수 대상으로 표시했다. 인물과 이 소품의 원화 픽셀은 보호했다. 구도와 대사창은 그대로 두었다. 짤랑 2편은 새 정본의 구도를 유지했으며 실제 재생에서 소품 가림을 추가 검수한다.

## 제작과 검증

- [장면 설정](scenes.json)에 원본 SHA-256, 이전 제품 SHA-256·Git blob·바이트, 처리 판단과 보호 영역을 기록했다. [납품 대장](../../ART-DELIVERY.json)의 원본 참조·승인 기록·제품 ID·연결을 유지하고 변경한 파일의 바이트·SHA-256·Git blob만 갱신했다. 이슬과 유지본 23장은 승인된 제품 해시를 검사한다. 짤랑 v02 5장은 새 원본 참조와 제품 해시를 갱신했으며 `supersededFocus`·`comparisonPrevious`에 이전 설정과 비교 기준을 보존한다.
- [처리 스크립트](render.py)는 기존 제품을 다시 압축하지 않도록 항상 납품 대장의 정본에서 시작한다. 처리한 정본은 모두 900×1600이다. 모델·외부 API·추가 이용료 없이 CPU에서 동작한다.
- 225×400 기준 좌표를 4배로 환산한다. 장면마다 수동 분할한 `protect` 다각형을 합치고 `gaps`를 빼고 `details`를 더한다. 4px 여유를 둔 뒤 바깥으로만 거리에 따라 합성 비율을 올린다(`feather` 10 또는 기본 19px). 인물 색이 배경으로 퍼지지 않게 배경의 색에 마스크를 곱하고 같은 커널로 흐린 마스크 값으로 나눈다.
- `depth`는 장면에서 추정한 원경 끝과 근경 시작의 y좌표다. 근경 1.3px, 중간은 원경의 55%, 원경 약·중·강은 각각 3.2·4.8·6px 가우시안 표준편차다. 높이에 따라 인접한 두 결과를 보간한다. `keep`과 `reference`는 저장하지 않는다.
- [변경 기록](manifest.json)은 제품 34장의 해시·용량과 보호 픽셀 통계다. 합성 직후 정본과 비교한 보호 영역 34,733,345픽셀 중 차이 0개. WebP q95 저장 후 다시 읽어 같은 영역에서 측정한 RGB 채널 평균 절대 오차는 0.709~1.482/255, PSNR은 40.84~45.95dB다. 34장 합계는 9,516,360 → 12,528,508바이트다. 최대 518,928바이트, 기존 지연 로딩을 유지한다.
- [제품 테스트](../../../tests/ar-product-rules/bond-cg.mjs)는 55편 지문과 57개 납품·제품 경로·서비스워커·원본 및 제품 해시를 대조한다. 성능이나 사용자 시각 승인을 대신하지 않는다.

## 다시 실행하기

저장소 루트에서 Python 3.12, Pillow 13.0.0(libwebp 1.6.0), NumPy 2.3.5, SciPy 1.17.0으로 실행했다. 인코더 버전이 다르면 제품 바이트가 달라질 수 있다. 기본 실행은 파일을 쓰지 않고 정본에서 재계산하여 대조한다.

```sh
F=squad/art-concepts/bond-cg/focus
python "$F/render.py" --pilot /tmp/bond-pilot --masks /tmp/bond-masks
python "$F/render.py"
node --test squad/tests/ar-product-rules/unit.mjs
# 설정 변경 후 제품과 납품 기록을 갱신할 때
python "$F/render.py" --write
git add squad/assets/town/story-*-bond*.webp squad/art-concepts/ART-DELIVERY.json "$F"
node squad/tools/wiki.mjs
node squad/tools/wiki.mjs check
```

비교판 재생성에는 Playwright, Chromium, DejaVu Sans가 필요하다. 별도 터미널에서 `python -m http.server 3021 --bind 127.0.0.1 --directory squad`를 실행한다. 아래는 같은 VN 재생기에서 기존 제품만 교체해 첫 다섯 장을 비교하는 방법이다.

```sh
R=$(mktemp -d)
git archive 63249214ef65bd57bc1708d1d922d09019bfa2e3 'squad/assets/town/story-*-bond*.webp' | tar -x -C "$R"
python squad/dev/vn/bond-focus.py "$R/before" --pilot --preview "$R/squad/assets/town"
python squad/dev/vn/bond-focus.py "$R/after"
python "$F/boards.py" "$R/squad/assets/town" "$R/before" "$R/after"
```

## 장면별 결과

각 동료 이름은 비교판으로, 제품 이름은 실제 WebP로 연결된다. 이슬은 승인 기준으로만 포함했다.

| 동료 | 제품 | 정본 | 처리 | 보호 대상 또는 유지 근거 |
| --- | --- | --- | --- | --- |
| [보리](boards/bori.webp) | [bori-bond01](../../../assets/town/story-bori-bond01.webp) | [원본](../../../art-concepts/bond-cg/v01/br_bori_bond_01-v01.webp) | 중 | 의자·약가방·스케치·돋보기 |
| [보리](boards/bori.webp) | [bori-bond02-record](../../../assets/town/story-bori-bond02-record.webp) | [원본](../../../art-concepts/ap-vn-bg/town-cg-refresh/v01/bori-bond02-record-v02.webp) | 유지 | 이미 흐린 진료실과 기록지 |
| [보리](boards/bori.webp) | [bori-bond03](../../../assets/town/story-bori-bond03.webp) | [원본](../../../art-concepts/bond-cg/v01/br_bori_bond_03-v01.webp) | 중 | 양갈래 머리·빵·가방 |
| [보리](boards/bori.webp) | [bori-bond04](../../../assets/town/story-bori-bond04.webp) | [원본](../../../art-concepts/bond-cg/v01/br_bori_bond_04-v01.webp) | 유지 | 청진기 근접·배경이 이미 흐림 |
| [보리](boards/bori.webp) | [bori-bond05](../../../assets/town/story-bori-bond05.webp) | [원본](../../../art-concepts/bond-cg/v01/br_bori_bond_05-v01.webp) | 약 | 그림책·손·벤치와 발끝 |
| [보리](boards/bori.webp) | [bori-bond05-doodles](../../../assets/town/story-bori-bond05-doodles.webp) | [원본](../../../art-concepts/ap-vn-bg/town-cg-refresh/v01/bori-bond05-doodles-v02.webp) | 유지 | 광장과 망루가 이미 흐림 |
| [쪽지](boards/cat.webp) | [cat-bond01](../../../assets/town/story-cat-bond01.webp) | [원본](../../../art-concepts/bond-cg/v01/br_cat_bond_01-v01.webp) | 중 | 메모·빵과 장갑·접시 |
| [쪽지](boards/cat.webp) | [cat-bond02](../../../assets/town/story-cat-bond02.webp) | [원본](../../../art-concepts/bond-cg/v01/br_cat_bond_02-v01.webp) | 유지 | 별 그림과 얼굴 근접·기존 흐림 |
| [쪽지](boards/cat.webp) | [cat-bond03](../../../assets/town/story-cat-bond03.webp) | [원본](../../../art-concepts/bond-cg/v01/br_cat_bond_03-v01.webp) | 중 | 손든 팔·회의도와 책상 |
| [쪽지](boards/cat.webp) | [cat-bond04](../../../assets/town/story-cat-bond04.webp) | [원본](../../../art-concepts/bond-cg/v01/br_cat_bond_04-v01.webp) | 약 | 종이비행기·피크닉 바구니와 돗자리 |
| [쪽지](boards/cat.webp) | [cat-bond05](../../../assets/town/story-cat-bond05.webp) | [원본](../../../art-concepts/bond-cg/v01/br_cat_bond_05-v01.webp) | 유지 | 봉투와 얼굴 근접·기존 보케 |
| [딸깍](boards/click.webp) | [click-bond01](../../../assets/town/story-click-bond01.webp) | [원본](../../../art-concepts/bond-cg/v01/br_click_bond_01-v01.webp) | 약 | 카메라·벚꽃·건네는 손 |
| [딸깍](boards/click.webp) | [click-bond02](../../../assets/town/story-click-bond02.webp) | [원본](../../../art-concepts/bond-cg/v01/br_click_bond_02-v01.webp) | 중 | 머리카락·리본·헤드폰과 카메라 |
| [딸깍](boards/click.webp) | [click-bond03](../../../assets/town/story-click-bond03.webp) | [원본](../../../art-concepts/bond-cg/v01/br_click_bond_03-v01.webp) | 약 | 빗줄기 속 머리카락·손끝·카메라 |
| [딸깍](boards/click.webp) | [click-bond04](../../../assets/town/story-click-bond04.webp) | [원본](../../../art-concepts/bond-cg/v01/br_click_bond_04-v01.webp) | 약 | 카메라·손바닥·탁자 |
| [딸깍](boards/click.webp) | [click-bond05](../../../assets/town/story-click-bond05.webp) | [원본](../../../art-concepts/bond-cg/v01/br_click_bond_05-v01.webp) | 중 | 머리핀·헤드폰·열린 카메라 가방 |
| [으뜸](boards/eutteum.webp) | [eutteum-bond01](../../../assets/town/story-eutteum-bond01.webp) | [원본](../../../art-concepts/bond-cg/v01/br_eutteum_bond_01-v01.webp) | 약 | 높은 머리와 달걀·식탁 |
| [으뜸](boards/eutteum.webp) | [eutteum-bond02](../../../assets/town/story-eutteum-bond02.webp) | [원본](../../../art-concepts/bond-cg/v01/br_eutteum_bond_02-v01.webp) | 중 | 창가의 머리카락·펜과 장부 더미 |
| [으뜸](boards/eutteum.webp) | [eutteum-bond03](../../../assets/town/story-eutteum-bond03.webp) | [원본](../../../art-concepts/bond-cg/v01/br_eutteum_bond_03-v01.webp) | 약 | 두 손과 펼친 기록장 |
| [으뜸](boards/eutteum.webp) | [eutteum-bond04](../../../assets/town/story-eutteum-bond04.webp) | [원본](../../../art-concepts/bond-cg/v01/br_eutteum_bond_04-v01.webp) | 약 | 필기하는 손·펜과 두 권의 책 |
| [으뜸](boards/eutteum.webp) | [eutteum-bond05](../../../assets/town/story-eutteum-bond05.webp) | [원본](../../../art-concepts/bond-cg/v01/br_eutteum_bond_05-v01.webp) | 중 | 손을 뻗은 두꺼운 책과 머리끈 |
| [모루](boards/fox.webp) | [fox-bond01](../../../assets/town/story-fox-bond01.webp) | [원본](../../../art-concepts/bond-cg/v01/br_fox_bond_01-v01.webp) | 중 | 팔씨름하는 두 손과 탁자 |
| [모루](boards/fox.webp) | [fox-bond02](../../../assets/town/story-fox-bond02.webp) | [원본](../../../art-concepts/bond-cg/v01/br_fox_bond_02-v01.webp) | 약 | 곰인형·손·세숫대야와 비누 |
| [모루](boards/fox.webp) | [fox-bond03](../../../assets/town/story-fox-bond03.webp) | [원본](../../../art-concepts/bond-cg/v01/br_fox_bond_03-v01.webp) | 중 | 글러브·리본과 링 로프 |
| [모루](boards/fox.webp) | [fox-bond04](../../../assets/town/story-fox-bond04.webp) | [원본](../../../art-concepts/bond-cg/v01/br_fox_bond_04-v01.webp) | 중 | 뜨거운 접시·양손과 앞치마 |
| [모루](boards/fox.webp) | [moru-bond05-carry](../../../assets/town/story-moru-bond05-carry.webp) | [원본](../../../art-concepts/ap-vn-bg/town-cg-refresh/v01/moru-bond05-carry-v02.webp) | 유지 | 부축하는 근접 장면·기존 흐림 |
| [뭉치](boards/mungchi.webp) | [mungchi-bond01](../../../assets/town/story-mungchi-bond01.webp) | [원본](../../../art-concepts/bond-cg/v01/br_mungchi_bond_01-v01.webp) | 중 | 모자·머플러·빵과 벤치 |
| [뭉치](boards/mungchi.webp) | [mungchi-bond02-old-photo](../../../assets/town/story-mungchi-bond02-old-photo.webp) | [원본](../../../art-concepts/ap-vn-bg/town-cg-refresh/v01/mungchi-bond02-old-photo-v02.webp) | 유지 | 사진 바깥의 광장이 이미 흐림 |
| [뭉치](boards/mungchi.webp) | [mungchi-bond02-pose](../../../assets/town/story-mungchi-bond02-pose.webp) | [원본](../../../art-concepts/ap-vn-bg/town-cg-refresh/v01/mungchi-bond02-pose-v02.webp) | 유지 | 브이 포즈와 머플러·기존 흐림 |
| [뭉치](boards/mungchi.webp) | [mungchi-bond03](../../../assets/town/story-mungchi-bond03.webp) | [원본](../../../art-concepts/bond-cg/v01/br_mungchi_bond_03-v01.webp) | 중 | 양손·양동이와 손전등 |
| [뭉치](boards/mungchi.webp) | [mungchi-bond04](../../../assets/town/story-mungchi-bond04.webp) | [원본](../../../art-concepts/bond-cg/v01/br_mungchi_bond_04-v01.webp) | 중 | 맞잡은 손·모자·벤치 |
| [뭉치](boards/mungchi.webp) | [mungchi-bond05](../../../assets/town/story-mungchi-bond05.webp) | [원본](../../../art-concepts/bond-cg/v01/br_mungchi_bond_05-v01.webp) | 중 | 양팔·침대와 베개 |
| [나비](boards/nabi.webp) | [nabi-bond01](../../../assets/town/story-nabi-bond01.webp) | [원본](../../../art-concepts/bond-cg/v01/br_nabi_bond_01-v01.webp) | 중 | 옆머리·장갑·벤치 |
| [나비](boards/nabi.webp) | [nabi-bond02](../../../assets/town/story-nabi-bond02.webp) | [원본](../../../art-concepts/bond-cg/v01/br_nabi_bond_02-v01.webp) | 유지 | 머리카락·부서진 벤치가 화면을 채우고 풀밭은 이미 부드러움 |
| [나비](boards/nabi.webp) | [nabi-bond03](../../../assets/town/story-nabi-bond03.webp) | [원본](../../../art-concepts/bond-cg/v01/br_nabi_bond_03-v01.webp) | 유지 | 비 오는 창가·서류와 머리카락 근접 |
| [나비](boards/nabi.webp) | [nabi-bond04](../../../assets/town/story-nabi-bond04.webp) | [원본](../../../art-concepts/bond-cg/v01/br_nabi_bond_04-v01.webp) | 약 | 손가락·총신·나비 머리핀 |
| [나비](boards/nabi.webp) | [nabi-bond05](../../../assets/town/story-nabi-bond05.webp) | [원본](../../../art-concepts/bond-cg/v01/br_nabi_bond_05-v01.webp) | 유지 | 달빛 아래 잔머리와 총신·원경이 이미 흐림 |
| [영차](boards/newt.webp) | [newt-bond01](../../../assets/town/story-newt-bond01.webp) | [원본](../../../art-concepts/bond-cg/v01/br_newt_bond_01-v01.webp) | 강 | 수첩·장갑·저녁 식탁 |
| [영차](boards/newt.webp) | [newt-bond02](../../../assets/town/story-newt-bond02.webp) | [원본](../../../art-concepts/bond-cg/v01/br_newt_bond_02-v01.webp) | 강 | 옮기는 밥상·그릇·네 다리와 손 |
| [영차](boards/newt.webp) | [newt-bond03](../../../assets/town/story-newt-bond03.webp) | [원본](../../../art-concepts/bond-cg/v01/br_newt_bond_03-v01.webp) | 중 | 꽃·맞잡은 손·그릇과 공구 |
| [영차](boards/newt.webp) | [newt-bond04](../../../assets/town/story-newt-bond04.webp) | [원본](../../../art-concepts/bond-cg/v01/br_newt_bond_04-v01.webp) | 중 | 수건·손·정비 공구와 작업대 |
| [영차](boards/newt.webp) | [newt-bond05](../../../assets/town/story-newt-bond05.webp) | [원본](../../../art-concepts/bond-cg/v01/br_newt_bond_05-v01.webp) | 유지 | 얼굴과 손 근접·기존 흐림 |
| [방울](boards/penguin.webp) | [penguin-bond01](../../../assets/town/story-penguin-bond01.webp) | [원본](../../../art-concepts/bond-cg/v01/br_penguin_bond_01-v01.webp) | 중 | 무전기·손짓·흰색 동작선 |
| [방울](boards/penguin.webp) | [penguin-bond02](../../../assets/town/story-penguin-bond02.webp) | [원본](../../../art-concepts/bond-cg/v01/br_penguin_bond_02-v01.webp) | 약 | 모자·침대·무전기와 손전등 |
| [방울](boards/penguin.webp) | [penguin-bond03](../../../assets/town/story-penguin-bond03.webp) | [원본](../../../art-concepts/bond-cg/v01/br_penguin_bond_03-v01.webp) | 중 | 두 무전기와 양쪽 장갑 |
| [방울](boards/penguin.webp) | [penguin-bond04](../../../assets/town/story-penguin-bond04.webp) | [원본](../../../art-concepts/bond-cg/v01/br_penguin_bond_04-v01.webp) | 유지 | 근접 무전기·기존 야경 보케 |
| [방울](boards/penguin.webp) | [penguin-bond05](../../../assets/town/story-penguin-bond05.webp) | [원본](../../../art-concepts/bond-cg/v01/br_penguin_bond_05-v01.webp) | 약 | 안테나·무전기와 어깨 |
| [짤랑](boards/puppy.webp) | [puppy-bond01](../../../assets/town/story-puppy-bond01.webp) | [정본 v02](../v02/br_puppy_bond_01-v02.jpg) | 유지 | 사용자 제공 구도와 초점·양갈래 머리·청구서·가방 |
| [짤랑](boards/puppy.webp) | [puppy-bond02](../../../assets/town/story-puppy-bond02.webp) | [정본 v02](../v02/br_puppy_bond_02-v02.jpg) | 유지 | 사용자 제공 구도와 초점·동전함·손·얼굴 |
| [짤랑](boards/puppy.webp) | [puppy-bond03](../../../assets/town/story-puppy-bond03.webp) | [정본 v02](../v02/br_puppy_bond_03-v02.jpg) | 유지 | 사용자 제공 구도와 초점·도장판·손가락 |
| [짤랑](boards/puppy.webp) | [puppy-bond04](../../../assets/town/story-puppy-bond04.webp) | [정본 v02](../v02/br_puppy_bond_04-v02.jpg) | 유지 | 사용자 제공 구도와 초점·동전 봉투·손·표 |
| [짤랑](boards/puppy.webp) | [puppy-bond05](../../../assets/town/story-puppy-bond05.webp) | [정본 v02](../v02/br_puppy_bond_05-v02.jpg) | 유지 | 사용자 제공 구도와 초점·카메라·사진벽·책·진열대 |
| [이슬](boards/sprite.webp) | [sprite-bond01](../../../assets/town/story-sprite-bond01.webp) | [원본](../../../art-concepts/bond-cg/v01/br_sprite_bond_01-v01.webp) | 제외 | 이슬 1편 제외 |
| [이슬](boards/sprite.webp) | [sprite-bond02](../../../assets/town/story-sprite-bond02.webp) | [원본](../../../art-concepts/bond-cg/v01/br_sprite_bond_02-v01.webp) | 제외 | 이슬 2편 승인 기준 |
| [이슬](boards/sprite.webp) | [sprite-bond03](../../../assets/town/story-sprite-bond03.webp) | [원본](../../../art-concepts/bond-cg/v01/br_sprite_bond_03-v01.webp) | 제외 | 이슬 3편 제외 |
| [이슬](boards/sprite.webp) | [sprite-bond04](../../../assets/town/story-sprite-bond04.webp) | [원본](../../../art-concepts/bond-cg/v01/br_sprite_bond_04-v01.webp) | 제외 | 이슬 4편 비석 보존 |
| [이슬](boards/sprite.webp) | [sprite-bond05](../../../assets/town/story-sprite-bond05.webp) | [원본](../../../art-concepts/bond-cg/v01/br_sprite_bond_05-v01.webp) | 제외 | 이슬 5편 승인 기준 |
