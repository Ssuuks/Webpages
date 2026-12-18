# 나비 HD3 Test Lab 파일럿

사용자가 업로드한 4방향 원본과 전진 걷기 8프레임 원본을 보존한다. 원본, 팔레트 파생본, SHA-256, 상태와 엔진 매핑은 [나비 제작 manifest](../../../br-character/nabi/manifest.json)의 `entries`와 `bg3EnginePilot`에서 관리한다.

## HD3 연결

- 전진 걷기 파생본을 8개의 64×64 원화 프레임, 기준점 (32,62)로 정규화한다.
- HD3 정본의 66×66 셀, 기준점 (33,63)에 패딩하고 엔진 3× 스케일로 그린다.
- `hero_nabi` 걷기 슬롯의 8프레임만 바꾼다. 기본 마이그레이션 helper의 행동 프레임 7개는 유지한다.
- 4방향 시트는 디자인 참고용이며 이 파일럿에서 런타임에 소비하지 않는다.
- 이 변경은 Test Lab 후보이며 `productApplied: false`다.

## 확인

Test Lab 경로:

`/squad/testlab/index.html?pilot=1&nabiPilot=1&hero=nabi&troops=1&scenario=stage&level=1&hold=1`

재현 가능한 걷기 프레임 정규화:

```sh
python squad/tools/bg3-hero-normalize.py \
  squad/art-concepts/bg3-sd-roster-v2/engine-pilots/nabi/forward-walk-v23-palette.png \
  /tmp/nabi-walk --size 64 64 --height 59 --anchor 32 62 --colors 48
```

정규화 결과의 입력 SHA-256은 `9c8a610ce3f897a8d073ffc4b296061905e8b71feeae3c84c64f82220e27b75c`다. 현재 HD3 `hero64MatrixSource`와 매핑해 15프레임 모두 66×66 셀로 구성되고 기준점 (33,63)을 쓰는 것을 확인했다. 브라우저 실전투 렌더링은 이 환경에서 확인하지 못했으며, 제공하는 정적 화면은 후보 원화를 사용한 시각 미리보기다.

## 색상 기준

팔레트는 [나비 V23 투명 전신](../../../br-character/nabi/nabi-fullbody-v23-transparent.png)을 기준으로 한다. 은회색 민트 머리, 더스티 핑크 핀, 버건디 목도리, 황갈색 코트, 차콜 바지, 갈색 장화의 대비를 유지한다. 원본 두 장은 변경하지 않는다.

실제 제품 바인딩은 별도 납품 승인 흐름에서 관리한다.
