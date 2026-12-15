/* 생성 파일 — 손대지 말 것. node squad/tools/battle-hd.mjs가 squad/art-concepts/ART-DELIVERY.json의 승인 binding(APPROVED_ASSET)에서 만든다.
   시트 이름 → 전투 HD 원본: 제품 파일(src)·크기·배율 s·프레임 [x, y, w, h, 접지 ax, ay](HD px, 시트 프레임 순서)·region(있으면 그 지역에 갈 때 불러온다).
   여기에 없는 시트는 예전 도트 그대로 그린다(pix/atlas.js, pix/hd.js). */
export const HD_SHEETS = {
  "soldier": {
    key: "battle.ally.soldier.default", src: "./assets/battle-art/hd/battle.ally.soldier.default.png",
    sha256: "f8a127ce3f7999b93bbae7da9480e0130d6aaa0bd56fb8b62cd5af49fd29624a", w: 84, h: 56, s: 2, region: "",
    frames: [[0, 0, 28, 28, 14, 28], [28, 0, 28, 28, 14, 28], [56, 0, 28, 28, 14, 28], [0, 28, 28, 28, 14, 28], [28, 28, 28, 28, 14, 28], [56, 28, 28, 28, 14, 28]],
    demand: "demand.battle.ally.soldier.default", asset: "legacy.art.concepts.remaster.v13.allies.soldier.soldier.density2x.test.v01.png.c6392d786418",
  },
};
