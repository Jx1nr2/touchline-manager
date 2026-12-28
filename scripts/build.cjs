// Build the offline edition from the files in this checkout. No network or npm install.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8').replace(/^\uFEFF/, '');
const data = name => JSON.parse(read('data/' + name + '.json'));
const types = { '.svg': 'svg+xml', '.png': 'png', '.jpg': 'jpeg', '.webp': 'webp' };

function embed(folder, name) {
  const type = types[path.extname(name)];
  assert(type && name === path.basename(name), 'Invalid image name: ' + name);
  const bytes = fs.readFileSync(path.join(root, 'assets', folder, name));
  assert(bytes.length, 'Missing image data: ' + name);
  return 'data:image/' + type + ';base64,' + bytes.toString('base64');
}

function loadAssets() {
  const roster = data('roster');
  const europe = data('europe');
  const openingMatches = data('openingMatches');
  const artCredits = data('artCredits');
  const photos = {};
  for (const { code } of [...roster.flat(), ...europe]) {
    assert(Number.isInteger(code) && !photos[code], 'Duplicate or invalid player: ' + code);
    photos[code] = embed('portraits', code + '.webp');
  }
  for (const [code, player] of Object.entries(openingMatches.extra)) {
    if (player[4] !== false) photos[code] = embed('portraits', code + '.webp');
  }
  const logos = artCredits.map(team => embed('clubs', team.badge));
  const stadiums = artCredits.slice(0, roster.length).map(team => embed('clubs', team.hero));
  return {
    photos, roster, europe, evidence: data('evidence'), positionMeta: data('positionMeta'),
    logos, stadiums, artCredits, openingMatches
  };
}

// These files share a script scope. Load the overrides after the base game, then boot.
const styles = ['style', 'theme', 'report', 'drama', 'season', 'ratings', 'updates', 'leaderboards'];
const modules = [
  'data', 'engine', 'rating', 'position', 'squad', 'view', 'career', 'squad-view',
  'report', 'drama', 'agency', 'matchday', 'market-view', 'evolution', 'workload',
  'situations', 'bargaining', 'league-stats', 'match-archive', 'leaderboards', 'boot'
];

function build() {
  const assets = loadAssets();
  const inline = Object.entries(assets).map(([key, value]) =>
    'const ' + key + '=' + JSON.stringify(value).replace(/<\/script/gi, '<\\/script') + ';'
  ).join('\n');
  const css = styles.map(name => read('src/' + name + '.css')).join('\n')
    .replace(/url\((hero|scenes)\.png\)/g, 'none');
  const script = [inline, ...modules.map(name => read('src/' + name + '.js'))].join('\n');
  new Function(script); // Syntax check without running the browser code.
  const html = read('src/index.tpl')
    .replace('__STYLE__', () => css)
    .replace('__SCRIPT__', () => script);
  const file = path.join(root, 'index.html');
  const output = Buffer.from(html);
  if (process.argv.includes('--check')) {
    assert(fs.readFileSync(file).equals(output), 'index.html is out of date. Run npm run build.');
    console.log('Verified index.html against the source and embedded assets.');
  } else {
    fs.writeFileSync(file, output);
    console.log('Built index.html (' + (output.length / 1048576).toFixed(1) + ' MiB).');
  }
}

try {
  build();
} catch (error) {
  console.error(error.message.slice(0, 400));
  process.exitCode = 1;
}
