// Groups separated by a gap give the player room to finish a combo or walk
// past on the way to a beacon. The last actor in a hunt is the marked target.
const routes = [
  'levy bow | hunter bat | vanguard cinder | spring hunter | bat ghost | bow vanguard',
  'levy scout | hunter spring | spore scurry | hunter bat | bow silk | spring vanguard',
  'scout scurry | soldier bat | spore hunter | scurry pike | scout bat | knight',
  'spring scurry bud | silk scout | bat club | spore scout hunter | scurry knight',
  'scurry hunter | scout silk | guard bat | wick',

  'adder ghost | hunter silk | whistle root | adder ghost | stalker root | weaver',
  'adder bat | root silk | stalker whistle | owl hunter | root shade | adder silk',
  'shade adder | owl root spore | silk club | whistle root | stalker guard | owl weaver',
  'silk root | bat adder shade | weaver owl | root ghost guard | whistle adder | stalker knight',
  'adder ghost | stalker shade | root whistle | whistler',

  'sentry bud | club bat | guard oracle pike | whistle sentry | drummer ghost | oracle guard knight',
  'pike bat | oracle sentry club | guard owl | knight sentry | drummer silk | soldier club oracle',
  'sentry shade | club hunter | bat sentry pike | guard oracle | drummer ghost soldier | crusher',
  'pike bat sentry | oracle drummer | shade owl | sentry knight | ghost guard stalker | crusher soldier',
  'sentry bat | club pike | drummer oracle guard | warden',

  'ape rime | owl stalker | plow ape | frost crag | hunter rime owl | crag plow',
  'rime ape owl | crag spring | frost shade | plow ape bat | spore rime | soldier frost crag',
  'ape owl | plow spring | crag rime | wisp ape stalker | crusher ghost | crag frost owl | plow',
  'rime bat ape | frost crag | pike owl plow | ape shade | guard frost | crag rime wisp',
  'ape rime | frost bat | crag plow | avalanche',

  'imp bat club | ember trident | stalker kite | imp wisp | spark trident owl | crusher ember imp',
  'bat ember | owl imp trident | kite club | wisp guard | trident ember bat | imp spark | kite',
  'cinder kite | imp shade club | bat ember trident | drummer owl | imp plow | guard kite spark | trident ember',
  'trident owl | kite ember guard | bat spark | imp wisp | drummer owl | trident kite | shade imp',
  'bat imp | owl ember trident | guard kite | gale',

  'drowned soldier | knight ghost skiff | shade owl | pike whistle | skiff ghost drummer | kite drowned | crusher wisp | shade',
  'wisp drowned | kite skiff guard | owl frost | drowned shade | spark ghost | guard kite | skiff wisp knight',
  'knight bat shade | drowned wisp | skiff drummer | whistle drowned owl | crusher spark | skiff kite guard | pike wisp | shade knight',
  'skiff ghost | owl drowned silk | drummer shade guard | rime kite | knight skiff | drowned wisp crusher | bat frost | shade knight',
  'drowned ghost | knight wisp | guard skiff | captain',
];

// Body proportions preserve the original limb pivots. The last four numbers
// describe a melee approach, not the range of a spell.
const bodies = {
  //          w    h  notice  reach  advance lift
  slim: [51, 45, 162, 76, 65, 22],
  slimred: [53, 64, 213, 112, 94, 32],
  goki: [72, 70, 222, 105, 103, 24],
  demondog: [55, 82, 272, 158, 154, 6],
  hone: [48, 111, 224, 84, 53, 5],
  honekonbou: [65, 123, 230, 103, 69, 6],
  rei: [54, 105, 256, 132, 122, 4],
  dorako: [67, 111, 247, 129, 106, 19],
  rats: [56, 51, 172, 81, 64, 21],
  koboruto: [48, 78, 210, 80, 55, 8],
  woodwarm: [71, 97, 224, 103, 49, 3],
  hebi: [80, 55, 214, 124, 101, 16],
  heisi: [51, 110, 229, 89, 56, 4],
  darkp: [57, 122, 246, 132, 72, 5],
  ape: [82, 107, 249, 131, 102, 36],
  iwao: [74, 129, 223, 112, 74, 8],
  akuma: [51, 114, 250, 130, 95, 5],
  demonsan: [75, 109, 246, 127, 77, 10],
  tokage: [75, 85, 239, 108, 93, 23],
  zonbi: [44, 104, 200, 79, 64, 5],
  witchweb: [132, 183, 344, 154, 134, 25],
  banshee: [88, 184, 344, 153, 147, 14],
  dullahan: [112, 202, 344, 157, 95, 8],
  iceape: [138, 196, 344, 154, 137, 17],
  cerberus: [140, 164, 344, 210, 198, 41],
  wreck: [153, 206, 344, 155, 137, 9],
};

