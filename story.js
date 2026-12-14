'use strict';
/* CMS Toons: Convergence: Story mode.
   Pokemon-style overworld: walk the stage, talk to people, find what the story needs,
   then face the stage boss in the fighter (game.js). Uses globals from game.js: keys, phase, paused, start, fighters, levels, cpuLevel, $, W, H.
   STORY.begin()  STORY.update()  STORY.draw(g)  STORY.inFight()  STORY.fightOver(won) */
const STORY = (() => {
  const T = 48, OL = '#0d0b10', SAVE = 'cmsConvergenceStory';
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

  /* ---------------- the three chapters ---------------- */
  function grid(w, h, c) { return Array.from({ length: h }, () => Array(w).fill(c)); }
  function fill(m, x, y, w, h, c) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (m[j] && i >= 0 && i < m[0].length) m[j][i] = c; }
  function put(m, list, c) { for (const [x, y] of list) if (m[y]) m[y][x] = c; }

  const STAGES = [
    { name: 'City Fragments', arena: 0, boss: 1, diff: 0, item: 'shard', itemName: 'Chaos Shard', need: 3, hero: 0,
      intro: ['The block. 3:33 AM.', 'A purple storm tore the sky open. When Lil Ron Ron woke up, the neighborhood was in pieces: cracked, floating, mixed with places that don\'t belong.', 'The Convergence has begun.'],
      goal: 'Find the 3 Chaos Shards', goalBoss: 'Get past Big Ron on the bridge',
      build() {
        const m = grid(40, 28, '.');
        fill(m, 0, 0, 40, 1, '~'); fill(m, 0, 27, 40, 1, '~'); fill(m, 0, 0, 1, 28, '~'); fill(m, 31, 0, 9, 28, '~');
        put(m, [[1, 1], [2, 1], [1, 2], [29, 1], [30, 1], [30, 2], [30, 3], [1, 26], [2, 26], [30, 25], [30, 26], [29, 26]], '~');
        fill(m, 1, 12, 30, 1, '_'); fill(m, 1, 13, 30, 1, '-'); fill(m, 1, 14, 30, 1, '='); fill(m, 1, 15, 30, 1, '_');
        fill(m, 31, 13, 8, 1, 'B');
        fill(m, 18, 16, 1, 11, '_'); fill(m, 19, 16, 2, 11, '='); fill(m, 21, 16, 1, 11, '_'); fill(m, 19, 13, 2, 2, 'z');
        fill(m, 3, 18, 9, 6, 'k'); fill(m, 2, 17, 11, 1, 'f'); fill(m, 2, 24, 11, 1, 'f'); fill(m, 2, 17, 1, 8, 'f'); fill(m, 12, 17, 1, 8, 'f'); m[17][7] = 'k'; m[17][8] = 'k';
        fill(m, 22, 22, 9, 1, '_');
        put(m, [[26, 12], [27, 12], [28, 13], [29, 14], [30, 12], [30, 15], [14, 15], [15, 12], [9, 15]], 'c');
        put(m, [[3, 8], [4, 8], [15, 7], [16, 9], [24, 9], [5, 4], [12, 3], [20, 5], [26, 6]], ':');
        fill(m, 14, 2, 4, 1, 'h'); fill(m, 23, 24, 5, 1, 'h');
        put(m, [[27, 3], [28, 4], [8, 25], [16, 21]], 'x');
        return m;
      },
      objects: [
        { t: 'house', x: 2, y: 7, w: 5, h: 5, c: '#c9775a', roof: '#5b2f2a', door: 2 },
        { t: 'house', x: 9, y: 7, w: 5, h: 5, c: '#e0c27a', roof: '#3a3f6b', door: 2, home: 1 },
        { t: 'house', x: 22, y: 7, w: 5, h: 5, c: '#7fa6c9', roof: '#2d3442', door: 2 },
        { t: 'store', x: 23, y: 17, w: 7, h: 5, c: '#b74c3c', sign: 'CORNER STORE', door: 3 },
        { t: 'tree', x: 15, y: 18 }, { t: 'tree', x: 14, y: 23 }, { t: 'tree', x: 7, y: 2 }, { t: 'tree', x: 25, y: 3 }, { t: 'tree', x: 1, y: 20 }, { t: 'tree', x: 16, y: 25 },
        { t: 'car', x: 5, y: 14, c: '#c23b3b' }, { t: 'car', x: 24, y: 13, c: '#2f6fb8' },
        { t: 'lamp', x: 8, y: 12 }, { t: 'lamp', x: 20, y: 12 }, { t: 'lamp', x: 13, y: 15 }, { t: 'hydrant', x: 17, y: 15 },
        { t: 'sign', x: 29, y: 12, text: ['CITY FRAGMENTS', 'Bridge to Fractured Avenue →'] },
        { t: 'sign', x: 22, y: 21, text: ['CORNER STORE', 'CLOSED. The sky fell on the roof.'] },
        { t: 'sign', x: 13, y: 12, text: ['Ron\'s house.', 'Mom\'s gonna kill you if you track purple dust in there.'] },
        { t: 'item', x: 16, y: 3 }, { t: 'item', x: 8, y: 26 }, { t: 'item', x: 29, y: 23 },
        { t: 'npc', id: 2, x: 4, y: 13, dir: 'down', name: 'Granny',
          lines: [['Baby, you finally up! That storm cracked the whole block in half.'], ['Those purple rocks that fell everywhere? Chaos Shards. Long as they\'re out there, the cracks keep growing.'], ['Go find all three. And watch yourself by the bridge. Big Ron ain\'t acting like Big Ron.']],
          done: [['That\'s all three? Look at you. Now go talk some sense into Big Ron.']] },
        { t: 'npc', id: 3, x: 9, y: 16, dir: 'down', name: 'Duke',
          lines: [['Yo Ron! One of those shards landed way down past the court.'], ['Go around the fence. I would\'ve got it, but my cap almost blew into the crack.']],
          done: [['The whole sky\'s purple, bro. This is crazy.']] },
        { t: 'boss', id: 1, x: 31, y: 13, dir: 'left', name: 'Big Ron',
          lines: [['Nobody crosses. NOBODY. The purple told me so...'], ['(He isn\'t himself. Find the shards first.)']],
          ready: [['You got the shards... the purple wants \'em.'], ['HAND \'EM OVER, LIL MAN!']],
          after: [['Ugh... my head. Ron? What happened?'], ['Last thing I remember, a light came from Fractured Avenue. Something\'s pulling the whole city into the Nexus.'], ['Go. I\'ll catch up with you.']] },
        { t: 'portal', x: 38, y: 13 }
      ],
      start: [11, 12]
    },
    { name: 'Fractured Avenue', arena: 1, boss: 5, diff: 1, item: 'key', itemName: 'Nexus Key piece', need: 3, hero: 0,
      intro: ['Fractured Avenue.', 'The market woke up stitched to three other cities. Same stalls, wrong streets, and nothing where it should be.', 'Somebody here knows how to reach the Nexus.'],
      goal: 'Find the 3 Nexus Key pieces', goalBoss: 'Stop Kenny Quick at the gate',
      build() {
        const m = grid(40, 28, 'p');
        fill(m, 0, 0, 40, 1, '~'); fill(m, 0, 27, 40, 1, '~'); fill(m, 0, 0, 1, 28, '~'); fill(m, 39, 0, 1, 28, '~');
        fill(m, 1, 9, 17, 2, '~'); fill(m, 22, 9, 17, 2, '~'); fill(m, 18, 9, 4, 2, 'B');
        fill(m, 12, 17, 2, 9, '~'); fill(m, 12, 20, 2, 1, 'B');
        fill(m, 26, 15, 2, 11, '~'); fill(m, 26, 22, 2, 1, 'B');
        fill(m, 1, 1, 15, 7, '~'); fill(m, 24, 1, 15, 7, '~'); fill(m, 16, 1, 8, 8, 'p'); fill(m, 16, 3, 1, 5, '~'); fill(m, 23, 3, 1, 5, '~');
        fill(m, 2, 2, 6, 5, 'p'); fill(m, 8, 4, 8, 1, 'B');
        fill(m, 19, 1, 2, 1, 'n');
        put(m, [[5, 12], [6, 13], [30, 12], [31, 14], [20, 20], [21, 21], [8, 22], [33, 19]], 'c');
        fill(m, 1, 14, 11, 1, '_'); fill(m, 28, 14, 11, 1, '_');
        return m;
      },
      objects: [
        { t: 'store', x: 2, y: 11, w: 6, h: 3, c: '#3f7a5a', sign: 'SNEAKERS', door: 3 },
        { t: 'store', x: 30, y: 11, w: 7, h: 3, c: '#7a4a9c', sign: 'BEAUTY', door: 3 },
        { t: 'stall', x: 3, y: 17, c: '#e0b62a' }, { t: 'stall', x: 7, y: 17, c: '#d4332f' }, { t: 'stall', x: 3, y: 22, c: '#2f6fb8' },
        { t: 'stall', x: 30, y: 17, c: '#3f9a5a' }, { t: 'stall', x: 34, y: 17, c: '#e07a2a' }, { t: 'stall', x: 30, y: 23, c: '#c23b3b' },
        { t: 'fountain', x: 19, y: 15 },
        { t: 'tree', x: 16, y: 13 }, { t: 'tree', x: 23, y: 13 }, { t: 'tree', x: 17, y: 5 }, { t: 'tree', x: 22, y: 5 },
        { t: 'lamp', x: 15, y: 19 }, { t: 'lamp', x: 24, y: 19 }, { t: 'bench', x: 16, y: 17 }, { t: 'bench', x: 22, y: 17 },
        { t: 'sign', x: 17, y: 25, text: ['FRACTURED AVENUE', 'Market open. Streets not guaranteed.'] },
        { t: 'sign', x: 18, y: 2, text: ['NEXUS GATE', 'It hums when you get close.'] },
        { t: 'item', x: 4, y: 3 }, { t: 'item', x: 8, y: 25 }, { t: 'item', x: 36, y: 25 },
        { t: 'npc', id: 4, x: 9, y: 13, dir: 'down', name: 'Mo',
          lines: [['Ron! The whole avenue got flipped. Shops from three different cities, all mixed up.'], ['Kenny\'s been running laps around the market since the storm. Faster than I\'ve ever seen him.'], ['Somebody dropped something shiny on the ledge up north-west. Take the planks.']],
          done: [['You got the whole key? Kenny\'s gonna smell it on you. Be ready.']] },
        { t: 'npc', id: 1, x: 21, y: 24, dir: 'up', name: 'Big Ron',
          lines: [['Told you I\'d catch up. Selma\'s over by the fountain. She\'s looking for her pops.'], ['If anybody gives you trouble, you know who to call.']],
          done: [['That\'s my little man. Go handle Kenny.']] },
        { t: 'npc', id: 8, x: 18, y: 17, dir: 'down', name: 'Selma Bevan',
          lines: [['Ron. My father, Milton, went into the Nexus last night with his briefcase. He said he could close it.'], ['He never came back. The gate needs a key, and it broke into three pieces.'], ['One fell by the stalls in the south-west. One\'s past the beauty shop, far east. And one is up on the north-west ledge.']],
          done: [['That\'s the whole key! But Kenny\'s standing in front of the gate... be careful.']] },
        { t: 'boss', id: 5, x: 19, y: 2, dir: 'down', name: 'Kenny Quick',
          lines: [['Can\'t stop, can\'t stop, can\'t stop...'], ['(Kenny won\'t hold still. You need the whole key before he notices you.)']],
          ready: [['That key! The purple says GRAB IT!'], ['Catch me if you can!']],
          after: [['Whoa... I feel slow. Good slow. Thanks, Ron.'], ['The Nexus is right through there. Milton\'s inside, but he didn\'t sound like himself either.']] },
        { t: 'portal', x: 20, y: 1 }
      ],
      start: [20, 25]
    },
    { name: 'The Nexus', arena: 2, boss: 6, diff: 1, item: 'anchor', itemName: 'Anchor Stone', need: 3, hero: 0, last: 1,
      intro: ['The Nexus.', 'Every street that got pulled out of the city ends up here, floating over nothing.', 'At the top, a man in a navy suit is holding the whole thing open.'],
      goal: 'Find the 3 Anchor Stones', goalBoss: 'Face Milton Bevan',
      build() {
        const m = grid(40, 28, '~');
        fill(m, 16, 22, 9, 5, 'n'); fill(m, 19, 18, 3, 4, 'r');
        fill(m, 4, 16, 10, 6, 'n'); fill(m, 14, 19, 2, 1, 'B');
        fill(m, 27, 15, 9, 7, 'n'); fill(m, 25, 19, 2, 1, 'B');
        fill(m, 15, 10, 11, 8, 'n'); fill(m, 20, 18, 1, 1, 'r');
        fill(m, 3, 4, 8, 6, 'n'); fill(m, 7, 10, 2, 6, 'B');
        fill(m, 30, 4, 7, 6, 'n'); fill(m, 26, 7, 4, 1, 'B');
        fill(m, 18, 2, 5, 8, 'r'); fill(m, 17, 1, 7, 1, 'n');
        put(m, [[6, 18], [10, 20], [30, 17], [33, 20], [18, 12], [23, 15], [5, 6], [33, 6]], 'c');
        fill(m, 11, 7, 1, 1, 'B');
        return m;
      },
      objects: [
        { t: 'crystal', x: 16, y: 11 }, { t: 'crystal', x: 25, y: 11 }, { t: 'crystal', x: 16, y: 16 }, { t: 'crystal', x: 25, y: 16 },
        { t: 'crystal', x: 4, y: 17 }, { t: 'crystal', x: 35, y: 15 }, { t: 'crystal', x: 3, y: 4 }, { t: 'crystal', x: 36, y: 9 },
        { t: 'pillar', x: 17, y: 2 }, { t: 'pillar', x: 23, y: 2 }, { t: 'pillar', x: 17, y: 7 }, { t: 'pillar', x: 23, y: 7 },
        { t: 'sign', x: 24, y: 24, text: ['A street sign from somewhere else.', 'It just says: NOWHERE AVE.'] },
        { t: 'item', x: 5, y: 20 }, { t: 'item', x: 34, y: 20 }, { t: 'item', x: 4, y: 5 },
        { t: 'npc', id: 7, x: 18, y: 24, dir: 'down', name: 'Raymes Bevan',
          lines: [['Ron. That\'s my pops up there. The Nexus got in his head.'], ['These floating streets are falling apart. Three Anchor Stones hold them together.'], ['Find all three and the path up to him will hold.']],
          done: [['You got them. Bring my father back, Ron.']] },
        { t: 'npc', id: 5, x: 22, y: 14, dir: 'down', name: 'Kenny Quick',
          lines: [['I scouted ahead! Told you I\'m quick.'], ['One anchor is on the east island. One\'s on the west island. The last one is way up the north-west planks.']],
          done: [['Go! I\'ll watch your back.']] },
        { t: 'boss', id: 6, x: 20, y: 9, dir: 'down', name: 'Milton Bevan',
          lines: [['Stay back, young man. The Convergence must be completed.'], ['(The path up is still shaking. Find the Anchor Stones first.)']],
          ready: [['You brought the anchors... then the Nexus will take them from you.'], ['Let\'s see what the Convergence has made of you!']],
          after: [['Where... Raymes? Selma? I tried to close it. It closed me instead.'], ['The worlds are snapping back. Thank you, Ron.']] },
        { t: 'portal', x: 20, y: 2 }
      ],
      start: [20, 25],
      ending: ['The storm fades. The block is whole again... almost.', 'Somewhere deep in the Nexus, something is still humming.', 'TO BE CONTINUED']
    }
  ];
  /* tiles: '.' grass, ':' flowers, '_' sidewalk, '-' / '=' road, 'z' crosswalk, '~' void, 'c' crack, 'k' court, 'f' fence, 'h' hedge,
     'x' rubble, 'B' bridge, 'p' plaza, 'n' Nexus floor, 'r' rune floor */
  const SOLID = new Set(['~', 'f', 'h', 'x']);

  /* ---------------- state ---------------- */
  let S = null, prev = new Set(), tick = 0, fightWait = 0;
  function load() { try { return JSON.parse(localStorage.getItem(SAVE) || 'null'); } catch (e) { return null; } }
  function save() { try { localStorage.setItem(SAVE, JSON.stringify({ stage: S.stage })); } catch (e) {} }
  function begin(restart) {
    const sv = !restart && load();
    enter(sv && sv.stage < STAGES.length ? sv.stage : 0);
  }
  function enter(n) {
    const st = STAGES[n], map = st.build();
    S = { stage: n, st, map, W: map[0].length, H: map.length, objs: st.objects.map(o => ({ ...o })), got: 0, bossDone: false,
      x: st.start[0], y: st.start[1], dir: 'up', mv: null, step: 0, dlg: null, card: { lines: st.intro, title: 'CHAPTER ' + (n + 1), sub: st.name }, mode: 'card',
      cam: [0, 0], fx: [], flash: 0, toast: null };
    S.layer = render(S);
    camSnap(); save();
    phase = 'story'; paused = false;
  }
  const inFight = () => !!(S && S.mode === 'fight');
  const active = () => !!S && phase === 'story';

  /* ---------------- input ---------------- */
  function pressed(k) { return keys.has(k) && !prev.has(k); }
  function update() {
    if (!S) return;
    tick++;
    if (S.mode === 'card') { if (pressed('a') || pressed('b') || pressed('chaos')) { if (S.card.end) { S = null; phase = 'menu'; window.dispatchEvent(new Event('cms-story-quit')); return; } S.mode = 'walk'; S.card = null; banner(S.st.name); } }
    else if (S.mode === 'talk') talkStep();
    else if (S.mode === 'walk') walk();
    if (S && S.toast && tick > S.toast.until) S.toast = null;
    if (S) { if (S.flash > 0) S.flash--; if (Math.random() < .004) S.flash = 10; }
    prev = new Set(keys);
  }
  function banner(t) { S.toast = { t, until: tick + 110 }; }
  function objAt(x, y) { return S.objs.find(o => !o.gone && covers(o, x, y)); }
  function covers(o, x, y) { const w = o.w || (o.t === 'car' || o.t === 'stall' || o.t === 'fountain' ? 2 : 1), h = o.h || (o.t === 'fountain' ? 2 : 1); return x >= o.x && x < o.x + w && y >= o.y && y < o.y + h; }
  function blocked(x, y) {
    if (x < 0 || y < 0 || x >= S.W || y >= S.H) return true;
    if (SOLID.has(S.map[y][x])) return true;
    const o = objAt(x, y);
    if (!o) return false;
    if (o.t === 'item') return false;
    if (o.t === 'portal') return !S.bossDone;
    return true;
  }
  function walk() {
    if (S.mv) {
      S.mv.t += S.mv.speed;
      if (S.mv.t >= 1) { S.x = S.mv.x; S.y = S.mv.y; S.mv = null; S.step++; arrive(); }
      if (S.mv) return;
    }
    if (pressed('a')) { interact(); return; }
    for (const d of ['up', 'down', 'left', 'right']) if (keys.has(d)) {
      if (S.dir !== d && !S.held) { S.dir = d; S.held = 6; return; }
      S.dir = d;
      if (S.held > 0) { S.held--; return; }
      const nx = S.x + DIRS[d][0], ny = S.y + DIRS[d][1];
      if (!blocked(nx, ny)) S.mv = { x: nx, y: ny, t: 0, speed: keys.has('b') ? .2 : .125 };
      else if (pressed(d)) bump();
      return;
    }
    S.held = 0;
  }
  function bump() { S.bumped = tick; }
  function arrive() {
    const o = objAt(S.x, S.y);
    if (o && o.t === 'item') {
      o.gone = true; S.got++;
      const st = S.st, all = S.got >= st.need;
      S.fx.push({ x: S.x, y: S.y, t: 0 }); sfx && sfx('orb');
      say([[null, 'You found a ' + st.itemName + '! (' + S.got + '/' + st.need + ')']].concat(all ? [[null, 'That\'s all of them. ' + (S.stage === 0 ? 'The cracks by the bridge stopped growing.' : S.stage === 1 ? 'The key pieces snap together.' : 'The path up to the top holds steady.')]] : []));
    }
    if (o && o.t === 'portal' && S.bossDone) nextStage();
  }
  function interact() {
    const nx = S.x + DIRS[S.dir][0], ny = S.y + DIRS[S.dir][1], o = objAt(nx, ny);
    if (!o) return;
    const back = { up: 'down', down: 'up', left: 'right', right: 'left' }[S.dir];
    if (o.t === 'sign') say(o.text.map(t => [null, t]));
    else if (o.t === 'npc') { o.face = back; say((S.got >= S.st.need && o.done ? o.done : o.lines).map(l => [o.name, l[0], o.id])); }
    else if (o.t === 'boss') {
      o.face = back;
      if (S.bossDone) say(o.after.slice(-1).map(l => [o.name, l[0], o.id]));
      else if (S.got >= S.st.need) say(o.ready.map(l => [o.name, l[0], o.id]), () => fight(o));
      else say(o.lines.map((l, i) => [i ? null : o.name, l[0], o.id]));
    }
    else if (o.t === 'house') say([[null, o.home ? 'Your front door. You already left. No going back to bed now.' : 'Locked. Nobody\'s answering.']]);
    else if (o.t === 'store') say([[null, o.sign + '. The door won\'t budge.']]);
    else if (o.t === 'car') say([[null, 'A parked car with purple dust all over the windshield.']]);
    else if (o.t === 'crystal') say([[null, 'A chaos crystal. It\'s humming.']]);
  }
  function say(lines, then) { S.dlg = { lines, i: 0, n: 0, then }; S.mode = 'talk'; }
  function talkStep() {
    const d = S.dlg, line = d.lines[d.i][1];
    if (d.n < line.length) { d.n += 1.6; if (pressed('a') || pressed('b')) d.n = line.length; return; }
    if (pressed('a') || pressed('b')) {
      d.i++; d.n = 0;
      if (d.i >= d.lines.length) { S.dlg = null; S.mode = 'walk'; if (d.then) d.then(); }
    }
  }

  /* ---------------- boss fight hand-off ---------------- */
  function fight(o) {
    S.mode = 'fight'; S.fightBoss = o; fightWait = 0;
    $('mode').selectedIndex = 0; $('p1').value = S.st.hero; $('p2').value = o.id; $('arena').value = S.st.arena;
    if ($('diff')) $('diff').selectedIndex = S.st.diff;
    keys.clear(); prev = new Set();
    start();
    if (S.stage === 2) cpuLevel = { ...levels[1], react: 14, block: .45, aa: .3, combo: 2, punish: .3, aggro: 1.25, super: .6 };
  }
  function fightTick() { if (inFight() && phase === 'end' && ++fightWait > 150) fightOver(fighters[0].wins >= 2); }
  function fightOver(won) {
    if (!inFight()) return;
    const o = S.fightBoss; phase = 'story'; paused = false; keys.clear(); prev = new Set();
    if (won) {
      S.bossDone = true; S.mode = 'walk';
      say(o.after.map(l => [o.name, l[0], o.id]).concat([[null, 'The way forward is open.']]));
      o.x += o.dir === 'left' ? 0 : 0;
      moveAside(o);
    } else { S.mode = 'walk'; say([[null, 'You got knocked out... but you\'re not done.'], [null, 'Talk to ' + o.name + ' to try again.']]); }
  }
  function moveAside(o) {
    for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const x = o.x + dx, y = o.y + dy, p = objAt(x, y);
      if (!(x === S.x && y === S.y) && !SOLID.has((S.map[y] || [])[x] || '~') && !p && !onPath(x, y)) { o.x = x; o.y = y; return; }
    }
  }
  function onPath(x, y) { const p = S.objs.find(q => q.t === 'portal'); return p && Math.abs(p.x - x) + Math.abs(p.y - y) <= 1 && S.map[y][x] === 'B'; }
  function nextStage() {
    if (S.st.last) { S.mode = 'card'; S.card = { lines: S.st.ending, title: 'THE END', sub: 'CMS Toons: Convergence', end: 1 }; try { localStorage.removeItem(SAVE); } catch (e) {} return; }
    enter(S.stage + 1);
  }

  /* ---------------- drawing ---------------- */
  function camSnap() { S.cam = target(); }
  function target() {
    const px = (S.mv ? S.x + (S.mv.x - S.x) * S.mv.t : S.x) * T + T / 2, py = (S.mv ? S.y + (S.mv.y - S.y) * S.mv.t : S.y) * T + T / 2;
    return [Math.max(0, Math.min(S.W * T - W, px - W / 2)), Math.max(0, Math.min(S.H * T - H, py - H / 2))];
  }
  function rr(g, x, y, w, h, r, fillc, stroke) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fillc; g.fill(); if (stroke !== false) { g.strokeStyle = OL; g.lineWidth = stroke || 2.5; g.stroke(); } }
  function tileAt(m, x, y) { return (m[y] && m[y][x]) || '~'; }
  function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
  function drawTile(g, m, x, y) {
    const c = tileAt(m, x, y), X = x * T, Y = y * T, h = hash(x, y);
    const base = { '.': '#4f8a3c', ':': '#4f8a3c', '_': '#b9b3aa', '-': '#3c3b41', '=': '#3c3b41', z: '#3c3b41', '~': '#0e0716', c: '#b9b3aa', k: '#b8643a', f: '#4f8a3c', h: '#4f8a3c', x: '#8d877e', B: '#6b4a2f', p: '#a8968a', n: '#2b1e3f', r: '#33224b' }[c] || '#4f8a3c';
    g.fillStyle = base; g.fillRect(X, Y, T, T);
    if (c === '.' || c === ':' || c === 'f' || c === 'h') { g.fillStyle = '#5c9a45'; for (let i = 0; i < 4; i++) { const a = hash(x + i, y * 3 + i); g.fillRect(X + a * 40, Y + hash(y + i, x) * 40, 4, 7); } g.fillStyle = '#437a32'; g.fillRect(X + h * 38, Y + 30, 6, 4); }
    if (c === ':') for (let i = 0; i < 3; i++) { g.fillStyle = ['#f1c857', '#ff7a8a', '#ffffff'][i]; const a = hash(x * 7 + i, y); g.beginPath(); g.arc(X + 8 + a * 32, Y + 8 + hash(y * 5 + i, x) * 32, 3.5, 0, 7); g.fill(); }
    if (c === '_' || c === 'c') { g.strokeStyle = '#a39d94'; g.lineWidth = 2; g.strokeRect(X + 1, Y + 1, T - 2, T - 2); }
    if (c === '-') { g.fillStyle = '#f1c857'; g.fillRect(X + 6, Y + T - 3, 22, 5); }
    if (c === 'z') { g.fillStyle = '#e9e7e1'; for (let i = 0; i < 4; i++) g.fillRect(X + 4 + i * 11, Y + 4, 6, T - 8); }
    if (c === 'c') { g.strokeStyle = '#b56cff'; g.lineWidth = 3; g.shadowColor = '#b56cff'; g.shadowBlur = 8; g.beginPath(); g.moveTo(X + 4, Y + 10 + h * 20); g.lineTo(X + 20, Y + 24); g.lineTo(X + 30, Y + 14 + h * 10); g.lineTo(X + 44, Y + 34); g.stroke(); g.shadowBlur = 0; }
    if (c === 'k') { g.strokeStyle = '#f3e9dc'; g.lineWidth = 2; if (y === 18 || y === 23) { g.beginPath(); g.moveTo(X, y === 18 ? Y + 4 : Y + T - 4); g.lineTo(X + T, y === 18 ? Y + 4 : Y + T - 4); g.stroke(); } if (x === 7) { g.beginPath(); g.moveTo(X + T, Y); g.lineTo(X + T, Y + T); g.stroke(); } }
    if (c === 'f') { g.strokeStyle = '#9aa0a6'; g.lineWidth = 2; for (let i = -T; i < T; i += 10) { g.beginPath(); g.moveTo(X + i, Y); g.lineTo(X + i + T, Y + T); g.stroke(); g.beginPath(); g.moveTo(X + i + T, Y); g.lineTo(X + i, Y + T); g.stroke(); } g.fillStyle = '#6d7379'; g.fillRect(X, Y, 4, T); }
    if (c === 'h') { rr(g, X + 2, Y + 4, T - 4, T - 6, 12, '#2f6b2a'); g.fillStyle = '#3f8a36'; g.beginPath(); g.arc(X + 16, Y + 18, 9, 0, 7); g.arc(X + 32, Y + 22, 9, 0, 7); g.fill(); }
    if (c === 'x') { rr(g, X + 4, Y + 14, 20, 18, 5, '#7a746c'); rr(g, X + 20, Y + 8, 22, 24, 6, '#958e84'); rr(g, X + 10, Y + 28, 30, 14, 5, '#6c665e'); }
    if (c === 'B') { g.fillStyle = '#58391f'; for (let i = 0; i < 4; i++) g.fillRect(X + 1, Y + i * 12 + 10, T - 2, 2); g.fillStyle = '#7d5a3a'; g.fillRect(X, Y, T, 3); g.fillRect(X, Y + T - 3, T, 3); }
    if (c === 'p') { g.strokeStyle = '#94847a'; g.lineWidth = 2; g.strokeRect(X + 1, Y + 1, T / 2 - 1, T / 2 - 1); g.strokeRect(X + T / 2, Y + T / 2, T / 2 - 1, T / 2 - 1); }
    if (c === 'n') { g.strokeStyle = '#4a3368'; g.lineWidth = 2; g.strokeRect(X + 2, Y + 2, T - 4, T - 4); if (h > .7) { g.strokeStyle = '#9b5cff'; g.globalAlpha = .6; g.beginPath(); g.moveTo(X + 6, Y + 24); g.lineTo(X + 42, Y + 24); g.stroke(); g.globalAlpha = 1; } }
    if (c === 'r') { g.strokeStyle = '#c38bff'; g.globalAlpha = .55; g.lineWidth = 2; g.beginPath(); g.arc(X + 24, Y + 24, 14, 0, 7); g.stroke(); g.beginPath(); g.moveTo(X + 24, Y + 8); g.lineTo(X + 24, Y + 40); g.stroke(); g.globalAlpha = 1; }
    if (c === '~') {
      for (let i = 0; i < 3; i++) { g.fillStyle = i ? '#ffffff55' : '#c38bff88'; g.fillRect(X + hash(x + i * 3, y) * 44, Y + hash(y + i * 5, x) * 44, 2, 2); }
      for (const [dx, dy, ex, ey, ew, eh] of [[0, -1, 0, 0, T, 6], [0, 1, 0, T - 6, T, 6], [-1, 0, 0, 0, 6, T], [1, 0, T - 6, 0, 6, T]]) if (tileAt(m, x + dx, y + dy) !== '~') { g.fillStyle = '#9b5cff'; g.fillRect(X + ex, Y + ey, ew, eh); g.fillStyle = '#d9b8ff'; g.fillRect(X + ex + (ew === T ? 0 : ex ? 4 : 0), Y + ey + (eh === T ? 0 : ey ? 4 : 0), ew === T ? T : 2, eh === T ? T : 2); }
    }
  }
  function drawObj(g, o, over) {
    const X = o.x * T, Y = o.y * T;
    if (o.t === 'house' || o.t === 'store') {
      if (over) return;
      const w = o.w * T, h = o.h * T, roofH = o.t === 'house' ? h * .45 : h * .3;
      rr(g, X + 4, Y + roofH - 6, w - 8, h - roofH + 2, 4, o.c);
      g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(X + 6, Y + roofH - 4, w - 12, 10);
      if (o.t === 'house') { g.beginPath(); g.moveTo(X - 2, Y + roofH); g.lineTo(X + w / 2, Y + 6); g.lineTo(X + w + 2, Y + roofH); g.closePath(); g.fillStyle = o.roof; g.fill(); g.strokeStyle = OL; g.lineWidth = 3; g.stroke();
        g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 2; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(X + i * w / 8, Y + roofH - i * 4); g.lineTo(X + w - i * w / 8, Y + roofH - i * 4); g.stroke(); } }
      else { rr(g, X, Y + 4, w, roofH, 4, '#2a2830'); g.font = '800 16px Inter,sans-serif'; g.fillStyle = '#f1c857'; g.textAlign = 'center'; g.fillText(o.sign, X + w / 2, Y + roofH - 2);
        for (let i = 0; i < o.w; i++) { g.fillStyle = i % 2 ? '#f3efe6' : o.c; g.beginPath(); g.moveTo(X + i * T, Y + roofH + 4); g.lineTo(X + (i + 1) * T, Y + roofH + 4); g.lineTo(X + (i + 1) * T - 4, Y + roofH + 18); g.lineTo(X + i * T + 4, Y + roofH + 18); g.fill(); } }
      for (let i = 0; i < o.w; i++) if (i !== o.door) rr(g, X + i * T + 10, Y + h - 34, T - 20, 20, 3, o.t === 'store' ? '#9fd3ff' : '#ffe6a3', 2);
      rr(g, X + o.door * T + 10, Y + h - 40, T - 20, 38, 3, '#4a2e22', 2.5); g.fillStyle = '#f1c857'; g.beginPath(); g.arc(X + o.door * T + T - 16, Y + h - 20, 2.5, 0, 7); g.fill();
      return;
    }
    if (o.t === 'tree') {
      if (!over) { rr(g, X + 18, Y + 22, 12, 24, 3, '#6b4423'); g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(X + 24, Y + 44, 20, 6, 0, 0, 7); g.fill(); return; }
      g.fillStyle = OL; g.beginPath(); g.arc(X + 24, Y - 2, 31, 0, 7); g.fill();
      g.fillStyle = '#2f6b2a'; g.beginPath(); g.arc(X + 24, Y - 2, 28, 0, 7); g.fill(); g.fillStyle = '#3f8a36'; g.beginPath(); g.arc(X + 18, Y - 9, 17, 0, 7); g.fill(); g.fillStyle = '#58a84a'; g.beginPath(); g.arc(X + 14, Y - 13, 7, 0, 7); g.fill();
      return;
    }
    if (over) return;
    if (o.t === 'car') { rr(g, X + 4, Y + 8, T * 2 - 8, T - 14, 12, o.c, 3); rr(g, X + 22, Y + 13, 32, T - 24, 6, '#9fd3ff', 2); rr(g, X + 60, Y + 13, 20, T - 24, 5, '#9fd3ff', 2); g.fillStyle = '#b56cff55'; g.fillRect(X + 22, Y + 13, 16, 8); g.fillStyle = '#121014'; for (const [a, b] of [[14, 6], [72, 6], [14, T - 8], [72, T - 8]]) g.fillRect(X + a, Y + b, 12, 4); }
    if (o.t === 'stall') { rr(g, X + 6, Y + 22, T * 2 - 12, 22, 3, '#7a5a3a'); for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#f3efe6' : o.c; g.fillRect(X + 4 + i * 22, Y + 4, 22, 18); } g.strokeStyle = OL; g.lineWidth = 2.5; g.strokeRect(X + 4, Y + 4, 88, 18); for (let i = 0; i < 5; i++) { g.fillStyle = ['#ff7a3d', '#b7e35b', '#f1c857', '#d4332f', '#8fe3ff'][i]; g.beginPath(); g.arc(X + 16 + i * 16, Y + 30, 5, 0, 7); g.fill(); } }
    if (o.t === 'fountain') { g.fillStyle = OL; g.beginPath(); g.arc(X + T, Y + T, 44, 0, 7); g.fill(); g.fillStyle = '#9b9086'; g.beginPath(); g.arc(X + T, Y + T, 41, 0, 7); g.fill(); g.fillStyle = '#4fa3d9'; g.beginPath(); g.arc(X + T, Y + T, 32, 0, 7); g.fill(); g.fillStyle = '#9b9086'; g.beginPath(); g.arc(X + T, Y + T, 9, 0, 7); g.fill(); }
    if (o.t === 'lamp') { rr(g, X + 21, Y + 4, 6, 40, 2, '#2a2830'); rr(g, X + 14, Y, 20, 10, 4, '#2a2830'); g.fillStyle = '#ffe6a3'; g.fillRect(X + 18, Y + 9, 12, 3); }
    if (o.t === 'hydrant') { rr(g, X + 16, Y + 14, 16, 28, 5, '#d4332f'); rr(g, X + 12, Y + 22, 24, 7, 3, '#b02a26'); }
    if (o.t === 'bench') { rr(g, X + 4, Y + 18, 40, 10, 3, '#8a5a32'); rr(g, X + 4, Y + 10, 40, 6, 3, '#8a5a32'); }
    if (o.t === 'sign') { rr(g, X + 21, Y + 22, 6, 22, 2, '#5a4a3a'); rr(g, X + 6, Y + 6, 36, 20, 3, '#f3efe6'); g.fillStyle = '#2a2830'; g.fillRect(X + 11, Y + 12, 26, 2); g.fillRect(X + 11, Y + 18, 18, 2); }
    if (o.t === 'pillar') { rr(g, X + 8, Y - 20, 32, 62, 4, '#4a3368'); g.fillStyle = '#c38bff'; g.fillRect(X + 22, Y - 14, 4, 50); }
  }
  /* static parts of the stage are drawn once */
  function render(S) {
    const cv = document.createElement('canvas'); cv.width = S.W * T; cv.height = S.H * T; const g = cv.getContext('2d');
    for (let y = 0; y < S.H; y++) for (let x = 0; x < S.W; x++) drawTile(g, S.map, x, y);
    for (const o of S.objs) drawObj(g, o, false);
    const ov = document.createElement('canvas'); ov.width = cv.width; ov.height = cv.height; const g2 = ov.getContext('2d');
    for (const o of S.objs) drawObj(g2, o, true);
    return { ground: cv, over: ov };
  }
  /* a fighter from above, CMS Toons chibi */
  function walker(g, id, X, Y, dir, step, moving) {
    const ch = ART.CH[id], cx = X + 24, by = Y + 44, kid = ch.build === 'kid' || ch.build === 'granny', big = ch.build === 'big';
    const bw = big ? 30 : ch.build === 'slim' ? 20 : 24, sw = moving ? Math.sin(step * Math.PI) : 0, side = dir === 'left' || dir === 'right', f = dir === 'left' ? -1 : 1;
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(cx, by + 1, 15, 5, 0, 0, 7); g.fill();
    const legC = ch.bot === 'legs' || ch.bot === 'shorts' ? ch.skin : ch.botC, bodyTop = by - (kid ? 26 : 30);
    // legs
    const l1 = side ? -sw * 5 : 0, l2 = side ? sw * 5 : 0, lift1 = !side ? Math.max(0, sw) * 3 : 0, lift2 = !side ? Math.max(0, -sw) * 3 : 0;
    rr(g, cx - 9 + l1 * f, bodyTop + 14 - lift1, 8, by - bodyTop - 14, 3, legC); rr(g, cx + 1 + l2 * f, bodyTop + 14 - lift2, 8, by - bodyTop - 14, 3, legC);
    rr(g, cx - 10 + l1 * f, by - 5 - lift1, 10, 6, 3, ch.shoeC); rr(g, cx + l2 * f, by - 5 - lift2, 10, 6, 3, ch.shoeC);
    // body
    const top = ch.top === 'tank' ? ch.topC : ch.topC;
    if (ch.top === 'dress' || ch.top === 'minidress') { g.beginPath(); g.moveTo(cx - bw / 2, bodyTop); g.lineTo(cx + bw / 2, bodyTop); g.lineTo(cx + bw / 2 + 5, bodyTop + (ch.top === 'dress' ? 24 : 18)); g.lineTo(cx - bw / 2 - 5, bodyTop + (ch.top === 'dress' ? 24 : 18)); g.closePath(); g.fillStyle = ch.topC; g.fill(); g.strokeStyle = OL; g.lineWidth = 2.5; g.stroke(); }
    else rr(g, cx - bw / 2, bodyTop, bw, 20, 6, top);
    if (ch.top === 'jacket' && dir !== 'up') { g.fillStyle = ch.shirtC; g.fillRect(cx - 3, bodyTop + 2, 6, 17); }
    if (ch.top === 'suit' && dir !== 'up') { g.fillStyle = ch.shirtC; g.beginPath(); g.moveTo(cx - 5, bodyTop + 1); g.lineTo(cx + 5, bodyTop + 1); g.lineTo(cx, bodyTop + 10); g.fill(); g.fillStyle = ch.tieC; g.fillRect(cx - 1.5, bodyTop + 4, 3, 10); }
    if ((ch.chain || ch.necklace) && dir === 'down') { g.strokeStyle = '#f1c857'; g.lineWidth = 2; g.beginPath(); g.arc(cx, bodyTop + 3, 6, .3, Math.PI - .3); g.stroke(); }
    // arms
    const armC = ch.top === 'jacket' || ch.top === 'suit' || ch.top === 'hoodie' ? ch.topC : ch.skin, as = side ? 0 : sw * 3;
    if (!side) { rr(g, cx - bw / 2 - 6, bodyTop + 2 + as, 7, 16, 3, armC); rr(g, cx + bw / 2 - 1, bodyTop + 2 - as, 7, 16, 3, armC); }
    else rr(g, cx - 4 + sw * 5 * f, bodyTop + 3, 8, 15, 3, armC);
    // head
    const r = kid ? 15 : 13, hy = bodyTop - r + 3;
    if (ch.hair === 'puff') { g.fillStyle = OL; g.beginPath(); g.arc(cx - (side ? 4 * f : 0), hy - 3, r * 1.45 + 2, 0, 7); g.fill(); g.fillStyle = ch.hairC; g.beginPath(); g.arc(cx - (side ? 4 * f : 0), hy - 3, r * 1.45, 0, 7); g.fill(); }
    g.fillStyle = OL; g.beginPath(); g.arc(cx, hy, r + 2.5, 0, 7); g.fill(); g.fillStyle = ch.skin; g.beginPath(); g.arc(cx, hy, r, 0, 7); g.fill();
    const hc = ch.hairC;
    const cap = (cover) => { g.fillStyle = hc; g.beginPath(); g.arc(cx, hy, r, Math.PI + (cover ? -1 : .15), -(cover ? -1 : .15)); g.fill(); };
    if (dir === 'up') { if (!['bald', 'balding'].includes(ch.hair)) { g.fillStyle = ch.hair === 'cap' ? ch.capC : hc; g.beginPath(); g.arc(cx, hy, r, 0, 7); g.fill(); } else if (ch.hair === 'balding') { g.fillStyle = hc; g.beginPath(); g.arc(cx, hy + 3, r - 1, .2, Math.PI - .2); g.fill(); } }
    else {
      if (['fade', 'short', 'hightop', 'puff'].includes(ch.hair)) { if (side) { g.fillStyle = hc; g.beginPath(); g.arc(cx - 3 * f, hy - 2, r, Math.PI, 0); g.fill(); } else cap(false); }
      if (ch.hair === 'hightop') { rr(g, cx - r + 3, hy - r - 9, r * 2 - 6, 12, 3, hc); }
      if (ch.hair === 'curls') for (const [a, b] of [[-.7, -.6], [0, -.95], [.7, -.6], [-.95, 0], [.95, 0]]) { g.fillStyle = OL; g.beginPath(); g.arc(cx + a * r, hy + b * r, 6.5, 0, 7); g.fill(); g.fillStyle = hc; g.beginPath(); g.arc(cx + a * r, hy + b * r, 5, 0, 7); g.fill(); }
      if (ch.hair === 'cap') { g.fillStyle = ch.capC; g.beginPath(); g.arc(cx, hy, r, Math.PI + .1, -.1); g.fill(); if (side) { g.fillRect(cx - r * f - (f < 0 ? -2 : 8), hy - 6, 8, 4); } }
      if (ch.hair === 'balding' && side) { g.fillStyle = hc; g.fillRect(cx - r * f * .9 - 3, hy - 2, 6, 8); }
      if (ch.hair === 'bald') { g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.ellipse(cx - 3, hy - 7, 5, 2.5, -.3, 0, 7); g.fill(); }
      // face
      g.fillStyle = OL;
      if (side) { g.beginPath(); g.arc(cx + 6 * f, hy + 1, 2.2, 0, 7); g.fill(); if (ch.glasses) { g.strokeStyle = OL; g.lineWidth = 1.6; g.strokeRect(cx + 3 * f - (f < 0 ? 6 : 0), hy - 3, 6, 6); } }
      else { g.beginPath(); g.arc(cx - 5, hy + 1, 2.2, 0, 7); g.arc(cx + 5, hy + 1, 2.2, 0, 7); g.fill(); if (ch.glasses) { g.strokeStyle = OL; g.lineWidth = 1.6; g.strokeRect(cx - 9, hy - 3, 7, 7); g.strokeRect(cx + 2, hy - 3, 7, 7); } }
      if (ch.beard) { g.fillStyle = ch.hairC; g.beginPath(); g.arc(cx + (side ? 2 * f : 0), hy + 5, r - 4, .2, Math.PI - .2); g.fill(); }
      if (ch.earrings && !side) { g.fillStyle = '#ffd96b'; g.beginPath(); g.arc(cx - r, hy + 5, 2, 0, 7); g.arc(cx + r, hy + 5, 2, 0, 7); g.fill(); }
    }
  }
  function itemIcon(g, kind, x, y, t) {
    const b = Math.sin(t / 10) * 3; g.save(); g.translate(x, y + b);
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(0, 18 - b, 10, 3, 0, 0, 7); g.fill();
    const glow = kind === 'key' ? '#ffd96b' : kind === 'anchor' ? '#8fe3ff' : '#c38bff';
    g.shadowColor = glow; g.shadowBlur = 16;
    if (kind === 'shard') { g.beginPath(); g.moveTo(0, -14); g.lineTo(8, 0); g.lineTo(0, 14); g.lineTo(-8, 0); g.closePath(); g.fillStyle = '#b56cff'; g.fill(); g.strokeStyle = OL; g.lineWidth = 2.5; g.stroke(); g.fillStyle = '#e9d2ff'; g.fillRect(-2, -8, 3, 9); }
    if (kind === 'key') { g.fillStyle = '#f1c857'; g.strokeStyle = OL; g.lineWidth = 2.5; g.beginPath(); g.arc(-4, -4, 7, 0, 7); g.fill(); g.stroke(); g.fillRect(-1, -2, 14, 5); g.strokeRect(-1, -2, 14, 5); g.fillStyle = OL; g.beginPath(); g.arc(-4, -4, 2.5, 0, 7); g.fill(); }
    if (kind === 'anchor') { g.fillStyle = '#6b7a8c'; g.strokeStyle = OL; g.lineWidth = 2.5; g.beginPath(); g.roundRect(-11, -11, 22, 22, 6); g.fill(); g.stroke(); g.strokeStyle = '#8fe3ff'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.moveTo(0, -9); g.lineTo(0, 9); g.stroke(); }
    g.restore();
  }
  function wrap(g, text, maxW) { const words = text.split(' '), out = []; let l = ''; for (const w of words) { const t = l ? l + ' ' + w : w; if (g.measureText(t).width > maxW && l) { out.push(l); l = w; } else l = t; } if (l) out.push(l); return out; }
  function draw(g) {
    if (!S) return;
    g.setTransform(1, 0, 0, 1, 0, 0);
    const tg = target(); S.cam[0] += (tg[0] - S.cam[0]) * .25; S.cam[1] += (tg[1] - S.cam[1]) * .25;
    const cx = Math.round(S.cam[0]), cy = Math.round(S.cam[1]);
    g.fillStyle = '#0e0716'; g.fillRect(0, 0, W, H);
    g.drawImage(S.layer.ground, cx, cy, W, H, 0, 0, W, H);
    g.save(); g.translate(-cx, -cy);
    // living things, back to front
    const ents = [];
    for (const o of S.objs) if (!o.gone && (o.t === 'npc' || o.t === 'boss' || o.t === 'item' || o.t === 'portal' || o.t === 'crystal')) ents.push({ y: o.y, o });
    const px = (S.mv ? S.x + (S.mv.x - S.x) * S.mv.t : S.x) * T, py = (S.mv ? S.y + (S.mv.y - S.y) * S.mv.t : S.y) * T;
    ents.push({ y: py / T + .01, me: 1 });
    ents.sort((a, b) => a.y - b.y);
    for (const e of ents) {
      if (e.me) { walker(g, S.st.hero, px, py - 4, S.dir, S.mv ? S.step + S.mv.t : 0, !!S.mv); continue; }
      const o = e.o, X = o.x * T, Y = o.y * T;
      if (o.t === 'item') itemIcon(g, S.st.item, X + 24, Y + 22, tick + o.x * 9);
      else if (o.t === 'portal') { const open = S.bossDone; g.save(); g.translate(X + 24, Y + 24); g.rotate(tick / 30); g.globalAlpha = open ? 1 : .35;
        for (let i = 0; i < 3; i++) { g.strokeStyle = ['#9b5cff', '#c38bff', '#f1c857'][i]; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 20 - i * 6, i, i + 4.4); g.stroke(); } g.restore(); }
      else if (o.t === 'crystal') { g.save(); g.translate(X + 24, Y + 30); g.shadowColor = '#c38bff'; g.shadowBlur = 14 + Math.sin(tick / 15) * 6; g.fillStyle = '#7a3fd0'; g.strokeStyle = OL; g.lineWidth = 2.5;
        g.beginPath(); g.moveTo(0, -34); g.lineTo(12, -6); g.lineTo(6, 12); g.lineTo(-8, 12); g.lineTo(-12, -8); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#d9b8ff'; g.fillRect(-3, -24, 4, 20); g.restore(); }
      else { walker(g, o.id, X, Y - 4, o.face || o.dir, 0, false);
        if (o.t === 'boss' && !S.bossDone) { g.save(); g.globalAlpha = .45 + Math.sin(tick / 8) * .2; g.strokeStyle = '#b56cff'; g.lineWidth = 3; g.beginPath(); g.ellipse(X + 24, Y + 42, 20, 7, 0, 0, 7); g.stroke(); g.restore(); }
        if (!S.dlg && Math.abs(o.x - S.x) + Math.abs(o.y - S.y) === 1) { g.fillStyle = '#ffd96b'; g.font = '900 18px Inter,sans-serif'; g.textAlign = 'center'; g.fillText(o.t === 'boss' ? '!' : '…', X + 24, Y - 24 + Math.sin(tick / 8) * 2); } }
    }
    for (const f of S.fx) { f.t++; g.strokeStyle = '#f1c857'; g.globalAlpha = Math.max(0, 1 - f.t / 30); g.lineWidth = 4; g.beginPath(); g.arc(f.x * T + 24, f.y * T + 24, f.t * 2, 0, 7); g.stroke(); g.globalAlpha = 1; }
    S.fx = S.fx.filter(f => f.t < 30);
    g.restore();
    g.drawImage(S.layer.over, cx, cy, W, H, 0, 0, W, H);
    // chaos weather
    g.fillStyle = 'rgba(80,30,140,' + (S.stage === 2 ? .16 : .08) + ')'; g.fillRect(0, 0, W, H);
    if (S.flash > 0) { g.fillStyle = 'rgba(200,150,255,' + (S.flash / 40) + ')'; g.fillRect(0, 0, W, H); }
    // objective
    g.fillStyle = '#0b0b0dd9'; g.beginPath(); g.roundRect(14, 14, 380, 54, 10); g.fill(); g.strokeStyle = '#383336'; g.lineWidth = 2; g.stroke();
    g.textAlign = 'left'; g.fillStyle = '#f1c857'; g.font = '800 12px Inter,sans-serif'; g.fillText('CHAPTER ' + (S.stage + 1) + ' · ' + S.st.name.toUpperCase(), 28, 34);
    g.fillStyle = '#fff'; g.font = '700 17px Inter,sans-serif'; g.fillText(S.bossDone ? 'Go through the portal' : S.got >= S.st.need ? S.st.goalBoss : S.st.goal + '  (' + S.got + '/' + S.st.need + ')', 28, 57);
    if (S.toast) { const a = Math.min(1, (S.toast.until - tick) / 20); g.globalAlpha = a; g.font = '68px Anton,Impact,sans-serif'; g.textAlign = 'center'; g.lineWidth = 8; g.strokeStyle = '#0b0b0d'; g.strokeText(S.toast.t.toUpperCase(), W / 2, 150); g.fillStyle = '#ffd96b'; g.fillText(S.toast.t.toUpperCase(), W / 2, 150); g.globalAlpha = 1; }
    // dialogue box
    if (S.dlg) {
      const d = S.dlg, [who, text, id] = d.lines[d.i];
      g.fillStyle = '#0b0b0df2'; g.beginPath(); g.roundRect(24, H - 160, W - 48, 140, 14); g.fill(); g.strokeStyle = '#f1c857'; g.lineWidth = 3; g.stroke();
      let tx = 50;
      if (id != null) { const pc = portraitCanvas(id); g.save(); g.beginPath(); g.roundRect(40, H - 148, 116, 116, 10); g.clip(); g.fillStyle = '#18171a'; g.fillRect(40, H - 148, 116, 116); g.drawImage(pc, 40, H - 148, 116, 116); g.restore(); tx = 176; }
      if (who) { g.fillStyle = '#f1c857'; g.font = '800 18px Inter,sans-serif'; g.textAlign = 'left'; g.fillText(who.toUpperCase(), tx, H - 124); }
      g.fillStyle = '#fff'; g.font = '600 24px Inter,sans-serif'; g.textAlign = 'left';
      const shown = text.slice(0, Math.floor(d.n)), lines = wrap(g, shown, W - tx - 60);
      lines.slice(0, 3).forEach((l, i) => g.fillText(l, tx, H - (who ? 92 : 112) + i * 32));
      if (d.n >= text.length && tick % 40 < 26) { g.fillStyle = '#f1c857'; g.beginPath(); g.moveTo(W - 60, H - 44); g.lineTo(W - 44, H - 44); g.lineTo(W - 52, H - 34); g.fill(); }
    }
    // title / ending card
    if (S.mode === 'card' && S.card) {
      g.fillStyle = '#0b0b0d'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(80,30,140,.25)'; g.fillRect(0, 0, W, H);
      g.textAlign = 'center'; g.fillStyle = '#f1c857'; g.font = '800 18px Inter,sans-serif'; g.fillText(S.card.title, W / 2, 120);
      g.fillStyle = '#fff'; g.font = '72px Anton,Impact,sans-serif'; g.fillText(S.card.sub.toUpperCase(), W / 2, 196);
      g.font = '600 22px Inter,sans-serif'; g.fillStyle = '#e8e3df'; let y = 262;
      for (const p of S.card.lines) { for (const l of wrap(g, p, 720)) { g.fillText(l, W / 2, y); y += 32; } y += 14; }
      if (tick % 50 < 32) { g.fillStyle = '#f1c857'; g.font = '800 16px Inter,sans-serif'; g.fillText(S.card.end ? 'PRESS A TO RETURN TO THE MENU' : 'PRESS A TO START', W / 2, H - 40); }
    }
  }
  const PC = {};
  function portraitCanvas(id) {
    if (PC[id]) return PC[id];
    const cv = document.createElement('canvas'); cv.width = 232; cv.height = 232; const g2 = cv.getContext('2d');
    g2.save(); g2.translate(0, 120); ART.draw(g2, id, ART.P.stance, 116, 232, 1, { scale: 1.9 }); g2.restore();
    return PC[id] = cv;
  }
  return { begin, update, draw, inFight, fightOver, fightTick, active, STAGES, state: () => S, enter, quit: () => { S = null; }, _blocked: (x, y) => blocked(x, y) };
})();
