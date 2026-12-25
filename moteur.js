/* Patapatte : moteur d'animaux-curseurs.
   Chaque animal est un petit squelette 3D (boules et capsules) projeté à plat sur un canvas :
   toutes les directions et toutes les variantes sortent du même code, sans aucune image. */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2, ELEV = 0.5, SE = Math.sin(ELEV), CE = Math.cos(ELEV);
  const { sin, cos, max, min, abs, hypot, atan2, PI } = Math;
  const clamp = (v, a, b) => max(a, min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ease = p => p < .5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2;
  const bosse = p => sin(clamp(p, 0, 1) * PI);
  const ecartAngle = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };

  /* ---------- Couleurs ---------- */
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const hex = c => '#' + c.map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return hex(A.map((v, i) => v + (B[i] - v) * t)); };
  const lum = h => { const [r, g, b] = rgb(h); return (r * .3 + g * .59 + b * .11) / 255; };
  const hsl = (h, s, l) => { const f = n => { const k = (n + h / 30) % 12; return 255 * (l - s * min(l, 1 - l) * max(-1, min(k - 3, 9 - k, 1))); }; return hex([f(0), f(8), f(4)]); };

  /* ---------- Catalogue ---------- */
  // L : demi-longueur du corps, br : rayon du corps, hr : rayon de la tête, leg : pattes
  const ESPECES = {
    chat:     { nom: 'Chat',         L: 6.5, br: 6.6, hr: 10,   leg: 6,   oreilles: 'pointe', museau: .36, mf: .74, queue: { t: 'fine', n: 9, l: 2.4, r: 1.9 }, oeil: .25, moustaches: 1, cri: 'Miaou' },
    chien:    { nom: 'Chien',        L: 7.5, br: 7.2, hr: 9.8,  leg: 6.5, oreilles: 'tombante', museau: .5, mf: .86, queue: { t: 'fine', n: 5, l: 2.6, r: 2 }, oeil: .2, cri: 'Ouaf' },
    husky:    { nom: 'Husky',        L: 7.5, br: 7.6, hr: 10,   leg: 6.5, oreilles: 'pointe', museau: .46, mf: .86, queue: { t: 'touffe', n: 7, l: 2.6, r: 3.4 }, oeil: .21, cri: 'Aouuu' },
    teckel:   { nom: 'Teckel',       L: 13,  br: 6,   hr: 8.6,  leg: 3,   oreilles: 'tombante', museau: .48, mf: 1.05, queue: { t: 'fine', n: 6, l: 2.6, r: 1.5 }, oeil: .21, cri: 'Wif' },
    lapin:    { nom: 'Lapin',        L: 5.2, br: 7,   hr: 9.4,  leg: 4,   oreilles: 'longue', museau: .34, mf: .76, queue: { t: 'pompon', r: 3.4 }, oeil: .23, cri: 'Pouic', saute: 1 },
    renard:   { nom: 'Renard',       L: 7.5, br: 6.4, hr: 9.6,  leg: 6.4, oreilles: 'pointe', oreilleK: 1.2, museau: .36, mf: .98, queue: { t: 'touffe', n: 9, l: 2.7, r: 4.2 }, oeil: .2, cri: 'Yip' },
    panda:    { nom: 'Panda',        L: 6,   br: 8.6, hr: 11,   leg: 4.2, oreilles: 'ronde', museau: .42, mf: .74, queue: { t: 'pompon', r: 2.6 }, oeil: .17, cri: 'Mmh' },
    raton:    { nom: 'Raton laveur', L: 6.5, br: 7.4, hr: 10,   leg: 4.6, oreilles: 'ronde', museau: .36, mf: .88, queue: { t: 'touffe', n: 9, l: 2.4, r: 3.5 }, oeil: .19, moustaches: 1, cri: 'Trrr' },
    hamster:  { nom: 'Hamster',      L: 3,   br: 7.8, hr: 9.4,  leg: 2.4, oreilles: 'ronde', museau: .34, mf: .72, queue: { t: 'pompon', r: 1.5 }, oeil: .22, moustaches: 1, joues: 1, cri: 'Squik' },
    cochon:   { nom: 'Cochon',       L: 6.5, br: 8.2, hr: 10,   leg: 3.8, oreilles: 'pointe', oreilleK: .72, museau: .4, mf: .88, groin: 1, queue: { t: 'tirebouchon', n: 12, l: 1.3, r: .8 }, oeil: .17, cri: 'Groin' },
    capybara: { nom: 'Capybara',     L: 8,   br: 8.4, hr: 8.8,  leg: 4.2, oreilles: 'ronde', oreilleK: .68, museau: .66, mf: .8, queue: { t: 'pompon', r: 1.2 }, oeil: .16, cri: 'Ok' },
    lion:     { nom: 'Lion',         L: 7.4, br: 7.2, hr: 9.8,  leg: 6.2, oreilles: 'ronde', museau: .44, mf: .8, crin: 1, queue: { t: 'pinceau', n: 9, l: 2.8, r: 1.4 }, oeil: .2, cri: 'Raoar' },
    souris:   { nom: 'Souris',       L: 4.4, br: 6,   hr: 8.6,  leg: 2.8, oreilles: 'ronde', oreilleK: 1.65, museau: .32, mf: .95, queue: { t: 'fine', n: 12, l: 2.6, r: .8 }, oeil: .2, moustaches: 1, cri: 'Iik' },
    ours:     { nom: 'Ours',         L: 7,   br: 8.8, hr: 10.4, leg: 5,   oreilles: 'ronde', museau: .46, mf: .82, queue: { t: 'pompon', r: 2.2 }, oeil: .17, cri: 'Grrr' },
  };
  const MOTIFS = { uni: 'Uni', tigre: 'Tigré', taches: 'Tacheté', smoking: 'Smoking', calico: 'Calico', siamois: 'Siamois', masque: 'Masqué', ventre: 'Ventre clair' };
  const EFFETS = { aucun: 'Aucun', fantome: 'Fantôme', neon: 'Néon', galaxie: 'Galaxie', arcenciel: 'Arc-en-ciel' };
  const ACCESSOIRES = { aucun: 'Aucun', noeud: 'Nœud', collier: 'Grelot', couronne: 'Couronne', fete: 'Chapeau de fête', sorcier: 'Sorcier', noel: 'Bonnet de Noël', lunettes: 'Lunettes noires', casque: 'Casque audio', fleur: 'Fleur', cape: 'Cape', ailes: 'Ailes', aureole: 'Auréole' };
  const TRAINEES = { aucune: 'Aucune', pattes: 'Pattes', etoiles: 'Étoiles', coeurs: 'Cœurs', bulles: 'Bulles', neige: 'Neige', petales: 'Pétales', arcenciel: 'Arc-en-ciel', flammes: 'Flammes' };
  const V = (id, nom, espece, pelage, second, yeux, motif, plus) => Object.assign({ id, nom, espece, pelage, second, yeux, motif, rose: '#f2a0a8', effet: 'aucun', accessoire: 'aucun', couleurAcc: '#e8432e' }, plus);
  const VARIANTES = [
    V('reglisse', 'Réglisse', 'chat', '#1d1922', '#1d1922', '#ffd23f', 'uni'),
    V('abricot', 'Abricot', 'chat', '#f0943a', '#c9641b', '#4c8f3a', 'tigre'),
    V('flocon', 'Flocon', 'chat', '#f7f3ee', '#ffffff', '#4aa8e0', 'uni'),
    V('maitre', 'Maître d’hôtel', 'chat', '#26222b', '#ffffff', '#8fd14f', 'smoking', { accessoire: 'noeud' }),
    V('mosaique', 'Mosaïque', 'chat', '#fbf5ea', '#e58a35', '#d99a1c', 'calico'),
    V('siam', 'Siam', 'chat', '#efe0c8', '#4d3a35', '#3f9fe8', 'siamois'),
    V('brume', 'Brume', 'chat', '#8b93a6', '#a9b1c2', '#f2a93b', 'uni'),
    V('gouttiere', 'Gouttière', 'chat', '#9b8a78', '#4f4238', '#9ccc3c', 'tigre', { accessoire: 'collier' }),
    V('savane', 'Savane', 'chat', '#e3b064', '#5a3a20', '#7fb23a', 'taches'),
    V('tigre', 'Tigre', 'chat', '#f58a1f', '#1f1a1c', '#ffd23f', 'tigre'),
    V('biscuit', 'Biscuit', 'chien', '#c98a4b', '#f3dfc0', '#2a1c18', 'ventre'),
    V('domino', 'Domino', 'chien', '#fbfaf7', '#221f24', '#2a1c18', 'taches', { accessoire: 'collier' }),
    V('banquise', 'Banquise', 'husky', '#66728a', '#f7f9fc', '#58c4f5', 'masque'),
    V('saucisse', 'Saucisse', 'teckel', '#7a4326', '#c98648', '#2a1c18', 'ventre'),
    V('coton', 'Coton', 'lapin', '#f8f4f1', '#ffffff', '#d64560', 'uni'),
    V('noisette', 'Noisette', 'lapin', '#a88467', '#efe2d2', '#2a1c18', 'ventre'),
    V('goupil', 'Goupil', 'renard', '#e8642c', '#fff3e4', '#2a1c18', 'masque'),
    V('polaire', 'Polaire', 'renard', '#e6eef5', '#ffffff', '#2e4257', 'uni'),
    V('bambou', 'Bambou', 'panda', '#fbfaf6', '#231f26', '#17131a', 'siamois'),
    V('bandit', 'Bandit', 'raton', '#8d8b91', '#2f2b35', '#17131a', 'siamois'),
    V('noix', 'Noix', 'hamster', '#e6a457', '#fff4e2', '#2a1c18', 'ventre'),
    V('truffe', 'Truffe', 'cochon', '#f5a9b2', '#e88b98', '#3a2027', 'uni', { rose: '#e5788a' }),
    V('zen', 'Zen', 'capybara', '#a8764a', '#8a5c38', '#2a1c18', 'uni', { accessoire: 'fleur', couleurAcc: '#f28c28' }),
    V('simba', 'Crinière', 'lion', '#eab04f', '#9b4e1e', '#4d2a12', 'uni'),
    V('gruyere', 'Gruyère', 'souris', '#a9a7b3', '#e4e1e8', '#17131a', 'ventre'),
    V('miel', 'Miel', 'ours', '#8a5430', '#d3a270', '#1f1410', 'ventre'),
    V('spectre', 'Spectre', 'chat', '#dfe9ff', '#ffffff', '#5a48c9', 'uni', { effet: 'fantome' }),
    V('neon', 'Néon', 'chat', '#1b1033', '#ff3da6', '#38f2e4', 'tigre', { effet: 'neon' }),
    V('cosmos', 'Cosmos', 'renard', '#2c1e66', '#8b5cf0', '#ffe27a', 'masque', { effet: 'galaxie' }),
    V('prisme', 'Prisme', 'lapin', '#ff7ab8', '#ffffff', '#2b1836', 'ventre', { effet: 'arcenciel' }),
    V('merlin', 'Merlin', 'chat', '#5a5570', '#8b84a8', '#b7f04a', 'uni', { accessoire: 'sorcier', couleurAcc: '#4b2fb0' }),
    V('renne', 'Petit Noël', 'ours', '#f4efe8', '#ffffff', '#1f1410', 'uni', { accessoire: 'noel' }),
  ];

  /* ---------- Géométrie ---------- */
  const add = (o, F, f, S, s, U, u) => [o[0] + F[0] * f + S[0] * s + U[0] * u, o[1] + F[1] * f + S[1] * s + U[1] * u, o[2] + F[2] * f + S[2] * s + U[2] * u];
  const comb = (A, a, B, b) => [A[0] * a + B[0] * b, A[1] * a + B[1] * b, A[2] * a + B[2] * b];
  const lerp3 = (a, b, t) => comb(a, 1 - t, b, t);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const vue = v => v[1] * CE + v[2] * SE;                       // profondeur vers le spectateur
  const ecran = v => [v[0], v[1] * SE - v[2] * CE];
  class Repere {
    constructor(o, F, S, U) { this.o = o; this.F = F; this.S = S; this.U = U; }
    p(f, s, u) { return add(this.o, this.F, f, this.S, s, this.U, u); }
    d(az, el) { return norm(add([0, 0, 0], this.F, cos(el) * cos(az), this.S, cos(el) * sin(az), this.U, sin(el))); }
    tourne(o, y, p, r) {
      let F = comb(this.F, cos(y), this.S, sin(y)), S = comb(this.S, cos(y), this.F, -sin(y)), U = this.U;
      [F, U] = [comb(F, cos(p), U, sin(p)), comb(U, cos(p), F, -sin(p))];
      [S, U] = [comb(S, cos(r), U, sin(r)), comb(U, cos(r), S, -sin(r))];
      return new Repere(o, F, S, U);
    }
  }
  function capsule(c, a, ra, b, rb) {                           // enveloppe de deux cercles
    const dx = b[0] - a[0], dy = b[1] - a[1], d = hypot(dx, dy);
    c.beginPath();
    if (d <= abs(ra - rb) + .01) { const g = ra > rb; c.arc(g ? a[0] : b[0], g ? a[1] : b[1], max(ra, rb), 0, TAU); return; }
    const t = atan2(dy, dx), k = Math.acos((ra - rb) / d);
    c.arc(a[0], a[1], ra, t + k, t - k + TAU); c.arc(b[0], b[1], rb, t - k, t + k); c.closePath();
  }
  // Tache posée sur une sphère, repliée sur le bord quand elle passe derrière
  function tache(c, o, r, D, ra, rb, col, haut) {
    if (vue(D) < -sin(max(ra, rb))) return;
    let A = cross(haut || [0, 0, 1], D); if (hypot(...A) < .05) A = [1, 0, 0]; A = norm(A);
    const B = cross(D, A), e = ecran(o);
    let visible = false; c.beginPath();
    for (let i = 0; i < 22; i++) {
      const t = i / 22 * TAU, q = norm(add(D, A, cos(t) * Math.tan(min(ra, 1.35)), B, sin(t) * Math.tan(min(rb, 1.35)), D, 0));
      let [x, y] = ecran(q);
      if (vue(q) < 0) { const l = hypot(x, y) || 1; x /= l; y /= l; } else visible = true;
      c[i ? 'lineTo' : 'moveTo'](e[0] + x * r, e[1] + y * r);
    }
    c.closePath(); if (visible) { c.fillStyle = col; c.fill(); }
  }
  function trait(c, pts, larg, col) {                           // pts : [position, normale]
    c.strokeStyle = col; c.lineWidth = larg; c.lineCap = c.lineJoin = 'round'; c.beginPath(); let on = false;
    for (const [p, n] of pts) { if (n && vue(n) < .05) { on = false; continue; } const e = ecran(p); c[on ? 'lineTo' : 'moveTo'](e[0], e[1]); on = true; }
    c.stroke();
  }

  /* ---------- Poses ---------- */
  function pose(e, nom) {
    const { L, br, hr, leg } = e, H = leg + br * .75, s = br * .52;
    const P = { cf: L, cu: H, hf: -L, hu: H, nf: br * .55, nu: br * .8 + hr * .35, ty: 0, tp: .16, tr: 0,
      af: L, as: s, au: 0, bf: L, bs: s, bu: 0, df: -L, ds: s, du: 0, ef: -L, es: s, eu: 0,
      qb: .9, qp: .14, qc: 0, roulis: 0, saut: 0, oeil: 1 };
    const S = o => Object.assign(P, o);
    if (nom === 'assis') S({ hf: -L * .45, hu: br * .95, cf: L * .12, cu: H + br * .45, nf: br * .3, nu: br * .75 + hr * .4, af: L * .12 + br * .75, bf: L * .12 + br * .75, as: s * .75, bs: s * .75, df: br * .45 - L * .2, ef: br * .45 - L * .2, ds: br * .95, es: br * .95, qb: .1, qp: .13, qc: .24 });
    if (nom === 'couche') S({ cu: br * .92, hu: br * .92, nu: br * .55 + hr * .4, nf: br * .65, af: L + br * 1.15, bf: L + br * 1.15, df: -L + br * .7, ef: -L + br * .7, ds: br * .95, es: br * .95, qb: .05, qp: .05, qc: .27, oeil: .75 });
    if (nom === 'dodo') S({ cf: L * .75, hf: -L * .75, cu: br * .88, hu: br * .9, nf: br * .75, nu: hr * .86 - br * .88, ty: .3, tp: .16, tr: .2, af: L + br * .7, bf: L + br * .8, df: -L + br * .9, ef: -L + br * .9, ds: br * .9, es: br * .9, qb: 0, qp: 0, qc: .3, oeil: 0 });
    if (nom === 'etire') S({ cu: br * .95, hu: H + 2.5, nf: br * .6, nu: br * .5 + hr * .3, tp: .4, af: L + br * 1.7, bf: L + br * 1.7, qb: 1.4, qp: .05, oeil: 0 });
    if (nom === 'dos') S({ cu: br, hu: br, nu: br * .3, nf: br * .9 + hr * .2, af: L + 1, bf: L - 1, au: -3.5, bu: -2, df: -L - 1, ef: -L + 2, du: -3, eu: -4, qb: .2, qc: .1 });
    return P;
  }

  /* ---------- Dessin d'un animal ---------- */
  function dessiner(c, x, y, ech, v, P, cap, t, ex = {}) {
    const e = ESPECES[v.espece] || ESPECES.chat, { br, hr } = e;
    let coul = v.pelage, sec = v.second, contour = '#ffffff';
    if (v.effet === 'arcenciel') { coul = hsl((t * 60) % 360, .85, .7); sec = hsl((t * 60 + 70) % 360, .9, .88); }
    if (v.effet === 'neon') contour = v.second;
    const sombre = lum(coul) < .28, motif = v.motif;
    const ombre = sombre ? mix(coul, '#000000', .35) : mix(coul, '#55204a', .17);
    const bord = sombre ? mix(coul, '#ffffff', .2) : mix(coul, '#3a1230', .3);
    const pts = motif === 'siamois', patte = pts || motif === 'smoking' ? sec : coul;
    const cQueue = pts && e.queue.t !== 'touffe' ? (v.espece === 'panda' ? coul : sec) : coul;
    const cOreille = pts ? sec : coul;

    const sol = new Repere([0, 0, 0], [cos(cap), sin(cap), 0], [-sin(cap), cos(cap), 0], [0, 0, 1]);
    const piv = sol.p(0, 0, br), tr = sol.tourne(piv, 0, 0, P.roulis);
    const R = new Repere(add(piv, tr.U, -br, tr.U, 0, [0, 0, 1], P.saut), tr.F, tr.S, tr.U);
    const poitrail = R.p(P.cf, 0, P.cu), hanche = R.p(P.hf, 0, P.hu);
    const T = R.tourne(R.p(P.cf + P.nf, 0, P.cu + P.nu), P.ty, P.tp, P.tr);
    const pieces = [];
    const cap2 = (a, ra, b, rb, col, o = {}) => {
      const A = ecran(a), B = ecran(b);
      pieces.push({ z: o.za != null ? o.za : (vue(a) + vue(b)) / 2 + (o.z || 0), trace: () => capsule(c, A, ra, B, rb), col, bord: o.bord, ombre: o.ombre, apres: o.apres });
    };
    const boule = (a, r, col, o) => cap2(a, r, a, r, col, o);
    const disque = (o, N, r, col, op = {}) => {
      const A = norm(cross(N, abs(N[2]) > .9 ? [1, 0, 0] : [0, 0, 1])), B = cross(N, A);
      pieces.push({ z: vue(o) + (op.z || 0), col, bord: op.bord, trace: () => { c.beginPath(); for (let i = 0; i <= 24; i++) { const q = ecran(add(o, A, cos(i / 24 * TAU) * r, B, sin(i / 24 * TAU) * r, N, 0)); c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); } c.closePath(); } });
    };

    /* Corps */
    const axe = norm(comb(poitrail, 1, hanche, -1)), haut = norm(cross(axe, R.S).map(q => q)), dos = vue(haut) * 0 + (haut[0] * R.U[0] + haut[1] * R.U[1] + haut[2] * R.U[2]) < 0 ? haut.map(q => -q) : haut;
    const autour = (k, a) => { const n = norm(comb(dos, cos(a), R.S, sin(a))), o = lerp3(hanche, poitrail, k); return [add(o, n, br * .98, n, 0, n, 0), n]; };
    cap2(hanche, br * 1.04, poitrail, br * .96, coul, { ombre, bord, apres() {
      if (motif === 'ventre' || motif === 'smoking' || motif === 'masque') tache(c, poitrail, br * .96, norm(add([0, 0, 0], R.F, .85, R.S, 0, R.U, -.25)), .85, .95, sec);
      if (v.espece === 'panda') { tache(c, poitrail, br * .96, dos, 1.25, .8, sec, R.F); }
      if (motif === 'tigre') for (const k of [-.15, .15, .45, .75]) for (const sg of [-1, 1]) trait(c, [0, .2, .4, .6, .8, 1].map(i => autour(k, sg * (.12 + i * 1.05))), 1.7, sec);
      if (motif === 'taches') for (const [k, a, r] of [[-.1, .5, .3], [.2, -.6, .26], [.35, .9, .32], [.55, -.1, .28], [.7, -1.1, .3], [.85, .6, .24], [.1, -1.4, .3], [.6, 1.6, .28], [0, 1.4, .22], [.95, -.5, .2]]) tache(c, lerp3(hanche, poitrail, k), br, autour(k, a)[1], r, r * .85, sec);
      if (motif === 'calico') { tache(c, hanche, br * 1.04, autour(0, .7)[1], .85, .7, sec); tache(c, poitrail, br * .96, autour(1, -.8)[1], .7, .8, '#2d262b'); tache(c, lerp3(hanche, poitrail, .5), br, autour(.5, -1.3)[1], .5, .45, sec); }
      if (v.effet === 'galaxie') for (let i = 0; i < 12; i++) { const n = autour((i * .37) % 1, (i * 1.9) % 3.6 - 1.8); tache(c, lerp3(hanche, poitrail, (i * .37) % 1), br, n[1], .07 + .05 * abs(sin(t * 2 + i)), .07 + .05 * abs(sin(t * 2 + i)), i % 3 ? '#ffffff' : '#ffe27a'); }
    } });

    /* Pattes */
    const rl = e.leg < 4 ? 2.3 : 2.5;
    for (const [n, sg, av] of [['a', 1, 1], ['b', -1, 1], ['d', 1, 0], ['e', -1, 0]]) {
      const S = sg * P[n + 's'], ep = av ? R.p(P.cf, S * .95, P.cu - br * .25) : R.p(P.hf, S * .95, P.hu - br * .25);
      const pied = R.p(P[n + 'f'] + .7, S, P[n + 'u'] + rl);
      const loin = vue(R.S) * sg < -.1;
      const teinte = pts ? sec : coul;
      if (!av && P.hu < e.leg + br * .3) boule(R.p(P.hf + br * .25, S * .8, P.hu - br * .2), br * .66, coul, { bord, z: loin ? -2 : 1 });
      cap2(ep, rl + .5, pied, rl, loin ? mix(teinte, ombre, .5) : teinte, { bord });
      boule(R.p(P[n + 'f'] + 1.5, S, P[n + 'u'] + rl), rl + .35, patte, { z: .6 });
    }

    /* Queue */
    const q = e.queue, base = R.p(P.hf - br * .85, 0, P.hu + br * .2);
    if (q.t === 'pompon') boule(base, q.r, v.espece === 'lapin' ? mix(coul, '#ffffff', .7) : cQueue, { bord });
    else {
      let p = base, az = 0, el = P.qb;
      for (let i = 0; i < q.n; i++) {
        const k = i / (q.n - 1), k2 = (i + 1) / (q.n - 1);
        if (q.t === 'tirebouchon') { az = i * 1.15; el = .3; }
        else { az = P.qc * i + sin(t * (ex.remue || 2.2) - i * .55) * .32 * (.3 + k) * (P.oeil < .1 ? .25 : 1); el = P.qb + P.qp * i; }
        const n = add(p, R.F, -cos(el) * cos(az) * q.l, R.S, cos(el) * sin(az) * q.l, R.U, sin(el) * q.l);
        if (n[2] < q.r) n[2] = q.r;
        const ray = a => q.t === 'touffe' ? q.r * (.45 + .75 * sin(min(1, a) * 2.5)) : q.t === 'pinceau' ? (a > .85 ? q.r * 2.2 : q.r) : q.r * (1 - a * .25);
        let col = cQueue;
        if (q.t === 'touffe' && !pts && motif !== 'uni' && k > .68) col = sec;
        if ((v.espece === 'raton' || motif === 'tigre') && i % 2) col = sec;
        if (q.t === 'pinceau' && k > .8) col = sec;
        cap2(p, ray(k), n, ray(k2), col); p = n;
      }
    }

    /* Tête */
    const devant = vue(T.F), sH = (az, el) => { const d = T.d(az, el); return [add(T.o, d, hr, d, 0, d, 0), d]; };
    if (e.crin) for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; boule(T.p(-hr * .32, cos(a) * hr * .92, sin(a) * hr * .92), hr * .46, i % 2 ? sec : mix(sec, '#e8842c', .3)); }
    if (e.joues) for (const s of [-1, 1]) boule(T.p(hr * .35, s * hr * .62, -hr * .38), hr * .52, sec, { z: -.5 });
    const zo = vue(T.o) + (devant > -.2 ? 1 : 2.5), zi = devant > .1 ? zo + .3 : zo - .3, K = (e.oreilleK || 1) * hr, bat = (ex.bat || 0);
    for (const s of [-1, 1]) {
      const inter = pts ? mix(sec, v.rose, .35) : v.rose;
      if (e.oreilles === 'pointe') { const b = T.p(-hr * .05, s * hr * .56, hr * .62), h = T.p(-hr * (.08 + bat * .4), s * (hr * .56 + K * .24), hr * .62 + K * .82); cap2(b, K * .4, h, K * .07, cOreille, { bord, za: zo }); cap2(add(b, T.F, K * .2, T.U, K * .06, T.S, 0), K * .25, add(h, T.F, K * .08, T.U, -K * .17, T.S, 0), K * .03, inter, { za: zi }); }
      if (e.oreilles === 'ronde') { const b = T.p(-hr * .05, s * hr * (.6 + K / hr * .16), hr * (.6 + K / hr * .18)); boule(b, K * .36, cOreille, { bord, za: zo }); boule(add(b, T.F, K * .16, T.S, 0, T.U, -K * .02), K * .22, inter, { za: zi }); }
      if (e.oreilles === 'longue') { const b = T.p(-hr * .1, s * hr * .36, hr * .8), h = T.p(-hr * (.4 + bat * 1.1), s * hr * (.55 + bat * .2), hr * (2.05 - bat * .5)); cap2(b, hr * .2, h, hr * .22, cOreille, { bord, za: zo }); cap2(add(b, T.F, hr * .13, T.U, hr * .2, T.S, 0), hr * .09, add(h, T.F, hr * .13, T.U, -hr * .06, T.S, 0), hr * .11, inter, { za: zi }); }
      if (e.oreilles === 'tombante') cap2(T.p(-hr * .05, s * hr * .74, hr * .55), hr * .24, T.p(-hr * (.05 + bat * .5), s * hr * (1.06 + bat * .35), -hr * (.3 - bat * .6)), hr * .31, motif === 'taches' ? sec : mix(coul, '#2a1218', .28), { bord, z: 1.5 });
    }
    const humeur = ex.yeux || '', clin = clamp(P.oeil * (ex.clin == null ? 1 : ex.clin), 0, 1);
    boule(T.o, hr, coul, { ombre, bord, z: 2, apres() {
      if (motif === 'tigre') { for (const a of [-.3, 0, .3]) trait(c, [.62, .8, 1, 1.2].map(b => sH(a * (1.3 - b * .3), b)), 1.5, sec); for (const s of [-1, 1]) for (const b of [-.05, -.3]) trait(c, [1.1, 1.3, 1.5].map(a => sH(s * a, b)), 1.4, sec); }
      if (motif === 'calico') { tache(c, T.o, hr, T.d(.75, .75), .62, .6, sec); tache(c, T.o, hr, T.d(-.95, .8), .48, .5, '#2d262b'); }
      if (motif === 'taches') for (const [a, b, r] of [[.9, .7, .2], [-.5, .95, .16], [2.2, .5, .26], [-2, .3, .24], [3, .9, .2]]) tache(c, T.o, hr, T.d(a, b), r, r, sec);
      if (motif === 'masque') for (const s of [-1, 1]) { tache(c, T.o, hr, T.d(s * .55, -.42), .62, .5, sec); if (v.espece === 'husky') tache(c, T.o, hr, T.d(s * .36, .42), .2, .2, sec); }
      if (motif === 'smoking') tache(c, T.o, hr, T.d(0, -.5), .52, .5, sec);
      if (motif === 'ventre') tache(c, T.o, hr, T.d(0, -.55), .72, .45, sec);
      if (pts) { if (v.espece === 'panda' || v.espece === 'raton') for (const s of [-1, 1]) tache(c, T.o, hr, T.d(s * .5, .02), v.espece === 'raton' ? .44 : .33, .3, sec); else tache(c, T.o, hr, T.d(0, -.12), .72, .62, mix(coul, sec, .85)); }
      if (v.effet === 'galaxie') for (let i = 0; i < 7; i++) tache(c, T.o, hr, T.d(i * 2.4, .55 + (i % 3) * .3), .07, .07, '#ffffff');
      const noir = '#17131a', clairOeil = lum(v.yeux) > .22, creux = pts && (v.espece === 'panda' || v.espece === 'raton');
      for (const s of [-1, 1]) {
        const az = s * .47, el = .06, r = e.oeil, enc = sombre || pts || v.espece === 'raton' ? mix(v.yeux, '#ffffff', clairOeil ? 0 : .8) : noir;
        if (humeur === 'etourdi') { trait(c, [sH(az - .15, el + .17), sH(az + .15, el - .17)], 1.3, enc); trait(c, [sH(az + .15, el + .17), sH(az - .15, el - .17)], 1.3, enc); continue; }
        if (humeur === 'content' || clin < .15) { const g = humeur === 'content' ? 1 : -1; trait(c, [-1, -.6, -.2, .2, .6, 1].map(i => sH(az + i * r * .85, el - .03 + g * (.12 - i * i * .16))), 1.2, enc); continue; }
        if (creux) tache(c, T.o, hr, T.d(az, el), r * 1.12, r * 1.2 * clin, '#ffffff');
        if (clairOeil) { tache(c, T.o, hr, T.d(az, el), r * 1.1, r * 1.16 * clin, sombre ? v.yeux : noir); tache(c, T.o, hr, T.d(az, el), r * .94, r * clin, v.yeux); tache(c, T.o, hr, T.d(az, el), r * (humeur === 'chasse' ? .8 : .52), r * .82 * clin, noir); }
        else tache(c, T.o, hr, T.d(az, el), r * .88, r * 1.05 * clin, v.yeux);
        if (clin > .5) tache(c, T.o, hr, T.d(az - .07, el + .09), r * .28, r * .28, '#ffffff');
      }
      if (!sombre && !pts) for (const s of [-1, 1]) { c.globalAlpha *= .45; tache(c, T.o, hr, T.d(s * .86, -.24), .15, .1, v.rose); c.globalAlpha /= .45; }
    } });
    const rm = hr * e.museau, M = T.p(hr * e.mf, 0, -hr * .3);
    const cMus = e.groin ? v.rose : ['masque', 'smoking', 'ventre'].includes(motif) ? sec : pts ? (v.espece === 'chat' ? sec : '#fbf7f0') : v.espece === 'lion' ? '#fbe6bd' : motif === 'tigre' ? mix(coul, '#ffffff', .72) : v.espece === 'capybara' ? sec : mix(coul, '#ffffff', sombre ? .05 : .4);
    const sM = (az, el) => { const d = T.d(az, el); return [add(M, d, rm, d, 0, d, 0), d]; };
    boule(M, rm, cMus, { z: 2.5 + devant * hr * .7, apres() {
      const nez = ['chat', 'lapin', 'hamster', 'souris'].includes(v.espece) && !pts ? v.rose : '#2b1c22';
      if (e.groin) { for (const s of [-1, 1]) tache(c, M, rm, T.d(s * .34, .12), .16, .26, '#8d3a4c'); }
      else {
        tache(c, M, rm, T.d(0, .5), e.museau > .42 ? .5 : .46, .32, nez);
        const cb = lum(cMus) < .3 ? '#8b7f8f' : '#3a2027';
        if (ex.bouche) tache(c, M, rm, T.d(0, -.38), .5, .5 * ex.bouche, '#8d1f3a');
        else for (const s of [-1, 1]) trait(c, [sM(0, .2), sM(0, -.1), sM(s * .32, -.32), sM(s * .62, -.16)], .75, cb);
      }
    } });
    if (e.moustaches) pieces.push({ z: vue(T.o) + 3 + devant * hr, libre() {
      if (devant < -.15) return;
      for (const s of [-1, 1]) for (const b of [-.08, .1]) trait(c, [[T.p(hr * .85, s * hr * .42, -hr * .32)], [T.p(hr * .72, s * hr * 1.28, -hr * .3 + b * hr)]], .55, sombre ? '#a49bab' : mix(coul, '#3a1230', .55));
    } });

    accessoire(v, { c, T, R, hr, br, cap2, boule, disque, pieces, sH, poitrail, hanche, P, t, dos });

    /* Peinture : ombre au sol, contour autocollant, puis pièces de l'arrière vers l'avant */
    c.save(); c.translate(x, y); c.scale(ech, ech);
    c.fillStyle = 'rgba(25,10,40,.17)'; c.beginPath();
    { const f = 1 / (1 + P.saut * .04), m = ecran(sol.p((P.cf + P.hf) / 2 + 1, 0, 0)), lg = (e.L + br) * f; c.ellipse(m[0], m[1] + 1, hypot(cos(cap) * lg, sin(cap) * br * 1.05), hypot(sin(cap) * lg, cos(cap) * br * 1.05) * SE + 2, 0, 0, TAU); c.fill(); }
    if (v.effet === 'fantome') c.globalAlpha *= .62 + .1 * sin(t * 3);
    c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = contour; c.lineWidth = v.effet === 'neon' ? 1.9 : 2.8;
    if (v.effet === 'neon') { c.shadowColor = v.second; c.shadowBlur = 14 * ech; }
    for (const p of pieces) if (p.trace) { p.trace(); c.stroke(); }
    c.shadowBlur = 0; c.shadowColor = 'transparent';
    pieces.sort((a, b) => a.z - b.z);
    for (const p of pieces) {
      if (p.libre) { p.libre(); continue; }
      p.trace();
      if (p.bord) { c.strokeStyle = p.bord; c.lineWidth = .9; c.stroke(); }
      if (p.ombre) { c.fillStyle = p.ombre; c.fill(); c.save(); c.clip(); c.translate(-.5, -1.7); p.trace(); c.fillStyle = p.col; c.fill(); c.translate(.5, 1.7); if (p.apres) p.apres(); c.restore(); }
      else { c.fillStyle = p.col; c.fill(); if (p.apres) p.apres(); }
    }
    c.restore();
    return { tete: [x + ecran(T.o)[0] * ech, y + ecran(T.o)[1] * ech], rayon: hr * ech };
  }

  function accessoire(v, g) {
    const { c, T, R, hr, br, cap2, boule, disque, pieces, sH, poitrail, P, t, dos } = g, col = v.couleurAcc, f = mix(col, '#1a0820', .28), or = '#f7c331';
    const cou = lerp3(poitrail, T.o, .45), N = norm(comb(T.o, 1, poitrail, -1));
    switch (v.accessoire) {
      case 'noeud': { const o = add(poitrail, R.F, br * 1.12, R.U, -br * .22, R.S, 0); for (const s of [-1, 1]) cap2(o, .8, add(o, R.S, s * 4, R.U, .3, R.F, 0), 2.3, col, { z: 14, bord: f }); boule(o, 1.6, f, { z: 15 }); break; }
      case 'collier': disque(add(poitrail, R.F, br * .2, R.U, br * .22, R.S, 0), N, br * 1.16, col, { z: 1, bord: f }); boule(add(poitrail, R.F, br * 1.2, R.U, -br * .3, R.S, 0), 2.3, or, { z: 14, bord: '#a8720c' }); break;
      case 'couronne': for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, a2 = a + TAU / 8, q = (A, ray, u) => T.p(cos(A) * hr * ray, sin(A) * hr * ray, hr * u); cap2(q(a, .5, .98), hr * .13, q(a2, .5, .98), hr * .13, or, { z: 5.5 }); if (i % 2) continue; cap2(q(a, .5, 1), hr * .17, q(a, .62, 1.42), hr * .05, or, { z: 5, bord: '#d99a16' }); boule(q(a, .63, 1.46), hr * .09, col, { z: 5.6 }); } break;
      case 'fete': cap2(T.p(0, 0, hr * 1.02), hr * .4, T.p(-hr * .1, 0, hr * 2), hr * .05, col, { z: 5, bord: f }); for (const [a, b] of [[.18, 1.15], [-.12, 1.42]]) boule(T.p(hr * .22, hr * a, hr * b), hr * .08, '#ffffff', { z: 7 }); boule(T.p(-hr * .1, 0, hr * 2.05), hr * .17, or, { z: 5 }); break;
      case 'sorcier': disque(T.p(-hr * .05, 0, hr * .88), T.U, hr * .98, f, { z: 4 }); cap2(T.p(-hr * .05, 0, hr * 1.02), hr * .5, T.p(-hr * .22, hr * .05, hr * 1.75), hr * .22, col, { z: 6, bord: f }); cap2(T.p(-hr * .22, hr * .05, hr * 1.75), hr * .22, T.p(-hr * .62, hr * .22, hr * 2.15), hr * .05, col, { z: 5.8 }); boule(T.p(hr * .42, 0, hr * 1.12), hr * .13, or, { z: 8 }); break;
      case 'noel': cap2(T.p(0, 0, hr * .95), hr * .58, T.p(-hr * .2, hr * .15, hr * 1.5), hr * .3, col, { z: 4, bord: f }); cap2(T.p(-hr * .2, hr * .15, hr * 1.5), hr * .3, T.p(-hr * .35, hr * .85, hr * 1.4), hr * .1, col, { z: 5 }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; boule(T.p(cos(a) * hr * .56, sin(a) * hr * .56, hr * .8), hr * .19, '#ffffff', { z: 5 }); } boule(T.p(-hr * .35, hr * .95, hr * 1.3), hr * .22, '#ffffff', { z: 7 }); break;
      case 'lunettes': pieces.push({ z: vue(T.o) + 2.2 + max(0, vue(T.F)) * 2, libre() { for (const s of [-1, 1]) { tache(c, T.o, hr * 1.04, T.d(s * .47, .06), .39, .3, '#17131a'); tache(c, T.o, hr * 1.04, T.d(s * .47 - .1, .15), .13, .05, '#8a93b8'); trait(c, [.8, 1.1, 1.4, 1.7].map(a => sH(s * a, .12)), 1.1, '#17131a'); } trait(c, [sH(-.14, .12), sH(.14, .12)], 1.3, '#17131a'); } }); break;
      case 'casque': { let p = null; for (let i = 0; i <= 8; i++) { const a = i / 8 * PI, q = T.p(0, cos(a) * hr * 1.08, sin(a) * hr * 1.12); if (p) cap2(p, 1, q, 1, f, { z: 6 }); p = q; } for (const s of [-1, 1]) cap2(T.p(0, s * hr * .98, -hr * .05), hr * .34, T.p(0, s * hr * 1.12, -hr * .05), hr * .3, col, { z: 5, bord: f }); break; }
      case 'fleur': { const o = T.p(hr * .25, hr * .42, hr * .92); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; boule(add(o, T.S, cos(a) * hr * .2, T.F, sin(a) * hr * .2, T.U, 0), hr * .15, col, { z: 6, bord: f }); } boule(add(o, T.U, hr * .08, T.U, 0, T.U, 0), hr * .13, '#fff2b8', { z: 7 }); break; }
      case 'cape': pieces.push({ z: vue(lerp3(poitrail, g.hanche, .5)) + 1.5 + max(0, vue(dos)) * 3, col, bord: f, trace() { const q = (k, s, u) => ecran(add(lerp3(poitrail, g.hanche, k), R.S, s, dos, u, dos, 0)), w = sin(t * 5) * 1.2, A = q(-.05, br * .6, br * .85), B = q(1.35, br * 1.25, br * .7 + w), C = q(1.35, -br * 1.25, br * .7 - w), D = q(-.05, -br * .6, br * .85), H = q(.6, 0, br * 1.25); c.beginPath(); c.moveTo(...A); c.quadraticCurveTo(...q(.6, br * 1.3, br * .8), ...B); c.quadraticCurveTo(...q(1.55, 0, br * 1.1), ...C); c.quadraticCurveTo(...q(.6, -br * 1.3, br * .8), ...D); c.quadraticCurveTo(...H, ...A); c.closePath(); } }); boule(add(cou, R.F, br * .8, R.U, -br * .1, R.S, 0), 1.5, or, { z: 5 }); break;
      case 'ailes': { const b = .55 + sin(t * 9) * .35 * (P.oeil < .1 ? .1 : 1); for (const s of [-1, 1]) for (const [l, a, r] of [[15, .5, 2.6], [12, .1, 2.4], [8.5, -.3, 2.1]]) { const o = add(lerp3(g.hanche, poitrail, .7), dos, br * .7, R.S, s * br * .35, dos, 0); cap2(o, 1.6, add(o, R.S, s * l * cos(b + a * .6) * 1.15, R.U, l * sin(b + a * .6), R.F, -l * .2), r, mix('#ffffff', col, .12), { z: vue(R.S) * s * 3, bord: mix(col, '#ffffff', .55) }); } break; }
      case 'aureole': { const o = T.p(0, 0, hr * (1.75 + .06 * sin(t * 3))); let p = null; for (let i = 0; i <= 16; i++) { const a = i / 16 * TAU, q = add(o, T.F, cos(a) * hr * .55, T.S, sin(a) * hr * .55, T.U, 0); if (p) cap2(p, .95, q, .95, or, { z: 5 }); p = q; } break; }
    }
  }

  /* ---------- Particules ---------- */
  function forme(c, k, r) {
    c.beginPath();
    if (k === 'etoile') { for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - PI / 2, q = i % 2 ? r * .45 : r; c.lineTo(cos(a) * q, sin(a) * q); } c.closePath(); c.fill(); }
    else if (k === 'coeur') { c.moveTo(0, r * .9); c.bezierCurveTo(-r * 1.5, -r * .1, -r * .7, -r * 1.15, 0, -r * .35); c.bezierCurveTo(r * .7, -r * 1.15, r * 1.5, -r * .1, 0, r * .9); c.fill(); }
    else if (k === 'bulle') { c.arc(0, 0, r, 0, TAU); c.lineWidth = r * .2; c.stroke(); c.beginPath(); c.arc(-r * .35, -r * .35, r * .2, 0, TAU); c.fill(); }
    else if (k === 'flocon') { c.lineWidth = r * .24; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { const a = i * PI / 3; c.moveTo(cos(a) * r, sin(a) * r); c.lineTo(-cos(a) * r, -sin(a) * r); } c.stroke(); }
    else if (k === 'petale') { c.ellipse(0, 0, r, r * .55, 0, 0, TAU); c.fill(); }
    else if (k === 'patte') { c.ellipse(0, r * .3, r * .62, r * .5, 0, 0, TAU); c.fill(); for (const a of [-.95, -.32, .32, .95]) { c.beginPath(); c.arc(sin(a) * r * .9, r * .2 - cos(a) * r * .85, r * .24, 0, TAU); c.fill(); } }
    else if (k === 'z') { c.lineWidth = r * .32; c.lineJoin = c.lineCap = 'round'; c.moveTo(-r * .5, -r * .6); c.lineTo(r * .5, -r * .6); c.lineTo(-r * .5, r * .6); c.lineTo(r * .5, r * .6); c.stroke(); }
    else { c.arc(0, 0, r, 0, TAU); c.fill(); }
  }
  const TR = {
    pattes: { k: 'patte', col: () => '#2b1836', a: .3, vie: 1.8, r: [4, 4.5], fixe: 1, pas: 24 },
    etoiles: { k: 'etoile', col: () => ['#ffc928', '#ffffff', '#ffe27a'][Math.random() * 3 | 0], a: 1, vie: .9, r: [3, 7], pas: 15 },
    coeurs: { k: 'coeur', col: () => ['#f2435f', '#ff8fa8', '#ffffff'][Math.random() * 3 | 0], a: 1, vie: 1.1, r: [4, 7], g: -60, pas: 20 },
    bulles: { k: 'bulle', col: () => '#ffffff', a: .95, vie: 1.5, r: [3, 9], g: -70, pas: 17 },
    neige: { k: 'flocon', col: () => '#ffffff', a: 1, vie: 1.6, r: [3, 6], g: 50, pas: 13 },
    petales: { k: 'petale', col: () => ['#ff9dbb', '#ffd0dd', '#f2708f'][Math.random() * 3 | 0], a: 1, vie: 1.5, r: [4, 6], g: 45, pas: 16 },
    flammes: { k: 'rond', col: () => ['#ff5a1f', '#ffb01f', '#ffe27a'][Math.random() * 3 | 0], a: .9, vie: .5, r: [4, 9], g: -160, pas: 7 },
    arcenciel: { k: 'ruban', pas: 5 },
  };

  /* ---------- Sons (synthétisés) ---------- */
  let ac = null;
  function son(genre, v) {
    try {
      ac = ac || new (root.AudioContext || root.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
      const t = ac.currentTime, g = ac.createGain(), o = ac.createOscillator(), f = ac.createBiquadFilter();
      const courbe = (p, pts) => pts.forEach(([d, x], i) => i ? p.linearRampToValueAtTime(x, t + d) : p.setValueAtTime(x, t + d));
      o.connect(f); f.connect(g); g.connect(ac.destination); f.type = 'bandpass'; f.Q.value = 2.2;
      let fin = .5;
      if (genre === 'patte') { o.type = 'sine'; f.type = 'lowpass'; f.frequency.value = 900; courbe(o.frequency, [[0, 330], [.09, 110]]); courbe(g.gain, [[0, .16], [.1, 0]]); fin = .12; }
      else if (genre === 'ronron') { o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 240; o.frequency.value = 27; courbe(g.gain, [[0, 0], [.3, .3], [.9, .1], [1.2, .3], [1.9, 0]]); fin = 2; }
      else {
        const e = v.espece, d = ESPECES[e];
        const aigu = { souris: 5, hamster: 4, lapin: 3.6, renard: 1.7, chat: 1, teckel: .75, chien: .5, husky: .7, cochon: .35, raton: .9 }[e] || .22;
        o.type = 'sawtooth';
        if (e === 'chien' || e === 'teckel' || e === 'cochon') { courbe(o.frequency, [[0, 520 * aigu], [.05, 760 * aigu], [.17, 300 * aigu]]); courbe(f.frequency, [[0, 700], [.06, 1300], [.17, 500]]); courbe(g.gain, [[0, 0], [.02, .3], [.18, 0]]); fin = .2; }
        else { const l = d.hr > 9.9 && aigu < .3 ? .8 : aigu > 2 ? .16 : .55; courbe(o.frequency, [[0, 480 * aigu], [l * .3, 720 * aigu], [l, 390 * aigu]]); courbe(f.frequency, [[0, 700 + 500 * aigu], [l * .4, 1500 + 700 * aigu], [l, 600 + 300 * aigu]]); courbe(g.gain, [[0, 0], [l * .15, .2], [l * .6, .16], [l, 0]]); fin = l; }
      }
      o.start(t); o.stop(t + fin + .02);
    } catch (_) { /* pas d'audio : on reste muet */ }
  }

  /* ---------- Un animal vivant ---------- */
  const DUREES = { patteG: .34, patteD: .34, bond: .6, ronron: 2.2, roulade: .95, frisson: .7, vertige: 3, cri: .95, etire: 1.1, tourne: 1.8 };
  class Animal {
    constructor(v, x, y) { this.v = v; this.x = x; this.y = y; this.vx = this.vy = 0; this.cap = 1.15; this.ph = 0; this.repos = 0; this.act = null; this.cur = pose(ESPECES[v.espece], 'debout'); this.clin = rnd(1, 4); this.pas = 0; this.t = rnd(0, 9); this.regard = 0; this.bat = 0; this.dort = false; }
    faire(nom, scene) {
      if (this.act && this.act.nom === 'vertige' && nom !== 'vertige') return;
      if (this.act && this.act.nom === nom && !nom.startsWith('patte')) return;
      this.act = { nom, t: 0 }; this.repos = 0; this.dort = false;
      if (nom.startsWith('patte')) scene.son('patte', this.v);
      if (nom === 'bond' || nom === 'cri') scene.son('cri', this.v);
      if (nom === 'ronron') scene.son('ronron', this.v);
      if (nom === 'cri') this.bulle = 1.1;
    }
    maj(dt, cible, arret, scene, colle) {
      this.t += dt; const e = ESPECES[this.v.espece], s = scene.ech, dx = cible.x - this.x, dy = cible.y - this.y, d = hypot(dx, dy);
      const px = this.x, py = this.y, bloque = this.act && ['vertige', 'roulade'].includes(this.act.nom);
      if (colle) { const k = 1 - Math.exp(-dt * 24); this.x += dx * k; this.y += dy * k; }
      else if (!bloque) {
        const vit = this.marche || d > arret * 1.35 ? clamp((d - arret) * 5, 0, 950) : 0; this.marche = d > arret + 3 && vit > 0;
        const k = 1 - Math.exp(-dt * 11); this.vx += ((d ? dx / d : 0) * vit - this.vx) * k; this.vy += ((d ? dy / d : 0) * vit - this.vy) * k;
        this.x += this.vx * dt; this.y += this.vy * dt;
      }
      const m = hypot(this.x - px, this.y - py), v = m / max(dt, .001); this.vit = v;
      const bouge = v > 14;
      if (bouge) { this.reveil = this.dort; this.dort = false; this.repos = 0; const a = atan2((this.y - py) / SE, this.x - px); this.cap += ecartAngle(this.cap, a) * (1 - Math.exp(-dt * 13)); this.ph += min(m / s / (e.leg + 2.5) * 1.5, 24 * dt); this.semer(m, scene); }
      else {
        const avant = this.repos; this.repos += dt;
        const face = cos(this.cap) >= 0 ? 1.05 : PI - 1.05; this.cap += ecartAngle(this.cap, face) * (1 - Math.exp(-dt * 5));
        if (avant < 9 && this.repos >= 9) this.dort = true;
      }
      if (this.reveil && !this.act) { this.reveil = false; }
      const nom = bouge ? 'debout' : this.dort ? 'dodo' : this.repos > 5 ? 'couche' : this.repos > .7 ? 'assis' : 'debout';
      let but = pose(e, nom), a = this.act, p = a ? a.t / DUREES[a.nom] : 0;
      if (a) { if (['ronron', 'cri', 'frisson'].includes(a.nom) && !bouge) but = pose(e, 'assis'); if (a.nom === 'etire') but = pose(e, 'etire'); if (a.nom === 'roulade' || (a.nom === 'vertige' && p > .38)) but = pose(e, 'dos'); if (a.nom === 'tourne') but = pose(e, 'debout'); }
      const k = 1 - Math.exp(-dt * (bouge ? 16 : 8)); for (const q in but) this.cur[q] += (but[q] - this.cur[q]) * k;
      // regard vers la souris, avec limites
      const vers = d > 12 ? ecartAngle(this.cap, atan2(dy / SE, dx)) : 1.35 - this.cap + (cos(this.cap) < 0 ? .45 : 0);
      this.regard += ((this.dort || bloque ? 0 : clamp(vers, -.95, .95)) - this.regard) * (1 - Math.exp(-dt * 7));
      this.bat += (clamp(v / 700, 0, .8) - this.bat) * (1 - Math.exp(-dt * 8));
      this.clin -= dt; if (this.clin < -.14) this.clin = rnd(1.5, 5);
      if (this.bulle) this.bulle = max(0, this.bulle - dt);
      if (this.dort) { this.zz = (this.zz || 0) - dt; if (this.zz < 0) { this.zz = 1.1; const h = this.tete || [this.x, this.y]; scene.semer({ k: 'z', col: '#2b1836', x: h[0] + 12 * s, y: h[1] - 14 * s, vx: 9, vy: -20, r: 3 * s, vie: 1.8, a: .8, croit: 1 }); } }
      if (a) {
        a.t += dt; const h = this.tete || [this.x, this.y];
        if (a.nom === 'ronron') { a.n = (a.n || 0) - dt; if (a.n < 0) { a.n = .28; scene.semer({ k: 'coeur', col: '#f2435f', x: h[0] + rnd(-14, 14) * s, y: h[1] - 9 * s, vx: rnd(-14, 14), vy: -42, r: rnd(2, 3.4) * s, vie: 1, a: 1 }); } }
        if (a.t > DUREES[a.nom]) this.act = a.suite ? { nom: a.suite, t: 0 } : null;
      }
    }
    semer(m, scene) {
      const q = TR[scene.o.trainee]; if (!q) return; this.pas += m; if (this.pas < q.pas) return; this.pas = 0;
      if (q.k === 'ruban') { scene.semer({ k: 'ruban', x: this.x, y: this.y - 7 * scene.ech, x0: this.rx, y0: this.ry, vie: .7, a: .9, r: 0 }); this.rx = this.x; this.ry = this.y - 7 * scene.ech; return; }
      const cote = this.cote = -(this.cote || 1), s = clamp(scene.ech / 1.9, .6, 2);
      scene.semer({ k: q.k, col: q.col(), x: this.x + (q.fixe ? -sin(this.cap) * 5 * cote * s : rnd(-9, 9) * s), y: this.y + (q.fixe ? cos(this.cap) * 3 * cote * s : rnd(-20, 0) * s), vx: q.fixe ? 0 : rnd(-22, 22), vy: q.fixe ? 0 : rnd(-22, 10), g: q.g, r: rnd(...q.r) * s, vie: q.vie, a: q.a, rot: q.fixe ? atan2(sin(this.cap) * SE, cos(this.cap)) + PI / 2 : rnd(0, TAU), vr: q.fixe || q.k === 'coeur' ? 0 : rnd(-3, 3), droit: q.k === 'coeur' });
    }
    dessin(c, scene) {
      const e = ESPECES[this.v.espece], P = { ...this.cur }, t = this.t, a = this.act, p = a ? clamp(a.t / DUREES[a.nom], 0, 1) : 0, { br, L, leg } = e;
      let cap = this.cap, x = this.x; const ex = { bat: this.bat, clin: this.clin < 0 ? .05 : 1, remue: this.vit > 60 ? 9 : 2.2 };
      P.ty += this.regard; const souffle = sin(t * (this.dort ? 1.8 : 3)) * .35; P.cu += souffle; P.hu += souffle * .6;
      const am = clamp(this.vit / 170, 0, 1);
      if (am > .05) {
        const g = clamp((this.vit - 330) / 250, 0, 1), foulee = (leg * .55 + 2) * (1 + g * .5) * am, f = this.ph;
        for (const [n, off] of [['a', 0], ['b', PI - g * 2.6], ['d', PI + g * .2], ['e', g * 3.6]]) { P[n + 'f'] += sin(f + off) * foulee; P[n + 'u'] += max(0, cos(f + off)) * (2.4 + g * 1.5) * am; }
        P.cu += sin(f * 2) * .7 * am * (1 - g) + sin(f) * 2 * g; P.hu += -sin(f * 2) * .5 * am * (1 - g) - sin(f) * 2 * g; P.saut += (e.saute ? 5 : 2) * max(0, sin(f)) * am * (e.saute ? 1 : g); P.qb -= .35 * g;
      }
      if (a) switch (a.nom) {
        case 'patteG': case 'patteD': { const n = a.nom === 'patteG' ? 'a' : 'b', b = bosse(p); P[n + 'f'] = P[n + 'f'] * (1 - b) + (P.cf + br * 1.9) * b; P[n + 'u'] += (P.cu - 1) * b; P[n + 's'] *= 1 - b * .6; P.cf += b * 1.5; P.tr += (n === 'a' ? -1 : 1) * .16 * b; ex.yeux = 'chasse'; break; }
        case 'bond': { const b = bosse(p); P.saut += 11 * b; P.cu += 5 * b; for (const n of 'ab') { P[n + 'f'] += br * 1.1 * b; P[n + 'u'] += (P.cu * .85) * b; } P.df -= 3 * b; P.ef -= 3 * b; ex.yeux = 'chasse'; ex.bouche = b; break; }
        case 'ronron': P.tr += sin(t * 5) * .16; ex.yeux = 'content'; break;
        case 'roulade': P.roulis = ease(p) * TAU; ex.yeux = 'content'; break;
        case 'frisson': x += sin(t * 65) * 1.6 * scene.ech * (1 - p); P.tr += sin(t * 50) * .2 * (1 - p); ex.bat = .5 * (1 - p); ex.yeux = 'content'; break;
        case 'vertige': if (p < .38) { cap += ease(p / .38) * TAU * 3; P.saut += 3 * bosse(p / .38); } else { const b = p > .85 ? 1 - (p - .85) / .15 : min(1, (p - .38) / .1); P.roulis = b * 2.5; } ex.yeux = 'etourdi'; break;
        case 'cri': ex.bouche = bosse(p * 1.1); P.tp += .3 * bosse(p); break;
        case 'tourne': cap += ease(p) * TAU * 2; { const f = p * 40; for (const [n, o] of [['a', 0], ['b', PI], ['d', PI], ['e', 0]]) { P[n + 'f'] += sin(f + o) * 4; P[n + 'u'] += max(0, cos(f + o)) * 2.5; } } P.ty = 1; P.qc = -.22; break;
      }
      const r = dessiner(c, x, this.y, scene.ech, this.v, P, cap, t, ex); this.tete = r.tete;
      if (a && a.nom === 'vertige' && p > .35) { c.fillStyle = '#ffc928'; for (let i = 0; i < 4; i++) { const q = t * 5 + i * TAU / 4; c.save(); c.translate(r.tete[0] + cos(q) * r.rayon * 1.3, r.tete[1] - r.rayon * 1.15 + sin(q) * r.rayon * .35); forme(c, 'etoile', 3 * scene.ech); c.restore(); } }
      if (this.bulle > 0) {
        const txt = e.cri + ' !', T = clamp(scene.ech * 8, 12, 26), k = min(1, this.bulle * 6, (1.1 - this.bulle) * 9 + .2); c.save(); c.font = `800 ${T}px ui-rounded, "SF Pro Rounded", system-ui, sans-serif`;
        const l = c.measureText(txt).width + T * 1.3, H = T * 1.9; c.translate(clamp(r.tete[0] + r.rayon * .8, 4, max(4, scene.w - l)), max(H + 12, r.tete[1] - r.rayon * 1.9)); c.scale(k, k);
        c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(0, -H, l, H, H / 2); c.fill(); c.beginPath(); c.moveTo(T * .7, -4); c.lineTo(-T * .1, T * .55); c.lineTo(T * 1.7, -3); c.fill();
        c.fillStyle = '#2b1836'; c.textBaseline = 'middle'; c.fillText(txt, T * .65, -H / 2 + 1); c.restore();
      }
    }
  }

  /* ---------- Scène : souris, bande, pelote ---------- */
  const DEFAUT = { variante: null, taille: 1, mode: 'suit', trainee: 'aucune', bande: 1, son: false, pelote: false, point: false };
  class Scene {
    constructor(canvas, o) { this.cv = canvas; this.c = canvas.getContext('2d'); this.part = []; this.rubans = []; this.histo = []; this.animaux = []; this.o = { ...DEFAUT }; this.taille(); this.m = { x: this.w * .5, y: this.h * .55 }; this.regler(o || {}); this.pel = { x: this.w * .68, y: this.h * .7, vx: 0, vy: 0, a: 0, fil: [] }; this.boucle = this.boucle.bind(this); this.avant = performance.now(); requestAnimationFrame(this.boucle); }
    get ech() { return 1.9 * this.o.taille; }
    taille() { const r = this.cv.getBoundingClientRect(), d = min(root.devicePixelRatio || 1, 2); this.w = r.width; this.h = r.height; this.cv.width = r.width * d; this.cv.height = r.height * d; this.d = d; for (const q of [this.m, this.pel, ...this.animaux]) if (q) { q.x = clamp(q.x, 20, max(20, this.w - 20)); q.y = clamp(q.y, 40, max(40, this.h - 70)); } }
    regler(o) {
      Object.assign(this.o, o); const v = this.o.variante || VARIANTES[0], n = clamp(this.o.bande | 0, 1, 6);
      for (let i = 0; i < n; i++) {
        const w = i ? VARIANTES[(max(0, VARIANTES.findIndex(q => q.id === v.id)) + i * 7) % VARIANTES.length] : v, a = this.animaux[i];
        if (!a) this.animaux.push(new Animal(w, this.m.x + i * 40, this.m.y + 30)); else { if (a.v.espece !== w.espece) a.cur = pose(ESPECES[w.espece], 'debout'); a.v = w; }
      }
      this.animaux.length = n;
    }
    son(g, v) { if (this.o.son) son(g, v); }
    semer(p) { p.v0 = p.vie; if (this.part.length < 400) this.part.push(p); }
    faire(n) { this.animaux.forEach((a, i) => setTimeout(() => a.faire(n, this), i * 90)); }
    souris(x, y) {
      const t = performance.now(), dx = x - this.m.x; this.bouge = t; this.m.x = x; this.m.y = y;
      if (abs(dx) > 3) { const s = Math.sign(dx); if (s !== this.sens) { this.sens = s; this.histo.push(t); } }
      this.histo = this.histo.filter(q => t - q < 900);
      if (this.histo.length >= 9) { this.faire('vertige'); this.histo = []; clearTimeout(this.fr); } else if (this.histo.length === 5) { clearTimeout(this.fr); this.fr = setTimeout(() => { if (this.histo.length < 9) this.faire('frisson'); }, 350); }
      if (this.tenue) { this.pel.vx = (x - this.pel.x) * 14; this.pel.vy = (y - this.pel.y) * 14; }
    }
    clic(b) { if (b === 2) this.faire('bond'); else if (b === 1) this.faire('ronron'); else { this.g = !this.g; this.faire(this.g ? 'patteG' : 'patteD'); } }
    molette() { this.faire('roulade'); }
    prendre(x, y) { return this.tenue = this.o.pelote && hypot(x - this.pel.x, y - this.pel.y + 8) < 32 * max(.8, this.o.taille); }
    lacher() { this.tenue = false; }
    boucle(t) {
      requestAnimationFrame(this.boucle);
      if (this.pause) { this.avant = t; return; }
      if (this.animaux.every(a => a.dort) && !this.tenue && t - (this.bouge || 0) > 300 && t - this.avant < 60) return; // au repos : ~15 images/s
      const dt = min(.05, (t - this.avant) / 1000); this.avant = t;
      const { c } = this; c.setTransform(this.d, 0, 0, this.d, 0, 0); c.clearRect(0, 0, this.w, this.h);
      let but = this.m, s = this.ech, bord = 16 * s;
      this.animaux.forEach((a, i) => {
        const col = this.o.mode === 'curseur' && !i, q = i ? but : { x: clamp(but.x, bord * .6, this.w - bord * .6), y: clamp(but.y + (col ? 14 * s : 0), bord * 1.4, this.h - 4) };
        a.maj(dt, q, i ? 24 * s : 21 * s, this, col); but = a;
      });
      if (this.o.pelote) this.pelote(dt, c);
      for (const p of this.part) if (p.k === 'ruban' || p.k === 'patte') this.particule(p, dt, c);
      [...this.animaux].sort((a, b) => a.y - b.y).forEach(a => a.dessin(c, this));
      for (const p of this.part) if (p.k !== 'ruban' && p.k !== 'patte') this.particule(p, dt, c);
      this.part = this.part.filter(p => p.vie > 0);
      if (this.o.point && !this.horsChamp) { c.beginPath(); c.arc(this.m.x, this.m.y, 5, 0, TAU); c.fillStyle = '#2b1836'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#ffffff'; c.stroke(); }
    }
    particule(p, dt, c) {
      p.vie -= dt; const k = clamp(p.vie / p.v0, 0, 1);
      if (p.k === 'ruban') { if (p.x0 == null || hypot(p.x - p.x0, p.y - p.y0) > 120) return; c.lineCap = 'round'; const l = 2.1 * this.ech; ['#f2435f', '#ff9a2e', '#ffd84a', '#58c26a', '#4a9ff0', '#9a62e8'].forEach((q, i) => { c.globalAlpha = k; c.strokeStyle = q; c.lineWidth = l + 1; c.beginPath(); c.moveTo(p.x0, p.y0 + (i - 2.5) * l); c.lineTo(p.x, p.y + (i - 2.5) * l); c.stroke(); }); c.globalAlpha = 1; return; }
      p.vy = (p.vy || 0) + (p.g || 0) * dt; p.x += (p.vx || 0) * dt; p.y += p.vy * dt; p.rot = (p.rot || 0) + (p.vr || 0) * dt;
      c.save(); c.translate(p.x, p.y); if (!p.droit) c.rotate(p.rot); c.globalAlpha = p.a * min(1, k * 2); c.fillStyle = c.strokeStyle = p.col; forme(c, p.k, p.r * (p.croit ? 1.4 - k * .6 : p.k === 'patte' ? 1 : .4 + .6 * k)); c.restore();
    }
    pelote(dt, c) {
      const p = this.pel, r = 13 * max(.8, this.o.taille), f = Math.exp(-dt * 1.7);
      if (this.tenue) { p.vx = (this.m.x - p.x) * 14; p.vy = (this.m.y - p.y) * 14; } else {
        p.vx *= f; p.vy *= f;
        for (const a of this.animaux) { const dx = p.x - a.x, dy = p.y - a.y, d = hypot(dx, dy); if (d < r + 9 * this.ech && a.vit > 40) { const k = clamp(a.vit * 1.1, 160, 700); p.vx = dx / (d || 1) * k; p.vy = dy / (d || 1) * k; if (!a.act) a.faire('patteG', this); } }
      }
      const px = p.x, py = p.y; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x < r || p.x > this.w - r) { p.vx *= -.7; p.x = clamp(p.x, r, this.w - r); } if (p.y < r * 2 || p.y > this.h - r) { p.vy *= -.7; p.y = clamp(p.y, r * 2, this.h - r); }
      p.a += (p.x - px) / r + (p.y - py) / r * .5;
      if (!p.fil.length) for (let i = 0; i < 16; i++) p.fil.push([p.x + i * 5, p.y + sin(i * .7) * 4]);
      p.fil[0] = [p.x, p.y + r * .6]; for (let i = 1; i < p.fil.length; i++) { const A = p.fil[i - 1], B = p.fil[i], d = hypot(B[0] - A[0], B[1] - A[1]); if (d > 6) { B[0] = A[0] + (B[0] - A[0]) / d * 6; B[1] = A[1] + (B[1] - A[1]) / d * 6; } }
      c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#e8432e'; c.lineWidth = r * .17; c.beginPath(); p.fil.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0], q[1])); c.stroke();
      c.fillStyle = 'rgba(25,10,40,.17)'; c.beginPath(); c.ellipse(p.x + 2, p.y + r * .85, r, r * .35, 0, 0, TAU); c.fill();
      c.save(); c.translate(p.x, p.y); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, r + 2.6, 0, TAU); c.fill(); c.fillStyle = '#e8432e'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.clip(); c.rotate(p.a); c.strokeStyle = '#a82418'; c.lineWidth = r * .1;
      for (let j = 0; j < 3; j++) { c.rotate(TAU / 3); for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(-r * 1.1, -r * .5, r * (.7 + i * .25), -.5, 1.1); c.stroke(); } } c.restore();
    }
  }

  function portrait(cv, v, nom = 'assis') {
    const d = min(root.devicePixelRatio || 1, 2), w = cv.clientWidth || 72, h = cv.clientHeight || 72; cv.width = w * d; cv.height = h * d; const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h);
    const e = ESPECES[v.espece], P = pose(e, nom), long = e.oreilles === 'longue' || ['sorcier', 'fete', 'aureole'].includes(v.accessoire); P.ty = .2; P.tp = .24;
    dessiner(c, w * .5, h * .86, h / (long ? 54 : 48), v, P, 1.0, 1, { clin: 1 });
  }

  // Code partageable d'un compagnon complet
  const coder = o => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  function decoder(s) {
    try {
      const b = JSON.parse(decodeURIComponent(escape(atob(s.replace(/^.*#/, '').trim().replace(/-/g, '+').replace(/_/g, '/'))))), r = {}, v = b.variante;
      if (v && Object.hasOwn(ESPECES, v.espece)) { // on ne garde que des valeurs connues
        const base = VARIANTES[0], n = { ...base }; for (const k of ['pelage', 'second', 'yeux', 'rose', 'couleurAcc']) if (/^#[0-9a-f]{6}$/i.test(v[k])) n[k] = v[k];
        n.espece = v.espece; n.nom = String(v.nom || '').slice(0, 24); n.id = String(v.id || 'perso').slice(0, 24);
        if (Object.hasOwn(MOTIFS, v.motif)) n.motif = v.motif; if (Object.hasOwn(EFFETS, v.effet)) n.effet = v.effet; if (Object.hasOwn(ACCESSOIRES, v.accessoire)) n.accessoire = v.accessoire; r.variante = n;
      }
      if (b.taille) r.taille = clamp(+b.taille || 1, .5, 2.5); if (b.mode === 'suit' || b.mode === 'curseur') r.mode = b.mode; if (Object.hasOwn(TRAINEES, b.trainee)) r.trainee = b.trainee; if (b.bande) r.bande = clamp(b.bande | 0, 1, 6); r.son = !!b.son; r.pelote = !!b.pelote;
      return r;
    } catch (_) { return null; }
  }

  // Pose un compagnon sur n'importe quelle page
  function lancer(o) {
    const cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483647'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv);
    const s = new Scene(cv, { ...o, pelote: false }); addEventListener('resize', () => s.taille());
    addEventListener('pointermove', e => s.souris(e.clientX, e.clientY), { passive: true }); addEventListener('mousedown', e => s.clic(e.button), { passive: true });
    addEventListener('dblclick', () => s.faire('cri')); return s;
  }

  root.Patapatte = { ESPECES, MOTIFS, EFFETS, ACCESSOIRES, TRAINEES, VARIANTES, Scene, portrait, lancer, coder, decoder };
  const moi = root.document && document.currentScript;
  if (moi && moi.dataset.compagnon) { const go = () => lancer(decoder(moi.dataset.compagnon) || {}); document.body ? go() : addEventListener('DOMContentLoaded', go); }
})(window);
