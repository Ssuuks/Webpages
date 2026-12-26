# VN-I03 C1 narrative handoff

## Delivered

- Compiled 304 playable scene definitions (62 C1 main scenario scenes and 242 cast scenes: 14 lifecycle/join, 43 bond, 159 daily, 26 camp).
- Scenario sources are exact blocks from SCENARIO.md; cast scene prose is read from owner Markdown. C1 cast selection records the user's VN-I02 approval in the intake while leaving owner Markdown unchanged. Dialogue remains verbatim; authoring directions are filtered from narration, and inline named speech is assigned to its source speaker.
- VN-I03 visual direction covers all 304 scenes and 1310 dialogue frames. Refreshes retain authored visuals by unique speaker-and-text matches; ambiguous or changed frames are regenerated without shifting adjacent reviewed direction.
- Runtime trigger conditions are derived from the source anchors and existing game facts. Each output frame has a Manifest region, background, actor slots and one of the five supported expressions.
- Scene totals by Manifest region: C1-P01: 85, C1-P02: 62, C1-P03: 33, C1-P04: 44, C1-P05: 39, C1-P06: 39. TestLab and the product scene engine read the same generated catalog.
- The shipped backgrounds match Manifest regionId P01–P06; town states use town-plaza, town-night, town-lit and town-campfire.
- All nine playable C1 cast members have adopted full-body expression art. Ten NPC/support portraits and all 12 #458 general/king boss forms are linked from approved manifests. Boss form stays separate from expression. Commander art remains in its art manifest only; `cmd` is excluded from every VN actor slot.
- Seventeen post-battle scenes now bridge the scheduled non-final named-boss encounters; each uses the general form. The six approved regional endings use king form and retain their authored outcomes.

## Independent review follow-up

- The L5/L10 P01 card scenes, L5/L10 aftermath scenes, P02 L10 aftermath, and P03 L20 aftermath are phase-separated. P04/P05 final scenes remain post-clear. Scene trigger tests cover these and the full product frame set.
- Removed the authoring note from `dawn1_1`; regression checks scan all 1310 product frames for that note and other known production directions while preserving approved dialogue.
- Mobile product progression passed for a fresh prologue, L1, P01 L5/L10/L15 battles, post-battle VN, fox join, P01 settlement, town entry, and the next P02 sortie card. The L5/L10/L15 runs used the normal battle screen, IndexedDB settlement, VN next/skip and reload paths.
- Product storyview captures checked 39 scene screens at 390×844, 360×640 and 320×568, including all 17 general-boss aftermath links and six final forms. Static source validation confirms general/king separation and that `cmd` never occupies an actor slot.
- Local verification: narrative build `--check` and all 34 `squad/tests/ar-*/unit.mjs` jobs pass. Service-worker/cache version, `PATCH.ver`, and `RULES.md` are aligned at v2.112.12.
- Mobile IndexedDB smokes also pass for the daily plaza visit (one award, duplicate blocked, reload preserved), unlocked bond read (locked stage hidden, points/history unchanged), and campfire choice (defer or answer, one award, reload preserved). Their fixtures use the real product UI after priming isolated progress.
- P02–P06 are checked through the generated trigger/unit data and mobile storyview captures for the regional events, all 17 general-boss aftermaths, and all six final forms. Full consecutive combat progression for every region was not run. The separate pair-dialogue fixture still stops on a P02 continuation setup error, so pair-specific replay is not claimed by this smoke set.

## Remaining manuscript and art gaps

- 2026-12-26: 인연 55편을 모두 제품에 연결해 나비 4·5, 으뜸 1–5, 딸깍 1–5를 아래 목록에서 뺐다. 위 Delivered의 편수는 VN-I03 당시 기록이다.
- Reference-only lifecycle blocks and C2-gated scripts remain unpublished. Pair manuscripts are separate from the requested join/bond/daily/camp scope.
- Three Penguin camp records contain prompts without authored answer/reply text; they use neutral numbered choices without invented dialogue.
- Eutteum daily manuscripts require a plaza visitor/settlement route that is not present in C1 product state. They remain listed below instead of adding a new feature.
- Support portraits use their approved base image because no support expression variants are part of these deliveries. The three camp prompts without authored replies, reference-only lifecycle blocks, C2-gated scripts and Eutteum routes without a current C1 visitor state remain unmodified.

