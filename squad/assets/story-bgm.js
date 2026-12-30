/* 장면 배경음악 고르기 — music.js의 서사곡(day 일상 · tense 긴장 · sad 회상 · resolve 결의). DOM 없는 순수 함수.
   우선순위: 대사의 bgm → 장면의 bgm → 아래 PICK(사람이 읽고 정한 곳) → 표정 · 대사로 자동 판정.
   대사 한 줄짜리(일상)와 발췌(모닥불)는 원본에 지정한 곡만 튼다. 지정이 없으면 null = 지금 곡 그대로. */

import { BGM_CUES as CUES } from './catalog/narrative-data.js';
export { CUES };

/* 자동 판정: 표정은 크게, 대사 낱말은 작게 센다. 뚜렷하지 않으면 일상 */
const WORDS = {
  sad: /울었|눈물|미안|돌아오지 못|그날|추모|비석|죽|기다렸|그리/g,
  tense: /막아섰|몰려|쾅|탕!|위험|조심|전투|적들|불길|으악|치지직|균사/g,
  resolve: /출발|가자|돌격|지키|맡겨|약속|끝까지/g,
  day: /하하|헤헤|밥|국밥|맛있|축하|놀자/g,
};
export function autoCue(lines) {
  const score = { sad: 0, tense: 0, resolve: 0, day: 2 };
  for (const ln of lines) {
    for (const a of ln.visual?.actors || []) {
      if (a.expression === 'sad') score.sad += 2;
      else if (a.expression === 'serious') score.tense += 0.7;
      else if (a.expression === 'happy') score.day += 0.7;
    }
    for (const [k, re] of Object.entries(WORDS)) score[k] += (String(ln.text).match(re) || []).length;
  }
  return Object.keys(score).reduce((a, b) => (score[b] > score[a] ? b : a), 'day');
}

/* 장면 id → 곡 하나, 또는 [[그 대사부터(글 일부 · '' = 처음), 곡], …]
 * 한 장면은 한 곡이 원칙. 중간 전환은 분위기가 크게 꺾이고 앞뒤가 각각 8줄 이상일 때 한 번만 */
