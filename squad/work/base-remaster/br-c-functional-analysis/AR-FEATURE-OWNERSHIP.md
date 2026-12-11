# AR 기능 소유권 배정 (AS-IS L3)

기준 main c8e037a9b3da520f09ee154a573154ffab7cd5df; #275 원본/분석 SHA는 원문 유지. 이 문서는 #275의 기능 설명을 복제하지 않고 기능 ID → 1차 구현 책임/작업 ID만 연결한다. #278 TO-BE 네임스페이스와 무관. 보조 모듈 호출은 AR 상세 설계의 의존/계약에 따른다. 이 표는 기능 채택/폐기나 동등성 PASS가 아니다. F04-14와 F04-15의 원문 중복 명칭도 별개 ID로 유지; 검증 때 구별한다.

검증: 원문 L3 ID 247, 고유 247, 배정 247, 미배정 0, 중복 0. 의미상 배정은 설계 검토이며 전수 실행/도달성은 미검증. #278 직접 미지정 5개(F31-09, F37-01~03, F38-06)도 보존 배정.

| AS-IS ID | 목표 모듈.책임 | 구현 작업 |
|---|---|---|
| F01-01 | B01.motion | AR-I-B01 |
| F01-02 | B01.motion | AR-I-B01 |
| F01-03 | B01.motion | AR-I-B01 |
| F02-01 | B01.squad | AR-I-B01 |
| F02-02 | B01.squad | AR-I-B01 |
| F02-03 | B01.collision | AR-I-B01 |
| F02-04 | B02.fire | AR-I-B02 |
| F03-01 | B03.gate | AR-I-B03 |
| F03-02 | B03.gate | AR-I-B03 |
| F03-03 | B03.gate | AR-I-B03 |
| F03-04 | B03.gate | AR-I-B03 |
| F03-05 | B03.gate | AR-I-B03 |
| F03-06 | B03.gate | AR-I-B03 |
| F03-07 | G01.pattern | AR-I-G01 |
| F03-08 | G01.pattern | AR-I-G01 |
| F03-09 | B03.gate | AR-I-B03 |
| F04-01 | B03.hazard | AR-I-B03 |
| F04-02 | B03.hazard | AR-I-B03 |
| F04-03 | B03.hazard | AR-I-B03 |
| F04-04 | B03.hazard | AR-I-B03 |
| F04-05 | B03.hazard | AR-I-B03 |
| F04-06 | B03.hazard | AR-I-B03 |
| F04-07 | B03.hazard | AR-I-B03 |
| F04-08 | B03.hazard | AR-I-B03 |
| F04-09 | B01.terrain | AR-I-B01 |
| F04-10 | B01.terrain | AR-I-B01 |
| F04-11 | B01.terrain | AR-I-B01 |
| F04-12 | B01.terrain | AR-I-B01 |
| F04-13 | B01.terrain | AR-I-B01 |
| F04-14 | B01.terrain | AR-I-B01 |
| F04-15 | B01.terrain | AR-I-B01 |
| F04-16 | B03.hazard | AR-I-B03 |
| F04-17 | B03.hazard | AR-I-B03 |
| F04-18 | B03.hazard | AR-I-B03 |
| F04-19 | B03.hazard | AR-I-B03 |
| F04-20 | B03.hazard | AR-I-B03 |
| F04-21 | B01.terrain | AR-I-B01 |
| F04-22 | B03.hazard | AR-I-B03 |
| F04-23 | B01.collision | AR-I-B01 |
| F04-24 | B03.hazard | AR-I-B03 |
| F04-25 | B03.hazard | AR-I-B03 |
| F05-01 | B04.enemy | AR-I-B04 |
| F05-02 | B04.enemy | AR-I-B04 |
| F05-03 | B04.enemy | AR-I-B04 |
| F05-04 | B04.enemy | AR-I-B04 |
| F05-05 | B04.enemy | AR-I-B04 |
| F05-06 | B04.enemy | AR-I-B04 |
| F05-07 | B04.enemy | AR-I-B04 |
| F05-08 | B04.enemy | AR-I-B04 |
| F05-09 | B04.enemy | AR-I-B04 |
| F05-10 | B04.enemy | AR-I-B04 |
| F05-11 | B04.enemy | AR-I-B04 |
| F05-12 | B04.enemy | AR-I-B04 |
| F05-13 | B04.enemy | AR-I-B04 |
| F05-14 | B04.enemy | AR-I-B04 |
| F05-15 | B04.boss | AR-I-B04 |
| F05-16 | B04.boss | AR-I-B04 |
| F05-17 | B04.boss | AR-I-B04 |
| F05-18 | B04.boss | AR-I-B04 |
| F05-19 | B04.boss | AR-I-B04 |
| F05-20 | B04.boss | AR-I-B04 |
| F05-21 | B04.boss | AR-I-B04 |
| F05-22 | B04.boss | AR-I-B04 |
| F05-23 | B04.boss | AR-I-B04 |
| F05-24 | B04.boss | AR-I-B04 |
| F05-25 | B04.boss | AR-I-B04 |
| F05-26 | B04.boss | AR-I-B04 |
| F05-27 | B04.enemy | AR-I-B04 |
| F05-28 | B04.enemy | AR-I-B04 |
| F06-01 | B05.skill | AR-I-B05 |
| F06-02 | B05.skill | AR-I-B05 |
| F06-03 | B05.skill | AR-I-B05 |
| F06-04 | B05.special | AR-I-B05 |
| F06-05 | B05.special | AR-I-B05 |
| F06-06 | B05.special | AR-I-B05 |
| F06-07 | B05.special | AR-I-B05 |
| F06-08 | B05.special | AR-I-B05 |
| F07-01 | B02.weapon | AR-I-B02 |
| F07-02 | B02.ammo | AR-I-B02 |
| F07-03 | B02.ammo | AR-I-B02 |
| F07-04 | B02.ammo | AR-I-B02 |
| F07-05 | B02.ammo | AR-I-B02 |
| F07-06 | M02.loadout | AR-I-M02 |
| F07-07 | B02.weapon | AR-I-B02 |
| F07-08 | B02.weapon | AR-I-B02 |
| F07-09 | B02.ammo | AR-I-B02 |
| F07-10 | B02.ammo | AR-I-B02 |
| F07-11 | B02.ammo | AR-I-B02 |
| F07-12 | M02.loadout | AR-I-M02 |
| F08-01 | G01.campaign | AR-I-G01 |
| F08-02 | G01.campaign | AR-I-G01 |
| F08-03 | M01.progress | AR-I-M01 |
| F09-01 | M01.progress | AR-I-M01 |
| F09-02 | G01.learning | AR-I-G01 |
| F09-03 | G01.learning | AR-I-G01 |
| F10-01 | G02.endless | AR-I-G02 |
| F10-02 | M01.progress | AR-I-M01 |
| F10-03 | G02.endless | AR-I-G02 |
| F10-04 | G02.endless | AR-I-G02 |
| F11-01 | G02.build | AR-I-G02 |
| F11-02 | G02.build | AR-I-G02 |
| F11-03 | G02.build | AR-I-G02 |
| F11-04 | G02.build | AR-I-G02 |
| F11-05 | G02.build | AR-I-G02 |
| F11-06 | G02.mutator | AR-I-G02 |
| F11-07 | G02.build | AR-I-G02 |
| F12-01 | M03.alarm | AR-I-M03 |
| F12-02 | M03.alarm | AR-I-M03 |
| F12-03 | G03.raid | AR-I-G03 |
| F12-04 | G03.front | AR-I-G03 |
| F12-05 | G03.raid | AR-I-G03 |
| F12-06 | M03.alarm | AR-I-M03 |
| F13-01 | M03.auto | AR-I-M03 |
| F13-02 | M03.auto | AR-I-M03 |
| F13-03 | M03.auto | AR-I-M03 |
| F13-04 | M03.auto | AR-I-M03 |
| F14-01 | M03.guard | AR-I-M03 |
| F14-02 | M03.guard | AR-I-M03 |
| F14-03 | M03.guard | AR-I-M03 |
| F14-04 | M03.guard | AR-I-M03 |
| F14-05 | M03.guard | AR-I-M03 |
| F14-06 | M03.guard | AR-I-M03 |
| F14-07 | M03.guard | AR-I-M03 |
| F14-08 | M03.guard | AR-I-M03 |
| F14-09 | M03.guard | AR-I-M03 |
| F15-01 | M03.facility | AR-I-M03 |
| F15-02 | M03.facility | AR-I-M03 |
| F15-03 | G03.facility | AR-I-G03 |
| F15-04 | G03.facility | AR-I-G03 |
| F15-05 | G03.facility | AR-I-G03 |
| F15-06 | G03.facility | AR-I-G03 |
| F15-07 | G03.facility | AR-I-G03 |
| F15-08 | G03.facility | AR-I-G03 |
| F15-09 | G03.facility | AR-I-G03 |
| F15-10 | G03.facility | AR-I-G03 |
| F15-11 | G03.facility | AR-I-G03 |
| F15-12 | M03.repair | AR-I-M03 |
| F15-13 | M03.facility | AR-I-M03 |
| F16-01 | M02.growth | AR-I-M02 |
| F16-02 | M02.growth | AR-I-M02 |
| F16-03 | M02.growth | AR-I-M02 |
| F16-04 | M02.growth | AR-I-M02 |
| F17-01 | M02.roster | AR-I-M02 |
| F17-02 | M02.roster | AR-I-M02 |
| F17-03 | M02.roster | AR-I-M02 |
| F17-04 | M02.roster | AR-I-M02 |
| F17-05 | M02.roster | AR-I-M02 |
| F17-06 | M02.loadout | AR-I-M02 |
| F17-07 | M02.loadout | AR-I-M02 |
| F17-08 | M02.loadout | AR-I-M02 |
| F18-01 | M01.settlement | AR-I-M01 |
| F18-02 | M01.settlement | AR-I-M01 |
| F18-03 | M01.settlement | AR-I-M01 |
| F18-04 | M01.settlement | AR-I-M01 |
| F18-05 | M01.progress | AR-I-M01 |
| F18-06 | M01.progress | AR-I-M01 |
| F19-01 | M01.settlement | AR-I-M01 |
| F19-02 | M01.settlement | AR-I-M01 |
| F19-03 | M01.progress | AR-I-M01 |
| F19-04 | M01.settlement | AR-I-M01 |
| F19-05 | M01.settlement | AR-I-M01 |
| F19-06 | M04.wallet | AR-I-M04 |
| F19-07 | M03.auto | AR-I-M03 |
| F20-01 | M05.town | AR-I-M05 |
| F20-02 | M05.town | AR-I-M05 |
| F20-03 | M05.town | AR-I-M05 |
| F20-04 | M05.town | AR-I-M05 |
| F20-05 | M05.town | AR-I-M05 |
| F21-01 | U02.town | AR-I-U02 |
| F21-02 | M05.town | AR-I-M05 |
| F21-03 | M05.town | AR-I-M05 |
| F22-01 | M05.decor | AR-I-M05 |
| F22-02 | M05.decor | AR-I-M05 |
| F22-03 | M05.decor | AR-I-M05 |
| F22-04 | M05.decor | AR-I-M05 |
| F22-05 | M05.decor | AR-I-M05 |
| F23-01 | M05.dispatch | AR-I-M05 |
| F23-02 | M05.dispatch | AR-I-M05 |
| F24-01 | M05.quest | AR-I-M05 |
| F24-02 | M05.quest | AR-I-M05 |
| F25-01 | M05.research | AR-I-M05 |
| F25-02 | M05.research | AR-I-M05 |
| F26-01 | N01.scene | AR-I-N01 |
| F26-02 | N01.scene | AR-I-N01 |
| F26-03 | N01.scene | AR-I-N01 |
| F26-04 | N01.scene | AR-I-N01 |
| F26-05 | N01.scene | AR-I-N01 |
| F26-06 | N01.scene | AR-I-N01 |
| F27-01 | N02.bond | AR-I-N02 |
| F27-02 | N02.bond | AR-I-N02 |
| F27-03 | N02.bond | AR-I-N02 |
| F27-04 | N02.bond | AR-I-N02 |
| F27-05 | N02.bond | AR-I-N02 |
| F27-06 | N02.bond | AR-I-N02 |
| F28-01 | N03.notice | AR-I-N03 |
| F28-02 | N03.notice | AR-I-N03 |
| F28-03 | N03.notice | AR-I-N03 |
| F28-04 | N03.notice | AR-I-N03 |
| F29-01 | U01.navigation | AR-I-U01 |
| F29-02 | U01.navigation | AR-I-U01 |
| F29-03 | U01.navigation | AR-I-U01 |
| F29-04 | U01.navigation | AR-I-U01 |
| F29-05 | U01.navigation | AR-I-U01 |
| F29-06 | U01.navigation | AR-I-U01 |
| F29-07 | U01.navigation | AR-I-U01 |
| F29-08 | U01.navigation | AR-I-U01 |
| F30-01 | U01.input | AR-I-U01 |
| F30-02 | U01.input | AR-I-U01 |
| F30-03 | A01.session | AR-I-A01 |
| F30-04 | A01.session | AR-I-A01 |
| F31-01 | U02.battle | AR-I-U02 |
| F31-02 | U02.battle | AR-I-U02 |
| F31-03 | U02.battle | AR-I-U02 |
| F31-04 | U02.battle | AR-I-U02 |
| F31-05 | U02.battle | AR-I-U02 |
| F31-06 | U02.battle | AR-I-U02 |
| F31-07 | U02.battle | AR-I-U02 |
| F31-08 | U01.tutorial | AR-I-U01 |
| F31-09 | U01.demo | AR-I-U01 |
| F31-10 | U02.battle | AR-I-U02 |
| F32-01 | U02.town | AR-I-U02 |
| F32-02 | U02.scene | AR-I-U02 |
| F32-03 | U02.scene | AR-I-U02 |
| F33-01 | U03.audio | AR-I-U03 |
| F33-02 | U03.audio | AR-I-U03 |
| F33-03 | U03.settings | AR-I-U03 |
| F33-04 | U03.settings | AR-I-U03 |
| F34-01 | P01.save | AR-I-P01 |
| F34-02 | P01.save | AR-I-P01 |
| F34-03 | P01.save | AR-I-P01 |
| F34-04 | P01.save | AR-I-P01 |
| F35-01 | A01.checkpoint | AR-I-A01 |
| F35-02 | P01.save | AR-I-P01 |
| F35-03 | P01.backup | AR-I-P01 |
| F35-04 | P01.backup | AR-I-P01 |
| F36-01 | P01.receipt | AR-I-P01 |
| F36-02 | P01.receipt | AR-I-P01 |
| F36-03 | P01.receipt | AR-I-P01 |
| F37-01 | P02.telemetry | AR-I-P02 |
| F37-02 | P02.telemetry | AR-I-P02 |
| F37-03 | P02.telemetry | AR-I-P02 |
| F38-01 | K01.rng | AR-I-K01 |
| F38-02 | T01.bot | AR-I-T01 |
| F38-03 | G01.calibration | AR-I-G01 |
| F38-04 | G01.calibration | AR-I-G01 |
| F38-05 | P03.shell | AR-I-P03 |
| F38-06 | P03.shell | AR-I-P03 |