// Each entry is an intent cycle. Later strings replace it at half health
// and, for the captain, at a quarter. The number is strength in sword hits.
const roles = {
  bud: ['slim', 4, 'bite'],
  spring: ['slim', 5, 'vault bite'],
  spore: ['slim', 5, 'seed bite'],
  cinder: ['slimred', 6, 'rush bite'],
  spark: ['slimred', 6, 'rush flare'],
  ember: ['slimred', 7, 'flare seed vault'],
  hunter: ['goki', 7, 'bite'],
  stalker: ['goki', 7, 'rush vault'],
  silk: ['goki', 7, 'thread bite'],
  weaver: ['goki', 8, 'web rush'],
  bat: ['demondog', 5, 'dive'],
  owl: ['demondog', 6, 'feather dive'],
  kite: ['demondog', 7, 'gale dive rush'],
  levy: ['hone', 4, 'cut'],
  bow: ['hone', 5, 'bolt'],
  vanguard: ['hone', 8, 'rush cut'],
  soldier: ['hone', 8, 'cut'],
  pike: ['hone', 8, 'rush cut'],
  knight: ['hone', 10, 'cut breaker rush'],
  club: ['honekonbou', 9, 'smash'],
  guard: ['honekonbou', 10, 'quake smash'],
  drummer: ['honekonbou', 9, 'peal rush'],
  crusher: ['honekonbou', 11, 'fault smash'],
  ghost: ['rei', 6, 'rush'],
  whistle: ['rei', 7, 'note bite'],
  shade: ['rei', 7, 'haunt rush'],
  wisp: ['rei', 7, 'surge note'],
  viper: ['dorako', 8, 'rush'],
  rime: ['dorako', 9, 'frost bite'],
  plow: ['dorako', 11, 'rush frost smash'],
  frost: ['dorako', 9, 'hail rush'],

  scurry: ['rats', 4, 'bite rush'],
  scout: ['koboruto', 6, 'cut rush'],
  root: ['woodwarm', 7, 'seed snare'],
  adder: ['hebi', 6, 'rush seed'],
  sentry: ['heisi', 9, 'cut rush breaker'],
  oracle: ['darkp', 8, 'peal haunt'],
  ape: ['ape', 8, 'vault smash'],
  crag: ['iwao', 10, 'quake frost'],
  imp: ['akuma', 7, 'flare rush'],
  trident: ['demonsan', 9, 'rush cut flare'],
  skiff: ['tokage', 8, 'rush surge'],
  drowned: ['zonbi', 7, 'bite haunt'],

  wick: ['witchweb', 51, 'loom vault bite', 'loom rush brood vault'],
  whistler: ['banshee', 60, 'echo rush haunt', 'echo dive haunt chorus'],
  warden: ['dullahan', 65, 'fracture smash rush', 'fracture rush peal smash'],
  avalanche: ['iceape', 70, 'blizzard vault smash', 'blizzard rush glacier vault'],
  gale: ['cerberus', 74, 'tempest dive rush', 'tempest dive squall rush'],
  captain: ['wreck', 80, 'undertow rush surge', 'undertow surge rush breaker', 'undertow rush tide surge'],
};

// Place a pack around its landmark. Leave a run-up for mobile attackers and
// space behind the last enemy to roll through it without hitting the wall.
function positions(room, groups) {
  const { width, goal, boss } = room;
  const first = room.stage === 0 ? 504 : 431;
  const end = width - (boss ? 320 : goal === 'hunt' ? 245 : 160);
  if (goal === 'fire') {
    // A patrol on each side of each light. Later routes also watch the
    // road into the harbor and the exit beyond the last light.
    const centers = [0.2, 0.3, 0.46, 0.56, 0.74, 0.84];
    if (groups.length > 6) centers.push(0.935);
    if (groups.length > 7) centers.unshift(0.13);
    return groups.flatMap((members, g) =>
      members.map((_, i) => Math.round(width * centers[g] + 96 * (i - (members.length - 1) / 2)))
    );
  }
  const offsets = [];
  let cursor = 0;
  for (const group of groups) {
    for (const [i, role] of group.entries()) {
      const [kind, , attacks] = roles[role];
      if (offsets.length) {
        if (!i) cursor += roles[role].length > 3 ? 455 : goal === 'escort' ? 275 : 205;
        else if (kind === 'demondog' || kind === 'akuma') cursor += 78;
        else cursor += /seed|thread|peal|haunt|note/.test(attacks) ? 140 : 106;
      }
      offsets.push(cursor);
    }
  }
  return offsets.map((d) => Math.round(first + ((end - first) * d) / cursor));
}
function footing(x, kind, ground, clearance) {
  if (kind === 'demondog' || kind === 'akuma' || kind === 'rei') return x;
  const radius = bodies[kind][0] / 2;
  const low = kind === 'hebi' || kind === 'rats';
  let best = x,
    quality = Infinity;
  const slack = Math.min(28, Math.max(0, Math.floor((clearance - 82) / 8) * 4));
  for (let j = -slack; j <= slack; j += 4) {
    const y = ground(x + j);
    const edge = Math.abs(y - ground(x + j - radius)) + Math.abs(y - ground(x + j + radius));
    const score = edge * 4 + Math.abs(j) * 0.4 + (low ? -y : y);
    if (score < quality) {
      best = x + j;
      quality = score;
    }
  }
  return best;
}

