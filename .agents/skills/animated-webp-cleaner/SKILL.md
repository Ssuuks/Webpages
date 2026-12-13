---
name: animated-webp-cleaner
description: Convert single-color-background character GIF animations to transparent lossless animated WebP, or clean existing transparent animations. Preserve original dimensions, frame count, order, per-frame durations and loop; review medium-plus black outline candidates, remove isolated specks, and stabilize head edges without redrawing. Use for GIF 투명 WebP 전환, 외곽선 보강, 허공 점 제거, 머리카락 지글거림 개선.
---

# Animated WebP Cleaner — medium-plus / alpha-only final cleanup (단계별 승인)

**2026-12-14 사용자 승인 갱신:** 쪽지 `jjokji_medium_plus_outline.webp` 및 `jjokji_blend_verified.webp`, 보리 `bori_air_noise_clean.webp`가 시각 품질 기준이다. 투명 애니메이션의 허공 저알파 잔상 제거 `air_noise.py`는 승인된 최종 단계로 사용한다. #370 미채택 자동 변환 및 원본 GIF→중간본 전체 자동화의 일괄 적용 HOLD는 유지한다. 이미 채택된 모션은 재처리하지 않는다.

- 승인 정본 SHA-256: `0f257e288432a2a727c65f76ec98284d220284004f6de159a6356e20cc8e005d`. 쪽지 원본/중간본은 사용자 보관 파일이며 저장소 파일로 간주하지 않는다.
- 복원한 마지막 단계: 동일 원본에서 생성된 정렬된 중간 강도본 70% + 강한 외곽 안정화본 30%, premultiplied RGBA 합성. `python .agents/skills/animated-webp-cleaner/scripts/blend.py medium.webp strong.webp candidate.webp`. 두 입력이 같은 원본/동작인지 직접 확인한다. 원본 GIF→두 입력 생성은 아직 미복원. 이 명령 역시 후보 제작이며 사용자 승인 필요.

## 필수 규칙
- 생성된 모션의 후처리는 Python 코드만 사용한다. ImageGen 재생성, 리사이징, 크롭, 프레임 보간/삭제, 포즈/디자인 변경 금지. 원본 및 사용자 채택본 불변.
- 입력과 출력의 canvas, 프레임 수/순서/각 duration/총 duration/loop 유지. 출력은 무손실 RGBA animated WebP. 프레임 자동 병합 시 full-frame mux fallback. 실패 결과는 납품 금지.
- 단색 고채도 배경과 단일 연결 캐릭터가 기본 적용 대상. 키색과 의상색 중복, 가장자리 잘림, 분리된 소품/VFX, 다색 배경은 별도 마스크 검토/HOLD. 작은 분리 소품도 의도된 요소인지 확인. 자동 결과는 아트 전담 시각 검수 필수.
- 후속 모션 생성은 캐릭터 manifest의 사용자 채택 Clean을 입력으로 삼는다. 생성 자체와 이 Skill 후처리는 분리한다. 이미 승인한 애니메이션에는 자동 재처리 금지.

## 실험용 실행 (저장소 루트; 자동 적용 금지)
```bash
python -m pip install -r .agents/skills/animated-webp-cleaner/requirements.txt
python .agents/skills/animated-webp-cleaner/scripts/clean.py input.gif output.webp --experimental --report report.json --preview preview.png
```
- 실험용 auto: 단색 배경이면 chroma-key, despill, 고립점 제거, medium-plus 검은 외곽선, 머리 외곽 스무딩, 잔여 점 제거. alpha 입력은 아웃라인 중첩을 방지하기 위해 기본 추가 outline=0. 이미 합격한 파일은 처리하지 않는다.
- #370 미채택 실험값: key mode outline=2 (안쪽 1px 검정 + 바깥쪽 최대 1px 반투명 coverage 0.4), head-ratio=0.19, strength=0.65. 숫자는 원본 픽셀 단위이며 제품 규격이 아니다. 사용자가 결과 품질을 거부한 값이며 승인 스타일과 동등하지 않다.
- 키색 지정: `--mode key --key-rgb R G B`; 이미 투명한 미보강 파일에 신규 외곽선이 필요한 경우 `--mode alpha --outline 2`; 더 얇게 `--outline 1`, 외곽 보강 제외 `--outline 0`. 분리점만 정리할 때 `--mode alpha --outline 0 --head-ratio 0`. 머리 위치가 다르거나 비인간형이면 head-ratio/strength 조절 또는 0.
- 합격 조건: report의 size/프레임/duration/loop 및 lossless_pixels_verified, 연결 성분 확인. 밝은/어두운 배경의 실제 프레임과 재생을 직접 검수(머리 깜빡임/볼륨, 키색 잔상, 정체성, 소품 보존). 스무딩은 공간 처리로 시간축 flicker 제거를 보장하지 않는다. 필요한 경우 원본에서 국소 재실행하고 중첩 보정 금지.
- 제작 manifest에 실제 파일, 원본/파생 관계, SHA, 크기/프레임/duration/loop, Skill 버전/옵션, 검수 및 제품 미적용 상태를 기록한다. ART-DELIVERY가 제품 납품/binding 정본이다. U02 전에는 제작용 후보만; READY/assetKey/binding/제품 규격 변경 금지.
- 검증 결과는 [verification.md](references/verification.md). 원본 GIF에서 전체 파이프라인 복원은 HOLD. 픽셀 수 및 메타데이터만으로 시각 품질 합격을 선언하지 않는다.

