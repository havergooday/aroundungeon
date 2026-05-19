const CLASSES = {
  warrior: {
    id: 'warrior',
    name: '전사',
    tier: 1,
    color: 0xe74c3c,
    atk: 10,
    atkSpeed: 1.2,
    range: 1.5,
    type: 'melee',
  },
  mage: {
    id: 'mage',
    name: '마법사',
    tier: 1,
    color: 0x9b59b6,
    atk: 18,
    atkSpeed: 0.8,
    range: 3.5,
    type: 'aoe',
  },
  archer: {
    id: 'archer',
    name: '궁수',
    tier: 1,
    color: 0x2ecc71,
    atk: 8,
    atkSpeed: 2.0,
    range: 4.0,
    type: 'ranged',
  },
  // 승급 (x3 합성)
  knight: {
    id: 'knight',
    name: '기사',
    tier: 2,
    color: 0xc0392b,
    atk: 35,
    atkSpeed: 1.2,
    range: 1.5,
    type: 'melee',
    recipe: ['warrior', 'warrior', 'warrior'],
  },
  archmage: {
    id: 'archmage',
    name: '마도사',
    tier: 2,
    color: 0x8e44ad,
    atk: 60,
    atkSpeed: 0.8,
    range: 4.0,
    type: 'aoe',
    recipe: ['mage', 'mage', 'mage'],
  },
  // 크로스 클래스
  spellblade: {
    id: 'spellblade',
    name: '마법검사',
    tier: 2,
    color: 0xe67e22,
    atk: 28,
    atkSpeed: 1.0,
    range: 2.0,
    type: 'melee_aoe',
    recipe: ['warrior', 'mage'],
  },
  archerMage: {
    id: 'archerMage',
    name: '마도궁수',
    tier: 2,
    color: 0x1abc9c,
    atk: 22,
    atkSpeed: 1.5,
    range: 5.0,
    type: 'ranged_aoe',
    recipe: ['mage', 'archer'],
  },
};

const WAVE_CONFIG = {
  baseHp: 30,
  baseAtk: 5,
  hpScale: 1.15,   // 웨이브마다 HP 15% 증가
  atkScale: 1.1,
  bossEvery: 5,    // 5웨이브마다 보스
  bossMultiplier: 5,
  spawnInterval: 2000,  // ms
};

const GRID_CONFIG = {
  cols: 4,
  rows: 4,
  cellSize: 72,
};
