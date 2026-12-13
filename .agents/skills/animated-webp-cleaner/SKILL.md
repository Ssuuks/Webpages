---
name: animated-webp-cleaner
description: Convert single-color-background character GIF animations to transparent lossless animated WebP, or clean existing transparent animations. Preserve original dimensions, frame count, order, per-frame durations and loop; apply medium-plus black outline, remove isolated specks, and stabilize head edges without redrawing. Use for GIF 투명 WebP 전환, 외곽선 보강, 허공 점 제거, 머리카락 지글거림 개선.
---

# Animated WebP Cleaner — medium_plus_outline

## 필수 규칙
- 생성된 모션의 후처리는 Python 코드만 사용한다. ImageGen 재생성, 리사이징, 크롭, 프레임 보간/삭제, 포즈/디자인 변경 금지. 원본 및 사용자 채택본 불변.
- 입력과 출력의 canvas, 프레임 수/순서/각 duration/총 duration/loop 유지. 출력은 무손실 RGBA animated WebP. 프레임 자동 병합 시 full-frame mux fallback. 실패 결과는 납품 금지.
- 단색 고채도 배경과 단일 연결 캐릭터가 기본 적용 대상. 키색과 의상색 중복, 가장자리 잘림, 분리된 소품/VFX, 다색 배경은 별도 마스크 검토/HOLD. 작은 분리 소품도 의도된 요소인지 확인. 자동 결과는 아트 전담 시각 검수 필수.
- 후속 모션 생성은 캐릭터 manifest의 사용자 채택 Clean을 입력으로 삼는다. 생성 자체와 이 Skill 후처리는 분리한다. 이미 승인한 애니메이션에는 자동 재처리 금지.

## 실행 (저장소 루트)
```bash
python -m pip install -r .agents/skills/animated-webp-cleaner/requirements.txt
python .agents/skills/animated-webp-cleaner/scripts/clean.py input.gif output.webp --report report.json --preview preview.png
```
- 기본 auto: 단색 배경이면 chroma-key, despill, 고립점 제거, medium-plus 검은 외곽선, 머리 외곽 스무딩, 잔여 점 제거. alpha 입력은 아웃라인 중첩을 방지하기 위해 기본 추가 outline=0. 이미 합격한 파일은 처리하지 않는다.
- medium_plus 실행 기본값: key mode outline=2 (안쪽 1px 검정 + 바깥쪽 최대 1px 반투명 coverage 0.4), head-ratio=0.19, strength=0.65. 숫자는 원본 픽셀 단위이며 제품 규격이 아니다. 사용자 승인 쪽지 중간+ 스타일에 맞춘 실측 보정값이며 수동 결과와 픽셀 동일성을 보장하지 않는다.
- 키색 지정: `--mode key --key-rgb R G B`; 이미 투명한 미보강 파일에 신규 외곽선이 필요한 경우 `--mode alpha --outline 2`; 더 얇게 `--outline 1`, 외곽 보강 제외 `--outline 0`. 분리점만 정리할 때 `--mode alpha --outline 0 --head-ratio 0`. 머리 위치가 다르거나 비인간형이면 head-ratio/strength 조절 또는 0.
- 합격 조건: report의 dimensions/프레임/duration/loop 및 lossless_pixels_verified, 연결 성분 확인. 밝은/어두운 배경의 실제 프레임과 재생을 직접 검수(머리 깜빡임/볼륨, 키색 잔상, 정체성, 소품 보존). 스무딩은 공간 처리로 시간축 flicker 제거를 보장하지 않는다. 필요한 경우 원본에서 국소 재실행하고 중첩 보정 금지.
- 제작 manifest에 실제 파일, 원본/파생 관계, SHA, 크기/프레임/duration/loop, Skill 버전/옵션, 검수 및 제품 미적용 상태를 기록한다. ART-DELIVERY가 제품 납품/binding 정본이다. U02 전에는 제작용 후보만; READY/assetKey/binding/제품 규격 변경 금지.
- 검증 결과는 [verification.md](references/verification.md). 현재 테스트는 쪽지 1종의 원본 GIF로 수행했으며 다른 캐릭터/색상/소품은 개별 검수한다.