export const PICK = {
  boss_p01_l05: 'tense',
  boss_p01_l10: 'tense', boss_p02_l05: 'tense', boss_p02_l10: 'tense', boss_p02_l15: 'tense',
  boss_p03_l05: 'tense', boss_p03_l10: 'tense', p03_l15_boss_encounter: 'day',
  boss_p04_l05: 'tense', boss_p04_l10: 'tense', boss_p04_l16: 'day',
  boss_p05_l05: 'tense', boss_p05_l10: 'tense', boss_p05_l16: 'tense', boss_p06_l05: 'sad',
  prologue: 'tense',
  p01_ep2: 'day',
  p01_ep3: 'tense', p01_boss: 'tense',
  dawn1_1: 'resolve',
  p01_settlement: 'day', br_p02_roof: 'day', c1p02_ep0: 'day',
  br_p02_chief: 'day', br_p02_familiar_face: 'day',
  raid_form: [['', 'tense'], ['국밥집에 자리', 'resolve']],
  c1p02_ep2: 'tense', c1p02_nabi_training: 'day', c1p02_ep3: 'day', c1p02_arsenal: 'day',
  dawn1_2: 'sad',
  c1p01_town_soup: 'day', c1p01_town_clinic: 'day', c1p02_town_bell: 'day', c1p02_town_crater: 'day',
  c1p02_town_lamp: 'day', c1p02_town_high_place: 'day', c1p03_town_bricks: 'day', c1p03_broadcast_first: 'tense',
  br_eutteum_discover: 'day', c1p06_ep9: 'day', c2_unlock_endless: 'day', c2_unlock_dispatch: 'day', c2_unlock_quests: 'day', c2_unlock_lab: 'day', c2_town_relics: 'day',
  c1_unlock_mg_tower: 'day', c1_unlock_engineer: 'day', c1_unlock_mortar: 'day', c1_unlock_medic: 'day', c1_unlock_sniper: 'day', c1_unlock_scout: 'day',
  c1p02_bingsu_before: 'tense',
  c1p02_bingsu_first: 'tense', c1p02_nabi_bingsu: 'tense', c1p02_penguin_bingsu: 'sad',
  c1p03_jangchang_first: 'day', c1p04_bogeul_first: 'day', c1p04_bogeul_basket: 'day', c1p04_bogeul_last: 'tense',
  c1p05_hareuruk_first: 'day', c1p06_gomgom_first: 'tense',
  c1p04_covered_road: 'day', c1p05_cart_road: 'day', c1p05_shutter_road: 'tense', c1p06_shortcut_road: 'day',
  br_p03_city_entry: 'day', c1p03_ep2: 'day', c1p03_ep3: 'day',
  c1p03_cat_before: 'day', br_cat_sortie: 'day', br_cat_daily_19: 'day',
  c1p03_ep4: 'tense', c1p03_ep4_after: 'day',
  c1p03_ep5: 'sad', dawn1_3: 'tense', c1p03_ep7: 'day',
  br_p04_forest_entry: 'day',
  c1p04_ep2: 'day', c1p04_ep3: 'day', c1p04_ep4: 'day', c1p04_infirmary_after: 'day',
  c1p04_ep5: 'day',
  c1p04_scout_after: 'day', c1p04_ep6: 'day', c1p04_ep8: 'day',
  br_p05_volcano_entry: 'day',
  c1p05_ep2: 'day',
  c1p05_ep3: 'day', c1p05_ep3_l15: 'day', c1p05_ep4: 'tense', c1p05_ep5: 'tense',
  c1p05_ep6: 'sad', dawn1_5: [['', 'day'], ['대관람차', 'sad']],
  c1p06_ep1: [['', 'day'], ['공원 입구', 'tense']],
  c1p06_ep3: 'day', c1p06_ep4: 'sad', c1p06_memory_before: 'sad', confession: 'sad',
  br_p06_empty_costume: 'resolve',
  c1p06_empty_costume_after: 'sad', ending1: 'day', c1p06_ep9: 'resolve',
  /* 2장 */
  prologue2: 'day',
  c02p01_crossing: 'tense', br_eutteum_pair_mungchi_01: 'day', c02p06_slot2: 'day',
  c02p01_roadblock: 'tense', dawn2_1: 'resolve', c02p01_return: 'day', c02p01_meal: 'day', c02p04_park: 'day',
  join_puppy: 'day', c02p02_relay: 'tense', c02p02_rollcall: 'tense', br_click_settle: 'day', br_eutteum_progress_c2_01: 'day',
  dawn2_2: 'sad', c02p03_approach: 'resolve', br_eutteum_progress_c2_02: 'day',
  c02p03_kong: 'day', c02p03_trace: 'sad', c02p03_memorial: 'sad',
  c02p04_depart: 'day', br_eutteum_progress_c2_04: 'day',
  br_click_pair_puppy_01: 'day', c02p04_half: 'day', c02p06_slot3: 'day', c02p04_watch: 'day', c02p04_shutdown: 'tense', c02p04_evidence: 'sad',
  c02p05_depart: 'tense', br_eutteum_progress_c2_05: 'day', c02p05_hq_approach: 'day',
  deulkkak: 'sad', c02p06_bear: 'tense', c02p06_chase: 'day', c02p06_cart: 'tense', c02p06_retreat: 'sad',
  br_penguin_pair_nabi_02: 'day', br_sprite_pair_bori_01: 'day', br_eutteum_join: 'day', br_click_join: 'day',
  c02p05_guest: 'day', c02p06_bite: 'day', c02p06_late: 'day',
  chief56: 'sad', br_eutteum_progress_c2_03: 'day', br_click_pair_penguin_01: 'day', c02p06_haru: 'sad',
  /* 지역 중간 단서 장면(2026-12-30) */
  c02p01_count: 'day', c02p02_roster: 'day', c02p02_snow: 'tense', c02p03_report: 'day', c02p03_mark: 'day', c02p03_tail: 'day',
  c02p04_line: 'sad', c02p05_mic: 'sad', c02p05_soup: 'sad', c02p06_route: 'sad',
  parade: 'resolve',
  ending2: [['', 'resolve'], ['곰곰이는 문으로 가지 않았다.', 'sad']],
};

export const sceneKey = (id) => String(id || '').replace(/^narrative-scene:/, '');

/* lines의 i번째 대사에서 틀 곡. 원본에 지정한 bgm(컷 → 장면)이 먼저고, 없으면 위 표 → 자동.
 * null이면 바꾸지 않는다 */
export function cueAt(scene, lines, i = 0) {
  if (!scene || !Array.isArray(lines) || !lines.length) return null;
  for (let k = Math.min(i, lines.length - 1); k >= 0; k--) if (CUES.includes(lines[k].bgm)) return lines[k].bgm;
  if (CUES.includes(scene.bgm)) return scene.bgm;
  if (scene.excerpt || lines.length < 2) return null;
  const pick = PICK[sceneKey(scene.id)];
  if (typeof pick === 'string') return pick;
  if (pick) {
    let cue = null;
    for (const [from, c] of pick) if (!from || lines.slice(0, i + 1).some((ln) => String(ln.text).includes(from))) cue = c;
    return cue;
  }
  return autoCue(lines);
}
