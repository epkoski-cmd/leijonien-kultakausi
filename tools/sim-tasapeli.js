// Päivän haasteen tasapelit: kuinka usein kaksi saman päivän pelaajaa päätyy täyteen tasapeliin
// (sama MM-sijoitus, voitot ja vahvuus yhden desimaalin tarkkuudella).
// Ajo: node tools/sim-tasapeli.js [päiviä, oletus 300]
// Haaste mallinnetaan kuten pelissä: päivän turnaukset (main/alt), vastustajien vireet päivästä ja
// kausi siemenestä päivä + kenttä. Pelaajatyypit: ahne (paras valinta), lähes ahne (paras 85 %, muuten toiseksi paras), hyvä (satunnainen kolmesta
// parhaasta), satunnainen (mikä tahansa sallittu). Kaikki käyttävät "Arvo uusi" -napin ahneen säännöllä.
const G = require('../game-core.js');
const DAYS = +process.argv[2] || 300;
const TWINS = [['mm94', 'og94'], ['og94', 'mm95'], ['mm94', 'mm95'], ['wc04', 'og06'], ['mm22', 'og22']];
const byName = new Map(G.PLAYERS.map((p) => [p.n, p]));
function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function dailyPlan(ds) {
  const rng = G.seededRng(hashStr('lkk-paiva-' + ds));
  const order = G.shuffle(rng, G.TOURNAMENTS.map((t) => t.id));
  const twin = (id, list) => TWINS.some((p) => p.includes(id) && p.some((o) => o !== id && list.includes(o)));
  const main = [];
  for (const id of order) if (main.length < 6 && !twin(id, main)) main.push(id);
  const alt = [];
  for (const id of order) if (alt.length < 6 && !main.includes(id) && !alt.includes(id)) alt.push(id);
  while (alt.length < 6) alt.push(order.find((id) => !main.includes(id)) || order[0]);
  return { main, alt };
}
const pool = (d) => G.TOURNAMENTS.find((t) => t.id === d).roster.map((n) => G.inTournament(byName.get(n), d)).filter(Boolean);
function options(p, lineup) {
  const opts = [];
  for (const sl of G.SLOTS) {
    if (lineup[sl.id]) continue;
    const pen = G.fitPenalty(p, sl.pos);
    if (pen !== null) opts.push({ sl, pen });
  }
  if (!opts.length) return [];
  const best = Math.min(...opts.map((o) => o.pen));
  return opts.filter((o) => o.pen === best);
}
function score(lineup) {
  const ev = G.evaluateTeam(lineup);
  const w = ev.rows.reduce((a, r) => a + r.slot.w, 0);
  return (w ? ev.base / w : 0) + ev.chemTotal;
}
const choose = { ahne: (c) => c[0], 'lähes ahne': (c, rng) => c[rng() < 0.85 || c.length < 2 ? 0 : 1], hyva: (c, rng) => c[Math.floor(rng() * Math.min(3, c.length))], satunnainen: (c, rng) => c[Math.floor(rng() * c.length)] };
function draft(plan, type, rng) {
  const lineup = {}, draws = [];
  let rerolls = 1;
  for (let i = 0; i < 6; i++) {
    const cands = (d) => {
      const out = [], taken = Object.values(lineup).map((p) => p.n);
      for (const p of pool(d)) {
        if (taken.includes(p.n)) continue;
        for (const o of options(p, lineup)) out.push({ p, sl: o.sl, v: score({ ...lineup, [o.sl.id]: p }) });
      }
      return out.sort((a, b) => b.v - a.v);
    };
    let draw = plan.main[i], c = cands(draw);
    if (rerolls && (!c.length || c[0].p.r - (G.fitPenalty(c[0].p, c[0].sl.pos) || 0) < 86)) {
      rerolls--; const c2 = cands(plan.alt[i]);
      if (c2.length) { draw = plan.alt[i]; c = c2; }
    }
    if (!c.length) return null;
    const b = choose[type](c, rng);
    draws.push(draw); lineup[b.sl.id] = b.p;
  }
  return { lineup, draws };
}
const MEDAL_RANK = { gold: 3, silver: 2, bronze: 1 };
const placeRank = (r) => r.medal ? 2 + MEDAL_RANK[r.medal] : r.games.length >= 22 ? 2 : r.games.length >= 20 ? 1 : 0;
function card(ds, d) {
  const ev = G.evaluateTeam(d.lineup);
  const skaters = ev.rows.filter((r) => r.slot.pos !== 'G').map((r) => ({ n: r.player.n, eff: r.eff, pos: r.slot.pos }));
  const gk = ev.rows.find((r) => r.slot.pos === 'G');
  const form = G.rollOppForm(G.seededRng(hashStr('lkk-vire-' + ds)));
  const rng = G.seededRng(hashStr(`lkk-kausi-${ds}-` + G.SLOTS.map((sl) => d.lineup[sl.id].n).join('|')));
  const depth = G.pickDepth(rng, Object.values(d.lineup), d.draws);
  const r = G.simulateSeason(ev.total, rng, skaters, { n: gk.player.n, eff: gk.eff }, depth, form);
  return { key: G.SLOTS.map((sl) => d.lineup[sl.id].n).join('|'), place: placeRank(r), W: r.W, t: Math.round(ev.total * 10) };
}
const rng = G.seededRng(20261209);
const MIX = [['ahne', 4], ['lähes ahne', 10], ['hyva', 10], ['satunnainen', 6]];
const pairs = {}; const add = (k, tie, same) => { const o = pairs[k] || (pairs[k] = { n: 0, tie: 0, same: 0, placeW: 0 }); o.n++; o.tie += tie.full; o.same += same; o.placeW += tie.pw; };
for (let day = 0; day < DAYS; day++) {
  const dt = new Date(Date.UTC(2027, 0, 1) + day * 864e5);
  const ds = dt.toISOString().slice(0, 10);
  const plan = dailyPlan(ds);
  const ppl = [];
  for (const [type, n] of MIX) for (let i = 0; i < n; i++) { const d = draft(plan, type, rng); if (d) ppl.push({ type, c: card(ds, d) }); }
  for (let i = 0; i < ppl.length; i++) for (let j = i + 1; j < ppl.length; j++) {
    const a = ppl[i].c, b = ppl[j].c;
    const pw = a.place === b.place && a.W === b.W;
    const k = [ppl[i].type, ppl[j].type].sort().join(' – ');
    add(k, { pw: +pw, full: +(pw && a.t === b.t) }, +(a.key === b.key));
    add('kaikki parit', { pw: +pw, full: +(pw && a.t === b.t) }, +(a.key === b.key));
  }
}
const pct = (x) => (100 * x).toFixed(1).padStart(6) + ' %';
console.log(`Päiviä ${DAYS}, pelaajia päivässä ${MIX.reduce((a, m) => a + m[1], 0)} (${MIX.map((m) => m[0] + ' ' + m[1]).join(', ')})\n`);
console.log('Pari'.padEnd(28) + 'sija+voitot   täysi tasapeli   sama kenttä');
for (const [k, o] of Object.entries(pairs).sort((a, b) => a[0] === 'kaikki parit' ? 1 : b[0] === 'kaikki parit' ? -1 : a[0].localeCompare(b[0])))
  console.log(k.padEnd(28) + pct(o.placeW / o.n).padStart(11) + pct(o.tie / o.n).padStart(17) + pct(o.same / o.n).padStart(14));

