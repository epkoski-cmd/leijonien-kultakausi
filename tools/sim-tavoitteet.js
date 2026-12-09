// Tavoitteiden simulointi: kuinka usein kukin tavoite täyttyy eri draft-tavoilla.
// Ajo: node tools/sim-tavoitteet.js [draftteja per strategia, oletus 2000]
// Draft jäljittelee peliä: kuusi kierrosta, joka kierroksella arvottu turnaus (tai aikakausi),
// yksi "Arvo uusi", pelaaja omalle tai parhaalle sallitulle paikalle. Lepovuoroa ja pakkaa ei mallinneta.
const G = require('../game-core.js');

const N = +process.argv[2] || 2000;
const rng = G.seededRng(20261130);
const pick = (a) => a[Math.floor(rng() * a.length)];
const TWINS = [['mm94', 'og94'], ['og94', 'mm95'], ['mm94', 'mm95'], ['wc04', 'og06'], ['mm22', 'og22']];
const byName = new Map(G.PLAYERS.map((p) => [p.n, p]));

function drawTour(drawn, exclude) {
  const ok = G.TOURNAMENTS.filter((t) => !drawn.includes(t.id) && t.id !== exclude &&
    !TWINS.some((p) => p.includes(t.id) && p.some((o) => o !== t.id && drawn.includes(o))));
  return pick(ok.length ? ok : G.TOURNAMENTS).id;
}
function drawEra(hist, exclude) {
  const keys = Object.keys(G.ERAS).filter((k) => k !== exclude);
  let k;
  do { k = pick(keys); } while (hist.length >= 2 && hist.slice(-2).every((e) => e === k) && keys.length > 1);
  return k;
}
const pool = (mode, draw) => mode === 'aika'
  ? G.PLAYERS.filter((p) => p.e.includes(draw))
  : G.TOURNAMENTS.find((t) => t.id === draw).roster.map((n) => G.inTournament(byName.get(n), draw)).filter(Boolean);

// Pelin tapaan pelaajan voi laittaa vain parhaan sovituksen paikoille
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
// Keskeneräisen kentän arvo: painotettu keskiarvo + kultasuonet
function score(lineup) {
  const ev = G.evaluateTeam(lineup);
  const w = ev.rows.reduce((a, r) => a + r.slot.w, 0);
  return { v: (w ? ev.base / w : 0) + ev.chemTotal, chem: ev.chem.length };
}

// Strategia: prefer(p, state) rajaa ehdokkaat (jos joku kelpaa), bonus lisää painoa
const STRATS = {
  ahne: {},
  'ahne, ei arvo uutta': { noReroll: true },
  aikakausi: { mode: 'aika' },
  'aikakausi, sukupolvi': { mode: 'aika', era: true },
  nuoret: { prefer: (p) => p.age != null && p.age < 26 },
  konkarit: { prefer: (p) => p.age != null && p.age >= 32 },
  'ei tähtiä': { prefer: (p) => !p.star },
  'ei Teemua': { prefer: (p) => p.n !== 'Teemu Selänne' },
  'ei virettä': { prefer: (p) => !p.vire && !p.starBonus },
  kultasuonet: { chemW: 3 },
};