// Lift a patrol onto the ledge directly above it. Pace near one end
// where possible, leaving the supply or memory in the centre visible.
function lookouts(list, ledges, room) {
  let quota = room.zone > 1 ? 2 : 1;
  for (const shelf of ledges) {
    if (shelf.w < 150) continue;
    const center = shelf.x + shelf.w / 2;
    const guard = list.find(
      (m) =>
        !m.elite &&
        !m.post &&
        m.role !== 'bow' &&
        !m.hops &&
        !m.flying &&
        !m.floats &&
        (m.armed || m.kind === 'goki' || m.kind === 'ape' || m.kind === 'hebi' || m.kind === 'tokage') &&
        shelf.y > m.h + 40 &&
        Math.abs(m.x - center) + m.w / 2 + 8 < shelf.w / 2
    );
    if (!guard) continue;
    guard.post = shelf;
    guard.y = shelf.y;
    // Let a player jumping up at the near edge meet the guard on top.
    guard.notice = shelf.w / 2 + 32;
    const span = (shelf.w - guard.w) / 2;
    guard.dir = guard.x < center ? -1 : 1;
    guard.roam = Math.max(8, (span - guard.w / 2 - 18) / 2);
    guard.home = center + guard.dir * (span - guard.roam);
    guard.wait = 0;
    if (!--quota) break;
  }
}

export function encounter(room, ground, ledges = []) {
  const groups = routes[room.id].split(' | ').map((g) => g.split(' '));
  const count = groups.flat().length;
  const homes = positions(room, groups);
  const power = 17 + 2 * room.id;
  let rank = 0;
  const list = groups.flatMap((group) =>
    group.map((role) => {
      const i = rank++;
      const [kind, strength, ...scripts] = roles[role];
      const boss = scripts.length > 1;
      const elite = boss || (room.goal === 'hunt' && i === count - 1);
      const [w, h, notice, reach, travel, lift] = bodies[kind];
      const gap = Math.min(homes[i] - (homes[i - 1] ?? 0), (homes[i + 1] ?? room.width) - homes[i]);
      const x = i === 0 ? homes[i] : footing(homes[i], kind, ground, gap);
      const size = elite && !boss ? 1.22 : 1;
      const hp = Math.round(
        (power + 5) *
          strength *
          (elite ? 1 + room.zone * 0.048 : room.id === 0 ? 0.34 : 0.47 + room.zone * 0.026) *
          (elite && !boss ? 2.5 : 1)
      );
      const damage = Math.round(
        (100 + room.id * 6) * (boss ? 0.159 : elite ? 0.137 : 0.058 + strength * 0.005)
      );
      const flying = kind === 'demondog';
      const floats = kind === 'rei' || kind === 'akuma' || kind === 'banshee';
      const rooted = kind === 'woodwarm' || kind === 'iwao';
      const armed = ['hone', 'honekonbou', 'koboruto', 'heisi', 'demonsan', 'dullahan'].includes(kind);
      return {
        role,
        kind,
        x,
        y: ground(x) - (flying ? 61 : floats ? 24 : 0),
        w: Math.round(w * size),
        h: Math.round(h * size),
        hp,
        maxHp: hp,
        elite,
        boss,
        ...(boss && { breach: 0, valves: role === 'avalanche' ? 2 : 0, core: 0 }),
        phase: 1,
        scripts: scripts.map((s) => s.split(' ')),
        turn: 0,
        damage,
        reward: Math.round(strength * 2.5 * (elite && !boss ? 2 : 1)),
        flying,
        floats,
        armed,
        hops: kind === 'slim' || kind === 'slimred' || kind === 'rats',
        home: x,
        roam: rooted ? 10 : elite ? 34 : flying ? 88 : 26 + ((i * 23) % 45),
        // Leave the entrance free for conversation and returning from the vault.
        notice: role === 'levy' ? 150 : role === 'bow' ? 256 : elite && !boss ? 305 : notice,
        reach: reach * size,
        travel: travel * size,
        lift,
        wait: i * 0.058,
        dir: i % 3 === 1 ? 1 : -1,
        state: 'idle',
        age: 0,
        clock: i,
        walked: 0,
        flash: 0,
        ice: 0,
        kick: 0,
        hop: 0,
      };
    })
  );
  lookouts(list, ledges, room);
  return list;
}