## 작업별 합계

| 작업 | ID 수 |
|---|---:|
| AR-I-A01 | 3 |
| AR-I-B01 | 15 |
| AR-I-B02 | 11 |
| AR-I-B03 | 23 |
| AR-I-B04 | 28 |
| AR-I-B05 | 8 |
| AR-I-G01 | 8 |
| AR-I-G02 | 10 |
| AR-I-G03 | 12 |
| AR-I-K01 | 1 |
| AR-I-M01 | 14 |
| AR-I-M02 | 14 |
| AR-I-M03 | 21 |
| AR-I-M04 | 1 |
| AR-I-M05 | 18 |
| AR-I-N01 | 6 |
| AR-I-N02 | 6 |
| AR-I-N03 | 4 |
| AR-I-P01 | 10 |
| AR-I-P02 | 3 |
| AR-I-P03 | 2 |
| AR-I-T01 | 1 |
| AR-I-U01 | 12 |
| AR-I-U02 | 12 |
| AR-I-U03 | 4 |

합계 247. 기능별 세부 규칙/코드 앵커는 [ASIS-FEATURE-MAP.md](ASIS-FEATURE-MAP.md) 참조. 일대일 기능 동등성 증거표는 구현 PR에서 ID별 fixture/legacy 비교/상태를 추가한다. 이 파일은 아키텍처 소유권 정본으로 유지.