## 원본 GIF 직접 복원 후보 (사용자 시각 승인 대기)
- `python .agents/skills/animated-webp-cleaner/scripts/recover.py input.gif candidate.webp --key-rgb 8 154 16` (키색은 실제 원본에 맞게 지정하거나 생략하여 추정).
- 녹색 단색 배경의 불투명 원본만 대상으로, 약한 보정 35%와 강한 보정 65%를 premultiplied alpha로 합성한다. 머리 외곽 보강, 1px 알파 확장 검은색 합성 및 고립점 정리를 원본부터 실행한다. 두 중간 파일 불필요. 기존 #370 clean.py 단독 출력과 구분한다.
- 후보는 원본 쪽지 29프레임에서 승인본 대비 외곽 합성 색 오차 약 78% 감소를 확인했다. 픽셀 동일하지 않으며 신규 후보의 사용자 승인, 다른 캐릭터 및 시간축 재생 검수는 미결이다. 승인 전까지 자동 적용 HOLD. 녹색 소품/복장·분리 소품·다른 키색 등은 별도 검토한다. 기존 채택 파일을 덮어쓰지 않는다.

## 승인된 최종 단계 — 보리 허공 노이즈 제거 (2026-12-14)
- 단일 캐릭터의 투명 모션 후보에만 실행한다. **추가 아웃라인, 재키잉, 색 보정, 재스무딩 없이** alpha만 정리한다. 승인 파일을 다시 처리하지 않는다.
- `python .agents/skills/animated-webp-cleaner/scripts/air_noise.py transparent_candidate.webp final_candidate.webp`
- alpha≥128 최대 연결 실루엣 기준 거리: sqrt(2)px 이내 유지, 2.15px까지 taper, 먼 약한 픽셀(alpha<18, 거리>1px) 제거, 분리된 저알파 점 제거. alpha≥128 픽셀 및 남는 모든 RGB 보호. 분리된 소품·반투명 효과·긴 투명 머리카락의 보존 여부는 실물 검수; 별도 마스크가 필요한 경우 실행하지 않는다. 고알파 분리 소품을 강제 삭제하지 않는다. 모든 외곽 노이즈의 완전 제거를 보장하는 것은 아니다.
- 보리 안정화 중간본에서 사용자 승인본을 파일 SHA-256까지 정확 재현했다. 새 GIF 작업은 색상에 맞는 검수된 투명화 후보 → 필요시 시간축 안정화 후보 → air_noise.py → 실제 재생/밝고 어두운 배경 검수 순으로 진행한다. recover.py는 녹색 원본용 실험 후보이며 시간축 안정화 단계는 이번 PR에서 범용 코드로 복원하지 못했다. 파란색/기타 키색과 원본부터 전체 자동화는 개별 검수. 새 에셋에 일괄 자동 채택 금지.
- 검증 기록: 29/29 프레임, 360×640, 각 100ms, loop=0, 11,466 픽셀 제거, 외곽 2px 초과 저알파 4,693→0. 실제 승인본과 동일한 파일 SHA-256 및 모든 RGBA 픽셀 일치. [검증 기록](references/verification.md).
