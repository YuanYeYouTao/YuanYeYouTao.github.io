import { artDelay } from './arts.mjs';
import { campaign } from './chapters.mjs';

const key = 'yuki:star-sea:2';
// Room rewards are permanent discoveries. Replaying never duplicates a reward.
const relics = [
  ['草露刃', 'Dewblade', { atk: 8 }],
  ['信使外衣', 'Courier Coat', { life: 18 }],
  ['铜风铃', 'Brass Chime', { gain: 2 }],
  ['蛛丝短剑', 'Silk Sabre', { atk: 6, ice: 24 }],
  ['织梦蛛甲', 'Weaver Mail', { guardPct: 10 }],
  ['萤火坠', 'Firefly Drop', { heal: 5 }],
  ['雾松剑', 'Pine Needle', { ice: 50 }],
  ['夜行披风', 'Night Mantle', { dash: 18 }],
  ['林间哨', 'Woodwhistle', { haste: 15 }],
  ['回音刃', 'Echo Edge', { atk: 4, third: 36 }],
  ['银卫铠', 'Silver Guard', { life: 30 }],
  ['沉街钱币', 'Sunken Coin', { gain: 1, heal: 4 }],
  ['古桥重剑', 'Archbreaker', { atk: 16, dash: -10 }],
  ['河鹭羽衣', 'Heron Cloak', { dash: 12, life: 14 }],
  ['城门钥匙', 'Gate Key', { storm: 30 }],
  ['初雪', 'First Snow', { atk: 7, ice: 38 }],
  ['白狼裘', 'Wolfskin', { guardPct: 7, life: 20 }],
  ['冰核', 'Ice Heart', { haste: 26 }],
  ['破冰斧', 'Rime Splitter', { third: 65 }],
  ['雪崩胸甲', 'Avalanche Mail', { guardPct: 18, dash: -12 }],
  ['炉心石', 'Hearthstone', { heal: 9 }],
  ['赤铁长剑', 'Embersteel', { atk: 14 }],
  ['烟羽', 'Ash Feathers', { dash: 25 }],
  ['风向针', 'Wind Vane', { dash: 12, gain: 2 }],
  ['逆风牙', 'Gale Fang', { atk: 10, third: 30 }],
  ['潮汐长袍', 'Tide Robe', { life: 42 }],
  ['月蚀镜', 'Eclipse Glass', { storm: 45, gain: -1 }],
  ['星海灯剑', 'Starblade', { atk: 8, storm: 25 }],
  ['引航服', 'Pilot Coat', { guardPct: 12, dash: 10 }],
  ['三痕铁片', 'Three Notches', { haste: 18, heal: 6, gain: 2 }],
];
// Each family has two pieces for each slot. A pair and a full set stack.
const sets = [
  ['灰风', 'Ashwind', { gain: 1 }, { heal: 3 }],
  ['林间', 'Grove', { dash: 8 }, { third: 25 }],
  ['白银', 'Silver', { ice: 12 }, { haste: 10 }],
  ['熔炉', 'Forge', { guardPct: 5 }, { atk: 8 }],
  ['星匣', 'Star Cradle', { storm: 15 }, { gain: 2 }],
];
const family = (id) => Math.floor(id / 6);
const temper = [{ atk: 6 }, { life: 10 }, { ice: 6, storm: 6 }];
const prices = [18, 36, 54, 72, 90];
const labels = {
  atk: ['剑伤', 'Sword'],
  life: ['生命', 'HP'],
  guardPct: ['减伤', 'Guard'],
  third: ['第三击', 'Finisher'],
  dash: ['闪避冷却', 'Dash CD'],
  gain: ['击中回能', 'SP per hit'],
  heal: ['击杀回血', 'HP per kill'],
  haste: ['技能冷却', 'Skill CD'],
  ice: ['技能伤害', 'Skill'],
  storm: ['奥义伤害', 'Ultimate'],
};
export function voyage(en) {
  const story = campaign(en);
  let data = { room: 0, cleared: 0, seen: [], memories: [], finds: [], relics: [], gear: [null, null, null] };
  let fresh = true;
  let local = true;
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved) {
      data = saved;
      fresh = false;
    } else {
      const previous = JSON.parse(localStorage.getItem('yuki:star-sea:1'));
      if (previous)
        for (const field of ['arts', 'gear', 'relics', 'finds', 'memories'])
          if (previous[field]) data[field] = previous[field];
    }
  } catch {
    local = false;
  }
  data.coins ??= 18;
  data.potions ??= { red: 1, blue: 1 };
  data.upgrades ??= {};
  data.havens ??= [];
  data.order ??= 0;
  data.served ??= [];
  data.finds ??= [];
  data.relics ??= Array.from({ length: data.cleared }, (_, id) => id);
  data.arts ??= [0, 4];
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch {
      local = false;
    }
  }
  const read = (id) => story.rooms[id];
  const slotName = en ? ['Weapon', 'Armor', 'Charm'] : ['武器', '防具', '护符'];
  function describe(stats) {
    return Object.entries(stats)
      .map(([key, value]) => {
        const n = key === 'dash' || key === 'haste' ? -value : value;
        return (
          labels[key][+en] + ' ' + (n > 0 ? '+' : '') + n + (['life', 'gain', 'heal'].includes(key) ? '' : '%')
        );
      })
      .join(' · ');
  }
  function bonuses(id) {
    const base = relics[id][2];
    const rank = data.upgrades[id];
    if (!rank) return base;
    const result = { ...base };
    for (const [key, amount] of Object.entries(temper[id % 3]))
      result[key] = (result[key] ?? 0) + amount * rank;
    return result;
  }
  function item(id) {
    const rank = data.upgrades[id] ?? 0;
    const name = relics[id][+en] + (rank ? ' +' + rank : '');
    return {
      id,
      rank,
      name,
      family: family(id),
      slot: slotName[id % 3],
      bonus: describe(bonuses(id)),
      improvement: describe(temper[id % 3]),
      price: prices[rank],
    };
  }
  function earn() {
    const coins = 2 + read(data.room).zone;
    data.coins += coins;
    save();
    return coins;
  }
  function upgrade(id) {
    const rank = data.upgrades[id] ?? 0;
    data.coins -= prices[rank];
    data.upgrades[id] = rank + 1;
    save();
  }
  function setInfo(id, gear = data.gear) {
    const group = family(id),
      set = sets[group];
    return {
      name: set[+en],
      count: gear.filter((i) => i !== null && family(i) === group).length,
      pair: describe(set[2]),
      full: describe(set[3]),
    };
  }
  function stats(level, gear = data.gear, arts = data.arts) {
    const a = {
      life: 0,
      guardPct: 0,
      atk: 0,
      dash: 0,
      heal: 0,
      ice: 0,
      haste: 0,
      storm: 0,
      gain: 0,
      third: 0,
    };
    const count = sets.map(() => 0);
    function add(bonuses) {
      for (const [key, amount] of Object.entries(bonuses)) a[key] += amount;
    }
    for (const id of gear) {
      if (id === null) continue;
      add(bonuses(id));
      const group = family(id);
      if (++count[group] >= 2) add(sets[group][count[group]]);
    }
    const power = 17 + 2 * (level - 1);
    return {
      ...a,
      weapon: gear[0],
      maxHp:
        data.finds.reduce((hp, id) => hp + (id >= 30 ? 5 : 2), 0) +
        100 +
        6 * (level - 1) +
        a.life +
        data.served.length * 4 +
        Math.floor(data.memories.length / 5) * 4,
      power: Math.round(power * (1 + a.atk / 100)),
      skill: arts[0],
      ultimate: arts[1],
      magicDelay: artDelay(arts[0], a),
      dashDelay: 0.77 * (1 - a.dash / 100),
    };
  }
  function setRoom(id, back = false) {
    data.unlocked = Math.max(data.unlocked ?? data.room, id);
    data.room = id;
    data.page = null;
    data.pending = back && data.relics.includes(id);
    data.finished = false;
    save();
  }
  function reward() {
    const id = data.room;
    data.cleared = Math.max(data.cleared, id + 1);
    if (!data.relics.includes(id)) {
      data.coins += 16 + 4 * read(id).zone;
      data.relics.push(id);
    }
    data.gear[id % 3] ??= id;
    data.pending = true;
    save();
  }
  function treasure(id) {
    data.finds.push(id);
    save();
  }
  function remember() {
    if (!data.memories.includes(data.room)) {
      data.memories.push(data.room);
      save();
    }
  }
  function bookmark(scene, line = 0) {
    data.page = { scene, line };
    save();
  }
  function closeScene() {
    if (data.page.scene === 'main' && !data.seen.includes(data.room)) data.seen.push(data.room);
    data.page = null;
    save();
  }
  function equip(id) {
    if (!data.relics.includes(id)) data.relics.push(id);
    data.gear[id % 3] = id;
    save();
  }
  function selectArt(id) {
    data.arts[Number(id >= 4)] = id;
    save();
    return id;
  }
  function cycle(slot) {
    return selectArt(slot ? (data.arts[1] === 4 ? 5 : 4) : (data.arts[0] + 1) % 4);
  }
  function conclude() {
    data.pending = false;
    data.complete = true;
    data.finished = true;
    data.page = null;
    save();
  }
  function replay() {
    data.seen = [];
    data.order = 0;
    setRoom(0);
  }
  return {
    data,
    read,
    item,
    earn,
    upgrade,
    setInfo,
    cycle,
    selectArt,
    stats,
    setRoom,
    reward,
    remember,
    treasure,
    save,
    fresh,
    story,
    closeScene,
    replay,
    bookmark,
    equip,
    conclude,
    get local() {
      return local;
    },
  };
}
