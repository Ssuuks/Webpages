/* 방어전 표 — 밤마다의 기준 수비대와 적의 세기. tools/raid-balance.mjs로 재서 맞춘다(--tune이 새 값을 적어 준다).
   n · gun · armor · units = 그 밤에 보통으로 자란 수비대: 병력은 별 1~2개 사이 주민의 10%, 장비는 그때까지 지을 만한 시설의 단계.
   front = 그 수비대가 막는 판의 적 체력(wave) · 우두머리 체력(boss) · 적 공격(bite) 배수, 우두머리 공격력(blow, 없으면 적 정의의 값), 보통 적 하나가 나뉘는 무리 좀비 수(crowd, 체력의 합은 그대로). 자동 방어의 위협도 이 수비대에서 셈한다(defense.threatOf).
   표에 없는 장은 마지막 장의 줄을 쓴다(mode/defense.selectRaidRow). SIM이 다르면 쓰지 않고 초안 식으로 만든다. */
export const RAID_TABLE = {
  sim: 11,
  rows: {
    1: {
      1: { n: 10, gun: 1, armor: 1, units: [], front: { wave: 1.23, boss: 1.1 } },
      2: { n: 13, gun: 2, armor: 2, units: [{ cls: 'engineer', grade: 1 }], front: { wave: 2.2, blow: 20, boss: 1 } },
      3: { n: 23, gun: 2, armor: 2, units: [{ cls: 'engineer', grade: 1 }, { cls: 'sniper', grade: 1 }], front: { wave: 1.52, blow: 20, boss: 1 } },
      4: { n: 26, gun: 3, armor: 3, units: [{ cls: 'engineer', grade: 1 }, { cls: 'sniper', grade: 1 }], front: { wave: 0.86, blow: 20, boss: 1 } },
      5: { n: 30, gun: 3, armor: 3, units: [{ cls: 'sniper', grade: 1 }, { cls: 'heavy', grade: 1 }], front: { wave: 1.34, blow: 20, boss: 1 } },
      6: { n: 41, gun: 3, armor: 3, units: [{ cls: 'sniper', grade: 1 }, { cls: 'heavy', grade: 1 }], front: { wave: 1.28, blow: 20, boss: 1 } },
      7: { n: 48, gun: 4, armor: 4, units: [{ cls: 'sniper', grade: 1 }, { cls: 'heavy', grade: 1 }], front: { wave: 1.17, blow: 20, boss: 1 } },
      8: { n: 62, gun: 4, armor: 4, units: [{ cls: 'sniper', grade: 2 }, { cls: 'heavy', grade: 1 }], front: { wave: 1.56, blow: 20, boss: 1 } },
      9: { n: 68, gun: 5, armor: 5, units: [{ cls: 'sniper', grade: 2 }, { cls: 'heavy', grade: 2 }], front: { wave: 1.27, blow: 20, boss: 1, bite: 1.92 } },
      10: { n: 86, gun: 5, armor: 5, units: [{ cls: 'sniper', grade: 2 }, { cls: 'heavy', grade: 2 }], front: { wave: 1.33, blow: 20, boss: 1, bite: 2.52 } },
      11: { n: 91, gun: 6, armor: 6, units: [{ cls: 'sniper', grade: 2 }, { cls: 'heavy', grade: 2 }], front: { wave: 1.12, blow: 20, boss: 1, bite: 2.16 } },
      12: { n: 96, gun: 6, armor: 6, units: [{ cls: 'sniper', grade: 2 }, { cls: 'heavy', grade: 2 }], front: { wave: 1.42, blow: 20, boss: 1, bite: 1.8 } },
    },
    2: {
      1: { n: 115, gun: 8, armor: 8, units: [{ cls: 'sniper', grade: 2 }, { cls: 'heavy', grade: 2 }, { cls: 'medic', grade: 2 }, { cls: 'engineer', grade: 2 }], front: { wave: 1.56, crowd: 3.6, blow: 20, boss: 1, bite: 4.39 } },
      2: { n: 122, gun: 8, armor: 8, units: [{ cls: 'sniper', grade: 2 }, { cls: 'heavy', grade: 2 }, { cls: 'medic', grade: 2 }, { cls: 'engineer', grade: 2 }], front: { wave: 1.54, crowd: 4.2, blow: 20, boss: 1, bite: 4.16 } },
      3: { n: 129, gun: 8, armor: 8, units: [{ cls: 'sniper', grade: 2 }, { cls: 'heavy', grade: 2 }, { cls: 'medic', grade: 2 }, { cls: 'engineer', grade: 2 }], front: { wave: 1.22, crowd: 3.2, blow: 20, boss: 1.15, bite: 4.32 } },
      4: { n: 138, gun: 9, armor: 9, units: [{ cls: 'sniper', grade: 2 }, { cls: 'heavy', grade: 2 }, { cls: 'medic', grade: 2 }, { cls: 'engineer', grade: 2 }], front: { wave: 1.16, crowd: 3.2, blow: 20, boss: 1, bite: 2.57 } },
      5: { n: 146, gun: 9, armor: 9, units: [{ cls: 'sniper', grade: 2 }, { cls: 'heavy', grade: 2 }, { cls: 'medic', grade: 2 }, { cls: 'engineer', grade: 2 }], front: { wave: 1.1, crowd: 2.8, blow: 20, boss: 1, bite: 2.64 } },
      6: { n: 154, gun: 9, armor: 9, units: [{ cls: 'sniper', grade: 2 }, { cls: 'heavy', grade: 2 }, { cls: 'medic', grade: 2 }, { cls: 'engineer', grade: 2 }], front: { wave: 1.18, crowd: 2.8, blow: 20, boss: 1, bite: 4.31 } },
      7: { n: 162, gun: 9, armor: 9, units: [{ cls: 'sniper', grade: 2 }, { cls: 'heavy', grade: 2 }, { cls: 'medic', grade: 2 }, { cls: 'engineer', grade: 2 }], front: { wave: 1, crowd: 2.4, blow: 20, boss: 1, bite: 2.39 } },
      8: { n: 175, gun: 10, armor: 10, units: [{ cls: 'sniper', grade: 2 }, { cls: 'heavy', grade: 2 }, { cls: 'medic', grade: 2 }, { cls: 'engineer', grade: 2 }], front: { wave: 1.05, crowd: 2.2, blow: 20, boss: 1, bite: 2.34 } },
      9: { n: 185, gun: 10, armor: 10, units: [{ cls: 'sniper', grade: 3 }, { cls: 'heavy', grade: 3 }, { cls: 'medic', grade: 2 }, { cls: 'engineer', grade: 2 }], front: { wave: 1.4, crowd: 2.6, blow: 20, boss: 1, bite: 2.95 } },
      10: { n: 194, gun: 10, armor: 10, units: [{ cls: 'sniper', grade: 3 }, { cls: 'heavy', grade: 3 }, { cls: 'medic', grade: 2 }, { cls: 'engineer', grade: 2 }], front: { wave: 1, crowd: 3, blow: 20, boss: 1, bite: 2.96 } },
      11: { n: 203, gun: 10, armor: 10, units: [{ cls: 'sniper', grade: 3 }, { cls: 'heavy', grade: 3 }, { cls: 'medic', grade: 2 }, { cls: 'engineer', grade: 2 }], front: { wave: 0.88, crowd: 3, blow: 20, boss: 1, bite: 3.06 } },
      12: { n: 220, gun: 10, armor: 10, units: [{ cls: 'sniper', grade: 3 }, { cls: 'heavy', grade: 3 }, { cls: 'medic', grade: 2 }, { cls: 'engineer', grade: 2 }], front: { wave: 1.25, crowd: 2.2, blow: 20, boss: 1, bite: 2.42 } },
    },
  },
};
