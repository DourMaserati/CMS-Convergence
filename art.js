'use strict';
/* CMS Toons character art for Convergence.
   Each fighter is a drawn, jointed character (bold ink outline, flat color, cel shade, gold rim light),
   animated every frame from the engine's state, so every move has its own motion.
   ART.draw(g, id, pose, x, y, dir, opts)   ART.poseFor(fighter)   ART.prop(g, kind, x, y, angle)   ART.portrait(canvas, id, poseName) */
const ART = (() => {
  const OL = '#0d0b10', OLW = 3.2, RIM = 'rgba(255,214,120,.55)', D = Math.PI / 180;

  /* body builds: head radius, torso length/widths, limb lengths and thickness */
  const B = {
    kid:    { rH: 21,   neck: 4, T: 44, tw: 34, ww: 31, UA: 23, FA: 21, TH: 30, SH: 30, lw: 10,  aw: 8.5, hand: 7,   foot: 21, belly: 0 },
    avg:    { rH: 18,   neck: 6, T: 56, tw: 46, ww: 38, UA: 31, FA: 29, TH: 42, SH: 42, lw: 11.5, aw: 10, hand: 7.5, foot: 24, belly: 0 },
    big:    { rH: 19.5, neck: 6, T: 62, tw: 60, ww: 58, UA: 34, FA: 31, TH: 44, SH: 42, lw: 16,  aw: 14,  hand: 9,   foot: 26, belly: 13 },
    granny: { rH: 21,   neck: 3, T: 46, tw: 46, ww: 52, UA: 25, FA: 23, TH: 30, SH: 28, lw: 10,  aw: 9,   hand: 7,   foot: 19, belly: 9 },
    slim:   { rH: 17.5, neck: 7, T: 54, tw: 33, ww: 26, UA: 30, FA: 28, TH: 47, SH: 46, lw: 9.5, aw: 7.5, hand: 6.5, foot: 21, belly: 0, hipW: 38 },
    older:  { rH: 19,   neck: 5, T: 58, tw: 47, ww: 47, UA: 31, FA: 29, TH: 42, SH: 41, lw: 12.5, aw: 11, hand: 8,  foot: 25, belly: 8 }
  };
  /* the nine fighters, drawn from the original sprites */
  const CH = [
    { build: 'kid', skin: '#9c6440', hair: 'fade', hairC: '#16110f', top: 'tee', topC: '#222127', bot: 'shorts', botC: '#3553a0', shoe: 'sneaker', shoeC: '#1c1c21', sole: '#f2f2f2' },
    { build: 'big', skin: '#8f5833', hair: 'bald', beard: 'full', hairC: '#141010', top: 'tank', topC: '#f3f1ec', bot: 'jeans', botC: '#2f4c94', baggy: 1, shoe: 'sneaker', shoeC: '#f2f2f2', sole: '#c9c9c9' },
    { build: 'granny', skin: '#a06a44', hair: 'curls', hairC: '#cbc7ca', glasses: 1, top: 'dress', topC: '#8d50c8', bot: 'legs', shoe: 'flat', shoeC: '#6c3a9c', sole: '#4b2370', lips: '#6e3434' },
    { build: 'kid', skin: '#a36b44', hair: 'cap', hairC: '#16110f', capC: '#26386f', top: 'tee', topC: '#f4f2ee', logo: '#222127', bot: 'shorts', botC: '#3553a0', shoe: 'sneaker', shoeC: '#f2f2f2', sole: '#cfcfcf' },
    { build: 'avg', skin: '#8a5432', hair: 'fade', hairC: '#16110f', beard: 'short', top: 'tee', topC: '#222127', chain: 1, bot: 'jeans', botC: '#2c4686', shoe: 'sneaker', shoeC: '#ececec', sole: '#b9b9b9' },
    { build: 'avg', skin: '#996037', hair: 'hightop', hairC: '#16110f', glasses: 1, top: 'jacket', topC: '#d4332f', shirtC: '#e2b82b', bot: 'jeans', botC: '#2c4686', shoe: 'sneaker', shoeC: '#2a2a30', sole: '#e9e9e9' },
    { build: 'older', skin: '#8c5734', hair: 'balding', hairC: '#2e2622', mustache: 1, top: 'suit', topC: '#27397f', shirtC: '#f1efe9', tieC: '#7a1f2a', bot: 'slacks', botC: '#27397f', shoe: 'dress', shoeC: '#151318', sole: '#151318' },
    { build: 'avg', skin: '#8a5432', hair: 'short', hairC: '#16110f', top: 'hoodie', topC: '#26262e', logo: '#e2b82b', bot: 'jeans', botC: '#2c4686', shoe: 'sneaker', shoeC: '#f0f0f0', sole: '#bdbdbd' },
    { build: 'slim', skin: '#9d6640', hair: 'puff', hairC: '#121014', top: 'minidress', topC: '#19181e', necklace: 1, earrings: 1, lips: '#7a2c33', lashes: 1, bot: 'legs', shoe: 'heel', shoeC: '#121014', sole: '#121014' }
  ];

  /* ---------- color helpers ---------- */
  function rgb(h) { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); }
  function shade(h, f) { const c = rgb(h); return 'rgb(' + c.map(v => Math.round(f < 1 ? v * f : v + (255 - v) * (f - 1))).join(',') + ')'; }
  let FLAT = null;
  const col = c => FLAT || c;

  /* ---------- skeleton ---------- */
  const dirv = a => [Math.sin(a * D), Math.cos(a * D)];
  function solve(b, P) {
    const L = P.lean * D, top = [Math.sin(L) * b.T, -Math.cos(L) * b.T];
    const sF = [top[0] + 3, top[1] + 5], sB = [top[0] - 6, top[1] + 4];
    const hA = (P.lean + (P.head || 0)) * D;
    const nTop = [top[0] + Math.sin(hA) * b.neck, top[1] - Math.cos(hA) * b.neck];
    const head = [nTop[0] + Math.sin(hA) * b.rH * .9, nTop[1] - Math.cos(hA) * b.rH * .9];
    const arm = (s, a) => { const u = dirv(a[0]), e = [s[0] + u[0] * b.UA, s[1] + u[1] * b.UA], f = dirv(a[0] + a[1]); return [s, e, [e[0] + f[0] * b.FA, e[1] + f[1] * b.FA], a[0] + a[1]]; };
    const leg = (h, l) => { const u = dirv(l[0]), k = [h[0] + u[0] * b.TH, h[1] + u[1] * b.TH], s = l[0] - l[1], f = dirv(s); return [h, k, [k[0] + f[0] * b.SH, k[1] + f[1] * b.SH], s]; };
    return { top, sF, sB, nTop, head, hA, AF: arm(sF, P.aF), AB: arm(sB, P.aB), LF: leg([5, 0], P.lF), LB: leg([-5, -1], P.lB) };
  }

  /* ---------- drawing primitives ---------- */
  function line(g, a, b2) { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b2[0], b2[1]); }
  function seg(g, a, b2, w, c, noShade) {
    g.lineCap = 'round';
    if (!FLAT) { g.strokeStyle = OL; g.lineWidth = w + OLW * 2; line(g, a, b2); g.stroke(); }
    g.strokeStyle = col(c); g.lineWidth = w; line(g, a, b2); g.stroke();
    if (FLAT || noShade) return;
    const dx = b2[0] - a[0], dy = b2[1] - a[1], l = Math.hypot(dx, dy) || 1; let n = [-dy / l, dx / l];
    if (n[0] * -.6 + n[1] * .8 < 0) n = [-n[0], -n[1]];
    const o = w * .22; g.strokeStyle = shade(c, .78); g.lineWidth = w * .42;
    line(g, [a[0] + n[0] * o, a[1] + n[1] * o], [b2[0] + n[0] * o, b2[1] + n[1] * o]); g.stroke();
  }
  function blob(g, pathFn, c, rim) {
    if (!FLAT) { pathFn(); g.lineJoin = 'round'; g.strokeStyle = OL; g.lineWidth = OLW * 2; g.stroke(); }
    pathFn(); g.fillStyle = col(c); g.fill();
    if (rim && !FLAT) { g.save(); pathFn(); g.clip(); g.strokeStyle = RIM; g.lineWidth = 4; g.translate(-2.5, 2.5); pathFn(); g.stroke(); g.restore(); }
  }
  function circ(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); }
  function ell(g, x, y, rx, ry, rot) { g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2); }

  /* ---------- body parts ---------- */
  function shoe(g, ch, b, L) {
    const sd = L[3], f0 = Math.min(1, Math.max(0, (Math.abs(sd) - 35) / 45)), k = L[2], s = sd * (f0 * f0 * (3 - 2 * f0)) * D, toe = [Math.cos(s), -Math.sin(s)], down = [Math.sin(s), Math.cos(s)];
    const len = b.foot, h = ch.shoe === 'heel' ? 7 : 10, back = ch.shoe === 'heel' ? 5 : 7;
    const P = (f, d) => [k[0] + toe[0] * f + down[0] * d, k[1] + toe[1] * f + down[1] * d];
    const path = () => { g.beginPath(); const a = P(-back, -2), b1 = P(len - 4, -2), c = P(len, h * .55), d = P(len - 2, h), e = P(-back, h);
      g.moveTo(a[0], a[1]); g.lineTo(b1[0], b1[1]); g.quadraticCurveTo(c[0], c[1] - 2, d[0], d[1]); g.lineTo(e[0], e[1]); g.closePath(); };
    blob(g, path, ch.shoeC);
    if (FLAT) return;
    if (ch.shoe === 'sneaker') { g.strokeStyle = ch.sole; g.lineWidth = 3.5; line(g, P(-back + 1, h - 1.5), P(len - 2, h - 1.5)); g.stroke(); g.strokeStyle = shade(ch.shoeC, ch.shoeC > '#888' ? .7 : 1.6); g.lineWidth = 1.6; line(g, P(2, 1), P(len - 8, 4)); g.stroke(); }
    if (ch.shoe === 'heel') { g.strokeStyle = OL; g.lineWidth = 3; line(g, P(-back + 1, h), P(-back + 2, h + 9)); g.stroke(); }
  }
  function hand(g, ch, b, A, open) {
    const p = A[2];
    blob(g, () => open ? ell(g, p[0], p[1], b.hand * 1.05, b.hand * 1.3, A[3] * D * -1) : circ(g, p[0], p[1], b.hand), ch.skin);
    if (!FLAT && !open) { g.strokeStyle = shade(ch.skin, .7); g.lineWidth = 1.5; g.beginPath(); g.arc(p[0], p[1], b.hand * .55, -1, 1); g.stroke(); }
  }
  function sleeveCol(ch) { return { tee: ch.topC, jacket: ch.topC, suit: ch.topC, hoodie: ch.topC, dress: ch.topC }[ch.top]; }
  function armDraw(g, ch, b, A, open) {
    const sc = sleeveCol(ch), long = ch.top === 'jacket' || ch.top === 'suit' || ch.top === 'hoodie';
    seg(g, A[0], A[1], b.aw, long ? sc : ch.skin); seg(g, A[1], A[2], b.aw * .92, long ? sc : ch.skin);
    if (sc && !long) { const m = [A[0][0] + (A[1][0] - A[0][0]) * .55, A[0][1] + (A[1][1] - A[0][1]) * .55]; seg(g, A[0], m, b.aw + 5, sc); }
    if (long && !FLAT) { const c = [A[2][0] + (A[1][0] - A[2][0]) * .18, A[2][1] + (A[1][1] - A[2][1]) * .18]; seg(g, c, c, b.aw + 3, ch.top === 'suit' ? ch.shirtC : shade(sc, .8), true); }
    hand(g, ch, b, A, open);
  }
  function legDraw(g, ch, b, L) {
    const w = b.lw + (ch.baggy ? 5 : 0);
    if (ch.bot === 'shorts') { seg(g, L[1], L[2], b.lw * .9, ch.skin); seg(g, L[0], L[1], w + 4, ch.botC);
      if (!FLAT) { g.strokeStyle = shade(ch.botC, 1.35); g.lineWidth = 2; const k = L[1]; line(g, [k[0] - 6, k[1] - 2], [k[0] + 6, k[1] - 2]); g.stroke(); } }
    else if (ch.bot === 'legs') { seg(g, L[0], L[1], b.lw, ch.skin); seg(g, L[1], L[2], b.lw * .85, ch.skin); }
    else { seg(g, L[0], L[1], w + 2, ch.botC); seg(g, L[1], L[2], w + (ch.baggy ? 2 : 0), ch.botC); }
    shoe(g, ch, b, L);
  }
  function torsoPath(g, b, S, P, ch) {
    const t = S.top, L = P.lean * D, px = Math.cos(L), py = Math.sin(L);       // perpendicular to the spine (forward)
    const ww = (b.hipW || b.ww) / 2, tw = b.tw / 2, bel = b.belly;
    return () => { g.beginPath();
      g.moveTo(-ww * px, -ww * py + 4);
      g.lineTo(ww * px, ww * py + 4);
      const mid = [t[0] * .5 + (tw + bel) * px, t[1] * .5 + (tw + bel) * py];
      g.quadraticCurveTo(mid[0], mid[1], t[0] + tw * px, t[1] + tw * py);
      g.quadraticCurveTo(t[0] + Math.sin(L) * 6, t[1] - Math.cos(L) * 6, t[0] - tw * px, t[1] - tw * py);
      const back = [t[0] * .5 - tw * .95 * px, t[1] * .5 - tw * .95 * py];
      g.quadraticCurveTo(back[0], back[1], -ww * px, -ww * py + 4); g.closePath(); };
  }
  function torsoDraw(g, ch, b, S, P) {
    const path = torsoPath(g, b, S, P, ch), t = S.top, L = P.lean * D, px = Math.cos(L), py = Math.sin(L), tw = b.tw / 2;
    const at = (f, side) => [t[0] * f + side * px, t[1] * f + side * py];   // point f along the spine (0 hip, 1 shoulders), side px forward
    if (ch.top === 'hoodie' && !FLAT) blob(g, () => ell(g, t[0] - tw * .55 * px, t[1] - 6, 13, 10, L), shade(ch.topC, .85));
    blob(g, path, ch.top === 'tank' ? ch.skin : ch.topC, true);
    if (FLAT) return;
    g.save(); path(); g.clip();
    g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); const a = at(0, -tw * 2), b2 = at(1.1, -tw * 2), c = at(1.1, -tw * .15), d = at(0, -tw * .05);
    g.moveTo(a[0], a[1]); g.lineTo(b2[0], b2[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.fill();
    if (ch.top === 'tank') { g.fillStyle = ch.topC; g.beginPath(); const p1 = at(0, -tw * 1.2), p2 = at(.8, -tw * .55), p3 = at(.98, -tw * .35), p4 = at(.98, tw * .1), p5 = at(.72, tw * .6), p6 = at(.98, tw * .85), p7 = at(.98, tw * 1.2), p8 = at(0, tw * 1.4);
      g.moveTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]); g.lineTo(p3[0], p3[1]); g.lineTo(p4[0], p4[1]); g.lineTo(p5[0], p5[1]); g.lineTo(p6[0], p6[1]); g.lineTo(p7[0], p7[1]); g.lineTo(p8[0], p8[1]); g.fill();
      g.fillStyle = 'rgba(0,0,0,.12)'; const q1 = at(0, -tw * 1.2), q2 = at(.7, -tw * .5), q3 = at(0, -tw * .1); g.beginPath(); g.moveTo(q1[0], q1[1]); g.lineTo(q2[0], q2[1]); g.lineTo(q3[0], q3[1]); g.fill(); }
    if (ch.top === 'jacket') { g.fillStyle = ch.shirtC; g.beginPath(); const p1 = at(0, tw * .25), p2 = at(1, tw * .35), p3 = at(1, tw * 1.3), p4 = at(0, tw * 1.3); g.moveTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]); g.lineTo(p3[0], p3[1]); g.lineTo(p4[0], p4[1]); g.fill();
      g.strokeStyle = OL; g.lineWidth = 2.5; line(g, p1, p2); g.stroke(); g.strokeStyle = shade(ch.topC, .7); g.lineWidth = 2; const z1 = at(0, tw * .05), z2 = at(.96, tw * .1); line(g, z1, z2); g.stroke(); }
    if (ch.top === 'suit') { g.fillStyle = ch.shirtC; g.beginPath(); const p1 = at(.55, tw * .55), p2 = at(1, tw * .05), p3 = at(1, tw * 1.2); g.moveTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]); g.lineTo(p3[0], p3[1]); g.fill();
      g.fillStyle = ch.tieC; g.beginPath(); const t1 = at(.98, tw * .62), t2 = at(.98, tw * .8), t3 = at(.5, tw * .78), t4 = at(.44, tw * .68), t5 = at(.5, tw * .58); g.moveTo(t1[0], t1[1]); g.lineTo(t2[0], t2[1]); g.lineTo(t3[0], t3[1]); g.lineTo(t4[0], t4[1]); g.lineTo(t5[0], t5[1]); g.fill();
      g.strokeStyle = shade(ch.topC, .62); g.lineWidth = 2.5; line(g, p1, p2); g.stroke(); const b1 = at(.15, tw * .7), b3 = at(.32, tw * .7); g.fillStyle = shade(ch.topC, .6); circ(g, b1[0], b1[1], 2); g.fill(); circ(g, b3[0], b3[1], 2); g.fill(); }
    if (ch.top === 'hoodie') { g.strokeStyle = shade(ch.topC, 1.5); g.lineWidth = 2; const c1 = at(.95, tw * .35), c2 = at(.6, tw * .45); line(g, c1, c2); g.stroke(); const l = at(.62, tw * .55); g.fillStyle = ch.logo; circ(g, l[0], l[1], 5); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; const k1 = at(.12, -tw * .2), k2 = at(.3, tw * .95); g.strokeRect(Math.min(k1[0], k2[0]), Math.min(k1[1], k2[1]), Math.abs(k2[0] - k1[0]), Math.abs(k2[1] - k1[1])); }
    if (ch.top === 'tee') { g.strokeStyle = shade(ch.topC, ch.topC > '#888' ? .8 : 1.6); g.lineWidth = 2; const c = at(1, tw * .3); g.beginPath(); g.arc(c[0], c[1], 7, 0, Math.PI); g.stroke();
      if (ch.logo) { const l = at(.66, tw * .5); g.fillStyle = ch.logo; g.beginPath(); g.moveTo(l[0] - 4, l[1] + 3); g.lineTo(l[0] + 4, l[1] - 4); g.lineTo(l[0] + 1, l[1] + 4); g.fill(); } }
    if (ch.top === 'minidress' && ch.necklace) { }
    g.restore();
    if (ch.chain || ch.necklace) { const c = at(.9, tw * .35); g.strokeStyle = '#f1c857'; g.lineWidth = ch.chain ? 3 : 2; g.beginPath(); g.ellipse(c[0], c[1] + 4, 9, 12, L, .2, Math.PI - .2); g.stroke(); g.fillStyle = '#ffd96b'; circ(g, c[0] + Math.sin(L) * -14 + 1, c[1] + 16, ch.chain ? 4 : 3); g.fill(); }
    if (ch.top === 'dress' || ch.top === 'minidress') skirt(g, ch, b, P);
  }
  function skirt(g, ch, b, P) {
    const len = ch.top === 'dress' ? b.TH + b.SH * .45 : b.TH * .62, w0 = (b.hipW || b.ww) / 2 + 2, w1 = w0 + (ch.top === 'dress' ? 12 : 6);
    const fl = Math.max(-25, Math.min(25, (P.lF[0] + P.lB[0]) * .3));
    const path = () => { g.beginPath(); g.moveTo(-w0, -2); g.lineTo(w0, -2); const s = Math.sin(fl * D) * len;
      g.lineTo(w1 + s, len); g.quadraticCurveTo(s, len + 5, -w1 + s, len); g.closePath(); };
    blob(g, path, ch.topC);
    if (!FLAT) { g.save(); path(); g.clip(); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(-w1 - 30, -4, w1 + 26, len + 10); g.restore(); }
  }
  function headDraw(g, ch, b, S, P) {
    const r = b.rH, hc = S.head, face = P.face || 'n';
    seg(g, S.top, S.nTop, b.aw * 1.05 + 2, ch.skin, true);
    g.save(); g.translate(hc[0], hc[1]); g.rotate(S.hA * .6);
    const hairBack = () => {
      if (ch.hair === 'puff') blob(g, () => { g.beginPath(); g.arc(-r * .3, -r * .25, r * 1.5, 0, Math.PI * 2); }, ch.hairC);
      if (ch.hair === 'curls') { for (const [x, y] of [[-1, -.2], [-.85, -.75], [-.4, -1.05], [.15, -1.12], [.62, -.95], [-1.05, .35]]) blob(g, () => circ(g, x * r, y * r, r * .42), ch.hairC); }
    };
    hairBack();
    const headPath = () => { g.beginPath(); g.ellipse(0, 0, r, r * 1.04, 0, 0, Math.PI * 2); g.moveTo(r * .95, r * .15); g.ellipse(r * .22, r * .42, r * .74, r * .56, 0, 0, Math.PI * 2); };
    if (!FLAT) { headPath(); g.strokeStyle = OL; g.lineWidth = OLW * 2; g.stroke(); }
    headPath(); g.fillStyle = col(ch.skin); g.fill();
    if (FLAT) { g.restore(); return; }
    g.save(); headPath(); g.clip(); g.fillStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.ellipse(-r * .9, r * .2, r * .7, r * 1.3, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = RIM; g.lineWidth = 4; g.beginPath(); g.arc(-1.5, 1.5, r, -2.2, -.4); g.stroke(); g.restore();
    // ear
    blob(g, () => ell(g, -r * .22, r * .12, r * .2, r * .27), ch.skin);
    if (ch.earrings) { g.fillStyle = '#ffd96b'; circ(g, -r * .2, r * .48, 3.2); g.fill(); }
    // beard
    if (ch.beard) { const full = ch.beard === 'full'; g.fillStyle = ch.hairC; g.beginPath();
      g.moveTo(-r * .05, r * (full ? .05 : .35)); g.quadraticCurveTo(-r * .05, r * 1.05, r * .5, r * 1.02); g.quadraticCurveTo(r * .95, r * .95, r * .98, r * .5);
      g.lineTo(r * .88, r * .52); g.quadraticCurveTo(r * .55, r * .78, r * .3, r * .55); g.quadraticCurveTo(r * .1, r * .45, r * .08, r * (full ? .05 : .35)); g.fill();
      if (full) { g.fillRect(r * .3, r * .42, r * .6, r * .1); } }
    if (ch.mustache) { g.fillStyle = shade(ch.hairC, 1.4); g.beginPath(); g.ellipse(r * .68, r * .46, r * .24, r * .08, -.1, 0, Math.PI * 2); g.fill(); }
    // eyes, brows, nose, mouth (3/4 view facing right)
    const eye = (x, y, sx) => {
      if (face === 'h') { g.strokeStyle = OL; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x - r * .14 * sx, y - r * .1); g.lineTo(x + r * .1 * sx, y); g.lineTo(x - r * .14 * sx, y + r * .1); g.stroke(); return; }
      g.fillStyle = '#fff'; ell(g, x, y, r * .16 * sx, r * .21); g.fill(); g.strokeStyle = OL; g.lineWidth = 1.8; g.stroke();
      g.fillStyle = '#1a1210'; ell(g, x + r * .06 * sx, y + r * .02, r * .085 * sx, r * .12); g.fill();
      g.fillStyle = '#fff'; circ(g, x + r * .08 * sx, y - r * .03, 1.2); g.fill();
      if (ch.lashes) { g.strokeStyle = OL; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x - r * .17 * sx, y - r * .14); g.lineTo(x + r * .2 * sx, y - r * .2); g.stroke(); }
    };
    eye(r * .3, -r * .02, 1); eye(r * .78, -r * .02, .62);
    g.strokeStyle = ch.hair === 'curls' ? shade(ch.hairC, .6) : OL; g.lineWidth = r * .14; g.lineCap = 'round';
    const angry = face === 's' ? .14 : face === 'w' ? -.05 : .07;
    g.beginPath(); g.moveTo(r * .12, -r * (.3 + angry)); g.lineTo(r * .46, -r * .28 + angry * r * .4); g.stroke();
    g.beginPath(); g.moveTo(r * .66, -r * .3 + angry * r * .3); g.lineTo(r * .9, -r * (.32 + angry * .5)); g.stroke();
    g.strokeStyle = shade(ch.skin, .62); g.lineWidth = 2; g.beginPath(); g.moveTo(r * .95, r * .05); g.quadraticCurveTo(r * 1.1, r * .26, r * .86, r * .3); g.stroke();
    const mc = ch.lips || OL;
    if (face === 's' || face === 'h') { g.fillStyle = '#3a1414'; g.beginPath(); g.ellipse(r * .6, r * .6, r * .2, face === 'h' ? r * .17 : r * .13, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = OL; g.lineWidth = 1.8; g.stroke();
      if (face === 's') { g.fillStyle = '#fff'; g.fillRect(r * .45, r * .5, r * .3, r * .06); } }
    else if (face === 'w') { g.strokeStyle = mc; g.lineWidth = 2.6; g.beginPath(); g.arc(r * .58, r * .42, r * .24, .3, Math.PI - .5); g.stroke(); }
    else { g.strokeStyle = mc; g.lineWidth = ch.lips ? 3.4 : 2.4; g.beginPath(); g.moveTo(r * .42, r * .62); g.lineTo(r * .78, r * .58); g.stroke(); }
    if (ch.glasses) { g.strokeStyle = OL; g.lineWidth = 2.6; g.strokeRect(r * .1, -r * .2, r * .42, r * .36); g.strokeRect(r * .64, -r * .2, r * .3, r * .36); line(g, [r * .52, -r * .06], [r * .64, -r * .06]); g.stroke(); line(g, [r * .1, -r * .06], [-r * .2, 0]); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(r * .12, -r * .18, r * .38, r * .14); }
    // hair on top
    const hc2 = ch.hairC;
    if (ch.hair === 'fade' || ch.hair === 'short' || ch.hair === 'hightop') {
      const tall = ch.hair === 'hightop' ? r * .85 : ch.hair === 'short' ? r * .12 : 0;
      blob(g, () => { g.beginPath(); g.moveTo(-r * 1.02, r * .1); g.quadraticCurveTo(-r * 1.08, -r * .9 - tall * .3, -r * .35, -r * 1.02 - tall);
        g.lineTo(r * .45, -r * .98 - tall); g.quadraticCurveTo(r * .78, -r * .9 - tall * .4, r * .62, -r * .52); g.quadraticCurveTo(r * .2, -r * .6, -r * .1, -r * .42);
        g.quadraticCurveTo(-r * .45, -r * .2, -r * .55, r * .1); g.closePath(); }, hc2);
      g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.ellipse(-r * .1, -r * .86 - tall, r * .4, r * .1, 0, 0, Math.PI * 2); g.fill();
    }
    if (ch.hair === 'bald') { g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.ellipse(-r * .05, -r * .7, r * .4, r * .13, -.2, 0, Math.PI * 2); g.fill(); }
    if (ch.hair === 'balding') { blob(g, () => { g.beginPath(); g.moveTo(-r * .98, r * .25); g.quadraticCurveTo(-r * 1.08, -r * .5, -r * .6, -r * .8); g.lineTo(-r * .45, -r * .62); g.quadraticCurveTo(-r * .62, -r * .1, -r * .42, r * .25); g.closePath(); }, hc2);
      g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.ellipse(r * .05, -r * .74, r * .38, r * .12, -.15, 0, Math.PI * 2); g.fill(); }
    if (ch.hair === 'curls') { for (const [x, y] of [[-.55, -.85], [0, -1.02], [.5, -.82], [-.9, -.3]]) blob(g, () => circ(g, x * r, y * r, r * .36), hc2);
      g.fillStyle = 'rgba(255,255,255,.35)'; for (const [x, y] of [[-.45, -.95], [.1, -1.1], [.58, -.9]]) { circ(g, x * r, y * r, r * .1); g.fill(); } }
    if (ch.hair === 'cap') { blob(g, () => { g.beginPath(); g.moveTo(-r * 1.02, -r * .05); g.quadraticCurveTo(-r * .95, -r * 1.2, r * .1, -r * 1.12); g.quadraticCurveTo(r * .9, -r * 1.02, r * .92, -r * .42);
        g.lineTo(-r * 1.02, -r * .2); g.closePath(); }, ch.capC);
      blob(g, () => { g.beginPath(); g.moveTo(-r * .7, -r * .34); g.quadraticCurveTo(-r * 1.4, -r * .5, -r * 1.62, -r * .05); g.lineTo(-r * .95, -r * .02); g.closePath(); }, shade(ch.capC, .75));
      g.fillStyle = '#f1c857'; circ(g, r * .05, -r * 1.06, 2.6); g.fill(); }
    if (ch.hair === 'puff') { blob(g, () => { g.beginPath(); g.moveTo(-r * 1.15, r * .2); g.quadraticCurveTo(-r * 1.25, -r * 1.25, r * .25, -r * 1.2); g.quadraticCurveTo(r * 1.05, -r * 1.05, r * .98, -r * .38);
        g.quadraticCurveTo(r * .5, -r * .75, -r * .2, -r * .5); g.quadraticCurveTo(-r * .55, -r * .2, -r * .6, r * .35); g.closePath(); }, hc2);
      g.fillStyle = 'rgba(255,255,255,.14)'; g.beginPath(); g.ellipse(-r * .2, -r * 1, r * .5, r * .12, -.2, 0, Math.PI * 2); g.fill(); }
    g.restore();
  }

  /* ---------- the whole fighter ---------- */
  function draw(g, id, P, x, y, dir, o) {
    o = o || {}; const ch = CH[id], b = B[ch.build], S = solve(b, P);
    FLAT = o.flat || null;
    let oy;
    if (P.lay) oy = -b.lw * .7;
    else if (P.air) oy = -(b.TH + b.SH + 7);
    else { let m = -1e9; for (const L of [S.LF, S.LB]) { m = Math.max(m, L[2][1] + 9, L[1][1] + b.lw * .5); } oy = -m; }
    g.save(); g.translate(x, y); g.scale(dir * (o.scale || 1), o.scale || 1);
    if (o.alpha != null) g.globalAlpha = o.alpha;
    g.translate(0, oy);
    if (P.rot) g.rotate(P.rot);
    armDraw(g, ch, b, S.AB, P.hB === 'open');
    legDraw(g, ch, b, S.LB); legDraw(g, ch, b, S.LF);
    torsoDraw(g, ch, b, S, P);
    headDraw(g, ch, b, S, P);
    armDraw(g, ch, b, S.AF, P.hF === 'open');
    g.restore(); FLAT = null;
  }

  /* ---------- poses (degrees; limbs measured from straight down, + = toward the opponent) ---------- */
  const P = {
    stance: { lean: 7, head: -2, aF: [50, 92], aB: [26, 110], lF: [26, 32], lB: [-18, 28] },
    crouch: { lean: 20, head: -8, aF: [62, 100], aB: [36, 110], lF: [80, 120], lB: [30, 124] },
    land:   { lean: 14, head: -4, aF: [58, 96], aB: [30, 110], lF: [52, 84], lB: [-6, 74] },
    jab:    { lean: 14, head: -4, aF: [92, 4], aB: [30, 112], lF: [26, 14], lB: [-26, 10], face: 's' },
    xwind:  { lean: -4, head: 0, aF: [62, 100], aB: [-12, 122], lF: [20, 16], lB: [-24, 12] },
    cross:  { lean: 24, head: -6, aF: [38, 118], aB: [97, 0], lF: [34, 22], lB: [-38, 4], face: 's' },
    chamber:{ lean: -6, head: 0, aF: [50, 100], aB: [20, 110], lF: [72, 108], lB: [-14, 10] },
    snap:   { lean: -8, head: 2, aF: [50, 100], aB: [20, 110], lF: [90, 8], lB: [-12, 8], face: 's' },
    round:  { lean: -26, head: 8, aF: [30, 92], aB: [-36, 70], lF: [128, 4], lB: [-6, 4], face: 's' },
    cjab:   { lean: 22, head: -8, aF: [94, 6], aB: [36, 110], lF: [80, 120], lB: [30, 124], face: 's' },
    clow:   { lean: 12, head: -6, aF: [60, 100], aB: [36, 110], lF: [97, 4], lB: [30, 126], face: 's' },
    cupper: { lean: 4, head: -16, aF: [172, 6], aB: [36, 112], lF: [50, 70], lB: [-12, 40], face: 's' },
    sweep:  { lean: 40, head: -10, aF: [22, 10], aB: [-24, 30], lF: [26, 130], lB: [96, 0], face: 's' },
    tuck:   { lean: 8, head: -4, aF: [70, 110], aB: [40, 120], lF: [74, 112], lB: [42, 118], air: 1 },
    fall:   { lean: 4, head: -2, aF: [62, 100], aB: [34, 112], lF: [36, 40], lB: [8, 50], air: 1 },
    jknee:  { lean: 8, head: -4, aF: [72, 100], aB: [20, 110], lF: [86, 32], lB: [30, 112], face: 's', air: 1 },
    jkick:  { lean: -14, head: 4, aF: [104, 60], aB: [-12, 80], lF: [58, 0], lB: [22, 118], face: 's', air: 1 },
    owind:  { lean: -8, head: 0, aF: [-30, 92], aB: [-42, 96], lF: [24, 18], lB: [-26, 12], hF: 'open', hB: 'open' },
    opush:  { lean: 18, head: -4, aF: [92, 0], aB: [86, 2], lF: [38, 12], lB: [-34, 2], hF: 'open', hB: 'open', face: 's' },
    upper:  { lean: 10, head: -14, aF: [174, 4], aB: [8, 80], lF: [76, 96], lB: [-8, 10], face: 's' },
    rush:   { lean: 40, head: -12, aF: [102, 0], aB: [-42, 70], lF: [50, 58], lB: [-66, 8], face: 's' },
    grab:   { lean: 16, head: -2, aF: [84, 26], aB: [76, 34], lF: [28, 16], lB: [-28, 10], hF: 'open', hB: 'open' },
    toss:   { lean: -20, head: 6, aF: [-24, 92], aB: [-34, 92], lF: [10, 20], lB: [-32, 10], face: 's' },
    shove:  { lean: 30, head: -6, aF: [96, 0], aB: [84, 2], lF: [48, 22], lB: [-50, 2], hF: 'open', hB: 'open', face: 's' },
    ball:   { lean: 72, head: 24, aF: [112, 130], aB: [92, 140], lF: [104, 140], lB: [84, 150] },
    back:   { lean: -14, head: 4, aF: [42, 100], aB: [12, 110], lF: [12, 22], lB: [-42, 6] },
    hurt:   { lean: -22, head: -24, aF: [12, 60], aB: [-16, 70], lF: [16, 16], lB: [-24, 12], face: 'h', hF: 'open', hB: 'open' },
    churt:  { lean: 0, head: -22, aF: [20, 60], aB: [0, 70], lF: [76, 118], lB: [26, 122], face: 'h', hF: 'open', hB: 'open' },
    guard:  { lean: -4, head: 8, aF: [64, 128], aB: [56, 132], lF: [20, 18], lB: [-26, 14] },
    cguard: { lean: 16, head: 6, aF: [64, 128], aB: [56, 132], lF: [80, 120], lB: [30, 124] },
    fly:    { lean: -30, head: -26, aF: [150, 40], aB: [120, 50], lF: [44, 40], lB: [12, 60], face: 'h', hF: 'open', hB: 'open', air: 1 },
    lay:    { lean: 0, head: 6, aF: [34, 24], aB: [-12, 28], lF: [6, 4], lB: [-4, 10], face: 'h', lay: 1, rot: -Math.PI / 2, hF: 'open', hB: 'open' },
    win:    { lean: -4, head: -10, aF: [176, 4], aB: [-24, 88], lF: [16, 8], lB: [-14, 6], face: 'w' },
    walkA:  { lean: 8, head: -2, aF: [55, 95], aB: [28, 112], lF: [30, 10], lB: [-18, 30] }
  };
  const ease = t => t * t * (3 - 2 * t);
  function mix(a, b, t) {
    const o = {};
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const x = a[k], y = b[k];
      if (Array.isArray(x) && Array.isArray(y)) o[k] = [x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t];
      else if (typeof x === 'number' && typeof y === 'number') o[k] = x + (y - x) * t;
      else o[k] = t < .5 ? (x !== undefined ? x : y) : (y !== undefined ? y : x);
    }
    return o;
  }
  const add = (p, d) => { const o = { ...p }; for (const k in d) o[k] = Array.isArray(d[k]) ? [p[k][0] + d[k][0], p[k][1] + d[k][1]] : (p[k] || 0) + d[k]; return o; };
  function keys(ks, t) {
    if (t <= ks[0][0]) return ks[0][1];
    for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) { const [t0, a] = ks[i - 1], [t1, b] = ks[i]; return mix(a, b, ease((t - t0) / Math.max(1, t1 - t0))); }
    return ks[ks.length - 1][1];
  }
  /* which drawn pose each move uses: [base, wind-up, strike, follow-through] */
  const MV = {
    lp: ['stance', 'stance', 'jab'], lk: ['stance', 'chamber', 'snap'], hp: ['stance', 'xwind', 'cross'], hk: ['stance', 'chamber', 'round'],
    clp: ['crouch', 'crouch', 'cjab'], clk: ['crouch', 'crouch', 'clow'], chp: ['crouch', 'crouch', 'cupper'], chk: ['crouch', 'crouch', 'sweep'],
    orb: ['stance', 'owind', 'opush'], rise: ['stance', 'crouch', 'upper'], rush: ['stance', 'crouch', 'rush'], blow: ['stance', 'xwind', 'shove'],
    throw: ['stance', 'stance', 'grab', 'toss']
  };
  function attackPose(p) {
    const m = M[p.mv], t = p.mt;
    if (p.mv === 'roll') return { ...P.ball, rot: (t / 22) * Math.PI * 2 * (p.vx * p.dir >= 0 ? 1 : -1) };
    if (m.jump) { const k = t < m.st ? t / m.st : 1; return mix(P.tuck, P[p.mv === 'jl' ? 'jknee' : 'jkick'], ease(Math.min(1, k))); }
    if (p.mv === 'burst') {
      const a = t - m.st;
      if (a < 0) return mix(P.stance, P.owind, ease(t / m.st));
      if (a < m.act - 8) return (Math.floor(a / 6) % 2 ? P.cross : P.jab);
      if (a < m.act) return P.upper;
      return mix(P.upper, P.stance, ease((t - m.st - m.act) / m.rec));
    }
    const d = MV[p.mv] || ['stance', 'stance', 'jab'], base = P[d[0]], wind = P[d[1]], hit = P[d[2]], after = d[3] ? P[d[3]] : hit;
    const e = m.st + m.act, end = e + m.rec;
    return keys([[0, base], [Math.max(1, m.st - 2), wind], [m.st, hit], [e + m.rec * .25, after], [end, base]], t);
  }
  function poseFor(p) {
    const f = frame, br = Math.sin(f / 9);
    switch (p.st) {
      case 'atk': return attackPose(p);
      case 'idle': return add(P.stance, { lF: [0, 6 + br * 4], lB: [0, 6 + br * 4], aF: [br * 3, 0], aB: [br * 2, 0], head: br });
      case 'walk': { const fwd = p.vx * p.dir >= 0 ? 1 : -1, ph = f * .19 * fwd, s = Math.sin(ph);
        return add(P.stance, { lF: [s * 20, 6 + Math.max(0, Math.cos(ph)) * 22], lB: [-s * 20, 6 + Math.max(0, -Math.cos(ph)) * 22], aF: [s * 4, 0], aB: [-s * 4, 0] }); }
      case 'run': { const ph = f * .33, s = Math.sin(ph);
        return { lean: 26, head: -8, aF: [20 - s * 52, 96], aB: [20 + s * 52, 96], lF: [34 + s * 46, 24 + Math.max(0, Math.cos(ph)) * 70], lB: [34 - s * 46, 24 + Math.max(0, -Math.cos(ph)) * 70], face: 's' }; }
      case 'crouch': return add(P.crouch, { lean: br * 1.5 });
      case 'prejump': return P.land;
      case 'land': return mix(P.stance, P.land, Math.min(1, p.t / 6));
      case 'jump': { const k = Math.max(0, Math.min(1, (p.vy + 6) / 16)); return mix(P.tuck, P.fall, k); }
      case 'backstep': return P.back;
      case 'hit': return mix(P.stance, p.inDir <= 3 ? P.churt : P.hurt, Math.min(1, p.hs / 8));
      case 'block': return p.inDir <= 3 ? P.cguard : P.guard;
      case 'kd': case 'fall': { const k = Math.min(1, Math.max(0, -p.vy / 9 + .5)); return { ...P.fly, rot: -(1 - k) * 1.1 - .3 }; }
      case 'down': case 'out': return P.lay;
      case 'win': return add(P.win, { aF: [Math.sin(f / 5) * 6, 0], lean: Math.sin(f / 10) * 2 });
      default: return P.stance;
    }
  }

  /* ---------- projectiles that are props ---------- */
  function prop(g, kind, x, y, a) {
    g.save(); g.translate(x, y); g.rotate(a);
    if (kind === 'briefcase') { blob(g, () => { g.beginPath(); g.roundRect(-22, -15, 44, 30, 4); }, '#7a6a3a'); g.fillStyle = '#5c4f2a'; g.fillRect(-22, -3, 44, 4); g.strokeStyle = OL; g.lineWidth = 3; g.beginPath(); g.roundRect(-8, -23, 16, 9, 3); g.stroke(); g.fillStyle = '#f1c857'; g.fillRect(-4, -5, 8, 7); }
    if (kind === 'purse') { blob(g, () => { g.beginPath(); g.moveTo(-18, -6); g.lineTo(18, -6); g.lineTo(22, 16); g.lineTo(-22, 16); g.closePath(); }, '#8d50c8'); g.strokeStyle = OL; g.lineWidth = 3; g.beginPath(); g.arc(0, -6, 12, Math.PI, 0); g.stroke(); g.fillStyle = '#f1c857'; circ(g, 0, 3, 3.5); g.fill(); }
    g.restore();
  }
  const PROP = { 2: 'purse', 6: 'briefcase' };

  /* a still drawing of a fighter on a canvas (menus, covers) */
  function portrait(cv, id, name, flip) {
    const g2 = cv.getContext('2d'), s = cv.height / 230; g2.clearRect(0, 0, cv.width, cv.height);
    draw(g2, id, P[name || 'stance'], cv.width / 2, cv.height - 8 * s, flip ? -1 : 1, { scale: s });
  }
  return { draw, poseFor, prop, PROP, portrait, P, CH, B };
})();