- br_mungchi_discover — reference-only; C1-P01 EP1 reference
- br_mungchi_daily_15 — C2-gated; C2-P01
- br_mungchi_pair_penguin_01 — after_settle_next_phase
- br_mungchi_pair_penguin_02 — later_context
- br_fox_daily_17 — C2-gated; C2-P01
- br_fox_pair_bori_01 — both_eligible_present
- br_fox_pair_bori_02 — C2-gated; C2-P01
- br_fox_pair_nabi_01 — after_settle_next_phase
- br_fox_pair_nabi_02 — C1-P04
- br_bori_daily_13 — C2-gated; C2-P01
- br_bori_daily_16 — C2-gated; C2-P04
- br_bori_pair_puppy_01 — after_both_eligible_and_existing_guard
- br_nabi_camp_03 — C2-gated; joined(nabi) AND 기존 campWho/campInfo/q 순서 AND seen(dawn2_2) AND 빙수 생환·교대 메인 완료
- br_nabi_daily_10 — C2-gated; C2-P01
- br_nabi_daily_17 — C2-gated; C2-P04
- br_nabi_daily_20 — C2-gated; C2-P04
- br_nabi_pair_sprite_01 — C2-gated; C2-P01
- br_penguin_daily_20 — C2-gated; C2-P01
- br_penguin_pair_nabi_01 — C1-P02 L15 이후 두 인물 정착
- br_penguin_pair_nabi_02 — C1-P02 L15 이후 충분한 생활 진척; EP 세부 HOLD
- br_penguin_pair_nabi_03 — after_both_eligible_and_existing_guard
- br_penguin_pair_cat_01 — after_settle_next_phase
- br_penguin_pair_cat_02 — C1-P04
- br_cat_daily_10 — C2-gated; C2-P01
- br_cat_daily_11 — C2-gated; C2-P01
- br_cat_daily_13 — C2-gated; C2-P04
- br_cat_daily_19 — C2-gated; C2-P04
- br_cat_pair_newt_01 — C1-P05 after newt join and existing guard
- br_cat_pair_newt_02 — after_both_eligible_and_existing_guard
- br_sprite_daily_12 — C2-gated; C2-P01
- br_sprite_daily_18 — C2-gated; C2-P04
- br_sprite_pair_bori_01 — C1-P04_L11_19_after_settle
- br_sprite_pair_bori_02 — C2-gated; C2-P01
- br_sprite_pair_cat_01 — actual_pairLine_first_match_both_public_s3
- br_sprite_pair_newt_01 — C1-P05 L11~19
- br_newt_discover — reference-only; C1-P05 L5 join_newt reference
- br_newt_daily_11 — C2-gated; C2-P01
- br_newt_pair_fox_01 — after_settle_next_phase
- br_newt_pair_fox_02 — C2-gated; C2-P01
- join_puppy — C2-gated; C2-P01
- br_puppy_daily_16 — C2-gated; C2-P01
- br_puppy_pair_mungchi_01 — both_eligible_present
- br_puppy_pair_mungchi_02 — after_settle_next_phase
- br_puppy_pair_mungchi_03 — after_both_eligible_and_existing_guard
- br_eutteum_discover — C1-END
- br_eutteum_join — C2-gated; C2-END
- br_eutteum_camp_01 — joined(eutteum) AND campInfo.due AND 대상 eutteum AND q=0
- br_eutteum_camp_02 — joined(eutteum) AND campInfo.due AND 대상 eutteum AND q=1
- br_eutteum_camp_03 — joined(eutteum) AND campInfo.due AND 대상 eutteum AND q=2
- br_eutteum_daily_01 — C1-END
- br_eutteum_daily_02 — C1-END
- br_eutteum_daily_03 — C1-END
- br_eutteum_daily_04 — after_settle_next_phase
- br_eutteum_daily_05 — C1-END
- br_eutteum_daily_06 — after_settle_next_phase
- br_eutteum_daily_07 — after_settle_next_phase
- br_eutteum_daily_08 — later_context
- br_eutteum_daily_09 — C1-END
- br_eutteum_daily_10 — C1-END
- br_eutteum_daily_11 — later_context
- br_eutteum_daily_12 — after_settle_next_phase
- br_eutteum_daily_13 — after_settle_next_phase
- br_eutteum_daily_14 — after_settle_and_existing_guard
- br_eutteum_daily_15 — after_settle_next_phase
- br_eutteum_daily_16 — C2-gated; C2-P01
- br_eutteum_daily_17 — after_settle_next_phase
- br_eutteum_daily_18 — later_context
- br_eutteum_daily_19 — after_settle_and_existing_guard
- br_eutteum_pair_mungchi_01 — both_eligible_present
- br_eutteum_pair_fox_01 — after_settle_next_phase
- br_eutteum_pair_bori_01 — later_context
- br_eutteum_pair_newt_01 — after_settle_next_phase
- br_eutteum_pair_cat_01 — after_settle_next_phase
- br_eutteum_pair_nabi_01 — C2-gated; C2-P01
- br_eutteum_pair_penguin_01 — after_settle_next_phase
- br_eutteum_pair_sprite_01 — later_context
- br_eutteum_pair_puppy_01 — C1-P04
- br_eutteum_pair_click_01 — C2-gated; later_context