function draft(st) {
  const mode = st.mode || 'turnaus';
  const lineup = {}, draws = [], eraHist = [];
  let rerolls = 1, rerolled = false, eraTarget = null;
  for (let round = 1; round <= 6; round++) {
    let draw = mode === 'aika' ? drawEra(eraHist) : drawTour(draws);
    const best = (d) => {
      let cands = [];
      const taken = Object.values(lineup).map((p) => p.n);
      for (const p of pool(mode, d)) {
        if (taken.includes(p.n)) continue;
        for (const o of options(p, lineup)) {
          const next = { ...lineup, [o.sl.id]: p };
          const s = score(next);
          cands.push({ p, sl: o.sl, v: s.v + (st.chemW || 0) * s.chem });
        }
      }
      if (st.prefer && cands.some((c) => st.prefer(c.p))) cands = cands.filter((c) => st.prefer(c.p));
      if (st.era && eraTarget && cands.some((c) => c.p.e.includes(eraTarget))) cands = cands.filter((c) => c.p.e.includes(eraTarget));
      cands.sort((a, b) => b.v - a.v);
      return cands[0];
    };
    let b = best(draw);
    // Arvo uusi, jos arvonnasta ei saa kelvollista pelaajaa tai paras jää heikoksi
    if (!st.noReroll && rerolls && (!b || b.p.r - (G.fitPenalty(b.p, b.sl.pos) || 0) < 86)) {
      rerolls--; rerolled = true;
      draw = mode === 'aika' ? drawEra(eraHist, draw) : drawTour(draws, draw);
      b = best(draw) || b;
    }
    if (!b) return null;
    draws.push(draw); if (mode === 'aika') eraHist.push(draw);
    if (st.era && !eraTarget) eraTarget = draw;
    lineup[b.sl.id] = b.p;
  }
  return { lineup, draws, mode, rerolled };
}

function season(d) {
  const ev = G.evaluateTeam(d.lineup);
  const skaters = ev.rows.filter((r) => r.slot.pos !== 'G').map((r) => ({ n: r.player.n, eff: r.eff, pos: r.slot.pos }));
  const gk = ev.rows.find((r) => r.slot.pos === 'G');
  const form = G.rollOppForm(rng);
  const depth = G.pickDepth(rng, Object.values(d.lineup), d.draws);
  const r = G.simulateSeason(ev.total, rng, skaters, { n: gk.player.n, eff: gk.eff }, depth, form);
  const ctx = { players: Object.values(d.lineup), ev, r, mode: d.mode, rerolled: d.rerolled, fc: null };
  if (r.medal === 'gold') ctx.fc = G.forecast(ev.total, form, 800);
  return { ctx, ev };
}

const pct = (x) => (100 * x).toFixed(1).padStart(5);
const results = {};
const pointsDist = [];
for (const [name, st] of Object.entries(STRATS)) {
  const hit = Object.fromEntries(G.GOALS.map((g) => [g.id, 0]));
  let ok = 0, rating = 0;
  for (let i = 0; i < N; i++) {
    const d = draft(st);
    if (!d) continue;
    ok++;
    const { ctx, ev } = season(d);
    rating += ev.total;
    for (const id of G.checkGoals(ctx)) hit[id]++;
    if (name === 'ahne') {
      const names = ctx.players.map((p) => p.n);
      pointsDist.push(Math.max(0, ...G.seasonStats(ctx.r.games).filter((x) => names.includes(x.n)).map((x) => x.p)));
    }
  }
  results[name] = { hit, ok, rating: rating / ok };
}

const names = Object.keys(STRATS);
console.log(`Draftteja per strategia: ${N}\n`);
console.log('Strategia'.padEnd(24) + 'vahvuus  onnistui');
for (const n of names) console.log(n.padEnd(24) + results[n].rating.toFixed(1).padStart(7) + String(results[n].ok).padStart(10));
console.log('\nTavoite (%)'.padEnd(26) + 'taso  ahne  paras  strategia');
for (const g of G.GOALS) {
  let bestN = names[0];
  for (const n of names) if (results[n].hit[g.id] / results[n].ok > results[bestN].hit[g.id] / results[bestN].ok) bestN = n;
  const a = results.ahne.hit[g.id] / results.ahne.ok, b = results[bestN].hit[g.id] / results[bestN].ok;
  console.log(`${g.name.padEnd(25)}${String(g.tier).padStart(4)} ${pct(a)} ${pct(b)}  ${bestN}`);
}
pointsDist.sort((a, b) => a - b);
const q = (x) => pointsDist[Math.floor(x * (pointsDist.length - 1))];
console.log(`\nOman parhaan pistemiehen pisteet (ahne): mediaani ${q(0.5)}, 75 % ${q(0.75)}, 90 % ${q(0.9)}, 97 % ${q(0.97)}, max ${q(1)}`);
