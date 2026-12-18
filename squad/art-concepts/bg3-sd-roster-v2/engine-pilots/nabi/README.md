# 나비 HD3 Test Lab 파일럿

원본 2장 보존. 4×2 전진 시트만 기존 HD3 54×66 / 발 기준점 (27,63) / 10 FPS 규격으로 정규화 및 연결. 4방향 1컷씩은 참조용. 나머지 행동 7프레임, 전투 규칙, 저장, 제품 바인딩은 그대로다.

로컬 정적 서버에서 `/squad/testlab/index.html?pilot=1&bg3Heroes=1&nabiPilot=1&hero=nabi&troops=1&scenario=stage&level=1&hold=1`. 비교는 `nabiPilot=0`.

재현: `python squad/tools/bg3-hero-normalize.py squad/art-concepts/bg3-sd-roster-v2/engine-pilots/nabi/forward-walk-source.png /tmp/nabi-walk`.

모바일 Chromium 320×568·390×844, L1 48틱 동일 전투 상태·후보 렌더링·페이지 예외 없음 확인. 실기기, 본편, 후반 대열 및 발사 효과 타이밍은 미검증.
