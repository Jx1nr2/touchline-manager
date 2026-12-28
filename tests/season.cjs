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
  let changesMade = 0;
  for (let round = 17; round <= 38; round++) {
    assert.equal(s.r, round);
    assert.equal(winOpen(), round >= 19 && round <= 23);
    choose(0);
    play(round % 3);
    assert.equal(s.step, 2);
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
    assert(week(round).every(m => Number.isInteger(m[3]) && Number.isInteger(m[4])));
    assert(s.teams.every(t => t.w + t.d + t.l === round));
    assert(allPros.every(p => s.state[p.code].fitness >= 3 && s.state[p.code].fitness <= 100));
    choose(0);
  }
  assert(changesMade > 0);
  assert.equal(s.step, 4);
  assert(s.review);
  console.log('Passed 20 starts, 22 rounds, ' + changesMade + ' substitutions and season review.');
}

try {
  // Suppress the two page renderers while retaining the actual game and save logic.
  vm.runInContext(game + '\nfunction clubs() {}\nfunction render() {}\n(' + checkSeason + ')()', context,
    { filename: 'game.js', timeout: 60000 });
} catch (err) {
  console.error(String(err.stack).split('\n').filter(line => line.length < 500).slice(0, 14).join('\n'));
  process.exitCode = 1;
}
