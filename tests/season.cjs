// Exercise the shipped script in memory. Provide only the browser APIs used by the simulation.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const game = html.slice(html.indexOf('<script>') + 8, html.lastIndexOf('</script>'));
const context = vm.createContext({
  structuredClone, assert, console,
  window: { scrollTo() {} },
  document: { getElementById: () => ({ addEventListener() {}, close() {} }) },
  localStorage: { getItem: () => null, setItem() {} }
});

function checkSeason() {
  let seed = 20261225;
  Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  assert.equal(fixtures.length, 380);
  assert.equal(new Set(fixtures.map(([, h, a]) => h + '/' + a)).size, 380);
  assert.equal(fixtures.filter(game => game.length === 5).length, 160);
  assert.equal(roster.length, 20);
  assert.equal(allPros.length, 1005);
  assert.equal(new Set(allPros.map(p => p.code)).size, 1005);
  assert(allPros.every(p => photos[p.code] && evidence[p.code]));
  for (let id = 0; id < 20; id++) {
    start(id);
    assert.equal(s.r, 17);
    assert.equal(matchSquad(id).length, 11);
    assert.equal(Object.keys(s.state).length, 1005);
  }
  start(1);
  const haaland = rankedPlayers('goals')[0];
  assert.equal(haaland.value, 15);
  assert.equal(haaland.id, 1);
  assert.equal(rankedPlayers('assists')[0].value, 8);
  assert.equal(rankedPlayers('clean')[0].value, 10);
  assert.equal(rankedPlayers('saves')[0].value, 68);
  assert.equal(s.leagueStats.round, 16);
  assert.equal(Object.keys(s.leagueStats.totals).length, 400);
  const initialGoals = sum(rankedPlayers('goals').map(r => r.goals));
  let scored = 0;
  function checkBoards() {
    const snapshot = JSON.stringify(s.leagueStats);
    const before = seed;
    for (const key of Object.keys(leaderCategories)) {
      const list = rankedPlayers(key);
      list.forEach((row, i) => {
        assert.equal(row.involved, row.goals + row.assists);
        assert(row.value > 0 && row.value === row[key]);
        if (key === 'clean' || key === 'saves') assert.equal(row.p.pos, 'GK');
        if (i) assert(list[i-1].value >= row.value);
        const tied = i && list[i-1].value === row.value;
        assert.equal(row.rank, tied ? list[i-1].rank : i + 1);
        if (tied) assert(list[i-1].minutes <= row.minutes);
      });
    }
    leagueStatsReady();
    assert.equal(JSON.stringify(s.leagueStats), snapshot);
    assert.equal(seed, before);
  }
  checkBoards();
  let changesMade = 0;
  for (let round = 17; round <= 38; round++) {
    assert.equal(s.r, round);
    assert.equal(winOpen(), round >= 19 && round <= 23);
    choose(0);
    play(round % 3);
    assert.equal(s.step, 2);
    assert.equal(s.leagueStats.round, round - 1);
    const previous = structuredClone(s.leagueStats.totals);
    const day = s.matchDay;
    assert.equal(day.initial.length, 11);
    for (const code of day.bench) assert.equal(s.state[code].fitness, day.before[code]);
    for (const out of day.initial.slice()) {
      const sub = day.bench.find(code =>
        !day.subs.some(change => change.in === code) && switchAllowed(out, code));
      if (sub) switchPlayers(out, sub);
    }
    assert(day.subs.length <= 5);
    if (round === 17) assert.equal(day.subs.length, 5);
    assert.equal(new Set(day.subs.map(change => change.in)).size, day.subs.length);
    changesMade += day.subs.length;
    play(1);
    assert.equal(s.step, 3);
    assert(s.reports[round]);
    assert.equal(s.leagueStats.round, round);
    const book = s.leagueStats;
    for (const row of s.reports[round].ratings) {
      const before = readLeagueLine(row.code, previous);
      const after = readLeagueLine(row.code);
      for (const key of ['goals', 'assists', 'saves', 'minutes']) {
        assert.equal(after[key] - before[key], row[key], key + ' differs from report');
      }
    }
    for (const [, home, away, h, a] of week(round)) {
      scored += h + a;
      for (const [id, goals] of [[home,h], [away,a]]) {
        const lines = players(id).map(p => readLeagueLine(p.code, book.latest));
        assert.equal(sum(lines.map(row => row.goals)), goals);
        assert(sum(lines.map(row => row.assists)) <= goals);
      }
    }
    assert.equal(sum(rankedPlayers('goals').map(r => r.value)), initialGoals + scored);
    checkBoards();
    assert(week(round).every(m => Number.isInteger(m[3]) && Number.isInteger(m[4])));
    assert(s.teams.every(t => t.w + t.d + t.l === round));
    assert(allPros.every(p => s.state[p.code].fitness >= 3 && s.state[p.code].fitness <= 100));
    choose(0);
  }
  assert(changesMade > 0);
  assert.equal(s.step, 4);
  assert(s.review);
  assert(seasonPrizes().includes('金靴'));
  const original = structuredClone(s.leagueStats);
  delete s.leagueStats;
  leagueStatsReady();
  assert.equal(s.leagueStats.estimatedThrough, 38);
  assert.equal(sum(rankedPlayers('goals').map(r => r.value)), initialGoals + scored);
  const restored = JSON.stringify(s.leagueStats);
  delete s.leagueStats;
  leagueStatsReady();
  assert.equal(JSON.stringify(s.leagueStats), restored);
  s.leagueStats = original;
  const leader = rankedPlayers('goals')[0];
  const to = (leader.id + 1) % 20;
  assert(movePlayer(leader.p.code, leader.id, to));
  assert.equal(rankedPlayers('goals')[0].id, to);
  assert.equal(rankedPlayers('goals')[0].value, leader.value);
  s.review.renew = true;
  nextSeason(s.id);
  assert.equal(s.season, 1);
  assert.equal(s.leagueStats.round, 0);
  for (const key of Object.keys(leaderCategories)) assert.equal(rankedPlayers(key).length, 0);
  choose(0);
  play(1);
  play(1);
  assert.equal(s.leagueStats.round, 1);
  assert.equal(sum(rankedPlayers('goals').map(row => row.value)), sum(s.teams.map(t => t.gf)));
  checkBoards();
  console.log('Passed 20 starts, 22 rounds, ' + changesMade + ' substitutions, 5 leaderboards, migration, transfer and new season.');
}

try {
  // Suppress the two page renderers while retaining the actual game and save logic.
  vm.runInContext(game + '\nfunction clubs() {}\nfunction render() {}\n(' + checkSeason + ')()', context,
    { filename: 'game.js', timeout: 60000 });
} catch (err) {
  console.error(String(err.stack).split('\n').filter(line => line.length < 500).slice(0, 14).join('\n'));
  process.exitCode = 1;
}
