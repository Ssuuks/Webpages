/* 방어전 표 — 밤마다의 기준 수비대와 적의 세기. tools/raid-balance.mjs로 재서 맞춘다(--tune이 새 값을 적어 준다).
   n · gun · armor · units = 그 밤에 보통으로 자란 수비대: 병력은 별 1~2개 사이 주민의 10%, 장비는 그때까지 지을 만한 시설의 단계.
   front = 그 수비대가 막는 판의 적 체력(wave) · 우두머리 체력(boss) · 적 공격(bite) 배수. 자동 방어의 위협도 이 수비대에서 셈한다(defense.threatOf).
   표에 없는 장은 마지막 장의 줄을 쓴다(mode/defense.selectRaidRow). SIM이 다르면 쓰지 않고 초안 식으로 만든다. */
export const RAID_TABLE = {
  sim: 11,
  rows: {
    1: {
      1: { n: 10, gun: 1, armor: 1, units: [], front: { wave: 1.23, boss: 1.1 } },
      2: { n: 13, gun: 2, armor: 2, units: [{ cls: 'engineer', grade: 1 }], front: { wave: 2.2, boss: 1 } },
      3: { n: 22, gun: 2, armor: 2, units: [{ cls: 'engineer', grade: 1 }, { cls: 'sniper', grade: 1 }], front: { wave: 1.58, boss: 1 } },
      4: { n: 25, gun: 3, armor: 3, units: [{ cls: 'engineer', grade: 1 }, { cls: 'sniper', grade: 1 }], front: { wave: 0.89, boss: 1 } },
      5: { n: 29, gun: 3, armor: 3, units: [{ cls: 'sniper', grade: 1 }, { cls: 'heavy', grade: 1 }], front: { wave: 1.4, boss: 1 } },
      6: { n: 39, gun: 3, armor: 3, units: [{ cls: 'sniper', grade: 1 }, { cls: 'heavy', grade: 1 }], front: { wave: 1.31, boss: 1 } },
      7: { n: 44, gun: 4, armor: 4, units: [{ cls: 'sniper', grade: 1 }, { cls: 'heavy', grade: 1 }], front: { wave: 1.18, boss: 1 } },
      8: { n: 57, gun: 4, armor: 4, units: [{ cls: 'sniper', grade: 2 }, { cls: 'heavy', grade: 1 }], front: { wave: 1.53, boss: 1 } },
      9: { n: 62, gun: 5, armor: 5, units: [{ cls: 'sniper', grade: 2 }, { cls: 'heavy', grade: 2 }], front: { wave: 1.36, boss: 1 } },
      10: { n: 78, gun: 5, armor: 5, units: [{ cls: 'sniper', grade: 2 }, { cls: 'heavy', grade: 2 }], front: { wave: 1.32, boss: 1 } },
      11: { n: 80, gun: 6, armor: 6, units: [{ cls: 'sniper', grade: 2 }, { cls: 'heavy', grade: 2 }], front: { wave: 1.05, boss: 1 } },
      12: { n: 84, gun: 6, armor: 6, units: [{ cls: 'sniper', grade: 2 }, { cls: 'heavy', grade: 2 }], front: { wave: 1.54, boss: 1 } },
    },
    2: {
      1: { n: 100, gun: 8, armor: 8, units: [{ cls: 'sniper', grade: 2 }, { cls: 'heavy', grade: 2 }, { cls: 'medic', grade: 2 }, { cls: 'engineer', grade: 2 }], front: { wave: 1.94, boss: 1, bite: 3.43 } },
      2: { n: 103, gun: 8, armor: 8, units: [{ cls: 'sniper', grade: 2 }, { cls: 'heavy', grade: 2 }, { cls: 'medic', grade: 2 }, { cls: 'engineer', grade: 2 }], front: { wave: 1.95, boss: 1, bite: 3.3 } },
      3: { n: 105, gun: 8, armor: 8, units: [{ cls: 'sniper', grade: 2 }, { cls: 'heavy', grade: 2 }, { cls: 'medic', grade: 2 }, { cls: 'engineer', grade: 2 }], front: { wave: 1.45, boss: 1.15, bite: 3.0 } },
      4: { n: 110, gun: 9, armor: 9, units: [{ cls: 'sniper', grade: 2 }, { cls: 'heavy', grade: 2 }, { cls: 'medic', grade: 2 }, { cls: 'engineer', grade: 2 }], front: { wave: 1.35, boss: 1, bite: 1.75 } },
      5: { n: 112, gun: 9, armor: 9, units: [{ cls: 'sniper', grade: 2 }, { cls: 'heavy', grade: 2 }, { cls: 'medic', grade: 2 }, { cls: 'engineer', grade: 2 }], front: { wave: 1.28, boss: 1, bite: 2.04 } },
      6: { n: 115, gun: 9, armor: 9, units: [{ cls: 'sniper', grade: 2 }, { cls: 'heavy', grade: 2 }, { cls: 'medic', grade: 2 }, { cls: 'engineer', grade: 2 }], front: { wave: 1.6, boss: 1, bite: 2.83 } },
      7: { n: 118, gun: 9, armor: 9, units: [{ cls: 'sniper', grade: 2 }, { cls: 'heavy', grade: 2 }, { cls: 'medic', grade: 2 }, { cls: 'engineer', grade: 2 }], front: { wave: 1.19, boss: 1, bite: 1.97 } },
      8: { n: 125, gun: 10, armor: 10, units: [{ cls: 'sniper', grade: 2 }, { cls: 'heavy', grade: 2 }, { cls: 'medic', grade: 2 }, { cls: 'engineer', grade: 2 }], front: { wave: 2.22, boss: 1, bite: 1.48 } },
      9: { n: 128, gun: 10, armor: 10, units: [{ cls: 'sniper', grade: 3 }, { cls: 'heavy', grade: 3 }, { cls: 'medic', grade: 2 }, { cls: 'engineer', grade: 2 }], front: { wave: 2.9, boss: 1, bite: 1.79 } },
      10: { n: 131, gun: 10, armor: 10, units: [{ cls: 'sniper', grade: 3 }, { cls: 'heavy', grade: 3 }, { cls: 'medic', grade: 2 }, { cls: 'engineer', grade: 2 }], front: { wave: 1.54, boss: 1, bite: 1.94 } },
      11: { n: 134, gun: 10, armor: 10, units: [{ cls: 'sniper', grade: 3 }, { cls: 'heavy', grade: 3 }, { cls: 'medic', grade: 2 }, { cls: 'engineer', grade: 2 }], front: { wave: 1.25, boss: 1, bite: 3.43 } },
      12: { n: 144, gun: 10, armor: 10, units: [{ cls: 'sniper', grade: 3 }, { cls: 'heavy', grade: 3 }, { cls: 'medic', grade: 2 }, { cls: 'engineer', grade: 2 }], front: { wave: 2.39, boss: 1, bite: 1.66 } },
    },
  },
};
