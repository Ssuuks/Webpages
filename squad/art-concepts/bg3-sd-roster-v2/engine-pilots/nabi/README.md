# 나비 HD3 Test Lab 파일럿

원본 2장 보존. 4×2 전진 시트만 기존 HD3 54×66 / 발 기준점 (27,63) / 10 FPS 규격으로 정규화 및 연결. 4방향 1컷씩은 참조용. 나머지 행동 7프레임, 전투 규칙, 저장, 제품 바인딩은 그대로다.

로컬 정적 서버에서 `/squad/testlab/index.html?pilot=1&bg3Heroes=1&nabiPilot=1&hero=nabi&troops=1&scenario=stage&level=1&hold=1`. 비교는 `nabiPilot=0`.

재현: `python squad/tools/bg3-hero-normalize.py squad/art-concepts/bg3-sd-roster-v2/engine-pilots/nabi/forward-walk-v23-palette.png /tmp/nabi-walk`.

모바일 Chromium 320×568·390×844, L1 48틱 동일 전투 상태·후보 렌더링·페이지 예외 없음 확인. 실기기, 본편, 후반 대열 및 발사 효과 타이밍은 미검증.

## V23 투명 원화 팔레트 보정

색 정본: [나비 V23 투명 전신](../../../br-character/nabi/nabi-fullbody-v23-transparent.png). SD 비교판은 비율·복장 참고이며 색 정본이 아니다. 회올리브 머리, 탁한 분홍 핀, 와인색 목도리, 바랜 황갈색 코트, 차콜 바지, 갈색 장화의 대비를 유지한다. 원본 2장은 보존하고 v23-palette 파생본을 별도 저장했다. Lab은 보정 전진 8프레임만 사용하며 4방향 파생본은 참조용. 320·390px Chromium에서 동일 48틱 결과 재확인.

## 자산 등록

원본·파생 파일, SHA-256, 원본 관계와 엔진 매핑은 기존 [나비 제작 manifest](../../../br-character/nabi/manifest.json)의 `entries`와 `bg3EnginePilot`에서 관리한다. 이 폴더는 원본 PNG와 재현용 파일럿 안내를 보관하며 별도 자산 원장을 만들지 않는다. 실제 제품 바인딩은 `ART-DELIVERY`에서 별도로 관리한다.