// Jatkoaika: kahdella samalla kentällä (ahne kenttä) jokainen kolmikkopari pelataan monta kertaa.
// Tarkistetaan, että vahvempi kolmikko voittaa useammin mutta ei aina, ja kuinka moni ratkeaa voittolaukauksilla.
{
  const combos = [];
  const SK = ['LW', 'C', 'RW', 'D1', 'D2'];
  for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) for (let k = j + 1; k < 5; k++) combos.push([SK[i], SK[j], SK[k]]);
  const bins = {}; let so = 0, games = 0, mins = 0, otGames = 0;
  for (let day = 0; day < Math.min(DAYS, 100); day++) {
    const ds = new Date(Date.UTC(2027, 0, 1) + day * 864e5).toISOString().slice(0, 10);
    const d = draft(dailyPlan(ds), 'ahne', rng);
    if (!d) continue;
    const team = (c) => ({ trio: c.map((id) => ({ n: d.lineup[id].n, r: d.lineup[id].r, pos: id.startsWith('D') ? 'D' : 'F' })), goalie: { n: d.lineup.G.n, r: d.lineup.G.r } });
    for (const ca of combos) for (const cb of combos) {
      const a = team(ca), b = team(cb);
      const diff = G.otPower(a) - G.otPower(b);
      for (let t = 0; t < 4; t++) {
        const r = G.simulateOvertime(rng, a, b);
        games++; if (r.how === 'so') so++; else { otGames++; mins += r.min; }
        if (diff === 0) continue;
        const k = Math.min(4, Math.floor(Math.abs(diff)));
        const o = bins[k] || (bins[k] = { n: 0, w: 0 });
        o.n++; o.w += (r.winner === 'a') === (diff > 0);
      }
    }
  }
  console.log(`\nJatkoaika: ${games} peliä, voittolaukauksilla ${pct(so / games)}, maali keskimäärin ${(mins / otGames).toFixed(1)} min kohdalla`);
  console.log('Vahvuusero (arviopisteitä)   vahvempi voittaa');
  for (const [k, o] of Object.entries(bins)) console.log(`${k === '4' ? '4+' : k + '–' + (+k + 1)}`.padEnd(29) + pct(o.w / o.n));
}
